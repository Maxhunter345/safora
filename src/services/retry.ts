import NetInfo from '@react-native-community/netinfo';

export class OfflineError extends Error {
  readonly code = 'OFFLINE';
  readonly isOffline = true;

  constructor(message = 'Perangkat sedang offline. Periksa koneksi internet Anda.') {
    super(message);
    this.name = 'OfflineError';
  }
}

export function isOfflineError(error: unknown): error is OfflineError {
  return (
    error instanceof OfflineError ||
    (typeof error === 'object' &&
      error !== null &&
      ((error as { code?: string }).code === 'OFFLINE' ||
        (error as { isOffline?: boolean }).isOffline === true))
  );
}

// Periksa apakah perangkat sedang terhubung ke internet melalui NetInfo.
export async function isDeviceOnline(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();
    if (state.isConnected === false || state.isInternetReachable === false) {
      return false;
    }
    return true;
  } catch {
    // Assume online when NetInfo is unavailable (e.g., unit tests or restricted runtimes).
    return true;
  }
}

const NON_RETRYABLE_CODES = new Set([
  'OFFLINE',
  'permission-denied',
  'unauthenticated',
  'invalid-argument',
  'not-found',
  'already-exists',
  'failed-precondition',
  'auth/invalid-credential',
  'auth/wrong-password',
  'auth/user-not-found',
  'auth/email-already-in-use',
  'auth/weak-password',
  'auth/invalid-email',
  'auth/requires-recent-login',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/popup-blocked',
  'auth/user-mismatch',
  'auth/operation-not-allowed',
  'auth/configuration-not-found',
  'auth/account-exists-with-different-credential',
  'auth/too-many-requests',
  'auth/google-in-progress',
  'auth/play-services-not-available',
  'auth/google-developer-error',
  'auth/google-native-module-missing',
  'auth/google-web-client-id-missing',
  'auth/google-id-token-missing',
  'auth/google-signin-failed',
]);

const RETRYABLE_CODES = new Set([
  'ECONNABORTED',
  'ETIMEDOUT',
  'ERR_NETWORK',
  'ERR_CANCELED',
  'unavailable',
  'deadline-exceeded',
  'resource-exhausted',
  'aborted',
  'internal',
  'auth/network-request-failed',
]);

export function isTransientNetworkError(error: unknown): boolean {
  if (!error || isOfflineError(error)) {
    return false;
  }

  const err = error as {
    name?: string;
    code?: string;
    status?: number;
    message?: string;
    response?: { status?: number };
  };

  const status = err.response?.status ?? err.status;
  if (typeof status === 'number') {
    return status === 408 || status === 429 || status >= 500;
  }

  if (err.code) {
    if (NON_RETRYABLE_CODES.has(err.code)) {
      return false;
    }
    if (RETRYABLE_CODES.has(err.code)) {
      return true;
    }
  }

  if (err.name === 'AbortError') {
    return true;
  }

  const message = err.message ?? '';
  return /network|timeout|timed out|failed to fetch|load failed|socket hang up/i.test(message);
}

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  failFastWhenOffline?: boolean;
  shouldRetry?: (error: unknown) => boolean;
  checkOnline?: () => Promise<boolean>;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

// Jalankan ulang permintaan jaringan yang gagal sementara memakai exponential backoff.
export async function withRetry<T>(
  task: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    retries = 2,
    baseDelayMs = 500,
    failFastWhenOffline = true,
    shouldRetry = isTransientNetworkError,
    checkOnline = isDeviceOnline,
    sleep = defaultSleep,
  } = options;

  if (failFastWhenOffline) {
    const online = await checkOnline();
    if (!online) {
      throw new OfflineError();
    }
  }

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await task();
    } catch (error) {
      lastError = error;

      if (attempt === retries || !shouldRetry(error)) {
        throw error;
      }

      if (failFastWhenOffline) {
        const stillOnline = await checkOnline();
        if (!stillOnline) {
          throw new OfflineError();
        }
      }

      const delay = baseDelayMs * Math.pow(2, attempt);
      await sleep(delay);
    }
  }

  throw lastError;
}

// Bungkus fetch standar dengan batas waktu (AbortController) agar tidak menggantung.
export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 5000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
