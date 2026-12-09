import TextRecognition from "@react-native-ml-kit/text-recognition";
import { NativeModules, Platform } from "react-native";
import { extractIngredientText } from "./ingredientText";
import { cropImageToRect, CropRect } from "./imageCrop";
import { correctOcrText } from "./symSpellCorrector";

export interface OCRTextResult {
  rawText: string;
  ingredientsText: string;
  precautionaryText: string;
  fullText: string;
  hasIngredientHeading: boolean;
  wasCropped: boolean;
  blocks: {
    text: string;
    boundingBox?: { x: number; y: number; width: number; height: number };
  }[];
  processingTimeMs: number;
}

export interface RecognizeImageOptions {
  cropRect?: CropRect | null;
  extraDictionaryWords?: string[];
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

// Jalankan pipeline OCR on-device: crop gambar, inferensi ML Kit, ekstraksi komposisi, dan koreksi typo.
export async function recognizeTextFromImage(
  imageUri: string,
  options?: RecognizeImageOptions,
): Promise<OCRTextResult> {
  if (!imageUri || Platform.OS === "web") {
    throw new Error(
      "OCR kamera hanya tersedia pada aplikasi Android atau iOS.",
    );
  }

  // Pastikan modul native Google ML Kit tersedia (tidak jalan di Expo Go).
  if (!NativeModules.TextRecognition) {
    throw new Error("ML_KIT_NATIVE_MODULE_MISSING");
  }

  const startedAt = Date.now();
  let targetUri = imageUri;
  let wasCropped = false;

  if (options?.cropRect) {
    try {
      targetUri = await cropImageToRect(imageUri, options.cropRect);
      wasCropped = true;
    } catch (cropError) {
      // Jika crop gagal (misalnya mismatch EXIF), gunakan foto penuh sebagai cadangan.
      console.warn("[OCR] Reticle crop failed, falling back to full photo", cropError);
    }
  }

  // Jalankan model deep learning Google ML Kit secara lokal di perangkat.
  const recognized = await TextRecognition.recognize(targetUri);
  const fullText = recognized.text.trim();
  // Pisahkan bagian komposisi dari teks pengganggu, lalu perbaiki typo OCR dengan SymSpell.
  const extraction = extractIngredientText(fullText);
  const correctedIngredients = correctOcrText(
    extraction.ingredientsText,
    options?.extraDictionaryWords,
  );
  const correctedPrecautionary = correctOcrText(
    extraction.precautionaryText,
    options?.extraDictionaryWords,
  );
  const combinedText = [correctedIngredients, correctedPrecautionary]
    .filter(Boolean)
    .join(" ")
    .trim();

  return {
    rawText: combinedText,
    ingredientsText: correctedIngredients,
    precautionaryText: correctedPrecautionary,
    fullText,
    hasIngredientHeading: extraction.hasHeading,
    wasCropped,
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
