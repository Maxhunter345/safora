import { useState, useEffect, useCallback } from 'react';
import { ScanHistoryRecord } from '../types/history';
import { historyService } from '../services/historyService';
import { useAuth } from './useAuth';

// Hook reaktif untuk membaca, menambah, dan menghapus riwayat pemindaian per akun/tamu.
export function useScanHistory() {
  const { user, isGuest } = useAuth();
  const currentUserId = isGuest || !user ? 'guest' : user.id;

  const [history, setHistory] = useState<ScanHistoryRecord[]>(() =>
    historyService.getCached(currentUserId)
  );
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const records = await historyService.getAll(currentUserId);
    setHistory(records);
    setLoading(false);
  }, [currentUserId]);

  useEffect(() => {
    let isMounted = true;
    void historyService.getAll(currentUserId).then((records) => {
      if (isMounted) {
        setHistory(records);
        setLoading(false);
      }
    });

    const unsubscribe = historyService.subscribe(() => {
      if (isMounted) {
        setHistory(historyService.getCached(currentUserId));
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [currentUserId]);

  const addRecord = useCallback(
    async (record: ScanHistoryRecord) => {
      await historyService.addRecord({
        ...record,
        userId: currentUserId,
      });
    },
    [currentUserId]
  );

  const deleteRecord = useCallback(
    async (id: string) => {
      await historyService.deleteRecord(id, currentUserId);
    },
    [currentUserId]
  );

  const clearAll = useCallback(async () => {
    await historyService.clearAll(currentUserId);
  }, [currentUserId]);

  return {
    history,
    loading,
    addRecord,
    deleteRecord,
    clearAll,
    refreshHistory: loadHistory,
  };
}
