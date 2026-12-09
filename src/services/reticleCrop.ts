export interface Size2D {
  width: number;
  height: number;
}

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

export interface ReticleCropInput {
  photoSize: Size2D;
  previewSize: Size2D;
  reticleRect: Rect2D;
  paddingRatio?: number;
}

// Petakan koordinat kotak bidik layar (aspect-fill) ke area piksel foto asli.
export function calculateReticleCropRect({
  photoSize,
  previewSize,
  reticleRect,
  paddingRatio = 0.08,
}: ReticleCropInput): CropRect | null {
  if (
    photoSize.width <= 0 ||
    photoSize.height <= 0 ||
    previewSize.width <= 0 ||
    previewSize.height <= 0 ||
    reticleRect.width <= 0 ||
    reticleRect.height <= 0
  ) {
    return null;
  }

  const previewIsLandscape = previewSize.width > previewSize.height;
  const photoIsLandscape = photoSize.width > photoSize.height;
  const effectivePhoto: Size2D =
    previewIsLandscape !== photoIsLandscape && photoSize.width !== photoSize.height
      ? { width: photoSize.height, height: photoSize.width }
      : photoSize;

  const previewAspect = previewSize.width / previewSize.height;
  const photoAspect = effectivePhoto.width / effectivePhoto.height;

  let scale: number;
  let offsetX = 0;
  let offsetY = 0;

  if (photoAspect > previewAspect) {
    scale = effectivePhoto.height / previewSize.height;
    offsetX = (effectivePhoto.width - previewSize.width * scale) / 2;
  } else {
    scale = effectivePhoto.width / previewSize.width;
    offsetY = (effectivePhoto.height - previewSize.height * scale) / 2;
  }

  const padX = reticleRect.width * paddingRatio;
  const padY = reticleRect.height * paddingRatio;

  const rawLeft = offsetX + (reticleRect.x - padX) * scale;
  const rawTop = offsetY + (reticleRect.y - padY) * scale;
  const rawRight = offsetX + (reticleRect.x + reticleRect.width + padX) * scale;
  const rawBottom = offsetY + (reticleRect.y + reticleRect.height + padY) * scale;

  const left = Math.max(0, Math.min(effectivePhoto.width - 1, Math.floor(rawLeft)));
  const top = Math.max(0, Math.min(effectivePhoto.height - 1, Math.floor(rawTop)));
  const right = Math.max(left + 1, Math.min(effectivePhoto.width, Math.ceil(rawRight)));
  const bottom = Math.max(top + 1, Math.min(effectivePhoto.height, Math.ceil(rawBottom)));

  const width = right - left;
  const height = bottom - top;

  if (width < 2 || height < 2) {
    return null;
  }

  return {
    originX: left,
    originY: top,
    width,
    height,
  };
}

// Batas resolusi maksimum agar inferensi ML cepat namun huruf kecil tetap tajam.
export const MAX_OCR_DIMENSION = 1440;

// Hitung ukuran resize proporsional jika sisi terpanjang melebihi batas maksimum.
export function calculateResizedDimensions(
  width: number,
  height: number,
  maxDimension = MAX_OCR_DIMENSION
): { width?: number; height?: number } | null {
  if (width <= 0 || height <= 0 || maxDimension <= 0) return null;
  if (width <= maxDimension && height <= maxDimension) return null;

  if (width >= height) {
    return { width: maxDimension };
  }
  return { height: maxDimension };
}
