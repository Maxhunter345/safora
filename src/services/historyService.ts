import { ScanHistoryRecord } from '../types/history';
import { historyRepository } from '../repositories';

type HistoryListener = () => void;
const listeners = new Set<HistoryListener>();

// Facade layanan riwayat scan yang meneruskan ke repository sekaligus menyiarkan event pub/sub.
export const historyService = {
  subscribe(listener: HistoryListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  notify() {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.warn('[historyService] Listener error', err);
      }
    });
  },

  getCached(userId?: string): ScanHistoryRecord[] {
    return historyRepository.getCached(userId);
  },

  async getAll(userId?: string): Promise<ScanHistoryRecord[]> {
    return historyRepository.getAll(userId);
  },

  async addRecord(record: ScanHistoryRecord): Promise<void> {
    await historyRepository.addRecord(record);
    this.notify();
  },

  async deleteRecord(id: string, userId?: string): Promise<void> {
    await historyRepository.deleteRecord(id, userId);
    this.notify();
  },

  async clearAll(userId?: string): Promise<void> {
    await historyRepository.clearAll(userId);
    this.notify();
  },
};
