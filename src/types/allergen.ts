  /**
 * ============================================================================
 * FOOD ALLERGEN DETECTOR TYPES
 * ============================================================================
 */

export type RiskLevel = 'SAFE' | 'WARNING' | 'DANGER';

export type AllergenSeverity = 'HIGH' | 'MODERATE' | 'LOW';

export interface AllergenDefinition {
  id: string;
  name: string;
  icon: string;
  category: string;
  derivatives: string[];
  description?: string;
}

export interface MatchedAllergen {
  allergenId: string;
  allergenName: string;
  matchedWord: string;
  isDerivative: boolean;
  isPrecautionary: boolean; // e.g. "may contain", "processed in facility"
  severity: AllergenSeverity;
  matchedProfiles?: string[]; // Names of the active profiles affected, e.g. ['Saya', 'Anak']
}

export interface HighlightToken {
  text: string;
  isDangerous: boolean;
  isWarning: boolean;
  matchedAllergenName?: string;
  matchedProfiles?: string[]; // Names of profiles affected
}

export interface AllergenAnalysisResult {
  overallRisk: RiskLevel;
  rawText: string;
  ingredientsText?: string;
  precautionaryText?: string;
  matchedAllergens: MatchedAllergen[];
  safeIngredients: string[];
  highlightedTokens: HighlightToken[];
  unconfiguredAllergens?: boolean;
  executionTimeMs: number;
  timestamp: number;
  sourceType: 'CAMERA_OCR' | 'MANUAL_INPUT' | 'BARCODE_API';
}
