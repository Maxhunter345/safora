import AsyncStorage from '@react-native-async-storage/async-storage';
import { IHistoryRepository } from './types';
import { ScanHistoryRecord } from '../types/history';

const STORAGE_KEY = '@safora_scan_history';

export class AsyncStorageHistoryRepository implements IHistoryRepository {
  private inMemoryHistory: ScanHistoryRecord[] = [];
  private isHistoryLoaded = false;

  getCached(): ScanHistoryRecord[] {
    return [...this.inMemoryHistory];
  }

  async getAll(): Promise<ScanHistoryRecord[]> {
    if (!this.isHistoryLoaded) {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            // Strip any legacy dummy items so only genuine user scans remain
            const clean = parsed.filter((item) => !item.id?.startsWith('hist-dummy-'));
            this.inMemoryHistory = clean;
            if (clean.length !== parsed.length) {
              await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
            }
          } else {
            this.inMemoryHistory = [];
          }
        } else {
          this.inMemoryHistory = [];
        }
      } catch (e) {
        console.warn('[AsyncStorageHistoryRepository] Failed to load history', e);
        this.inMemoryHistory = [];
      } finally {
        this.isHistoryLoaded = true;
      }
    }
    return [...this.inMemoryHistory];
  }

  async addRecord(record: ScanHistoryRecord): Promise<void> {
    if (!this.isHistoryLoaded) {
      await this.getAll();
    }
    this.inMemoryHistory = [record, ...this.inMemoryHistory];
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.inMemoryHistory));
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to save record', e);
    }
  }

  async deleteRecord(id: string): Promise<void> {
    if (!this.isHistoryLoaded) {
      await this.getAll();
    }
    this.inMemoryHistory = this.inMemoryHistory.filter((item) => item.id !== id);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.inMemoryHistory));
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to delete record', e);
    }
  }

  async clearAll(): Promise<void> {
    this.inMemoryHistory = [];
    this.isHistoryLoaded = true;
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to clear records', e);
    }
  }
}
