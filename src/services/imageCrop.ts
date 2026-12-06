import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { CropRect } from './reticleCrop';

export {
  calculateReticleCropRect,
  type CropRect,
  type Rect2D,
  type ReticleCropInput,
  type Size2D,
} from './reticleCrop';

export async function cropImageToRect(
  imageUri: string,
  cropRect: CropRect,
): Promise<string> {
  const context = ImageManipulator.manipulate(imageUri);
  context.crop(cropRect);
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.9,
    format: SaveFormat.JPEG,
  });
  return saved.uri;
}
