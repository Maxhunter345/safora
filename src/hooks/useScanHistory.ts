import { useState, useEffect, useCallback } from 'react';
import { ScanHistoryRecord } from '../types/history';
import { historyService } from '../services/historyService';
import { useAuth } from './useAuth';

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
    return () => {
      isMounted = false;
    };
  }, [currentUserId]);

  const addRecord = useCallback(
    async (record: ScanHistoryRecord) => {
      const recordWithUser: ScanHistoryRecord = {
        ...record,
        userId: currentUserId,
      };
      await historyService.addRecord(recordWithUser);
      setHistory((prev) => [recordWithUser, ...prev]);
    },
    [currentUserId]
  );

  const deleteRecord = useCallback(
    async (id: string) => {
      await historyService.deleteRecord(id, currentUserId);
      setHistory((prev) => prev.filter((item) => item.id !== id));
    },
    [currentUserId]
  );

  const clearAll = useCallback(async () => {
    await historyService.clearAll(currentUserId);
    setHistory([]);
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
