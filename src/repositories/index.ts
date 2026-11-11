import { IHistoryRepository } from './types';
import { AsyncStorageHistoryRepository } from './AsyncStorageHistoryRepository';

export * from './types';
export * from './AsyncStorageHistoryRepository';

// Default singleton repository instance
export const historyRepository: IHistoryRepository = new AsyncStorageHistoryRepository();
