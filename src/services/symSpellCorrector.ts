import rawDictionary from '../constants/ingredientDictionary.json';

type DictionaryMap = Map<string, number>;
type DeleteIndex = Map<string, string[]>;

interface SymSpellIndex {
  dictionary: DictionaryMap;
  deletes: DeleteIndex;
}

// Kelompok karakter yang sering tertukar secara visual saat dibaca OCR.
const VISUAL_CONFUSION_GROUPS = [
  'il1t',
  'o0cea',
  'ou',
  'uvn',
  'mn',
  'hb',
  'gq9',
  's58',
  'b8p',
  'db',
  'kx',
  'ft',
];

const VISUAL_SIMILAR_PAIRS = new Set<string>();
for (const group of VISUAL_CONFUSION_GROUPS) {
  for (let i = 0; i < group.length; i += 1) {
    for (let j = i + 1; j < group.length; j += 1) {
      VISUAL_SIMILAR_PAIRS.add(`${group[i]}:${group[j]}`);
      VISUAL_SIMILAR_PAIRS.add(`${group[j]}:${group[i]}`);
    }
  }
}

let cachedBaseIndex: SymSpellIndex | null = null;

// Buat variasi hapus karakter untuk indeks pencarian kandidat cepat SymSpell.
function generateDeletes(word: string, maxDepth: number): Set<string> {
  const result = new Set<string>();
  const queue: { term: string; depth: number }[] = [{ term: word, depth: 0 }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.depth >= maxDepth || current.term.length <= 3) continue;

    for (let i = 0; i < current.term.length; i += 1) {
      const deleted = current.term.slice(0, i) + current.term.slice(i + 1);
      if (!result.has(deleted)) {
        result.add(deleted);
        if (current.depth + 1 < maxDepth && deleted.length > 3) {
          queue.push({ term: deleted, depth: current.depth + 1 });
        }
      }
    }
  }

  return result;
}

function addWordToIndex(index: SymSpellIndex, word: string, frequency: number) {
  const clean = word.trim().toLowerCase();
  if (clean.length < 3) return;

  const existing = index.dictionary.get(clean);
  if (existing !== undefined) {
    if (frequency > existing) index.dictionary.set(clean, frequency);
    return;
  }

  index.dictionary.set(clean, frequency);
  if (clean.length < 4) return;

  const maxDepth = clean.length >= 7 ? 2 : 1;
  const deletes = generateDeletes(clean, maxDepth);
  for (const key of deletes) {
    const bucket = index.deletes.get(key);
    if (bucket) {
      bucket.push(clean);
    } else {
      index.deletes.set(key, [clean]);
    }
  }
}

// Bangun dan simpan cache indeks kamus dasar bahan pangan (ID & EN).
function getBaseIndex(): SymSpellIndex {
  if (cachedBaseIndex) return cachedBaseIndex;

  const index: SymSpellIndex = {
    dictionary: new Map(),
    deletes: new Map(),
  };

  for (const [word, freq] of Object.entries(rawDictionary as Record<string, number>)) {
    addWordToIndex(index, word, freq);
  }

  cachedBaseIndex = index;
  return index;
}

// Bangun indeks tambahan saat runtime untuk alergen kustom milik pengguna.
function buildExtraIndex(extraWords?: string[]): SymSpellIndex | null {
  if (!extraWords || extraWords.length === 0) return null;

  const extra: SymSpellIndex = {
    dictionary: new Map(),
    deletes: new Map(),
  };

  for (const phrase of extraWords) {
    const parts = phrase
      .toLowerCase()
      .split(/[\s/-]+/)
      .map((part) => part.replace(/[^a-z0-9]/g, ''))
      .filter((part) => part.length >= 3 && !/^\d+$/.test(part));

    for (const part of parts) {
      addWordToIndex(extra, part, 6000);
    }
  }

  return extra.dictionary.size > 0 ? extra : null;
}

function getFrequency(word: string, base: SymSpellIndex, extra: SymSpellIndex | null): number {
  return Math.max(extra?.dictionary.get(word) ?? 0, base.dictionary.get(word) ?? 0);
}

// Buat variasi normalisasi optik untuk kesalahan baca OCR (0/o, 1/l/i, 5/s, rn/m, vv/w, cl/d).
export function getOpticalVariants(rawToken: string): string[] {
  const lower = rawToken.trim().toLowerCase();
  const interiorBarsAsL = lower.replace(/([a-z0-9])[|!]+(?=[a-z0-9])/g, '$1l');
  const interiorBarsAsI = lower.replace(/([a-z0-9])[|!]+(?=[a-z0-9])/g, '$1i');

  const applyCommon = (value: string, oneReplacement: string) =>
    value
      .replace(/[^a-z0-9]/g, '')
      .replace(/0/g, 'o')
      .replace(/1/g, oneReplacement)
      .replace(/5/g, 's')
      .replace(/vv/g, 'w')
      .replace(/rn/g, 'm');

  const variants = new Set<string>();
  const lVariant = applyCommon(interiorBarsAsL, 'l');
  const iVariant = applyCommon(interiorBarsAsI, 'i');
  if (lVariant) variants.add(lVariant);
  if (iVariant) variants.add(iVariant);

  for (const v of Array.from(variants)) {
    if (v.includes('cl')) variants.add(v.replace(/cl/g, 'd'));
  }

  return Array.from(variants);
}

// Hitung jarak edit berbobot (Damerau-Levenshtein) dengan penalti lebih kecil untuk huruf mirip visual.
function weightedOcrEditMetrics(source: string, target: string): { cost: number; rawEdits: number } {
  const m = source.length;
  const n = target.length;
  const costDp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const rawDp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = 0; i <= m; i += 1) {
    costDp[i][0] = i * 0.65;
    rawDp[i][0] = i;
  }
  for (let j = 0; j <= n; j += 1) {
    costDp[0][j] = j * 0.65;
    rawDp[0][j] = j;
  }

  for (let i = 1; i <= m; i += 1) {
    const sc = source[i - 1];
    for (let j = 1; j <= n; j += 1) {
      const tc = target[j - 1];
      const isSame = sc === tc;
      const subCost = isSame ? 0 : VISUAL_SIMILAR_PAIRS.has(`${sc}:${tc}`) ? 0.35 : 1.0;
      const delCost = i > 1 && source[i - 2] === sc ? 0.35 : 0.65;
      const insCost = 0.65;

      let bestCost = Math.min(
        costDp[i - 1][j - 1] + subCost,
        costDp[i - 1][j] + delCost,
        costDp[i][j - 1] + insCost
      );
      let bestRaw = Math.min(
        rawDp[i - 1][j - 1] + (isSame ? 0 : 1),
        rawDp[i - 1][j] + 1,
        rawDp[i][j - 1] + 1
      );

      if (i > 1 && j > 1 && sc === target[j - 2] && source[i - 2] === tc && !isSame) {
        bestCost = Math.min(bestCost, costDp[i - 2][j - 2] + 0.5);
        bestRaw = Math.min(bestRaw, rawDp[i - 2][j - 2] + 1);
      }

      costDp[i][j] = bestCost;
      rawDp[i][j] = bestRaw;
    }
  }

  return { cost: costDp[m][n], rawEdits: rawDp[m][n] };
}

// Pecah dua kata bahan yang menempel tanpa spasi (misal "tepungterigu" -> "tepung terigu").
function trySplitGluedWord(
  cleanWord: string,
  base: SymSpellIndex,
  extra: SymSpellIndex | null
): string | null {
  if (cleanWord.length < 7) return null;

  let bestSplit: { left: string; right: string; score: number } | null = null;
  for (let k = 3; k <= cleanWord.length - 3; k += 1) {
    const left = cleanWord.slice(0, k);
    const right = cleanWord.slice(k);
    const leftFreq = getFrequency(left, base, extra);
    const rightFreq = getFrequency(right, base, extra);
    if (leftFreq > 0 && rightFreq > 0) {
      const score = leftFreq + rightFreq;
      if (!bestSplit || score > bestSplit.score) {
        bestSplit = { left, right, score };
      }
    }
  }

  return bestSplit ? `${bestSplit.left} ${bestSplit.right}` : null;
}

function preserveCase(original: string, replacement: string): string {
  if (original === original.toUpperCase() && original !== original.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (
    original.length > 0 &&
    original[0] === original[0].toUpperCase() &&
    original[0] !== original[0].toLowerCase()
  ) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

// Koreksi satu kata melalui cek kamus, normalisasi optik, pemisahan kata, lalu SymSpell.
function correctSingleWord(
  rawWord: string,
  base: SymSpellIndex,
  extra: SymSpellIndex | null
): string {
  const lower = rawWord.toLowerCase();
  const clean = lower.replace(/[^a-z0-9]/g, '');

  // Lewati token pendek, angka murni, takaran, atau kode aditif seperti E220 / B12.
  if (clean.length < 3 || /^\d+$/.test(clean) || /^[a-z]\d+$/.test(clean) || /^\d+[a-z]+$/.test(clean)) {
    return rawWord;
  }

  // Jika cocok persis di kamus bahan, biarkan tanpa diubah.
  if (getFrequency(clean, base, extra) > 0) {
    return rawWord;
  }

  // Coba normalisasi optik dulu (rnilk -> milk, 5usu -> susu, ter1gu -> terigu).
  const opticalVariants = getOpticalVariants(rawWord);
  for (const variant of opticalVariants) {
    if (getFrequency(variant, base, extra) > 0) {
      return preserveCase(rawWord, variant);
    }
  }

  const primary = opticalVariants[0] || clean;

  // Coba pecah kata menempel jika kedua potongannya terdaftar di kamus.
  const split = trySplitGluedWord(primary, base, extra);
  if (split) {
    return preserveCase(rawWord, split);
  }

  if (primary.length < 4) {
    return rawWord;
  }

  const maxDepth = primary.length >= 7 ? 2 : 1;
  const queryKeys = new Set<string>([primary, ...generateDeletes(primary, maxDepth)]);
  const candidates = new Set<string>();

  for (const key of queryKeys) {
    if (getFrequency(key, base, extra) > 0) {
      candidates.add(key);
    }
    const baseHits = base.deletes.get(key);
    if (baseHits) {
      for (const hit of baseHits) candidates.add(hit);
    }
    const extraHits = extra?.deletes.get(key);
    if (extraHits) {
      for (const hit of extraHits) candidates.add(hit);
    }
  }

  if (candidates.size === 0) {
    return rawWord;
  }

  const maxAllowedCost = primary.length <= 4 ? 0.4 : primary.length <= 6 ? 0.75 : 1.25;
  const maxAllowedRaw = primary.length <= 6 ? 1 : 2;

  let bestCandidate: string | null = null;
  let bestCost = Number.POSITIVE_INFINITY;
  let bestFreq = -1;

  for (const candidate of candidates) {
    if (Math.abs(candidate.length - primary.length) > maxAllowedRaw) continue;
    const { cost, rawEdits } = weightedOcrEditMetrics(primary, candidate);
    if (rawEdits > maxAllowedRaw || cost > maxAllowedCost) continue;

    const freq = getFrequency(candidate, base, extra);
    if (
      cost < bestCost - 0.001 ||
      (Math.abs(cost - bestCost) <= 0.001 && freq > bestFreq)
    ) {
      bestCandidate = candidate;
      bestCost = cost;
      bestFreq = freq;
    }
  }

  return bestCandidate ? preserveCase(rawWord, bestCandidate) : rawWord;
}

// Koreksi typo OCR pada seluruh teks komposisi tanpa merusak spasi dan tanda baca.
export function correctOcrText(text: string, extraWords?: string[]): string {
  if (!text || !text.trim()) return text;

  const base = getBaseIndex();
  const extra = buildExtraIndex(extraWords);
  const tokens = text.split(/(\s+|[,\(\)\[\]\.:;\/-])/);

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!token || /^(\s+|[,\(\)\[\]\.:;\/-]+)$/.test(token)) continue;
    tokens[i] = correctSingleWord(token, base, extra);
  }

  return tokens.join('');
}
