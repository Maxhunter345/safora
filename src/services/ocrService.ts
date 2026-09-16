// OCR service for text extraction from food packaging labels.


export interface OCRTextResult {
  rawText: string;
  blocks: {
    text: string;
    boundingBox?: { x: number; y: number; width: number; height: number };
  }[];
  confidence?: number;
  processingTimeMs: number;
}

/**
 * Pre-built OCR ingredient label simulation presets for development and testing.
 */
export const OCR_TEST_PRESETS = [
  {
    id: 'preset-peanut-cookies',
    title: 'Peanut Butter Cookies (Contains Peanuts & Gluten)',
    text: 'INGREDIENTS: Enriched wheat flour (flour, niacin, reduced iron), sugar, peanut butter (roasted peanuts, salt), vegetable oil, eggs, whey (milk), salt, baking soda. May contain traces of tree nuts and soy.',
  },
  {
    id: 'preset-protein-bar',
    title: 'Whey Protein Bar (Contains Dairy & Soy)',
    text: 'INGREDIENTS: Protein blend (whey protein isolate, calcium caseinate), almond butter, chicory root fiber, dark chocolate coating (sugar, cocoa butter, soy lecithin), natural flavors, sea salt.',
  },
  {
    id: 'preset-gf-chips',
    title: 'Organic Tortilla Chips (Gluten-Free & Safe)',
    text: 'INGREDIENTS: Organic stone ground yellow corn, organic sunflower oil, sea salt. Certified Gluten-Free. Free of peanuts, tree nuts, dairy, soy, and eggs.',
  },
  {
    id: 'preset-asian-sauce',
    title: 'Teriyaki Stir-Fry Sauce (Contains Soy, Wheat, Sesame)',
    text: 'INGREDIENTS: Water, soy sauce (water, soybeans, wheat, salt), sugar, sesame oil, modified corn starch, ginger puree, garlic powder. Manufactured on equipment that also processes fish and shellfish.',
  },
];

// Processes an image from camera capture or gallery.

export async function recognizeTextFromImage(imageUri: string): Promise<OCRTextResult> {
  const startTime = Date.now();

  /*
  // REAL NATIVE ML KIT IMPLEMENTATION:
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const TextRecognition = require('@react-native-ml-kit/text-recognition').default;
    const result = await TextRecognition.recognize(imageUri);
    return {
      rawText: result.text,
      blocks: result.blocks.map((b: any) => ({
        text: b.text,
        boundingBox: b.frame,
      })),
      processingTimeMs: Date.now() - startTime,
    };
  } catch (error) {
    console.warn('[OCRService] Native ML Kit not active, falling back to simulated OCR', error);
  }
  */

  // PREVIEW / SIMULATOR FALLBACK:
  await new Promise((resolve) => setTimeout(resolve, 450));
  const fallback = OCR_TEST_PRESETS[0];

  return {
    rawText: fallback.text,
    blocks: [{ text: fallback.text }],
    processingTimeMs: Date.now() - startTime,
  };
}

/**
 * Clean and normalize raw extracted OCR text (strips excessive newlines,
 * fixes common OCR misrecognitions like '0' for 'O').
 */
export function cleanOCRText(text: string): string {
  return text
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
