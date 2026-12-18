import AsyncStorage from '@react-native-async-storage/async-storage';

import { SubProfile } from '../types/profile';
import { isOfflineError, isTransientNetworkError } from './retry';

export interface QueueStorageLike {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export type UserDocPatch = {
  displayName?: string;
  email?: string;
  activeSubProfileId?: string;
};

export type ProfileSyncOperation =
  | {
      type: 'UPSERT_SUB_PROFILE';
      profile: SubProfile;
      updatedAt: number;
    }
  | {
      type: 'DELETE_SUB_PROFILE';
      profileId: string;
      updatedAt: number;
    }
  | {
      type: 'UPDATE_USER_DOC';
      data: UserDocPatch;
      updatedAt: number;
    };

export interface FlushSyncResult {
  syncedCount: number;
  remainingCount: number;
  isOffline: boolean;
  error: unknown | null;
}

const QUEUE_KEY_PREFIX = '@safora_profile_sync_queue_';
const queueLockByUid = new Map<string, Promise<unknown>>();

function withUidQueueLock<T>(uid: string, task: () => Promise<T>): Promise<T> {
  const prev = queueLockByUid.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(task);
  const cleanup = next.finally(() => {
    if (queueLockByUid.get(uid) === cleanup) {
      queueLockByUid.delete(uid);
    }
  });
  queueLockByUid.set(uid, cleanup);
  return next;
}

export function getSyncQueueKey(uid: string): string {
  return `${QUEUE_KEY_PREFIX}${uid}`;
}

// Gabungkan operasi duplikat pada profil/dokumen yang sama agar hemat request sinkronisasi.
export function coalesceSyncOperations(
  existing: ProfileSyncOperation[],
  incoming: ProfileSyncOperation
): ProfileSyncOperation[] {
  if (incoming.type === 'UPSERT_SUB_PROFILE') {
    const filtered = existing.filter(
      (op) =>
        !(
          (op.type === 'UPSERT_SUB_PROFILE' && op.profile.id === incoming.profile.id) ||
          (op.type === 'DELETE_SUB_PROFILE' && op.profileId === incoming.profile.id)
        )
    );
    return [...filtered, incoming];
  }

  if (incoming.type === 'DELETE_SUB_PROFILE') {
    const filtered = existing.filter(
      (op) =>
        !(
          (op.type === 'UPSERT_SUB_PROFILE' && op.profile.id === incoming.profileId) ||
          (op.type === 'DELETE_SUB_PROFILE' && op.profileId === incoming.profileId)
        )
    );
    return [...filtered, incoming];
  }

  // Merge user doc patches so only the latest fields are sent.
  const prevUserOp = existing.find((op) => op.type === 'UPDATE_USER_DOC');
  const filtered = existing.filter((op) => op.type !== 'UPDATE_USER_DOC');
  const mergedData: UserDocPatch =
    prevUserOp && prevUserOp.type === 'UPDATE_USER_DOC'
      ? { ...prevUserOp.data, ...incoming.data }
      : incoming.data;

  return [
    ...filtered,
    {
      type: 'UPDATE_USER_DOC',
      data: mergedData,
      updatedAt: incoming.updatedAt,
    },
  ];
}

export async function loadSyncQueue(
  uid: string,
  storage: QueueStorageLike = AsyncStorage
): Promise<ProfileSyncOperation[]> {
  try {
    const raw = await storage.getItem(getSyncQueueKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProfileSyncOperation[]) : [];
  } catch (error) {
    console.warn('[profileSyncQueue] Failed to load queue', error);
    return [];
  }
}

async function persistSyncQueue(
  uid: string,
  queue: ProfileSyncOperation[],
  storage: QueueStorageLike = AsyncStorage
): Promise<void> {
  const key = getSyncQueueKey(uid);
  if (queue.length === 0) {
    await storage.removeItem(key);
    return;
  }
  await storage.setItem(key, JSON.stringify(queue));
}

// Tambahkan operasi perubahan profil ke antrean offline persisten di AsyncStorage.
export async function enqueueSyncOperation(
  uid: string,
  operation: ProfileSyncOperation,
  storage: QueueStorageLike = AsyncStorage
): Promise<ProfileSyncOperation[]> {
  return withUidQueueLock(uid, async () => {
    const current = await loadSyncQueue(uid, storage);
    const next = coalesceSyncOperations(current, operation);
    await persistSyncQueue(uid, next, storage);
    return next;
  });
}

export async function clearSyncQueue(
  uid: string,
  storage: QueueStorageLike = AsyncStorage
): Promise<void> {
  return withUidQueueLock(uid, async () => {
    await storage.removeItem(getSyncQueueKey(uid));
  });
}

// Kirim seluruh antrean operasi ke Firestore; hentikan dan simpan sisa jika koneksi putus.
export async function flushSyncQueue(
  uid: string,
  executor: (operation: ProfileSyncOperation) => Promise<void>,
  storage: QueueStorageLike = AsyncStorage
): Promise<FlushSyncResult> {
  return withUidQueueLock(uid, async () => {
    const queue = await loadSyncQueue(uid, storage);
    if (queue.length === 0) {
      return { syncedCount: 0, remainingCount: 0, isOffline: false, error: null };
    }

    let syncedCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const op = queue[i];
      try {
        await executor(op);
        syncedCount += 1;
      } catch (error) {
        const remaining = queue.slice(i);
        await persistSyncQueue(uid, remaining, storage);
        return {
          syncedCount,
          remainingCount: remaining.length,
          isOffline: isOfflineError(error),
          error,
        };
      }
    }

    await persistSyncQueue(uid, [], storage);
    return { syncedCount, remainingCount: 0, isOffline: false, error: null };
  });
}

export function shouldKeepInQueue(error: unknown): boolean {
  return isOfflineError(error) || isTransientNetworkError(error);
}
