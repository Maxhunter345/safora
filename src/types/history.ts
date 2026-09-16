import { AllergenAnalysisResult } from './allergen';

export interface ScanHistoryRecord {
  id: string;
  profileId: string;
  profileName: string;
  productName?: string;
  timestamp: number;
  result: AllergenAnalysisResult;
}
