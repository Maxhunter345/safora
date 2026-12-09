import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  calculateResizedDimensions,
  CropRect,
  MAX_OCR_DIMENSION,
} from './reticleCrop';

export {
  calculateResizedDimensions,
  calculateReticleCropRect,
  MAX_OCR_DIMENSION,
  type CropRect,
  type Rect2D,
  type ReticleCropInput,
  type Size2D,
} from './reticleCrop';

// Potong foto ke area kotak bidik dan perkecil resolusinya sebelum masuk OCR.
export async function cropImageToRect(
  imageUri: string,
  cropRect: CropRect,
  maxDimension = MAX_OCR_DIMENSION,
): Promise<string> {
  const context = ImageManipulator.manipulate(imageUri);
  context.crop(cropRect);

  const resizeTarget = calculateResizedDimensions(
    cropRect.width,
    cropRect.height,
    maxDimension,
  );
  if (resizeTarget) {
    context.resize(resizeTarget);
  }

  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.85,
    format: SaveFormat.JPEG,
  });
  return saved.uri;
}
