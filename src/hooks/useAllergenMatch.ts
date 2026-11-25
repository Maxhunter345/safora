import { useMemo } from 'react';
import {
  AllergenAnalysisResult,
  MatchedAllergen,
  HighlightToken,
  RiskLevel,
  AllergenDefinition
} from '../types/allergen';
import { STANDARD_ALLERGENS, PRECAUTIONARY_STATEMENTS } from '../constants/allergens';
import { CustomAllergen, SubProfile } from '../types/profile';

// Evaluates extracted ingredient text against a list of user allergens.

export function analyzeAllergens(
  extractedText: string,
  userAllergenIds: string[],
  customAllergens: CustomAllergen[] = [],
  profiles?: SubProfile[]
): AllergenAnalysisResult {
    const startTime = Date.now();

    if (!extractedText || !extractedText.trim() || (userAllergenIds.length === 0 && customAllergens.length === 0)) {
      return {
        overallRisk: 'SAFE' as RiskLevel,
        rawText: extractedText || '',
        matchedAllergens: [],
        safeIngredients: [],
        highlightedTokens: [],
        executionTimeMs: 0,
        timestamp: Date.now(),
        sourceType: 'CAMERA_OCR',
      };
    }

    const lowerFullText = extractedText.toLowerCase();
    const activeProfiles = profiles ? profiles.filter((p) => p.enabled !== false) : [];

    // 1. Resolve selected allergen definitions & derivatives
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

    // 2. Check for precautionary statements in the full text
    const isPrecautionaryContext = PRECAUTIONARY_STATEMENTS.some((statement) =>
      lowerFullText.includes(statement)
    );

    // 3. Tokenize text into words, punctuation, and delimiters
    // Splits by spaces, commas, colons, parentheses, semicolons
    const tokens = extractedText.split(/(\s+|[,\(\)\[\]\.:;])/);

    const matchedAllergens: MatchedAllergen[] = [];
    const highlightedTokens: HighlightToken[] = [];
    const matchedWordsSet = new Set<string>();

    // 4. Token-by-token matching against allergens and derivatives
    for (let i = 0; i < tokens.length; i++) {
      const rawToken = tokens[i];
      const cleanToken = rawToken.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

      if (!cleanToken) {
        highlightedTokens.push({ text: rawToken, isDangerous: false, isWarning: false });
        continue;
      }

      let isDangerousMatch = false;
      let isWarningMatch = false;
      let matchedName = '';
      let matchingProfileNames: string[] | undefined;

      for (const def of activeAllergenDefs) {
        // Direct match with allergen name or any known derivative
        const isMatched = def.derivatives.some((d) => {
          const lowerD = d.toLowerCase();
          return cleanToken === lowerD || cleanToken.startsWith(lowerD) || cleanToken.endsWith(lowerD);
        });

        if (isMatched) {
          matchedName = def.name;
          const isDerivative = cleanToken !== def.name.toLowerCase() && cleanToken !== def.id;

          if (isPrecautionaryContext && !lowerFullText.slice(0, lowerFullText.indexOf(cleanToken)).includes('ingredients:')) {
            isWarningMatch = true;
          } else {
            isDangerousMatch = true;
          }

          if (activeProfiles.length > 0) {
            matchingProfileNames = activeProfiles
              .filter((p) => {
                const hasStandard = p.allergens.some(
                  (id) => id.toLowerCase() === def.id.toLowerCase()
                );
                const hasCustom = (p.customAllergens || []).some(
                  (ca) =>
                    (ca.id === def.id || ca.name.toLowerCase() === def.name.toLowerCase()) &&
                    ca.enabled !== false
                );
                return hasStandard || hasCustom;
              })
              .map((p) => p.name);
          }

          if (!matchedWordsSet.has(cleanToken)) {
            matchedWordsSet.add(cleanToken);
            matchedAllergens.push({
              allergenId: def.id,
              allergenName: def.name,
              matchedWord: rawToken.trim(),
              isDerivative,
              isPrecautionary: isWarningMatch,
              severity: isDangerousMatch ? 'HIGH' : 'MODERATE',
              matchedProfiles: matchingProfileNames && matchingProfileNames.length > 0 ? matchingProfileNames : undefined,
            });
          }

          break; // Avoid double matching same token
        }
      }

      highlightedTokens.push({
        text: rawToken,
        isDangerous: isDangerousMatch,
        isWarning: isWarningMatch,
        matchedAllergenName: matchedName || undefined,
        matchedProfiles: matchingProfileNames && matchingProfileNames.length > 0 ? matchingProfileNames : undefined,
      });
    }

    // 5. Determine overall product risk
    let overallRisk: RiskLevel = 'SAFE';
    if (matchedAllergens.some((m) => !m.isPrecautionary && m.severity === 'HIGH')) {
      overallRisk = 'DANGER';
    } else if (matchedAllergens.some((m) => m.isPrecautionary || m.severity === 'MODERATE')) {
      overallRisk = 'WARNING';
    }

    // 6. Extract safe ingredients
    const safeIngredients = extractedText
      .split(/[,;\n]/)
      .map((item) => item.replace(/ingredients:?/i, '').trim())
      .filter((item) => {
        const lower = item.toLowerCase();
        return (
          item.length > 2 &&
          !matchedAllergens.some((m) => lower.includes(m.matchedWord.toLowerCase()))
        );
      });

    const executionTimeMs = Date.now() - startTime;

    return {
      overallRisk,
      rawText: extractedText,
      matchedAllergens,
      safeIngredients,
      highlightedTokens,
      executionTimeMs,
      timestamp: Date.now(),
      sourceType: 'CAMERA_OCR',
    };
}

export function analyzeAllergensForProfiles(
  extractedText: string,
  profiles: SubProfile[]
): AllergenAnalysisResult {
  const activeProfiles = profiles.filter((p) => p.enabled !== false);
  if (activeProfiles.length === 0 || !extractedText || !extractedText.trim()) {
    return {
      overallRisk: 'SAFE' as RiskLevel,
      rawText: extractedText || '',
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
  return analyzeAllergens(extractedText, userAllergenIds, customAllergens, activeProfiles);
}

export function useAllergenMatch(
  extractedText: string,
  userAllergenIds: string[],
  customAllergens: CustomAllergen[] = [],
  profiles?: SubProfile[]
): AllergenAnalysisResult {
  return useMemo(
    () => analyzeAllergens(extractedText, userAllergenIds, customAllergens, profiles),
    [extractedText, userAllergenIds, customAllergens, profiles]
  );
}