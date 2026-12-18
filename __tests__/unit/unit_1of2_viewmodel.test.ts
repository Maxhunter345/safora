import { describe, expect, mock, test } from 'bun:test';
import type { QueueStorageLike } from '../../src/services/profileSyncQueue';
import type { SubProfile } from '../../src/types/profile';

mock.module('@react-native-community/netinfo', () => ({
  default: {
    fetch: async () => ({ isConnected: true, isInternetReachable: true }),
    addEventListener: () => () => {},
  },
}));

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => null,
    setItem: async () => {},
    removeItem: async () => {},
  },
}));

const { analyzeAllergens, analyzeAllergensForProfiles } = await import(
  '../../src/hooks/useAllergenMatch'
);
const { extractIngredientText } = await import('../../src/services/ingredientText');
const { correctOcrText } = await import('../../src/services/symSpellCorrector');
const { getAllergenById } = await import('../../src/constants/allergens');
const { getStaticTranslation } = await import('../../src/services/translationService');
const { enqueueSyncOperation, loadSyncQueue } = await import(
  '../../src/services/profileSyncQueue'
);

const PROFILE_ALMER: SubProfile = {
  id: 'sub-self',
  name: 'Almer',
  avatar: 'user',
  relationship: 'Self',
  allergens: ['peanut', 'dairy'],
  customAllergens: [
    {
      id: 'custom-strawberry',
      name: 'Strawberry',
      derivatives: ['strawberry', 'stroberi'],
      enabled: true,
    },
  ],
  enabled: true,
  createdAt: 1000,
};

const PROFILE_CHILD: SubProfile = {
  id: 'sub-child',
  name: 'Noah',
  avatar: 'user',
  relationship: 'Child',
  allergens: ['dairy', 'gluten'],
  customAllergens: [
    {
      id: 'custom-msg-off',
      name: 'MSG',
      derivatives: ['msg', 'monosodium glutamate'],
      enabled: false,
    },
  ],
  enabled: true,
  createdAt: 2000,
};

const PROFILE_PAUSED: SubProfile = {
  id: 'sub-paused',
  name: 'Sarah',
  avatar: 'user',
  relationship: 'Partner',
  allergens: ['shellfish'],
  customAllergens: [],
  enabled: false,
  createdAt: 3000,
};

function createAsyncDelayedStorage(delayMs = 15): QueueStorageLike {
  const store = new Map<string, string>();
  const delay = () => new Promise<void>((r) => setTimeout(r, delayMs));
  return {
    getItem: async (key) => {
      await delay();
      return store.get(key) ?? null;
    },
    setItem: async (key, value) => {
      await delay();
      store.set(key, value);
    },
    removeItem: async (key) => {
      await delay();
      store.delete(key);
    },
  };
}

describe('Unit Testing (1/2) — ViewModel & Core Business Logic', () => {
  test('UT1-01: analyzeAllergensForProfiles attributes shared allergen (dairy) to BOTH active members', () => {
    const res = analyzeAllergensForProfiles(
      'Ingredients: Wheat flour, whey powder, peanuts, sugar.',
      [PROFILE_ALMER, PROFILE_CHILD, PROFILE_PAUSED]
    );
    expect(res.overallRisk).toBe('DANGER');

    const dairy = res.matchedAllergens.find((m) => m.allergenId === 'dairy');
    const peanut = res.matchedAllergens.find((m) => m.allergenId === 'peanut');
    const gluten = res.matchedAllergens.find((m) => m.allergenId === 'gluten');

    expect(dairy?.matchedProfiles).toEqual(['Almer', 'Noah']);
    expect(peanut?.matchedProfiles).toEqual(['Almer']);
    expect(gluten?.matchedProfiles).toEqual(['Noah']);
  });

  test('UT1-02: ignores disabled sub-profiles (Sarah/shellfish) and disabled custom allergens (MSG)', () => {
    const res = analyzeAllergensForProfiles(
      'Komposisi: Udang segar, monosodium glutamate, garam, air.',
      [PROFILE_ALMER, PROFILE_CHILD, PROFILE_PAUSED]
    );
    expect(res.overallRisk).toBe('SAFE');
    expect(res.matchedAllergens).toHaveLength(0);
  });

  test('UT1-03: detects enabled custom allergen (stroberi) and attributes to owner profile', () => {
    const res = analyzeAllergensForProfiles(
      'Komposisi: Air, sari buah stroberi, gula.',
      [PROFILE_ALMER, PROFILE_CHILD]
    );
    expect(res.overallRisk).toBe('DANGER');
    expect(res.matchedAllergens[0].allergenName).toBe('Strawberry');
    expect(res.matchedAllergens[0].matchedProfiles).toEqual(['Almer']);
  });

  test('UT1-04: returns SAFE with plain rawText highlight when all sub-profiles are disabled', () => {
    const res = analyzeAllergensForProfiles('Ingredients: Peanuts, milk', [PROFILE_PAUSED]);
    expect(res.overallRisk).toBe('SAFE');
    expect(res.matchedAllergens).toHaveLength(0);
    expect(res.highlightedTokens).toEqual([
      { text: 'Ingredients: Peanuts, milk', isDangerous: false, isWarning: false },
    ]);
  });

  test('UT1-05: does not bridge multi-word phrases across commas ("kacang, kedelai" != "kacang kedelai")', () => {
    const res = analyzeAllergens('Komposisi: Kacang, kedelai, gula.', ['peanut', 'soy']);
    const ids = res.matchedAllergens.map((m) => m.allergenId);
    expect(ids).toContain('peanut');
    expect(ids).toContain('soy');
  });

  test('UT1-06: getAllergenById resolves case-insensitively and returns undefined for unknown ID', () => {
    expect(getAllergenById('DAIRY')?.name).toBe('Milk & Dairy');
    expect(getAllergenById('nonexistent')).toBeUndefined();
  });

  test('UT1-07 [P1 BUG PROBE]: concurrent enqueueSyncOperation calls (as in useProfiles.addSubProfile) must preserve BOTH operations', async () => {
    const storage = createAsyncDelayedStorage(15);
    const uid = 'uid-race-test';

    await Promise.all([
      enqueueSyncOperation(
        uid,
        { type: 'UPSERT_SUB_PROFILE', profile: PROFILE_CHILD, updatedAt: 100 },
        storage
      ),
      enqueueSyncOperation(
        uid,
        { type: 'UPDATE_USER_DOC', data: { activeSubProfileId: PROFILE_CHILD.id }, updatedAt: 101 },
        storage
      ),
    ]);

    const queued = await loadSyncQueue(uid, storage);
    expect(queued.map((op) => op.type)).toEqual(['UPSERT_SUB_PROFILE', 'UPDATE_USER_DOC']);
  });

  test('UT1-08 [BUG-01 FIX]: ignores free-from / negation claims while keeping contrast allergens active', () => {
    const gfChips =
      'INGREDIENTS: Organic stone ground yellow corn, organic sunflower oil, sea salt. Certified Gluten-Free. Free of peanuts, tree nuts, dairy, soy, and eggs.';
    const safeRes = analyzeAllergens(gfChips, ['peanut', 'treenut', 'dairy', 'gluten', 'soy', 'egg']);
    expect(safeRes.overallRisk).toBe('SAFE');
    expect(safeRes.matchedAllergens).toHaveLength(0);
    expect(safeRes.safeIngredients).not.toContain('and eggs');

    const idNeg = analyzeAllergens(
      'Komposisi: Tepung beras, gula, bebas gluten. Tidak mengandung susu, kacang, dan telur.',
      ['gluten', 'dairy', 'peanut', 'egg']
    );
    expect(idNeg.overallRisk).toBe('SAFE');
    expect(idNeg.matchedAllergens).toHaveLength(0);

    const contrastRes = analyzeAllergens('Free of peanuts, but contains milk.', ['peanut', 'dairy']);
    expect(contrastRes.overallRisk).toBe('DANGER');
    expect(contrastRes.matchedAllergens.map((m) => m.allergenId)).toEqual(['dairy']);
  });

  test('UT1-09 [BUG-02 FIX]: prevents substring & safe-compound false positives without dropping real allergens', () => {
    const idFish = analyzeAllergens('Komposisi: Tepung terigu, gula, garam. Enak disajikan dingin.', ['fish']);
    expect(idFish.overallRisk).toBe('SAFE');
    expect(idFish.matchedAllergens).toHaveLength(0);

    const enSafe = analyzeAllergens(
      'Ingredients: Cocoa butter, coconut milk, buckwheat flour, maltodextrin',
      ['dairy', 'gluten']
    );
    expect(enSafe.overallRisk).toBe('SAFE');
    expect(enSafe.matchedAllergens).toHaveLength(0);

    const mixedReal = analyzeAllergens(
      'Ingredients: Almond milk, soy milk, peanut butter',
      ['dairy', 'treenut', 'soy', 'peanut']
    );
    const ids = mixedReal.matchedAllergens.map((m) => m.allergenId);
    expect(ids).toContain('treenut');
    expect(ids).toContain('soy');
    expect(ids).toContain('peanut');
    expect(ids).not.toContain('dairy');
  });

  test('UT1-10 [BUG-03 FIX]: flags unconfiguredAllergens=true when scanning with 0 configured allergens', () => {
    const res = analyzeAllergens('Ingredients: Peanuts, wheat flour, milk', []);
    expect(res.unconfiguredAllergens).toBe(true);
    expect(res.matchedAllergens).toHaveLength(0);
  });

  test('UT1-11 [BUG-04 & BUG-09 FIX]: manual input extraction cleans nutrition noise + corrects typos; Indonesian history.title localized', () => {
    const pasted =
      'Komposisi: rnilk, pean0t, gula.\nInformasi Nilai Gizi: Takaran saji 30g\nBPOM RI MD 12345678';
    const extracted = extractIngredientText(pasted);
    const corrected = correctOcrText(extracted.ingredientsText);
    expect(corrected).not.toContain('Informasi Nilai Gizi');
    const res = analyzeAllergens(corrected, ['dairy', 'peanut']);
    expect(res.overallRisk).toBe('DANGER');
    expect(res.matchedAllergens.map((m) => m.allergenId)).toEqual(['dairy', 'peanut']);

    expect(getStaticTranslation('history.title', 'id')).toBe('Riwayat Scan');
    expect(getStaticTranslation('common.offlineMode', 'id')).toBe('Mode Offline');
    expect(getStaticTranslation('result.typePrimary', 'en')).toBe('Primary allergen');
  });
});
