/**
 * Isolate the ingredient panel from the other text on a food package.
 * Keep the original words for allergen matching; only normalize whitespace.
 */
const INGREDIENT_HEADING = /^\s*(?:ingredients?|komposisi|daftar\s+bahan|bahan[-\s]+bahan)\s*[:：-]?\s*/i;
const ALLERGEN_STATEMENT = /^\s*(?:contains|may\s+contain|allergens?|mengandung|dapat\s+mengandung|alergen)\b/i;
const NEXT_SECTION = /^\s*(?:nutrition(?:al)?(?:\s+(?:facts|information|value))?|informasi\s+nilai\s+gizi|fakta\s+nutrisi|serving\s+size|takaran\s+saji|storage|cara\s+penyimpanan|manufactured\s+by|diproduksi\s+oleh|distributed\s+by|berat\s+bersih|net\s+(?:wt|weight)|best\s+before|expired?|kedaluwarsa)\b/i;

export interface IngredientExtraction {
  text: string;
  hasHeading: boolean;
}

export function extractIngredientText(ocrText: string): IngredientExtraction {
  const lines = ocrText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const headingIndex = lines.findIndex((line) => INGREDIENT_HEADING.test(line));
  if (headingIndex < 0) {
    return { text: lines.join(' ').trim(), hasHeading: false };
  }

  const ingredients: string[] = [];
  for (let index = headingIndex; index < lines.length; index += 1) {
    const line = index === headingIndex
      ? lines[index].replace(INGREDIENT_HEADING, '').trim()
      : lines[index];
    if (index > headingIndex && NEXT_SECTION.test(line)) break;
    if (line) ingredients.push(line);
  }

  // Warnings can be printed outside the ingredient panel, even after nutrition facts.
  for (const line of lines.slice(headingIndex + 1)) {
    if (ALLERGEN_STATEMENT.test(line) && !ingredients.includes(line)) ingredients.push(line);
  }

  return { text: ingredients.join(' ').trim(), hasHeading: true };
}