import { useEffect, useState } from 'react';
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

  useEffect(() => {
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
