import AsyncStorage from '@react-native-async-storage/async-storage';
import { IHistoryRepository } from './types';
import { ScanHistoryRecord } from '../types/history';

// Repository riwayat scan berbasis AsyncStorage per akun dengan cache di memori.
export class AsyncStorageHistoryRepository implements IHistoryRepository {
  private inMemoryCache: Record<string, ScanHistoryRecord[]> = {};
  private loadedKeys = new Set<string>();

  private getStorageKey(userId?: string): string {
    return userId ? `@safora_scan_history_${userId}` : '@safora_scan_history_guest';
  }

  getCached(userId?: string): ScanHistoryRecord[] {
    const key = this.getStorageKey(userId);
    return [...(this.inMemoryCache[key] || [])];
  }

  // Ambil seluruh riwayat scan akun terkait dari cache memori atau AsyncStorage.
  async getAll(userId?: string): Promise<ScanHistoryRecord[]> {
    const key = this.getStorageKey(userId);
    if (!this.loadedKeys.has(key)) {
      try {
        const stored = await AsyncStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const clean = parsed.filter((item) => !item.id?.startsWith('hist-dummy-'));
            this.inMemoryCache[key] = clean;
            if (clean.length !== parsed.length) {
              await AsyncStorage.setItem(key, JSON.stringify(clean));
            }
          } else {
            this.inMemoryCache[key] = [];
          }
        } else {
          this.inMemoryCache[key] = [];
        }
      } catch (e) {
        console.warn('[AsyncStorageHistoryRepository] Failed to load history', e);
        this.inMemoryCache[key] = [];
      } finally {
        this.loadedKeys.add(key);
      }
    }
    return [...(this.inMemoryCache[key] || [])];
  }

  // Simpan catatan scan baru di posisi teratas lalu tulis ke AsyncStorage.
  async addRecord(record: ScanHistoryRecord): Promise<void> {
    const key = this.getStorageKey(record.userId);
    const existing = this.loadedKeys.has(key)
      ? this.inMemoryCache[key] || []
      : await this.getAll(record.userId);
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
    const existing = this.loadedKeys.has(key)
      ? this.inMemoryCache[key] || []
      : await this.getAll(userId);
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
    this.loadedKeys.add(key);
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn('[AsyncStorageHistoryRepository] Failed to clear records', e);
    }
  }
}
