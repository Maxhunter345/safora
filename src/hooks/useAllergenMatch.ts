import { useMemo } from 'react';
import {
  AllergenAnalysisResult,
  MatchedAllergen,
  HighlightToken,
  RiskLevel,
  AllergenDefinition
} from '../types/allergen';
import { STANDARD_ALLERGENS, PRECAUTIONARY_STATEMENTS } from '../constants/allergens';
import { CustomAllergen } from '../types/profile';

// Evaluates extracted ingredient text against a list of user allergens.

export function analyzeAllergens(
  extractedText: string,
  userAllergenIds: string[],
  customAllergens: CustomAllergen[] = []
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

    // 1. Resolve selected allergen definitions & derivatives
    const standardDefs = STANDARD_ALLERGENS.filter((def) =>
      userAllergenIds.some((id) => id.toLowerCase() === def.id.toLowerCase())
    );

    const customDefs: AllergenDefinition[] = customAllergens.map((ca) => ({
      id: ca.id,
      name: ca.name,
      icon: '⚠️',
      category: 'Custom',
      derivatives: ca.derivatives
    }));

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

          if (!matchedWordsSet.has(cleanToken)) {
            matchedWordsSet.add(cleanToken);
            matchedAllergens.push({
              allergenId: def.id,
              allergenName: def.name,
              matchedWord: rawToken.trim(),
              isDerivative,
              isPrecautionary: isWarningMatch,
              severity: isDangerousMatch ? 'HIGH' : 'MODERATE',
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

export function useAllergenMatch(
  extractedText: string,
  userAllergenIds: string[],
  customAllergens: CustomAllergen[] = []
): AllergenAnalysisResult {
  return useMemo(
    () => analyzeAllergens(extractedText, userAllergenIds, customAllergens),
    [extractedText, userAllergenIds, customAllergens]
  );
}