import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean;
  isOffline: boolean;
  connectionType: string;
}

// Pantau status koneksi internet perangkat secara real-time memakai NetInfo.
export function useNetworkStatus(): NetworkStatus {
  const [networkState, setNetworkState] = useState<NetInfoState | null>(null);
  const [webOnline, setWebOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true
  );

  useEffect(() => {
    if (Platform.OS === 'web') {
      const updateOnline = () => {
        setWebOnline(
          typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
            ? navigator.onLine
            : true
        );
      };
      updateOnline();
      if (
        typeof window !== 'undefined' &&
        typeof window.addEventListener === 'function' &&
        typeof window.removeEventListener === 'function'
      ) {
        window.addEventListener('online', updateOnline);
        window.addEventListener('offline', updateOnline);
        return () => {
          window.removeEventListener('online', updateOnline);
          window.removeEventListener('offline', updateOnline);
        };
      }
      return;
    }

    // 1. Fetch current status immediately on mount
    NetInfo.fetch().then((state) => {
      setNetworkState(state);
    });

    // 2. Subscribe to real-time network changes
    const unsubscribe = NetInfo.addEventListener((state) => {
      setNetworkState(state);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  if (Platform.OS === 'web') {
    return {
      isConnected: webOnline,
      isInternetReachable: webOnline,
      isOffline: !webOnline,
      connectionType: webOnline ? 'wifi' : 'none',
    };
  }

  const isConnected = networkState?.isConnected ?? true;
  const isInternetReachable = networkState?.isInternetReachable ?? true;
  // Considered offline if disconnected OR internet is confirmed unreachable
  const isOffline = networkState !== null && (!isConnected || isInternetReachable === false);

  return {
    isConnected,
    isInternetReachable,
    isOffline,
    connectionType: networkState?.type || 'unknown',
  };
}
