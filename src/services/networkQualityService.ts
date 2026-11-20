import NetInfo from '@react-native-community/netinfo';

export interface NetworkQualityResult {
  isOnline: boolean;
  latencyMs: number;
}

/**
 * Checks whether the device is currently connected to reachable internet.
 */
export async function checkIsOnline(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();
    return Boolean(state.isConnected && state.isInternetReachable !== false);
  } catch {
    return false;
  }
}

/**
 * Probes the actual network latency and connectivity using a zero-payload endpoint.
 * Returns { isOnline: boolean, latencyMs: number }.
 */
export async function probeNetworkQuality(timeoutMs = 6000): Promise<NetworkQualityResult> {
  const isConnected = await checkIsOnline();
  if (!isConnected) {
    return { isOnline: false, latencyMs: -1 };
  }

  const startTime = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    // Lightweight HTTP connectivity ping (204 No Content)
    const response = await fetch('https://www.google.com/generate_204', {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeoutId);

    const latencyMs = Date.now() - startTime;
    const ok = response.ok || response.status === 204;
    return {
      isOnline: ok,
      latencyMs: ok ? latencyMs : -1,
    };
  } catch {
    clearTimeout(timeoutId);
    // Double-check with NetInfo
    const fallbackState = await checkIsOnline();
    return {
      isOnline: fallbackState,
      latencyMs: fallbackState ? timeoutMs : -1,
    };
  }
}

/**
 * Wraps an asynchronous operation (like Firestore write) with a network timeout.
 */
export function withNetworkTimeout<T>(
  promise: Promise<T>,
  timeoutMs = 8000,
  timeoutMessage = 'Connection timed out'
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);

    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}
