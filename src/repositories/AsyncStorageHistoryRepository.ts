import AsyncStorage from '@react-native-async-storage/async-storage';
import { IHistoryRepository } from './types';
import { ScanHistoryRecord } from '../types/history';

export class AsyncStorageHistoryRepository implements IHistoryRepository {
  private inMemoryCache: Record<string, ScanHistoryRecord[]> = {};
  private loadedKeys: Set<string> = new Set();

  private getStorageKey(userId?: string): string {
    return userId ? `@safora_scan_history_${userId}` : '@safora_scan_history_guest';
  }

  getCached(userId?: string): ScanHistoryRecord[] {
    const key = this.getStorageKey(userId);
    return [...(this.inMemoryCache[key] || [])];
  }

  async getAll(userId?: string): Promise<ScanHistoryRecord[]> {
    const key = this.getStorageKey(userId);
    if (!this.loadedKeys.has(key)) {
      try {
        const stored = await AsyncStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            this.inMemoryCache[key] = parsed;
          }
        } else {
          this.inMemoryCache[key] = [];
        }
      } catch (e) {
        console.warn('[AsyncStorageHistoryRepository] Failed to load history for user', e);
        this.inMemoryCache[key] = [];
      } finally {
        this.loadedKeys.add(key);
      }
    }
    return [...(this.inMemoryCache[key] || [])];
  }

  async addRecord(record: ScanHistoryRecord): Promise<void> {
    const key = this.getStorageKey(record.userId);
    const existing = this.inMemoryCache[key] || (await this.getAll(record.userId));
    const updated = [record, ...existing.filter((item) => item.id !== record.id)];
    this.inMemoryCache[key] = updated;

    try {
      await AsyncStorage.setItem(key, JSON.stringify(updated));
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to save record', e);
    }
  }

  async deleteRecord(id: string, userId?: string): Promise<void> {
    const key = this.getStorageKey(userId);
    const existing = this.inMemoryCache[key] || (await this.getAll(userId));
    const updated = existing.filter((item) => item.id !== id);
    this.inMemoryCache[key] = updated;

    try {
      await AsyncStorage.setItem(key, JSON.stringify(updated));
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to delete record', e);
    }
  }

  async clearAll(userId?: string): Promise<void> {
    const key = this.getStorageKey(userId);
    this.inMemoryCache[key] = [];

    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to clear records', e);
    }
  }
}
