import { ScanHistoryRecord } from '../types/history';
import { historyRepository } from '../repositories';

/**
 * Service facade for Scan History operations.
 * Implements Repository Pattern delegation (Week 02: Architecture & Design Patterns).
 * Keeps 100% backward-compatibility with all screens, hooks, and services.
 */
export const historyService = {
  getCached(): ScanHistoryRecord[] {
    return historyRepository.getCached();
  },

  async getAll(): Promise<ScanHistoryRecord[]> {
    return historyRepository.getAll();
  },

  async addRecord(record: ScanHistoryRecord): Promise<void> {
    return historyRepository.addRecord(record);
  },

  async deleteRecord(id: string): Promise<void> {
    return historyRepository.deleteRecord(id);
  },

  async clearAll(): Promise<void> {
    return historyRepository.clearAll();
  },
};
