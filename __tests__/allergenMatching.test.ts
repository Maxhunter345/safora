import { describe, expect, test } from 'bun:test';
import { analyzeAllergens } from '../src/hooks/useAllergenMatch';
import { extractIngredientText, sanitizeOcrNoise, splitIngredientSections } from '../src/services/ingredientText';
import { calculateResizedDimensions, calculateReticleCropRect } from '../src/services/reticleCrop';
import { correctOcrText } from '../src/services/symSpellCorrector';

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

  test('detects Indonesian preset derivatives across standard allergens', () => {
    const text = 'Komposisi: Tepung terigu, susu bubuk, telur, kecap manis, terasi udang, minyak wijen, natrium metabisulfit.';
    const result = analyzeAllergens(text, ['gluten', 'dairy', 'egg', 'soy', 'shellfish', 'sesame', 'sulfite']);
    expect(result.overallRisk).toBe('DANGER');
    const ids = result.matchedAllergens.map((m) => m.allergenId);
    expect(ids).toContain('gluten');
    expect(ids).toContain('dairy');
    expect(ids).toContain('egg');
    expect(ids).toContain('soy');
    expect(ids).toContain('shellfish');
    expect(ids).toContain('sesame');
    expect(ids).toContain('sulfite');
  });

  test('prioritizes multi-word phrases so kacang kedelai and kacang mete do not trigger peanut', () => {
    const text = 'Komposisi: Kacang kedelai, kacang mete, gula, garam.';
    const result = analyzeAllergens(text, ['peanut', 'treenut', 'soy']);
    const ids = result.matchedAllergens.map((m) => m.allergenId);
    expect(ids).toContain('soy');
    expect(ids).toContain('treenut');
    expect(ids).not.toContain('peanut');
  });

  test('detects manual input precautionary statements in English and Indonesian including multi-word allergens', () => {
    const enManual = 'Sugar, corn starch, salt. May contain traces of tree nuts and peanuts.';
    const enResult = analyzeAllergens(enManual, ['treenut', 'peanut']);
    expect(enResult.overallRisk).toBe('WARNING');
    expect(enResult.matchedAllergens.map((m) => m.allergenId)).toContain('treenut');
    expect(enResult.matchedAllergens.map((m) => m.allergenId)).toContain('peanut');
    expect(enResult.matchedAllergens.every((m) => m.isPrecautionary)).toBe(true);

    const idManual = 'Komposisi: Gula, garam, air. Mungkin mengandung kacang tanah dan susu.';
    const idResult = analyzeAllergens(idManual, ['peanut', 'dairy']);
    expect(idResult.overallRisk).toBe('WARNING');
    expect(idResult.matchedAllergens.map((m) => m.allergenId)).toContain('peanut');
    expect(idResult.matchedAllergens.map((m) => m.allergenId)).toContain('dairy');
    expect(idResult.matchedAllergens.every((m) => m.isPrecautionary)).toBe(true);

    const standaloneId = 'Mungkin mengandung kacang';
    const standaloneResult = analyzeAllergens(standaloneId, ['peanut']);
    expect(standaloneResult.overallRisk).toBe('WARNING');
    expect(standaloneResult.matchedAllergens[0].allergenId).toBe('peanut');
  });

  test('matches OCR optical confusions and typos after SymSpell correction without false-matching safe words', () => {
    const ocrGlare =
      'K0MP0SISI: rnilk, pean0t, glutan, vvheat, shelflsh, kacag tanah, tepungterigu, sweet, garam, gula, salt, kandang.';
    const extraction = extractIngredientText(ocrGlare);
    expect(extraction.hasHeading).toBe(true);

    const corrected = correctOcrText(extraction.ingredientsText);
    expect(corrected).toContain('milk');
    expect(corrected).toContain('peanut');
    expect(corrected).toContain('gluten');
    expect(corrected).toContain('wheat');
    expect(corrected).toContain('shellfish');
    expect(corrected).toContain('kacang tanah');
    expect(corrected).toContain('tepung terigu');
    expect(corrected).toContain('sweet');
    expect(corrected).toContain('kandang');

    const result = analyzeAllergens(corrected, ['dairy', 'peanut', 'gluten', 'shellfish']);
    expect(result.overallRisk).toBe('DANGER');
    const ids = result.matchedAllergens.map((m) => m.allergenId);
    expect(ids).toContain('dairy');
    expect(ids).toContain('peanut');
    expect(ids).toContain('gluten');
    expect(ids).toContain('shellfish');
    expect(result.safeIngredients).toContain('sweet');
    expect(result.safeIngredients).toContain('garam');
    expect(result.safeIngredients).toContain('gula');
    expect(result.safeIngredients).toContain('salt');
    expect(result.safeIngredients).toContain('kandang');
  });

  test('SymSpell preserves safe/unknown words, splits glued compounds, and supports custom allergen words', () => {
    const corrected = correctOcrText(
      'Tepung terlgu, 5usu bubuk, mi|k, kedelal, susububuk, kacangtanah, maltodekstrin, xylohexaose, kafe1n, espreso.',
      ['kafein', 'espresso']
    );
    expect(corrected).toContain('terigu');
    expect(corrected).toContain('susu bubuk');
    expect(corrected).toContain('milk');
    expect(corrected).toContain('kedelai');
    expect(corrected).toContain('kacang tanah');
    expect(corrected).toContain('maltodekstrin');
    expect(corrected).toContain('xylohexaose');
    expect(corrected).toContain('kafein');
    expect(corrected).toContain('espresso');
  });

  test('filters packaging metadata and numeric measurements from safeIngredients', () => {
    const text = 'Komposisi: Air, gula, 15%, 50g, BPOM RI MD 12345678, Netto 100g, garam.';
    const result = analyzeAllergens(text, ['peanut']);
    expect(result.overallRisk).toBe('SAFE');
    expect(result.safeIngredients).toContain('Air');
    expect(result.safeIngredients).toContain('gula');
    expect(result.safeIngredients).toContain('garam');
    expect(result.safeIngredients).not.toContain('15%');
    expect(result.safeIngredients).not.toContain('50g');
    expect(result.safeIngredients.some((item) => /bpom|netto/i.test(item))).toBe(false);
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
    expect(result.ingredientsText).toBe('Oat flakes, chocolate chips, dried coconut');
    expect(result.precautionaryText).toBe('');
  });

  test('separates main ingredients from multi-line precautionary warnings after nutrition facts', () => {
    const ocrText = `
Biskuit Susu
Komposisi: Tepung terigu, gula, milk powder, garam.
Informasi Nilai Gizi: Takaran saji 30g
Dapat mengandung jejak peanuts
dan soy.
Diproduksi oleh PT Contoh
    `;
    const extraction = extractIngredientText(ocrText);
    expect(extraction.hasHeading).toBe(true);
    expect(extraction.ingredientsText).toBe('Tepung terigu, gula, milk powder, garam.');
    expect(extraction.precautionaryText).toBe('Dapat mengandung jejak peanuts dan soy.');

    const analysis = analyzeAllergens(
      extraction.text,
      ['dairy', 'peanut', 'soy'],
      [],
      undefined,
      {
        ingredientsText: extraction.ingredientsText,
        precautionaryText: extraction.precautionaryText,
      }
    );
    expect(analysis.overallRisk).toBe('DANGER');

    const dairyMatch = analysis.matchedAllergens.find((m) => m.allergenId === 'dairy');
    const peanutMatch = analysis.matchedAllergens.find((m) => m.allergenId === 'peanut');
    const soyMatch = analysis.matchedAllergens.find((m) => m.allergenId === 'soy');

    expect(dairyMatch?.severity).toBe('HIGH');
    expect(dairyMatch?.isPrecautionary).toBe(false);
    expect(peanutMatch?.severity).toBe('MODERATE');
    expect(peanutMatch?.isPrecautionary).toBe(true);
    expect(soyMatch?.severity).toBe('MODERATE');
    expect(soyMatch?.isPrecautionary).toBe(true);
    expect(analysis.safeIngredients.some((item) => /dapat mengandung/i.test(item))).toBe(false);
  });

  test('keeps direct allergen from OCR as DANGER even when precautionary text is present without heading literal', () => {
    const ocrText = `
Ingredients: Milk, sugar, salt.
May contain traces of soy.
    `;
    const extraction = extractIngredientText(ocrText);
    expect(extraction.ingredientsText).toBe('Milk, sugar, salt.');
    expect(extraction.precautionaryText).toBe('May contain traces of soy.');

    const analysis = analyzeAllergens(extraction.text, ['dairy', 'soy']);
    expect(analysis.overallRisk).toBe('DANGER');

    const dairy = analysis.matchedAllergens.find((m) => m.allergenId === 'dairy');
    const soy = analysis.matchedAllergens.find((m) => m.allergenId === 'soy');
    expect(dairy?.severity).toBe('HIGH');
    expect(dairy?.isPrecautionary).toBe(false);
    expect(soy?.severity).toBe('MODERATE');
    expect(soy?.isPrecautionary).toBe(true);
  });

  test('detects inline ingredient heading and joins hyphenated line wraps', () => {
    const ocrText = `
Kripik Renyah Komposisi: Singkong, minyak kela-
pa sawit, garam.
BPOM RI MD 123456
    `;
    const extraction = extractIngredientText(ocrText);
    expect(extraction.hasHeading).toBe(true);
    expect(extraction.ingredientsText).toBe('Singkong, minyak kelapa sawit, garam.');
    expect(extraction.text).not.toContain('BPOM');
  });

  test('splits Indonesian direct and precautionary statements accurately', () => {
    const split = splitIngredientSections(
      'Tepung terigu (mengandung gluten), gula, garam. Diproduksi menggunakan peralatan yang juga memproses kacang.'
    );
    expect(split.ingredientsText).toBe('Tepung terigu (mengandung gluten), gula, garam.');
    expect(split.precautionaryText).toBe(
      'Diproduksi menggunakan peralatan yang juga memproses kacang.'
    );
  });

  test('sanitizes OCR glare symbols, registration codes, and barcodes while keeping Vitamin C', () => {
    const dirty = '• Gula,, air | BPOM RI MD 234567890 ~ 8991234567890 c Vitamin C..';
    const clean = sanitizeOcrNoise(dirty);
    expect(clean).toContain('Gula');
    expect(clean).toContain('Vitamin C');
    expect(clean).not.toContain('BPOM');
    expect(clean).not.toContain('8991234567890');
    expect(clean).not.toContain('•');
  });

  test('handles combined bilingual heading and cuts metadata when heading is missing', () => {
    const bilingual = 'Komposisi / Ingredients: Air, gula, garam.\nNetto: 250ml';
    const result = extractIngredientText(bilingual);
    expect(result.hasHeading).toBe(true);
    expect(result.ingredientsText).toBe('Air, gula, garam.');

    const noHeading = 'Singkong, minyak kelapa sawit, garam\nInformasi Nilai Gizi: 150 kkal\nDapat mengandung kacang.';
    const fallback = extractIngredientText(noHeading);
    expect(fallback.hasHeading).toBe(false);
    expect(fallback.ingredientsText).toBe('Singkong, minyak kelapa sawit, garam');
    expect(fallback.precautionaryText).toBe('Dapat mengandung kacang.');
  });
});

describe('Reticle Photo Crop Mapping (calculateReticleCropRect)', () => {
  test('maps centered reticle on a 3:4 photo displayed in a taller 9:20 phone preview', () => {
    const crop = calculateReticleCropRect({
      photoSize: { width: 3000, height: 4000 },
      previewSize: { width: 360, height: 800 },
      reticleRect: { x: 30, y: 260, width: 300, height: 200 },
      paddingRatio: 0,
    });
    // scale = 4000 / 800 = 5; visible width = 360 * 5 = 1800; horizontal offset = (3000 - 1800) / 2 = 600
    expect(crop).toEqual({
      originX: 750,
      originY: 1300,
      width: 1500,
      height: 1000,
    });
  });

  test('clamps padded reticle coordinates within photo boundaries', () => {
    const crop = calculateReticleCropRect({
      photoSize: { width: 1000, height: 1000 },
      previewSize: { width: 500, height: 500 },
      reticleRect: { x: 0, y: 0, width: 500, height: 500 },
      paddingRatio: 0.1,
    });
    expect(crop).toEqual({
      originX: 0,
      originY: 0,
      width: 1000,
      height: 1000,
    });
  });

  test('maps centered reticle on a landscape photo in landscape preview', () => {
    const crop = calculateReticleCropRect({
      photoSize: { width: 4000, height: 3000 },
      previewSize: { width: 800, height: 360 },
      reticleRect: { x: 100, y: 60, width: 500, height: 240 },
      paddingRatio: 0,
    });
    // scale = 4000 / 800 = 5; visible height = 360 * 5 = 1800; vertical offset = (3000 - 1800) / 2 = 600
    expect(crop).toEqual({
      originX: 500,
      originY: 900,
      width: 2500,
      height: 1200,
    });
  });

  test('normalizes raw sensor dimensions when photo orientation differs from preview', () => {
    const crop = calculateReticleCropRect({
      photoSize: { width: 4000, height: 3000 },
      previewSize: { width: 360, height: 800 },
      reticleRect: { x: 30, y: 260, width: 300, height: 200 },
      paddingRatio: 0,
    });
    expect(crop).toEqual({
      originX: 750,
      originY: 1300,
      width: 1500,
      height: 1000,
    });
  });

  test('returns null when dimensions are invalid', () => {
    expect(
      calculateReticleCropRect({
        photoSize: { width: 0, height: 1000 },
        previewSize: { width: 360, height: 800 },
        reticleRect: { x: 10, y: 10, width: 200, height: 100 },
      })
    ).toBeNull();
  });

  test('downscales oversized OCR crops while leaving smaller crops unchanged', () => {
    expect(calculateResizedDimensions(1200, 900, 1440)).toBeNull();
    expect(calculateResizedDimensions(2400, 1600, 1440)).toEqual({ width: 1440 });
    expect(calculateResizedDimensions(1500, 2200, 1440)).toEqual({ height: 1440 });
    expect(calculateResizedDimensions(0, 1000, 1440)).toBeNull();
  });
});
