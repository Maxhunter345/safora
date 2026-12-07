import { describe, expect, mock, test } from 'bun:test';

import type {
  AuthPersistenceStorage,
  SecureStoreBackend,
} from '../src/services/secureAuthStorage';
import type { QueueStorageLike } from '../src/services/profileSyncQueue';
import type { SubProfile } from '../src/types/profile';

mock.module('@react-native-community/netinfo', () => ({
  default: {
    fetch: async () => ({ isConnected: true, isInternetReachable: true }),
    addEventListener: () => () => {},
  },
}));

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => null,
    setItem: async () => {},
    removeItem: async () => {},
  },
}));

mock.module('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
  getItemAsync: async () => null,
  setItemAsync: async () => {},
  deleteItemAsync: async () => {},
}));

const {
  coalesceSyncOperations,
  enqueueSyncOperation,
  flushSyncQueue,
  loadSyncQueue,
} = await import('../src/services/profileSyncQueue');

const {
  isOfflineError,
  isTransientNetworkError,
  OfflineError,
  withRetry,
} = await import('../src/services/retry');

const {
  createSecureAuthStorage,
  sanitizeSecureStoreKey,
  splitIntoUtf8Chunks,
} = await import('../src/services/secureAuthStorage');

function createMemoryQueueStorage(): QueueStorageLike {
  const store = new Map<string, string>();
  return {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    removeItem: async (key) => {
      store.delete(key);
    },
  };
}

function createMemorySecureBackend() {
  const store = new Map<string, string>();
  const backend: SecureStoreBackend = {
    getItemAsync: async (key) => store.get(key) ?? null,
    setItemAsync: async (key, value) => {
      if (!/^[A-Za-z0-9._-]+$/.test(key)) {
        throw new Error(`Invalid SecureStore key: ${key}`);
      }
      if (Buffer.byteLength(value, 'utf8') > 2048) {
        throw new Error(`SecureStore value exceeds 2048 bytes for key: ${key}`);
      }
      store.set(key, value);
    },
    deleteItemAsync: async (key) => {
      store.delete(key);
    },
  };
  return { store, backend };
}

function createMemoryLegacyStorage() {
  const store = new Map<string, string>();
  const storage: AuthPersistenceStorage = {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    removeItem: async (key) => {
      store.delete(key);
    },
  };
  return { store, storage };
}

describe('Offline-First Retry Helper (withRetry)', () => {
  test('fails fast with OfflineError when device is offline without sleeping', async () => {
    let attempts = 0;
    const sleeps: number[] = [];

    await expect(
      withRetry(
        async () => {
          attempts += 1;
          return 'ok';
        },
        {
          checkOnline: async () => false,
          sleep: async (ms) => {
            sleeps.push(ms);
          },
        }
      )
    ).rejects.toThrow(OfflineError);

    expect(attempts).toBe(0);
    expect(sleeps).toEqual([]);
  });

  test('retries transient network errors with exponential backoff and succeeds', async () => {
    let attempts = 0;
    const sleeps: number[] = [];

    const result = await withRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          throw Object.assign(new Error('Service unavailable'), {
            response: { status: 503 },
          });
        }
        return 'recovered';
      },
      {
        retries: 2,
        baseDelayMs: 500,
        checkOnline: async () => true,
        sleep: async (ms) => {
          sleeps.push(ms);
        },
      }
    );

    expect(result).toBe('recovered');
    expect(attempts).toBe(3);
    expect(sleeps).toEqual([500, 1000]);
  });

  test('does not retry permanent 4xx or Firestore permission-denied errors', async () => {
    let attempts = 0;

    await expect(
      withRetry(
        async () => {
          attempts += 1;
          throw Object.assign(new Error('Permission denied'), { code: 'permission-denied' });
        },
        {
          retries: 3,
          checkOnline: async () => true,
          sleep: async () => {},
        }
      )
    ).rejects.toThrow('Permission denied');

    expect(attempts).toBe(1);
    expect(isTransientNetworkError({ response: { status: 400 } })).toBe(false);
    expect(isTransientNetworkError({ response: { status: 404 } })).toBe(false);
    expect(isTransientNetworkError({ response: { status: 429 } })).toBe(true);
    expect(isTransientNetworkError({ code: 'auth/network-request-failed' })).toBe(true);
    expect(isTransientNetworkError({ code: 'auth/invalid-credential' })).toBe(false);
  });
});

describe('Offline Profile Sync Queue (profileSyncQueue)', () => {
  const sampleProfile: SubProfile = {
    id: 'sub-child-1',
    name: 'Noah',
    avatar: 'user',
    relationship: 'Child',
    allergens: ['peanut'],
    customAllergens: [],
    enabled: true,
    createdAt: 1000,
  };

  test('coalesces duplicate profile writes and merges user doc patches', () => {
    const q1 = coalesceSyncOperations([], {
      type: 'UPSERT_SUB_PROFILE',
      profile: sampleProfile,
      updatedAt: 1,
    });
    const q2 = coalesceSyncOperations(q1, {
      type: 'UPSERT_SUB_PROFILE',
      profile: { ...sampleProfile, allergens: ['peanut', 'dairy'] },
      updatedAt: 2,
    });
    const q3 = coalesceSyncOperations(q2, {
      type: 'UPDATE_USER_DOC',
      data: { displayName: 'Alif' },
      updatedAt: 3,
    });
    const q4 = coalesceSyncOperations(q3, {
      type: 'UPDATE_USER_DOC',
      data: { activeSubProfileId: 'sub-child-1' },
      updatedAt: 4,
    });

    expect(q4.length).toBe(2);
    expect(q4[0].type).toBe('UPSERT_SUB_PROFILE');
    if (q4[0].type === 'UPSERT_SUB_PROFILE') {
      expect(q4[0].profile.allergens).toEqual(['peanut', 'dairy']);
    }
    expect(q4[1].type).toBe('UPDATE_USER_DOC');
    if (q4[1].type === 'UPDATE_USER_DOC') {
      expect(q4[1].data).toEqual({ displayName: 'Alif', activeSubProfileId: 'sub-child-1' });
    }
  });

  test('persists remaining operations when offline and flushes them when back online', async () => {
    const storage = createMemoryQueueStorage();
    const uid = 'uid-123';

    await enqueueSyncOperation(
      uid,
      { type: 'UPSERT_SUB_PROFILE', profile: sampleProfile, updatedAt: 10 },
      storage
    );
    await enqueueSyncOperation(
      uid,
      { type: 'UPDATE_USER_DOC', data: { activeSubProfileId: sampleProfile.id }, updatedAt: 11 },
      storage
    );

    let online = false;
    const executed: string[] = [];

    const offlineFlush = await flushSyncQueue(
      uid,
      async (op) => {
        if (!online) throw new OfflineError();
        executed.push(op.type);
      },
      storage
    );

    expect(offlineFlush.isOffline).toBe(true);
    expect(isOfflineError(offlineFlush.error)).toBe(true);
    expect(offlineFlush.remainingCount).toBe(2);
    expect((await loadSyncQueue(uid, storage)).length).toBe(2);

    online = true;
    const onlineFlush = await flushSyncQueue(
      uid,
      async (op) => {
        executed.push(op.type);
      },
      storage
    );

    expect(onlineFlush.remainingCount).toBe(0);
    expect(onlineFlush.syncedCount).toBe(2);
    expect(executed).toEqual(['UPSERT_SUB_PROFILE', 'UPDATE_USER_DOC']);
    expect(await loadSyncQueue(uid, storage)).toEqual([]);
  });
});

describe('Secure Auth Storage Adapter (secureAuthStorage)', () => {
  test('encodes Firebase Auth keys with colons into SecureStore-safe keys', () => {
    const safeKey = sanitizeSecureStoreKey('firebase:authUser:AIzaSyTest123:[DEFAULT]');
    expect(/^[A-Za-z0-9._-]+$/.test(safeKey)).toBe(true);
    expect(safeKey).not.toBe(sanitizeSecureStoreKey('firebase_authUser_AIzaSyTest123_[DEFAULT]'));
  });

  test('chunks large UTF-8 token payloads under 2048 bytes and cleans stale chunks on shrink', async () => {
    const { store, backend } = createMemorySecureBackend();
    const { storage: legacy } = createMemoryLegacyStorage();
    const authStorage = createSecureAuthStorage(backend, legacy);

    const key = 'firebase:authUser:AIzaSyKey:[DEFAULT]';
    const largePayload = JSON.stringify({
      uid: 'user-1',
      displayName: 'Halo 🛡️☕',
      stsTokenManager: {
        accessToken: 'a'.repeat(2400),
        refreshToken: 'r'.repeat(1800),
      },
    });

    const chunks = splitIntoUtf8Chunks(largePayload);
    expect(chunks.length).toBeGreaterThanOrEqual(3);

    await authStorage.setItem(key, largePayload);
    expect(await authStorage.getItem(key)).toBe(largePayload);

    // Overwrite with a much smaller value and ensure old trailing chunks are removed.
    const smallPayload = '{"uid":"user-1"}';
    await authStorage.setItem(key, smallPayload);
    expect(await authStorage.getItem(key)).toBe(smallPayload);

    const safeKey = sanitizeSecureStoreKey(key);
    expect(store.has(`${safeKey}.c0`)).toBe(true);
    expect(store.has(`${safeKey}.c1`)).toBe(false);
    expect(store.has(`${safeKey}.c2`)).toBe(false);

    await authStorage.removeItem(key);
    expect(await authStorage.getItem(key)).toBeNull();
    expect(store.size).toBe(0);
  });

  test('migrates legacy AsyncStorage token into SecureStore and removes plaintext copy', async () => {
    const { store: secureMap, backend } = createMemorySecureBackend();
    const { store: legacyMap, storage: legacy } = createMemoryLegacyStorage();
    const authStorage = createSecureAuthStorage(backend, legacy);

    const key = 'firebase:authUser:AIzaSyLegacy:[DEFAULT]';
    const legacyToken = JSON.stringify({ uid: 'legacy-user', accessToken: 'secret-jwt' });
    legacyMap.set(key, legacyToken);

    const readValue = await authStorage.getItem(key);
    expect(readValue).toBe(legacyToken);
    expect(legacyMap.has(key)).toBe(false);
    expect(secureMap.size).toBeGreaterThan(0);
  });
});
