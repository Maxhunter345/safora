import axios from 'axios';
import { isDeviceOnline, isOfflineError, OfflineError, withRetry } from './retry';
import { translateDynamicText } from './translationService';
// Open Food Facts API service for barcode product and allergen lookups.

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

// Ambil detail komposisi dan tag alergen produk dari Open Food Facts berdasarkan barcode.
export async function fetchProductByBarcode(barcode: string): Promise<OpenFoodFactsProduct | null> {
  try {
    const response = await withRetry(
      () => openFoodFactsClient.get(`/product/${encodeURIComponent(barcode)}.json`),
      { retries: 2, baseDelayMs: 500 }
    );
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

// Cocokkan tag taksonomi alergen Open Food Facts terhadap alergen aktif pengguna.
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

function sanitizeOffSuggestion(raw: string): string | null {
  const cleaned = raw
    .replace(/^[a-z]{2}:/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (cleaned.length < 2 || cleaned.length > 36) return null;
  if (cleaned.split(/\s+/).length > 4) return null;
  return cleaned;
}

function collectCleanSuggestions(items: string[], limit: number): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (typeof item !== 'string') continue;
    const clean = sanitizeOffSuggestion(item);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= limit) break;
  }

  return result;
}

export interface FetchDerivativesOptions {
  throwOnError?: boolean;
}

// Ambil saran kata turunan alergen kustom secara paralel (ID & EN) dari Open Food Facts.
export async function fetchCustomAllergenDerivatives(
  term: string,
  options: FetchDerivativesOptions = {}
): Promise<string[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];

  try {
    const online = await isDeviceOnline();
    if (!online) {
      throw new OfflineError();
    }

    const [enTranslation, idTranslation] = await Promise.all([
      translateDynamicText(trimmed, 'en').catch(() => trimmed),
      translateDynamicText(trimmed, 'id').catch(() => trimmed),
    ]);

    const enTerms = Array.from(
      new Set([enTranslation, trimmed].map((item) => item.trim()).filter(Boolean))
    );
    const idTerms = Array.from(
      new Set([idTranslation, trimmed].map((item) => item.trim()).filter(Boolean))
    );

    const requestConfig = {
      timeout: 5000,
      headers: { 'User-Agent': 'Safora-ReactNative/1.0' },
    };

    const [idResults, enResults] = await Promise.all([
      Promise.allSettled(
        idTerms.map((query) =>
          withRetry(
            () =>
              axios.get<string[]>(
                `https://id.openfoodfacts.org/cgi/suggest.pl?tagtype=ingredients&term=${encodeURIComponent(query)}`,
                requestConfig
              ),
            { retries: 2, baseDelayMs: 500 }
          )
        )
      ),
      Promise.allSettled(
        enTerms.map((query) =>
          withRetry(
            () =>
              axios.get<string[]>(
                `https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=ingredients&term=${encodeURIComponent(query)}`,
                requestConfig
              ),
            { retries: 2, baseDelayMs: 500 }
          )
        )
      ),
    ]);

    const allResults = [...idResults, ...enResults];
    const anySucceeded = allResults.some((res) => res.status === 'fulfilled');
    if (!anySucceeded && allResults.length > 0) {
      const firstRejection = allResults.find(
        (res): res is PromiseRejectedResult => res.status === 'rejected'
      );
      throw firstRejection?.reason ?? new Error('Gagal memuat data dari Open Food Facts.');
    }

    const rawIdSuggestions: string[] = [];
    for (const res of idResults) {
      if (res.status === 'fulfilled' && Array.isArray(res.value.data)) {
        rawIdSuggestions.push(...res.value.data);
      }
    }

    const rawEnSuggestions: string[] = [];
    for (const res of enResults) {
      if (res.status === 'fulfilled' && Array.isArray(res.value.data)) {
        rawEnSuggestions.push(...res.value.data);
      }
    }

    const baseTerms = collectCleanSuggestions([trimmed, idTranslation, enTranslation], 3);
    const idSuggestions = collectCleanSuggestions(rawIdSuggestions, 10);
    const enSuggestions = collectCleanSuggestions(rawEnSuggestions, 10);

    return Array.from(new Set([...baseTerms, ...idSuggestions, ...enSuggestions]));
  } catch (error) {
    if (!isOfflineError(error)) {
      console.warn('[OpenFoodFacts] Failed to fetch derivatives for custom allergen:', error);
    }
    if (options.throwOnError) {
      throw error;
    }
    return [trimmed.toLowerCase()];
  }
}

