import { ScanHistoryRecord } from '../types/history';
import { SubProfile } from '../types/profile';

/**
 * Contract for Scan History data access.
 * Follows the Repository Pattern (Week 02: Architecture & Design Patterns).
 * Decouples the UI / Application layer from the underlying storage mechanism (AsyncStorage, SQLite, Firestore).
 */
export interface IHistoryRepository {
  /** Get in-memory cached scan history for instant synchronous render */
  getCached(): ScanHistoryRecord[];

  /** Fetch all scan records from persistence */
  getAll(): Promise<ScanHistoryRecord[]>;

  /** Add a new scan record to persistence */
  addRecord(record: ScanHistoryRecord): Promise<void>;

  /** Delete a specific scan record by id */
  deleteRecord(id: string): Promise<void>;

  /** Clear all history records */
  clearAll(): Promise<void>;
}

/**
 * Contract for User & Sub-profile data access.
 */
export interface IProfileRepository {
  getProfiles(userId?: string): Promise<SubProfile[]>;
  saveProfiles(subProfiles: SubProfile[], userId?: string): Promise<void>;
}
