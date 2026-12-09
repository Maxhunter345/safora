import { useMemo } from 'react';
import {
  AllergenAnalysisResult,
  MatchedAllergen,
  HighlightToken,
  RiskLevel,
  AllergenDefinition,
} from '../types/allergen';
import { STANDARD_ALLERGENS } from '../constants/allergens';
import { splitIngredientSections, IngredientSections } from '../services/ingredientText';
import { CustomAllergen, SubProfile } from '../types/profile';

const SAFE_HEADING_STRIP =
  /^(?:ingredients?|komposisi|daftar\s+bahan|bahan[-\s]*bahan)\s*[:：\-\.]?\s*/i;
const SAFE_WARNING_STRIP =
  /^(?:contains|may\s+(?:also\s+)?contain|allergens?|mengandung|dapat\s+mengandung|mungkin\s+mengandung|informasi\s+alergen)\s*[:：\-\.]?\s*/i;
const SAFE_METADATA_NOISE =
  /^(?:bpom|p-?irt|sni|halal|exp|expired|kedaluwarsa|berat\s+bersih|netto|net\s*wt|isi\s+bersih|informasi\s+nilai\s+gizi|nutrition|takaran\s+saji|serving|kode\s+produksi|batch|mfg|diproduksi|didistribusikan|simpan\s+di)\b/i;
const SAFE_NUMERIC_MEASUREMENT =
  /^[\d.,\s]+(?:%|g|gr|gram|mg|ml|kg|kkal|cal|oz)?$/i;

export type AllergenMatchSections = Partial<IngredientSections>;

// Cocokkan teks komposisi dengan alergen aktif, bangun token highlight, dan tentukan status risiko.
export function analyzeAllergens(
  extractedText: string,
  userAllergenIds: string[],
  customAllergens: CustomAllergen[] = [],
  profiles?: SubProfile[],
  sections?: AllergenMatchSections
): AllergenAnalysisResult {
  const startTime = Date.now();

  const resolvedSections =
    sections && (sections.ingredientsText !== undefined || sections.precautionaryText !== undefined)
      ? {
          ingredientsText: (sections.ingredientsText ?? '').trim(),
          precautionaryText: (sections.precautionaryText ?? '').trim(),
        }
      : splitIngredientSections(extractedText || '');

  const combinedText =
    extractedText?.trim() ||
    [resolvedSections.ingredientsText, resolvedSections.precautionaryText].filter(Boolean).join(' ').trim();

  if (!combinedText || (userAllergenIds.length === 0 && customAllergens.length === 0)) {
    return {
      overallRisk: 'SAFE' as RiskLevel,
      rawText: extractedText || combinedText,
      ingredientsText: resolvedSections.ingredientsText,
      precautionaryText: resolvedSections.precautionaryText,
      matchedAllergens: [],
      safeIngredients: [],
      highlightedTokens: [],
      executionTimeMs: 0,
      timestamp: Date.now(),
      sourceType: 'CAMERA_OCR',
    };
  }

  const activeProfiles = profiles ? profiles.filter((p) => p.enabled !== false) : [];

  const standardDefs = STANDARD_ALLERGENS.filter((def) =>
    userAllergenIds.some((id) => id.toLowerCase() === def.id.toLowerCase())
  );

  const activeCustom = customAllergens.filter((ca) => ca.enabled !== false);
  const customDefs: AllergenDefinition[] = activeCustom.map((ca) => {
    const sanitizedName = ca.name.trim().toLowerCase();
    const existingDerivatives = Array.isArray(ca.derivatives) ? ca.derivatives : [];
    const derivatives = Array.from(
      new Set([
        sanitizedName,
        ...existingDerivatives.map((d) => (typeof d === 'string' ? d.trim().toLowerCase() : '')).filter(Boolean),
      ])
    );
    return {
      id: ca.id,
      name: ca.name,
      icon: ca.icon || '⚠️',
      category: 'Custom',
      derivatives,
      description: ca.description,
    };
  });

  const activeAllergenDefs = [...standardDefs, ...customDefs];
  const matchedAllergens: MatchedAllergen[] = [];
  const highlightedTokens: HighlightToken[] = [];
  const matchedWordsSet = new Set<string>();

  interface PhraseRule {
    def: AllergenDefinition;
    words: string[];
    rawDerivative: string;
  }

  interface SingleRule {
    def: AllergenDefinition;
    word: string;
  }

  const phraseRules: PhraseRule[] = [];
  const singleRules: SingleRule[] = [];

  for (const def of activeAllergenDefs) {
    for (const derivative of def.derivatives) {
      const normalizedWords = derivative
        .toLowerCase()
        .split(/[\s/-]+/)
        .map((w) => w.replace(/[^a-z0-9]/g, ''))
        .filter(Boolean);

      if (normalizedWords.length >= 2) {
        phraseRules.push({ def, words: normalizedWords, rawDerivative: derivative.toLowerCase() });
      } else if (normalizedWords.length === 1) {
        singleRules.push({ def, word: normalizedWords[0] });
      }
    }
  }

  // Urutkan frasa multi-kata dari yang terpanjang agar "kacang kedelai" cocok ke Soy, bukan "kacang".
  phraseRules.sort(
    (a, b) => b.words.length - a.words.length || b.rawDerivative.length - a.rawDerivative.length
  );

  const matchesWord = (cleanToken: string, target: string): boolean =>
    cleanToken === target ||
    cleanToken === `${target}s` ||
    cleanToken === `${target}es` ||
    (target.length >= 4 && (cleanToken.startsWith(target) || cleanToken.endsWith(target)));

  const matchesPhraseWord = (cleanToken: string, target: string): boolean =>
    cleanToken === target || cleanToken === `${target}s` || cleanToken === `${target}es`;

  const resolveMatchingProfiles = (def: AllergenDefinition): string[] | undefined => {
    if (activeProfiles.length === 0) return undefined;
    const names = activeProfiles
      .filter((p) => {
        const hasStandard = p.allergens.some((id) => id.toLowerCase() === def.id.toLowerCase());
        const hasCustom = (p.customAllergens || []).some(
          (ca) =>
            (ca.id === def.id || ca.name.toLowerCase() === def.name.toLowerCase()) &&
            ca.enabled !== false
        );
        return hasStandard || hasCustom;
      })
      .map((p) => p.name);
    return names.length > 0 ? names : undefined;
  };

  // Evaluasi tiap token pada bagian bahan utama atau peringatan untuk deteksi alergen & highlight.
  const evaluateSection = (sectionText: string, isPrecautionarySection: boolean) => {
    if (!sectionText) return;
    const tokens = sectionText.split(/(\s+|[,\(\)\[\]\.:;\/-])/);
    const wordTokens: { tokenIndex: number; clean: string }[] = [];

    for (let i = 0; i < tokens.length; i += 1) {
      const clean = tokens[i].trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      if (clean) {
        wordTokens.push({ tokenIndex: i, clean });
      }
    }

    const tokenToWordIdx = new Map<number, number>();
    for (let w = 0; w < wordTokens.length; w += 1) {
      tokenToWordIdx.set(wordTokens[w].tokenIndex, w);
    }

    for (let i = 0; i < tokens.length; i += 1) {
      const wordIdx = tokenToWordIdx.get(i);
      if (wordIdx === undefined) {
        if (tokens[i]) {
          highlightedTokens.push({ text: tokens[i], isDangerous: false, isWarning: false });
        }
        continue;
      }

      let matchedDef: AllergenDefinition | null = null;
      let spanEndTokenIndex = i;
      let matchedKey = '';

      for (const rule of phraseRules) {
        if (wordIdx + rule.words.length > wordTokens.length) continue;

        let allMatch = true;
        for (let k = 0; k < rule.words.length; k += 1) {
          if (!matchesPhraseWord(wordTokens[wordIdx + k].clean, rule.words[k])) {
            allMatch = false;
            break;
          }
          // Do not bridge across sentence/list punctuation like commas or periods.
          if (k > 0) {
            const between = tokens
              .slice(wordTokens[wordIdx + k - 1].tokenIndex + 1, wordTokens[wordIdx + k].tokenIndex)
              .join('');
            if (/[,;:\.\(\)\[\]]/.test(between)) {
              allMatch = false;
              break;
            }
          }
        }

        if (allMatch) {
          matchedDef = rule.def;
          spanEndTokenIndex = wordTokens[wordIdx + rule.words.length - 1].tokenIndex;
          matchedKey = rule.words.join(' ');
          break;
        }
      }

      if (!matchedDef) {
        const cleanToken = wordTokens[wordIdx].clean;
        for (const rule of singleRules) {
          if (matchesWord(cleanToken, rule.word)) {
            matchedDef = rule.def;
            matchedKey = cleanToken;
            break;
          }
        }
      }

      if (!matchedDef) {
        highlightedTokens.push({ text: tokens[i], isDangerous: false, isWarning: false });
        continue;
      }

      const matchedSpanText = tokens.slice(i, spanEndTokenIndex + 1).join('');
      const trimmedSpan = matchedSpanText.trim();
      const lowerSpan = trimmedSpan.toLowerCase();
      const isDerivative =
        lowerSpan !== matchedDef.name.toLowerCase() && lowerSpan !== matchedDef.id.toLowerCase();
      const isDangerousMatch = !isPrecautionarySection;
      const isWarningMatch = isPrecautionarySection;
      const matchingProfileNames = resolveMatchingProfiles(matchedDef);

      const dedupeKey = `${matchedDef.id}:${matchedKey}`;
      if (!matchedWordsSet.has(dedupeKey)) {
        matchedWordsSet.add(dedupeKey);
        matchedAllergens.push({
          allergenId: matchedDef.id,
          allergenName: matchedDef.name,
          matchedWord: trimmedSpan,
          isDerivative,
          isPrecautionary: isWarningMatch,
          severity: isDangerousMatch ? 'HIGH' : 'MODERATE',
          matchedProfiles: matchingProfileNames,
        });
      }

      highlightedTokens.push({
        text: matchedSpanText,
        isDangerous: isDangerousMatch,
        isWarning: isWarningMatch,
        matchedAllergenName: matchedDef.name,
        matchedProfiles: matchingProfileNames,
      });

      i = spanEndTokenIndex;
    }
  };

  // Evaluasi bahan utama lebih dulu agar alergen langsung tetap berstatus HIGH (DANGER).
  evaluateSection(resolvedSections.ingredientsText, false);
  if (resolvedSections.ingredientsText && resolvedSections.precautionaryText) {
    highlightedTokens.push({ text: '\n', isDangerous: false, isWarning: false });
  }
  evaluateSection(resolvedSections.precautionaryText, true);

  let overallRisk: RiskLevel = 'SAFE';
  if (matchedAllergens.some((m) => !m.isPrecautionary && m.severity === 'HIGH')) {
    overallRisk = 'DANGER';
  } else if (matchedAllergens.some((m) => m.isPrecautionary || m.severity === 'MODERATE')) {
    overallRisk = 'WARNING';
  }

  const safeIngredients = resolvedSections.ingredientsText
    .split(/[,;\n]/)
    .map((item) =>
      item
        .replace(SAFE_HEADING_STRIP, '')
        .replace(SAFE_WARNING_STRIP, '')
        .replace(/^[•\-\*~|:\.\s\(\[\{]+|[•\-\*~|:\.\s\)\]\}]+$/g, '')
        .trim()
    )
    .filter((item) => {
      if (item.length <= 2) return false;
      if (SAFE_NUMERIC_MEASUREMENT.test(item)) return false;
      const lower = item.toLowerCase();
      if (SAFE_METADATA_NOISE.test(lower)) return false;
      if (matchedAllergens.some((m) => lower.includes(m.matchedWord.toLowerCase()))) return false;
      return true;
    });

  const executionTimeMs = Date.now() - startTime;

  return {
    overallRisk,
    rawText: combinedText,
    ingredientsText: resolvedSections.ingredientsText,
    precautionaryText: resolvedSections.precautionaryText,
    matchedAllergens,
    safeIngredients,
    highlightedTokens,
    executionTimeMs,
    timestamp: Date.now(),
    sourceType: 'CAMERA_OCR',
  };
}

// Gabungkan daftar alergen standar dan kustom dari semua profil keluarga yang aktif.
export function analyzeAllergensForProfiles(
  extractedText: string,
  profiles: SubProfile[],
  sections?: AllergenMatchSections
): AllergenAnalysisResult {
  const activeProfiles = profiles.filter((p) => p.enabled !== false);
  const hasInput =
    Boolean(extractedText?.trim()) ||
    Boolean(sections?.ingredientsText?.trim()) ||
    Boolean(sections?.precautionaryText?.trim());

  if (activeProfiles.length === 0 || !hasInput) {
    return {
      overallRisk: 'SAFE' as RiskLevel,
      rawText: extractedText || '',
      ingredientsText: sections?.ingredientsText,
      precautionaryText: sections?.precautionaryText,
      matchedAllergens: [],
      safeIngredients: [],
      highlightedTokens: extractedText ? [{ text: extractedText, isDangerous: false, isWarning: false }] : [],
      executionTimeMs: 0,
      timestamp: Date.now(),
      sourceType: 'CAMERA_OCR',
    };
  }
  const userAllergenIds = Array.from(
    new Set(activeProfiles.flatMap((p) => p.allergens))
  );
  const customAllergens = activeProfiles.flatMap((p) =>
    (p.customAllergens || []).filter((ca) => ca.enabled !== false)
  );
  return analyzeAllergens(extractedText, userAllergenIds, customAllergens, activeProfiles, sections);
}

export function useAllergenMatch(
  extractedText: string,
  userAllergenIds: string[],
  customAllergens: CustomAllergen[] = [],
  profiles?: SubProfile[],
  sections?: AllergenMatchSections
): AllergenAnalysisResult {
  return useMemo(
    () => analyzeAllergens(extractedText, userAllergenIds, customAllergens, profiles, sections),
    [extractedText, userAllergenIds, customAllergens, profiles, sections]
  );
}