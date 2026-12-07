import { ScanHistoryRecord } from '../types/history';
import { historyRepository } from '../repositories';

type HistoryListener = () => void;
const listeners = new Set<HistoryListener>();

/**
 * Service facade for Scan History operations.
 * Implements Repository Pattern delegation (Week 02: Architecture & Design Patterns).
 * Keeps 100% backward-compatibility with all screens, hooks, and services.
 * Features pub/sub event broadcasting so all components stay in sync across the app.
 */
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
