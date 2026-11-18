import { translateDynamicText } from './translationService';
// Open Food Facts API service for barcode product and allergen lookups.


import axios from 'axios';

export interface OpenFoodFactsProduct {
  barcode: string;
  productName: string;
  ingredientsText: string;
  allergensTags: string[];
  tracesTags: string[];
  brands?: string;
  imageUrl?: string;
}

// eslint-disable-next-line import/no-named-as-default-member
const openFoodFactsClient = axios.create({
  baseURL: 'https://world.openfoodfacts.org/api/v2',
  timeout: 8000,
  headers: {
    'User-Agent': 'FoodAllergenDetector-ReactNative/1.0',
    'Content-Type': 'application/json',
  },
});

/**
 * Fetch product ingredient details and verified allergen tags by barcode.
 */
export async function fetchProductByBarcode(barcode: string): Promise<OpenFoodFactsProduct | null> {
  try {
    const response = await openFoodFactsClient.get(`/product/${encodeURIComponent(barcode)}.json`);
    const product = response.data?.product;

    if (!product) return null;

    return {
      barcode,
      productName: product.product_name || product.product_name_en || 'Unknown Product',
      ingredientsText: product.ingredients_text || product.ingredients_text_en || '',
      allergensTags: (product.allergens_tags || []).map((t: string) => t.replace('en:', '')),
      tracesTags: (product.traces_tags || []).map((t: string) => t.replace('en:', '')),
      brands: product.brands,
      imageUrl: product.image_url,
    };
  } catch (error) {
    console.warn('[OpenFoodFacts] Product lookup failed or offline:', error);
    return null;
  }
}

/**
 * Helper to cross-reference Open Food Facts allergen taxonomy tags
 * against user selected allergens.
 */
export function matchOpenFoodFactsTaxonomy(
  allergensTags: string[],
  userAllergenIds: string[]
): string[] {
  const normalizedUser = userAllergenIds.map((u) => u.toLowerCase());
  return allergensTags.filter((tag) => {
    const cleanTag = tag.toLowerCase().replace(/^(en:|fr:)/, '');
    return normalizedUser.some((userAllergen) => cleanTag.includes(userAllergen));
  });
}

/**
 * Fetches ingredients synonyms/derivatives from Open Food Facts Suggest API
 * to be used as derivatives for a custom allergen.
 */

export async function fetchCustomAllergenDerivatives(term: string): Promise<string[]> {
  try {
    // 1. Translate term to English and Indonesian to ensure bilingual coverage
    const [enTranslation, idTranslation] = await Promise.all([
      translateDynamicText(term, 'en'),
      translateDynamicText(term, 'id')
    ]);

    // Unique search terms
    const searchTerms = Array.from(new Set([term, enTranslation, idTranslation]))
      .map(t => t.trim())
      .filter(t => t.length > 0);

    let combined: string[] = [];

    // 2. Execute OFF API queries for all search terms across both domains
    const promises = searchTerms.flatMap(t => {
      const encoded = encodeURIComponent(t);
      return [
        axios.get<string[]>(`https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=ingredients&term=${encoded}`),
        axios.get<string[]>(`https://id.openfoodfacts.org/cgi/suggest.pl?tagtype=ingredients&term=${encoded}`)
      ];
    });

    const results = await Promise.allSettled(promises);

    for (const res of results) {
      if (res.status === 'fulfilled' && Array.isArray(res.value.data)) {
        combined = [...combined, ...res.value.data];
      }
    }
    
    // Return unique, lowercased derivatives, filtering out very short strings
    const uniqueDerivatives = Array.from(new Set(combined.map(d => d.toLowerCase().trim())));
    return uniqueDerivatives.filter(d => d.length > 2);
    
  } catch (error) {
    console.error('[OpenFoodFacts] Failed to fetch derivatives for custom allergen:', error);
    return [];
  }
}

