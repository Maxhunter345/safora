import { useState, useEffect, useCallback } from 'react';
import { ScanHistoryRecord } from '../types/history';
import { historyService } from '../services/historyService';

export function useScanHistory() {
  const [history, setHistory] = useState<ScanHistoryRecord[]>(() => historyService.getCached());
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const records = await historyService.getAll();
    setHistory(records);
    setLoading(false);
  }, []);

  useEffect(() => {
    let isMounted = true;
    void historyService.getAll().then((records) => {
      if (isMounted) {
        setHistory(records);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const addRecord = useCallback(async (record: ScanHistoryRecord) => {
    await historyService.addRecord(record);
    setHistory((prev) => [record, ...prev]);
  }, []);

  const deleteRecord = useCallback(async (id: string) => {
    await historyService.deleteRecord(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAll = useCallback(async () => {
    await historyService.clearAll();
    setHistory([]);
  }, []);

  return {
    history,
    loading,
    addRecord,
    deleteRecord,
    clearAll,
    refreshHistory: loadHistory,
  };
}
