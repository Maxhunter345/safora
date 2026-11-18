import { ScanHistoryRecord } from '../types/history';
import { historyRepository } from '../repositories';

/**
 * Service facade for Scan History operations.
 * Implements Repository Pattern delegation (Week 02: Architecture & Design Patterns).
 * Scoped uniquely per user / profile for true multi-user data separation.
 */
export const historyService = {
  getCached(userId?: string): ScanHistoryRecord[] {
    return historyRepository.getCached(userId);
  },

  async getAll(userId?: string): Promise<ScanHistoryRecord[]> {
    return historyRepository.getAll(userId);
  },

  async addRecord(record: ScanHistoryRecord): Promise<void> {
    return historyRepository.addRecord(record);
  },

  async deleteRecord(id: string, userId?: string): Promise<void> {
    return historyRepository.deleteRecord(id, userId);
  },

  async clearAll(userId?: string): Promise<void> {
    return historyRepository.clearAll(userId);
  },
};
