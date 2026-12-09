import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export interface AuthPersistenceStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export interface SecureStoreBackend {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}

const MAX_CHUNK_BYTES = 1800;

// Encode karakter kunci Firebase Auth agar valid di expo-secure-store.
export function sanitizeSecureStoreKey(rawKey: string): string {
  let encoded = '';
  for (let i = 0; i < rawKey.length; i++) {
    const ch = rawKey[i];
    if (ch === '_') {
      encoded += '__';
    } else if (/^[A-Za-z0-9.-]$/.test(ch)) {
      encoded += ch;
    } else {
      encoded += `_${ch.charCodeAt(0).toString(16)}_`;
    }
  }
  return encoded || 'empty';
}

function utf8CharByteLength(codePoint: number): number {
  if (codePoint <= 0x7f) return 1;
  if (codePoint <= 0x7ff) return 2;
  if (codePoint <= 0xffff) return 3;
  return 4;
}

// Pecah payload sesi menjadi potongan UTF-8 maks 1800 byte sesuai batas SecureStore.
export function splitIntoUtf8Chunks(value: string, maxBytes = MAX_CHUNK_BYTES): string[] {
  if (!value) return [''];

  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const char of value) {
    const codePoint = char.codePointAt(0) ?? 0;
    const charBytes = utf8CharByteLength(codePoint);

    if (currentBytes + charBytes > maxBytes && current.length > 0) {
      chunks.push(current);
      current = char;
      currentBytes = charBytes;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

const defaultSecureStoreOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

const defaultSecureBackend: SecureStoreBackend = {
  getItemAsync: (key) => SecureStore.getItemAsync(key, defaultSecureStoreOptions),
  setItemAsync: (key, value) => SecureStore.setItemAsync(key, value, defaultSecureStoreOptions),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key, defaultSecureStoreOptions),
};

// Buat adapter penyimpanan sesi Auth terenkripsi dengan migrasi otomatis dari AsyncStorage lama.
export function createSecureAuthStorage(
  secureBackend: SecureStoreBackend = defaultSecureBackend,
  legacyStorage?: AuthPersistenceStorage
): AuthPersistenceStorage {
  const getMetaKey = (safeKey: string) => `${safeKey}.chunks`;
  const getChunkKey = (safeKey: string, index: number) => `${safeKey}.c${index}`;

  const readChunkCount = async (safeKey: string): Promise<number> => {
    const rawCount = await secureBackend.getItemAsync(getMetaKey(safeKey));
    if (!rawCount) return 0;
    const count = Number.parseInt(rawCount, 10);
    return Number.isFinite(count) && count > 0 ? count : 0;
  };

  const setItem = async (key: string, value: string): Promise<void> => {
    const safeKey = sanitizeSecureStoreKey(key);
    const previousCount = await readChunkCount(safeKey);
    const chunks = splitIntoUtf8Chunks(value);

    for (let i = 0; i < chunks.length; i++) {
      await secureBackend.setItemAsync(getChunkKey(safeKey, i), chunks[i]);
    }
    await secureBackend.setItemAsync(getMetaKey(safeKey), String(chunks.length));

    for (let i = chunks.length; i < previousCount; i++) {
      await secureBackend.deleteItemAsync(getChunkKey(safeKey, i)).catch(() => {});
    }

    if (legacyStorage) {
      await legacyStorage.removeItem(key).catch(() => {});
    }
  };

  const getItem = async (key: string): Promise<string | null> => {
    const safeKey = sanitizeSecureStoreKey(key);
    const count = await readChunkCount(safeKey);

    if (count > 0) {
      const parts: string[] = [];
      for (let i = 0; i < count; i++) {
        const chunk = await secureBackend.getItemAsync(getChunkKey(safeKey, i));
        if (chunk === null) {
          return null;
        }
        parts.push(chunk);
      }
      return parts.join('');
    }

    // One-time migration from legacy AsyncStorage to SecureStore.
    if (legacyStorage) {
      try {
        const legacyValue = await legacyStorage.getItem(key);
        if (legacyValue !== null) {
          await setItem(key, legacyValue);
          return legacyValue;
        }
      } catch (error) {
        console.warn('[secureAuthStorage] Legacy auth migration failed', error);
      }
    }

    return null;
  };

  const removeItem = async (key: string): Promise<void> => {
    const safeKey = sanitizeSecureStoreKey(key);
    const count = await readChunkCount(safeKey);

    for (let i = 0; i < count; i++) {
      await secureBackend.deleteItemAsync(getChunkKey(safeKey, i)).catch(() => {});
    }
    await secureBackend.deleteItemAsync(getMetaKey(safeKey)).catch(() => {});

    if (legacyStorage) {
      await legacyStorage.removeItem(key).catch(() => {});
    }
  };

  return { getItem, setItem, removeItem };
}

export const secureAuthStorage = createSecureAuthStorage(defaultSecureBackend, AsyncStorage);
