import { ScanHistoryRecord } from '../types/history';
import { AllergenAnalysisResult } from '../types/allergen';

// Initial pre-seeded historical scans for demonstration
const INITIAL_HISTORY: ScanHistoryRecord[] = [
  {
    id: 'hist-1',
    profileId: 'sub-child',
    profileName: 'Leo (Son)',
    productName: 'Peanut Butter Cookies',
    timestamp: Date.now() - 1000 * 60 * 30, // 30 mins ago
    result: {
      overallRisk: 'DANGER',
      rawText: 'INGREDIENTS: Enriched wheat flour, sugar, roasted peanuts, vegetable oil, eggs, whey (milk), salt.',
      matchedAllergens: [
        {
          allergenId: 'peanut',
          allergenName: 'Peanuts',
          matchedWord: 'peanuts',
          isDerivative: false,
          isPrecautionary: false,
          severity: 'HIGH',
        },
        {
          allergenId: 'dairy',
          allergenName: 'Milk & Dairy',
          matchedWord: 'whey',
          isDerivative: true,
          isPrecautionary: false,
          severity: 'HIGH',
        },
      ],
      safeIngredients: ['Enriched wheat flour', 'sugar', 'vegetable oil', 'salt'],
      highlightedTokens: [],
      executionTimeMs: 32,
      timestamp: Date.now() - 1000 * 60 * 30,
      sourceType: 'CAMERA_OCR',
    },
  },
  {
    id: 'hist-2',
    profileId: 'sub-self',
    profileName: 'Self',
    productName: 'Organic Tortilla Corn Chips',
    timestamp: Date.now() - 1000 * 60 * 60 * 4, // 4 hours ago
    result: {
      overallRisk: 'SAFE',
      rawText: 'INGREDIENTS: Organic stone ground yellow corn, organic sunflower oil, sea salt.',
      matchedAllergens: [],
      safeIngredients: ['yellow corn', 'sunflower oil', 'sea salt'],
      highlightedTokens: [],
      executionTimeMs: 18,
      timestamp: Date.now() - 1000 * 60 * 60 * 4,
      sourceType: 'CAMERA_OCR',
    },
  },
  {
    id: 'hist-3',
    profileId: 'sub-child',
    profileName: 'Leo (Son)',
    productName: 'Granola Breakfast Bites',
    timestamp: Date.now() - 1000 * 60 * 60 * 24, // 1 day ago
    result: {
      overallRisk: 'WARNING',
      rawText: 'INGREDIENTS: Rolled oats, maple syrup, coconut oil. May contain traces of peanuts and tree nuts.',
      matchedAllergens: [
        {
          allergenId: 'peanut',
          allergenName: 'Peanuts',
          matchedWord: 'peanuts',
          isDerivative: false,
          isPrecautionary: true,
          severity: 'MODERATE',
        },
      ],
      safeIngredients: ['Rolled oats', 'maple syrup', 'coconut oil'],
      highlightedTokens: [],
      executionTimeMs: 24,
      timestamp: Date.now() - 1000 * 60 * 60 * 24,
      sourceType: 'MANUAL_INPUT',
    },
  },
];

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@safora_scan_history';
let inMemoryHistory: ScanHistoryRecord[] = [...INITIAL_HISTORY];
let isHistoryLoaded = false;

export const historyService = {
  getCached(): ScanHistoryRecord[] {
    return [...inMemoryHistory];
  },

  async getAll(): Promise<ScanHistoryRecord[]> {
    if (!isHistoryLoaded) {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            inMemoryHistory = parsed;
          }
        }
      } catch (e) {
        console.warn('Failed to load history from local storage', e);
      } finally {
        isHistoryLoaded = true;
      }
    }
    return [...inMemoryHistory];
  },

  async addRecord(record: ScanHistoryRecord): Promise<void> {
    inMemoryHistory = [record, ...inMemoryHistory];
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryHistory));
    } catch (e) {
      console.warn('Failed to save history to local storage', e);
    }
  },

  async deleteRecord(id: string): Promise<void> {
    inMemoryHistory = inMemoryHistory.filter((item) => item.id !== id);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryHistory));
    } catch (e) {
      console.warn('Failed to delete history from local storage', e);
    }
  },

  async clearAll(): Promise<void> {
    inMemoryHistory = [];
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear history from local storage', e);
    }
  },
};
