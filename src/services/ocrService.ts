// OCR service for text extraction from food packaging labels.
import TextRecognition from "@react-native-ml-kit/text-recognition";
import { NativeModules, Platform } from "react-native";
import { extractIngredientText, sanitizeOcrNoise } from "./ingredientText";

export interface OCRTextResult {
  rawText: string;
  fullText: string;
  hasIngredientHeading: boolean;
  blocks: {
    text: string;
    boundingBox?: { x: number; y: number; width: number; height: number };
  }[];
  processingTimeMs: number;
}

/** Sample labels remain available only for the manual-input development presets. */
export const OCR_TEST_PRESETS = [
  {
    id: "preset-peanut-cookies",
    title: "Peanut Butter Cookies (Contains Peanuts & Gluten)",
    text: "INGREDIENTS: Enriched wheat flour (flour, niacin, reduced iron), sugar, peanut butter (roasted peanuts, salt), vegetable oil, eggs, whey (milk), salt, baking soda. May contain traces of tree nuts and soy.",
  },
  {
    id: "preset-protein-bar",
    title: "Whey Protein Bar (Contains Dairy & Soy)",
    text: "INGREDIENTS: Protein blend (whey protein isolate, calcium caseinate), almond butter, chicory root fiber, dark chocolate coating (sugar, cocoa butter, soy lecithin), natural flavors, sea salt.",
  },
  {
    id: "preset-gf-chips",
    title: "Organic Tortilla Chips (Gluten-Free & Safe)",
    text: "INGREDIENTS: Organic stone ground yellow corn, organic sunflower oil, sea salt. Certified Gluten-Free. Free of peanuts, tree nuts, dairy, soy, and eggs.",
  },
  {
    id: "preset-asian-sauce",
    title: "Teriyaki Stir-Fry Sauce (Contains Soy, Wheat, Sesame)",
    text: "INGREDIENTS: Water, soy sauce (water, soybeans, wheat, salt), sugar, sesame oil, modified corn starch, ginger puree, garlic powder. Manufactured on equipment that also processes fish and shellfish.",
  },
];

/** Run Google ML Kit Text Recognition on the captured photo, entirely on device. */
export async function recognizeTextFromImage(
  imageUri: string,
): Promise<OCRTextResult> {
  if (!imageUri || Platform.OS === "web") {
    throw new Error(
      "OCR kamera hanya tersedia pada aplikasi Android atau iOS.",
    );
  }

  if (!NativeModules.TextRecognition) {
    throw new Error("ML_KIT_NATIVE_MODULE_MISSING");
  }

  const startedAt = Date.now();
  const recognized = await TextRecognition.recognize(imageUri);
  const fullText = recognized.text.trim();
  const extraction = extractIngredientText(fullText);

  return {
    rawText: extraction.text,
    fullText,
    hasIngredientHeading: extraction.hasHeading,
    blocks: recognized.blocks.map((block) => ({
      text: block.text,
      boundingBox: block.frame
        ? {
            x: block.frame.left,
            y: block.frame.top,
            width: block.frame.width,
            height: block.frame.height,
          }
        : undefined,
    })),
    processingTimeMs: Date.now() - startedAt,
  };
}

/** Normalize whitespace and sanitize OCR artifacts without altering chemical names. */
export function cleanOCRText(text: string): string {
  return sanitizeOcrNoise(
    text
      .replace(/[\r\n]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}
