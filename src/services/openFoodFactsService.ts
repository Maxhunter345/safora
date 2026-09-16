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
