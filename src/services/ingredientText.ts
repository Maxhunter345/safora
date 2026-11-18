/**
 * Isolate the ingredient panel from the other text on a food package.
 * Cleans OCR glare artifacts and isolates true food ingredient statements.
 */

export const INGREDIENT_HEADING_REGEX =
  /(?:^|[\r\n•\-\*\s])(?:ingredients?|komposisi|daftar\s+bahan|bahan[-\s]+bahan)(?:\s*(?:\/|\(|\)|and|dan)\s*(?:ingredients?|komposisi|bahan[-\s]+bahan))*\s*[:：\-\.]?\s*/i;

export const ALLERGEN_STATEMENT_REGEX =
  /(?:^|[\r\n•\-\*\s])(?:contains|may\s+contain|allergens?|mengandung|dapat\s+mengandung|informasi\s+alergen|peringatan\s+alergen)\b/i;

export const NEXT_SECTION_REGEX =
  /(?:^|[\r\n•\-\*\s])(?:nutrition(?:al)?(?:\s+(?:facts|information|value))?|informasi\s+nilai\s+gizi|fakta\s+nutrisi|serving\s+size|takaran\s+saji|storage|cara\s+penyimpanan|petunjuk\s+penyimpanan|manufactured\s+by|diproduksi\s+oleh|diimpor\s+oleh|imported\s+by|distributed\s+by|didistribusikan\s+oleh|berat\s+bersih|net\s*(?:wt|weight)?|netto|isi\s+bersih|best\s+before|baik\s+digunakan\s+sebelum|expired?|kedaluwarsa|kode\s+produksi|mfg|batch(?:\s+no)?|bpom\s*(?:ri)?|p-?irt|layanan\s+konsumen|consumer\s+service)\b/i;

export interface IngredientExtraction {
  text: string;
  hasHeading: boolean;
}

/**
 * Remove camera OCR artifacts, noise symbols, glare residue, and non-ingredient metadata.
 */
export function sanitizeOcrNoise(text: string): string {
  if (!text) return '';

  return text
    // 1. Remove weird symbols produced by foil folds / glare / bullet points
    .replace(/[|~•°®™✓√§©*^#`\\]/g, ' ')
    // 2. Remove standard packaging registration codes (e.g. BPOM RI MD 12345678, P-IRT 12345)
    .replace(/\b(?:BPOM\s*(?:RI)?(?:\s*(?:MD|ML))?|P-?IRT|SNI)\s*[:\.]?\s*[0-9\-\s]{5,}\b/gi, ' ')
    // 3. Remove standalone barcode strings / long serial digits (8+ digits)
    .replace(/\b\d{8,}\b/g, ' ')
    // 4. Remove isolated single-consonant artifacts (e.g., ' l ', ' c ', ' k ', ' x ') caused by glare
    .replace(/(^|\s)[b-df-hj-np-tv-zB-DF-HJ-NP-TV-Z](\s|$)/g, '$1 $2')
    // 5. Clean up multiple punctuation marks (e.g., ",,", "..", "::")
    .replace(/[,;]{2,}/g, ', ')
    .replace(/\.{2,}/g, '. ')
    .replace(/\s+([,.:;?!])/g, '$1')
    // 6. Normalize whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractIngredientText(ocrText: string): IngredientExtraction {
  if (!ocrText || !ocrText.trim()) {
    return { text: '', hasHeading: false };
  }

  const lines = ocrText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const headingIndex = lines.findIndex((line) => INGREDIENT_HEADING_REGEX.test(line));

  if (headingIndex < 0) {
    // If no heading was found, cut off trailing metadata sections if present
    const cleanLines: string[] = [];
    for (const line of lines) {
      if (NEXT_SECTION_REGEX.test(line)) break;
      cleanLines.push(line);
    }
    const fallback = cleanLines.length > 0 ? cleanLines.join(' ') : lines.join(' ');
    return {
      text: sanitizeOcrNoise(fallback),
      hasHeading: false,
    };
  }

  const ingredients: string[] = [];
  for (let index = headingIndex; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = index === headingIndex
      ? rawLine.replace(INGREDIENT_HEADING_REGEX, '').trim()
      : rawLine;

    if (index > headingIndex && NEXT_SECTION_REGEX.test(line)) {
      break;
    }
    if (line) ingredients.push(line);
  }

  // Warnings / Precautionary statements can be printed outside the ingredient panel
  for (const line of lines.slice(headingIndex + 1)) {
    if (ALLERGEN_STATEMENT_REGEX.test(line) && !ingredients.includes(line)) {
      ingredients.push(line);
    }
  }

  const combined = ingredients.join(' ').trim();
  return {
    text: sanitizeOcrNoise(combined),
    hasHeading: true,
  };
}
