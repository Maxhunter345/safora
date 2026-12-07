import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ALLERGENS_PATH = path.join(ROOT, 'src', 'constants', 'allergens.ts');
const OUTPUT_PATH = path.join(ROOT, 'src', 'constants', 'ingredientDictionary.json');
const OFF_TAXONOMY_URL = 'https://static.openfoodfacts.org/data/taxonomies/ingredients.json';

// High-frequency Indonesian & English food packaging words (BPOM + international labels).
const CORE_FOOD_WORDS = [
  // Indonesian packaging, connectors, precautionary, & common ingredients
  'komposisi', 'bahan', 'daftar', 'mengandung', 'dapat', 'mungkin', 'kemungkinan', 'bisa',
  'jejak', 'alergen', 'diproduksi', 'diproses', 'diolah', 'menggunakan', 'peralatan',
  'fasilitas', 'sama', 'juga', 'memproses', 'dengan', 'atau', 'dan', 'yang', 'dari', 'untuk',
  'air', 'gula', 'garam', 'pasir', 'aren', 'merah', 'halus', 'kristal', 'tebu', 'tetes',
  'minyak', 'nabati', 'kelapa', 'sawit', 'olein', 'jagung', 'bunga', 'matahari', 'zaitun',
  'kanola', 'goreng', 'lemak', 'reroti', 'margarin', 'mentega', 'padatan',
  'tepung', 'tapioka', 'beras', 'ketan', 'singkong', 'maizena', 'kentang', 'sagu', 'aren',
  'pati', 'modifikasi', 'termodifikasi', 'asetat', 'hidroksipropil', 'distarch', 'fosfat',
  'pengemulsi', 'lesitin', 'nabati', 'pengembang', 'penstabil', 'pengental', 'pengatur',
  'keasaman', 'pengawet', 'pewarna', 'alami', 'sintetik', 'identik', 'perisa', 'antioksidan',
  'pemanis', 'buatan', 'penguat', 'rasa', 'sekuestran', 'antikempal', 'pelapis', 'humektan',
  'mononatrium', 'glutamat', 'dinatrium', 'inosinat', 'guanilat', 'natrium', 'kalium',
  'kalsium', 'magnesium', 'ammonium', 'bikarbonat', 'karbonat', 'sitrat', 'benzoat',
  'sorbat', 'askorbat', 'tokoferol', 'propionat', 'laktat', 'malat', 'tartrat', 'klorida',
  'dekstrosa', 'maltodekstrin', 'fruktosa', 'glukosa', 'sukrosa', 'sirup', 'invert',
  'karamel', 'kakao', 'cokelat', 'coklat', 'bubuk', 'massa', 'pasta', 'kopi', 'teh', 'hijau',
  'hitam', 'vanila', 'vanilin', 'kayu', 'manis', 'lada', 'merica', 'putih', 'bawang',
  'bombay', 'jahe', 'kunyit', 'ketumbar', 'jintan', 'cabai', 'cabe', 'rawit', 'paprika',
  'tomat', 'wortel', 'seledri', 'daun', 'jeruk', 'nipis', 'lemon', 'serai', 'salam',
  'lengkuas', 'kemiri', 'kapulaga', 'cengkeh', 'pala', 'adas', 'asam', 'jawa', 'cuka',
  'kecap', 'saus', 'sambal', 'madu', 'ragi', 'enzim', 'vitamin', 'mineral', 'besi', 'seng',
  'niasin', 'tiamin', 'riboflavin', 'folat', 'serat', 'pangan', 'inulin', 'pektin', 'agar',
  'karagenan', 'gelatin', 'xanthan', 'gom', 'guar', 'selulosa', 'gliserol', 'sorbitol',
  'sukralosa', 'aspartam', 'asesulfam', 'stevia', 'xilitol', 'ekstrak', 'konsentrat',
  'sari', 'buah', 'sayur', 'ayam', 'sapi', 'kaldu', 'daging', 'tulang', 'sumsum', 'rempah',
  'bumbu', 'olahan', 'kering', 'panggang', 'bakar', 'goreng', 'rebus', 'asap', 'bubur',
  'stroberi', 'mangga', 'nanas', 'apel', 'pisang', 'anggur', 'melon', 'semangka', 'alpukat',
  'durian', 'nangka', 'leci', 'jambu', 'markisa', 'pandan', 'taro', 'ubi', 'ungu', 'kuning',
  'kurma', 'kismis', 'oat', 'haver', 'quinoa', 'chia', 'biji', 'flax', 'labu', 'kacang',
  'hijau', 'merah', 'polong', 'kapri', 'buncis', 'edamame', 'toge', 'jamur', 'tirai',
  'tiram', 'rumput', 'laut', 'nori', 'wakame', 'spirulina', 'kurkumin', 'anato', 'karmin',
  'tartrazin', 'klorofil', 'beta', 'karoten', 'biru', 'berlian', 'merah', 'allura', 'ponceau',
  'es', 'krim', 'coklat', 'kental', 'cair', 'instan', 'murni', 'segar', 'organik', 'tanpa',
  'bebas', 'rendah', 'tinggi', 'sumber', 'diperkaya', 'fortifikasi', 'premiks', 'premix',
  // English packaging, connectors, precautionary, & common ingredients
  'ingredients', 'ingredient', 'contains', 'contain', 'may', 'also', 'traces', 'trace',
  'produced', 'processed', 'manufactured', 'made', 'packed', 'facility', 'equipment',
  'shared', 'lines', 'line', 'that', 'with', 'from', 'and', 'or', 'free', 'certified',
  'water', 'sugar', 'cane', 'brown', 'invert', 'salt', 'sea', 'iodized', 'oil', 'vegetable',
  'palm', 'coconut', 'sunflower', 'canola', 'rapeseed', 'olive', 'corn', 'maize', 'rice',
  'potato', 'tapioca', 'cassava', 'starch', 'modified', 'flour', 'enriched', 'bleached',
  'unbleached', 'natural', 'artificial', 'flavor', 'flavors', 'flavour', 'flavours',
  'flavoring', 'flavouring', 'emulsifier', 'stabilizer', 'stabiliser', 'thickener',
  'preservative', 'antioxidant', 'acidity', 'regulator', 'raising', 'agent', 'baking',
  'soda', 'powder', 'yeast', 'extract', 'citric', 'malic', 'lactic', 'tartaric', 'ascorbic',
  'phosphoric', 'acetic', 'acid', 'sodium', 'potassium', 'calcium', 'magnesium', 'ammonium',
  'bicarbonate', 'carbonate', 'phosphate', 'citrate', 'benzoate', 'sorbate', 'propionate',
  'chloride', 'lactate', 'sulfate', 'sulphate', 'dextrose', 'glucose', 'fructose', 'sucrose',
  'syrup', 'maltodextrin', 'caramel', 'color', 'colour', 'colors', 'colours', 'cocoa',
  'chocolate', 'dark', 'white', 'coffee', 'tea', 'green', 'black', 'matcha', 'vanilla',
  'vanillin', 'cinnamon', 'pepper', 'garlic', 'onion', 'ginger', 'turmeric', 'coriander',
  'cumin', 'chili', 'chilli', 'paprika', 'tomato', 'carrot', 'celery', 'parsley', 'basil',
  'oregano', 'thyme', 'rosemary', 'mint', 'lemon', 'lime', 'orange', 'vinegar', 'honey',
  'maple', 'molasses', 'margarine', 'shortening', 'fat', 'oils', 'protein', 'fiber', 'fibre',
  'inulin', 'chicory', 'root', 'pectin', 'gelatin', 'gelatine', 'agar', 'carrageenan',
  'xanthan', 'guar', 'locust', 'bean', 'gum', 'cellulose', 'glycerol', 'glycerin',
  'sorbitol', 'xylitol', 'mannitol', 'erythritol', 'sucralose', 'aspartame', 'acesulfame',
  'stevia', 'sweetener', 'sweet', 'great', 'clean', 'fresh', 'organic', 'roasted', 'ground',
  'dried', 'dehydrated', 'concentrate', 'puree', 'juice', 'pulp', 'paste', 'sauce', 'broth',
  'stock', 'chicken', 'beef', 'pork', 'meat', 'mushroom', 'seaweed', 'spice', 'spices',
  'herbs', 'seasoning', 'blend', 'vitamin', 'niacin', 'iron', 'reduced', 'folic', 'thiamin',
  'thiamine', 'riboflavin', 'tocopherol', 'tocopherols', 'lecithin', 'mono', 'diglycerides',
  'polyglycerol', 'polysorbate', 'propylene', 'glycol', 'titanium', 'dioxide', 'annatto',
  'beetroot', 'curcumin', 'carmine', 'carotene', 'chlorophyll', 'tartrazine', 'strawberry',
  'strawberries', 'blueberry', 'raspberry', 'apple', 'banana', 'mango', 'pineapple', 'grape',
  'raisin', 'raisins', 'cranberry', 'date', 'dates', 'fig', 'apricot', 'peach', 'pear',
  'plum', 'cherry', 'oat', 'oats', 'rolled', 'quinoa', 'chia', 'flax', 'flaxseed', 'pumpkin',
  'sunflower', 'seed', 'seeds', 'chickpea', 'lentil', 'pea', 'peas', 'beans', 'yellow',
  'stone', 'whole', 'grain', 'grains', 'cereal', 'flakes', 'chips', 'coated', 'coating',
];

function extractAllergenWords() {
  const src = fs.readFileSync(ALLERGENS_PATH, 'utf8');
  const words = new Set();
  const strRegex = /'([^']+)'/g;
  let match;
  while ((match = strRegex.exec(src)) !== null) {
    const val = match[1].toLowerCase();
    // Skip icon/category/description sentences (longer than 4 words)
    const parts = val.split(/[\s/-]+/).map((w) => w.replace(/[^a-z0-9]/g, '')).filter(Boolean);
    if (parts.length === 0 || parts.length > 4) continue;
    for (const part of parts) {
      if (part.length >= 3 && /^[a-z0-9]+$/.test(part)) {
        words.add(part);
      }
    }
  }
  return Array.from(words);
}

function addWord(map, word, weight) {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length < 3 || clean.length > 26) return;
  if (/^\d+$/.test(clean)) return;
  if (!/^[a-z][a-z0-9]*$/.test(clean)) return;
  const prev = map.get(clean) || 0;
  map.set(clean, prev + weight);
}

async function main() {
  const freqMap = new Map();

  // 1. Seed standard allergens & derivatives with highest priority weight
  const allergenWords = extractAllergenWords();
  for (const word of allergenWords) {
    addWord(freqMap, word, 5000);
  }

  // 2. Seed core Indonesian & English food packaging vocabulary
  for (const word of CORE_FOOD_WORDS) {
    addWord(freqMap, word, 3000);
  }

  // 3. Fetch official Open Food Facts ingredients taxonomy (ID & EN names)
  console.log(`Downloading ${OFF_TAXONOMY_URL}...`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(OFF_TAXONOMY_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Safora-DictBuilder/1.0' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const taxonomy = await response.json();
    const entries = Object.values(taxonomy);
    console.log(`Loaded ${entries.length} OFF taxonomy entries.`);

    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const nameObj = entry.name;
      if (!nameObj || typeof nameObj !== 'object') continue;

      const hasParents = Array.isArray(entry.parents) && entry.parents.length > 0;
      const hasChildren = Array.isArray(entry.children) && entry.children.length > 0;
      const structuralBonus = (hasChildren ? 60 : 10) + (hasParents ? 15 : 0);

      // Indonesian names (high weight so local ingredients are well represented)
      if (typeof nameObj.id === 'string') {
        const tokens = nameObj.id.split(/[\s,()\/-]+/);
        for (const token of tokens) {
          addWord(freqMap, token, 120 + structuralBonus);
        }
      }

      // English names (keep entries that have children or Indonesian counterpart, or concise canonical names)
      if (typeof nameObj.en === 'string') {
        const tokens = nameObj.en.split(/[\s,()\/-]+/);
        if (tokens.length <= 4) {
          const weight = (nameObj.id ? 80 : 15) + (hasChildren ? 40 : 0);
          for (const token of tokens) {
            addWord(freqMap, token, weight);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Warning: OFF taxonomy fetch failed, using core + allergen dictionary only:', err.message);
  } finally {
    clearTimeout(timeout);
  }

  // Keep top 3200 highest-frequency clean food words for small bundle footprint (~45-60KB raw, ~20KB zipped)
  const sorted = Array.from(freqMap.entries())
    .filter(([word, freq]) => freq >= 40 && word.length >= 3)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3200);

  const outputObj = Object.fromEntries(sorted);
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(outputObj), 'utf8');

  const sizeKb = (fs.statSync(OUTPUT_PATH).size / 1024).toFixed(1);
  console.log(`Wrote ${sorted.length} words to ${OUTPUT_PATH} (${sizeKb} KB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
