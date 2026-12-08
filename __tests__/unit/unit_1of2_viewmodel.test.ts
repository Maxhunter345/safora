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
const { getAllergenById } = await import('../../src/constants/allergens');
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
});
