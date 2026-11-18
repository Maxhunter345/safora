import { ScanHistoryRecord } from '../types/history';
import { SubProfile } from '../types/profile';

/**
 * Contract for Scan History data access.
 * Follows the Repository Pattern (Week 02: Architecture & Design Patterns).
 * Decouples the UI / Application layer from the underlying storage mechanism (AsyncStorage, SQLite, Firestore).
 */
export interface IHistoryRepository {
  /** Get in-memory cached scan history for instant synchronous render */
  getCached(userId?: string): ScanHistoryRecord[];

  /** Fetch all scan records from persistence */
  getAll(userId?: string): Promise<ScanHistoryRecord[]>;

  /** Add a new scan record to persistence */
  addRecord(record: ScanHistoryRecord): Promise<void>;

  /** Delete a specific scan record by id */
  deleteRecord(id: string, userId?: string): Promise<void>;

  /** Clear all history records */
  clearAll(userId?: string): Promise<void>;
}

/**
 * Contract for User & Sub-profile data access.
 */
export interface IProfileRepository {
  getProfiles(userId?: string): Promise<SubProfile[]>;
  saveProfiles(subProfiles: SubProfile[], userId?: string): Promise<void>;
}
