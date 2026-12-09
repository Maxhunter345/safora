const HEADING_CORE =
  '(?:ingredients?|komposisi|daftar\\s+bahan|bahan[-\\s]*bahan)(?:\\s*(?:\\/|\\||and|dan)\\s*(?:ingredients?|komposisi|daftar\\s+bahan|bahan[-\\s]*bahan))*';
const INGREDIENT_HEADING_START = new RegExp(`^\\s*${HEADING_CORE}\\s*[:：\\-\\.]?\\s*`, 'i');
const INGREDIENT_HEADING_INLINE = new RegExp(`\\b${HEADING_CORE}\\s*[:：\\-]\\s*`, 'i');
const DIRECT_ALLERGEN_STATEMENT =
  /^\s*(?:contains|allergens?|mengandung|informasi\s+alergen|peringatan\s+alergen|alergen)\b(?![\s]+(?:jejak|traces?))/i;
const PRECAUTIONARY_START =
  /\b(?:may\s+(?:also\s+)?contain(?:\s+traces?\s+of)?|(?:contains|mengandung)\s+(?:traces?\s+of|jejak)|(?:dapat|mungkin|kemungkinan|bisa)(?:\s+(?:saja|juga))?\s+mengandung|(?:produced|processed|manufactured|made|packed)\s+(?:in|on)\s+(?:a\s+)?(?:shared\s+)?(?:facility|equipment|lines?)|(?:diproduksi|diproses|diolah)\s+(?:menggunakan|pada|di)\s+(?:peralatan|fasilitas)|menggunakan\s+(?:peralatan|fasilitas)\s+yang\s+sama|shared\s+(?:equipment|lines)|traces?\s+of|jejak\s+alergen)\b/i;
const NEXT_SECTION =
  /^\s*(?:nutrition(?:al)?(?:\s+(?:facts|information|value))?|informasi\s+nilai\s+gizi|fakta\s+nutrisi|serving\s+size|takaran\s+saji|storage|cara\s+penyimpanan|petunjuk\s+penyimpanan|simpan\s+di\s+tempat|manufactured\s+by|diproduksi\s+oleh|distributed\s+by|didistribusikan\s+oleh|diimpor\s+oleh|imported\s+by|berat\s+bersih|net\s*(?:wt|weight)?|netto|isi\s+bersih|best\s+before|baik\s+digunakan\s+sebelum|expired?|kedaluwarsa|bpom(?:\s+ri)?|p-?irt|kode\s+produksi|mfg|batch(?:\s+no)?|(?:saran|petunjuk)\s+penyajian|layanan\s+konsumen|consumer\s+service)\b/i;

export interface IngredientSections {
  ingredientsText: string;
  precautionaryText: string;
}

export interface IngredientExtraction extends IngredientSections {
  text: string;
  hasHeading: boolean;
}

// Bersihkan teks OCR dari simbol sampah, nomor BPOM/P-IRT, angka barcode, dan huruf nyasar.
export function sanitizeOcrNoise(text: string): string {
  if (!text) return '';

  return text
    .replace(/[~•°®™✓√§©*^#`\\]/g, ' ')
    .replace(/(^|\s)\|+|\|+(?=\s|$)/g, '$1 ')
    .replace(/\b(?:BPOM\s*(?:RI)?(?:\s*(?:MD|ML))?|P-?IRT|SNI)\s*[:.]?\s*[0-9\-\s]{5,}\b/gi, ' ')
    .replace(/\b\d{8,}\b/g, ' ')
    .replace(/(^|\s)[b-df-hj-np-tv-z](?=\s|$)/g, '$1')
    .replace(/[,;]{2,}/g, ', ')
    .replace(/\.{2,}/g, '. ')
    .replace(/\s+([,.:;?!])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Gabungkan kata yang terpotong tanda hubung antarbaris dan rapikan spasi.
function normalizeOcrLines(ocrText: string): string[] {
  return ocrText
    .replace(/([a-zA-Z])-\r?\n\s*([a-zA-Z])/g, '$1$2')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

// Normalisasi angka mirip huruf (0/1/5) agar judul komposisi tetap terdeteksi.
function normalizeHeadingProbe(line: string): string {
  return line
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/5/g, 's');
}

// Cari baris awal yang memuat judul komposisi/ingredients.
function findHeadingMatch(lines: string[]): { index: number; remainder: string } | null {
  for (let i = 0; i < lines.length; i += 1) {
    const startMatch = INGREDIENT_HEADING_START.exec(normalizeHeadingProbe(lines[i]));
    if (startMatch) {
      return { index: i, remainder: lines[i].slice(startMatch[0].length).trim() };
    }
  }
  for (let i = 0; i < lines.length; i += 1) {
    const inlineMatch = INGREDIENT_HEADING_INLINE.exec(normalizeHeadingProbe(lines[i]));
    if (inlineMatch) {
      return {
        index: i,
        remainder: lines[i].slice(inlineMatch.index + inlineMatch[0].length).trim(),
      };
    }
  }
  return null;
}

function collectMultilineStatement(lines: string[], startIndex: number): { statement: string; endIndex: number } {
  const parts = [lines[startIndex]];
  let endIndex = startIndex;

  while (endIndex + 1 < lines.length && parts.length < 4) {
    if (/[.!?]$/.test(parts[parts.length - 1])) break;
    const nextLine = lines[endIndex + 1];
    if (
      NEXT_SECTION.test(nextLine) ||
      INGREDIENT_HEADING_START.test(nextLine) ||
      DIRECT_ALLERGEN_STATEMENT.test(nextLine) ||
      PRECAUTIONARY_START.test(nextLine)
    ) {
      break;
    }
    endIndex += 1;
    parts.push(nextLine);
  }

  return { statement: parts.join(' ').trim(), endIndex };
}

// Pisahkan teks menjadi daftar bahan utama dan peringatan kontaminasi silang (precautionary).
export function splitIngredientSections(text: string): IngredientSections {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return { ingredientsText: '', precautionaryText: '' };
  }

  const sentences = normalized.split(/(?<=[.!?])\s+/);
  const ingredientParts: string[] = [];
  const precautionaryParts: string[] = [];

  for (const sentence of sentences) {
    const match = PRECAUTIONARY_START.exec(sentence);
    if (!match) {
      ingredientParts.push(sentence);
      continue;
    }
    const before = sentence.slice(0, match.index).replace(/[,;:\s-]+$/, '').trim();
    const after = sentence.slice(match.index).trim();
    if (before) ingredientParts.push(before);
    if (after) precautionaryParts.push(after);
  }

  return {
    ingredientsText: ingredientParts.join(' ').trim(),
    precautionaryText: precautionaryParts.join(' ').trim(),
  };
}

function pushUnique(target: string[], value: string) {
  const trimmed = value.trim();
  if (trimmed && !target.includes(trimmed)) {
    target.push(trimmed);
  }
}

function collectTrailingAllergenStatements(
  lines: string[],
  startIndex: number,
  ingredientParts: string[],
  precautionaryParts: string[],
) {
  // Tetap pindai pernyataan alergen yang sering ditaruh di luar panel komposisi (setelah tabel gizi).
  for (let index = startIndex; index < lines.length; index += 1) {
    const line = lines[index];
    if (PRECAUTIONARY_START.test(line)) {
      const { statement, endIndex } = collectMultilineStatement(lines, index);
      const split = splitIngredientSections(statement);
      pushUnique(ingredientParts, split.ingredientsText);
      pushUnique(precautionaryParts, split.precautionaryText);
      index = endIndex;
    } else if (DIRECT_ALLERGEN_STATEMENT.test(line)) {
      const { statement, endIndex } = collectMultilineStatement(lines, index);
      pushUnique(ingredientParts, statement);
      index = endIndex;
    }
  }
}

// Ekstrak bagian komposisi utama dan peringatan alergen dari teks mentah hasil OCR.
export function extractIngredientText(ocrText: string): IngredientExtraction {
  if (!ocrText || !ocrText.trim()) {
    return {
      text: '',
      ingredientsText: '',
      precautionaryText: '',
      hasHeading: false,
    };
  }

  const lines = normalizeOcrLines(ocrText);
  const heading = findHeadingMatch(lines);

  if (!heading) {
    const fallbackLines: string[] = [];
    let stopIndex = lines.length;
    for (let i = 0; i < lines.length; i += 1) {
      if (NEXT_SECTION.test(lines[i])) {
        stopIndex = i;
        break;
      }
      fallbackLines.push(lines[i]);
    }

    const baseText = (fallbackLines.length > 0 ? fallbackLines : lines).join(' ');
    const splitBase = splitIngredientSections(baseText);
    const ingredientParts: string[] = [];
    const precautionaryParts: string[] = [];
    pushUnique(ingredientParts, splitBase.ingredientsText);
    pushUnique(precautionaryParts, splitBase.precautionaryText);

    if (stopIndex < lines.length) {
      collectTrailingAllergenStatements(lines, stopIndex + 1, ingredientParts, precautionaryParts);
    }

    const ingredientsText = sanitizeOcrNoise(ingredientParts.join(' '));
    const precautionaryText = sanitizeOcrNoise(precautionaryParts.join(' '));
    const combinedText = [ingredientsText, precautionaryText].filter(Boolean).join(' ').trim();

    return {
      text: combinedText,
      ingredientsText,
      precautionaryText,
      hasHeading: false,
    };
  }

  const mainLines: string[] = [];
  let stopIndex = lines.length;

  for (let index = heading.index; index < lines.length; index += 1) {
    const line = index === heading.index ? heading.remainder : lines[index];
    if (index > heading.index && NEXT_SECTION.test(line)) {
      stopIndex = index;
      break;
    }
    if (line) mainLines.push(line);
  }

  const mainSections = splitIngredientSections(mainLines.join(' '));
  const ingredientParts: string[] = [];
  const precautionaryParts: string[] = [];
  pushUnique(ingredientParts, mainSections.ingredientsText);
  pushUnique(precautionaryParts, mainSections.precautionaryText);

  collectTrailingAllergenStatements(lines, stopIndex + 1, ingredientParts, precautionaryParts);

  const ingredientsText = sanitizeOcrNoise(ingredientParts.join(' '));
  const precautionaryText = sanitizeOcrNoise(precautionaryParts.join(' '));
  const combinedText = [ingredientsText, precautionaryText].filter(Boolean).join(' ').trim();

  return {
    text: combinedText,
    ingredientsText,
    precautionaryText,
    hasHeading: true,
  };
}