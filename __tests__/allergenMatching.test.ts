import { describe, expect, test } from 'bun:test';
import { analyzeAllergens } from '../src/hooks/useAllergenMatch';
import { extractIngredientText } from '../src/services/ingredientText';

describe('Allergen Matching Engine (analyzeAllergens)', () => {
  test('returns SAFE and empty matches when input text is empty', () => {
    const result = analyzeAllergens('', ['peanut']);
    expect(result.overallRisk).toBe('SAFE');
    expect(result.matchedAllergens.length).toBe(0);
    expect(result.executionTimeMs).toBe(0);
  });

  test('returns SAFE when user has no configured allergens', () => {
    const result = analyzeAllergens('Ingredients: peanuts, wheat flour, milk', []);
    expect(result.overallRisk).toBe('SAFE');
    expect(result.matchedAllergens.length).toBe(0);
  });

  test('detects direct allergen match (Peanuts) as DANGER', () => {
    const result = analyzeAllergens('Ingredients: Sugar, Peanuts, Vegetable Oil, Salt', ['peanut']);
    expect(result.overallRisk).toBe('DANGER');
    expect(result.matchedAllergens.length).toBe(1);
    expect(result.matchedAllergens[0].allergenId).toBe('peanut');
    expect(result.matchedAllergens[0].severity).toBe('HIGH');
    expect(result.matchedAllergens[0].isDerivative).toBe(false);
  });

  test('detects milk derivative (Casein) as DANGER', () => {
    const result = analyzeAllergens('Ingredients: Water, Sodium Caseinate, Sugar', ['dairy']);
    expect(result.overallRisk).toBe('DANGER');
    expect(result.matchedAllergens.length).toBe(1);
    expect(result.matchedAllergens[0].allergenId).toBe('dairy');
    expect(result.matchedAllergens[0].isDerivative).toBe(true);
  });

  test('detects egg derivative (Albumin) as DANGER', () => {
    const result = analyzeAllergens('Ingredients: Wheat flour, egg albumin, sugar, baking powder', ['egg']);
    expect(result.overallRisk).toBe('DANGER');
    const eggMatch = result.matchedAllergens.find((m) => m.allergenId === 'egg');
    expect(eggMatch).toBeDefined();
    expect(eggMatch?.severity).toBe('HIGH');
  });

  test('detects gluten/wheat derivative (Seitan / Semolina) as DANGER', () => {
    const result = analyzeAllergens('Ingredients: Durum wheat semolina, water', ['gluten']);
    expect(result.overallRisk).toBe('DANGER');
    expect(result.matchedAllergens.some((m) => m.allergenId === 'gluten')).toBe(true);
  });

  test('classifies precautionary statements ("may contain traces of") as WARNING', () => {
    const text = 'Wheat flour, sugar, salt. May contain traces of peanuts and tree nuts.';
    const result = analyzeAllergens(text, ['peanut']);
    expect(result.overallRisk).toBe('WARNING');
    expect(result.matchedAllergens[0].isPrecautionary).toBe(true);
    expect(result.matchedAllergens[0].severity).toBe('MODERATE');
  });

  test('returns DANGER if direct allergen is present in ingredients even with precautionary text', () => {
    const text = 'Ingredients: Milk, sugar. May contain traces of soy.';
    const result = analyzeAllergens(text, ['dairy', 'soy']);
    expect(result.overallRisk).toBe('DANGER');
    const dairy = result.matchedAllergens.find((m) => m.allergenId === 'dairy');
    expect(dairy?.severity).toBe('HIGH');
  });

  test('detects custom allergens correctly', () => {
    const customAllergens = [
      {
        id: 'custom-strawberry',
        name: 'Strawberry',
        derivatives: ['strawberry', 'strawberries', 'fragaria'],
      },
    ];
    const result = analyzeAllergens('Ingredients: Apple juice, strawberry puree, sugar', [], customAllergens);
    expect(result.overallRisk).toBe('DANGER');
    expect(result.matchedAllergens[0].allergenName).toBe('Strawberry');
  });

  test('handles case insensitivity and special punctuation', () => {
    const text = 'INGREDIENTS: [PEANUT-BUTTER], (SOY-LECITHIN); SALT.';
    const result = analyzeAllergens(text, ['peanut', 'soy']);
    expect(result.overallRisk).toBe('DANGER');
    expect(result.matchedAllergens.length).toBeGreaterThanOrEqual(1);
  });

  test('separates safe ingredients accurately', () => {
    const text = 'Ingredients: Peanuts, Sugar, Salt, Cocoa Butter';
    const result = analyzeAllergens(text, ['peanut']);
    expect(result.safeIngredients).toContain('Sugar');
    expect(result.safeIngredients).toContain('Salt');
    expect(result.safeIngredients).toContain('Cocoa Butter');
    expect(result.safeIngredients).not.toContain('Peanuts');
  });

  test('measures execution time under 100ms (NFR-01 compliance)', () => {
    const longText = 'Ingredients: Enriched flour (wheat flour, niacin, reduced iron), sugar, vegetable oil, whey, soy lecithin, natural flavors, salt. May contain peanuts.';
    const result = analyzeAllergens(longText, ['gluten', 'dairy', 'soy', 'peanut']);
    expect(result.executionTimeMs).toBeLessThan(100);
  });
});

describe('OCR Text Extraction & Sanitization (extractIngredientText)', () => {
  test('extracts ingredients panel when English heading is present', () => {
    const ocrText = `
Brand XYZ Snack
Ingredients: Wheat flour, sugar, palm oil, salt.
Nutrition Facts: Serving size 30g
Calories: 150
    `;
    const result = extractIngredientText(ocrText);
    expect(result.hasHeading).toBe(true);
    expect(result.text).toContain('Wheat flour, sugar, palm oil, salt.');
    expect(result.text).not.toContain('Nutrition Facts');
    expect(result.text).not.toContain('Calories: 150');
  });

  test('extracts ingredients panel when Indonesian heading is present', () => {
    const ocrText = `
Kripik Gurih Enak
Komposisi: Singkong, minyak kelapa sawit, garam, perisa ayam.
Informasi Nilai Gizi: Takaran saji 20g
    `;
    const result = extractIngredientText(ocrText);
    expect(result.hasHeading).toBe(true);
    expect(result.text).toContain('Singkong, minyak kelapa sawit, garam, perisa ayam.');
    expect(result.text).not.toContain('Informasi Nilai Gizi');
  });

  test('retains allergen warning statement printed after nutrition facts', () => {
    const ocrText = `
Snack Bar
Ingredients: Oats, honey, raisins.
Nutrition Facts: Serving 40g
May contain traces of peanuts.
    `;
    const result = extractIngredientText(ocrText);
    expect(result.hasHeading).toBe(true);
    expect(result.text).toContain('Oats, honey, raisins.');
    expect(result.text).toContain('May contain traces of peanuts.');
  });

  test('falls back gracefully when no heading is detected', () => {
    const ocrText = 'Oat flakes, chocolate chips, dried coconut';
    const result = extractIngredientText(ocrText);
    expect(result.hasHeading).toBe(false);
    expect(result.text).toBe('Oat flakes, chocolate chips, dried coconut');
  });
});
