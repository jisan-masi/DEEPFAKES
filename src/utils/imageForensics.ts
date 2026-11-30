export interface ImageMetadataSummary {
  width: number;
  height: number;
  fileSizeBytes: number;
  mimeType: string;
  hasExifHeader: boolean;
  detectedSoftware: string | null;
  cameraHint: string | null;
  aiMarkersFound: string[];
  note: string;
}

const AI_AND_EDITOR_KEYWORDS = [
  'photoshop',
  'gimp',
  'midjourney',
  'stable diffusion',
  'dall-e',
  'comfyui',
  'automatic1111',
  'adobe firefly',
  'c2pa',
  'imagen',
  'leonardo',
  'runway',
  'canva',
  'lightroom',
];

function extractAsciiStrings(bytes: Uint8Array, maxScanBytes = 96000): string {
  const limit = Math.min(bytes.length, maxScanBytes);
  let current = '';
  const chunks: string[] = [];

  for (let i = 0; i < limit; i++) {
    const code = bytes[i];
    if (code >= 32 && code <= 126) {
      current += String.fromCharCode(code);
    } else {
      if (current.length >= 4) {
        chunks.push(current);
      }
      current = '';
    }
  }
  if (current.length >= 4) {
    chunks.push(current);
  }
  return chunks.join(' ');
}

function hasJpegExifMarker(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return false;
  }
  const limit = Math.min(bytes.length - 6, 65536);
  for (let i = 2; i < limit; i++) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xe1) {
      const header = String.fromCharCode(
        bytes[i + 4],
        bytes[i + 5],
        bytes[i + 6],
        bytes[i + 7],
      );
      if (header === 'Exif') {
        return true;
      }
    }
  }
  return false;
}

export async function inspectImageMetadata(
  previewUrl: string,
  mimeType: string,
  fileSizeBytes: number,
  rawBuffer?: ArrayBuffer,
): Promise<ImageMetadataSummary> {
  const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = previewUrl;
  });

  let bytes: Uint8Array | null = null;
  if (rawBuffer) {
    bytes = new Uint8Array(rawBuffer);
  } else {
    try {
      const res = await fetch(previewUrl);
      const buf = await res.arrayBuffer();
      bytes = new Uint8Array(buf);
    } catch {
      bytes = null;
    }
  }

  let hasExifHeader = false;
  const aiMarkersFound: string[] = [];
  let detectedSoftware: string | null = null;
  let cameraHint: string | null = null;

  if (bytes) {
    hasExifHeader = hasJpegExifMarker(bytes);
    const asciiText = extractAsciiStrings(bytes).toLowerCase();

    for (const keyword of AI_AND_EDITOR_KEYWORDS) {
      if (asciiText.includes(keyword)) {
        aiMarkersFound.push(keyword);
      }
    }

    if (aiMarkersFound.length > 0) {
      detectedSoftware = aiMarkersFound[0];
    }

    const commonCameras = ['apple', 'iphone', 'samsung', 'pixel', 'canon', 'nikon', 'sony', 'fujifilm'];
    for (const cam of commonCameras) {
      if (asciiText.includes(cam)) {
        cameraHint = cam.charAt(0).toUpperCase() + cam.slice(1);
        break;
      }
    }
  }

  let note =
    'No camera EXIF header found. Social media apps normally strip EXIF on upload, and AI generators also omit camera metadata.';
  if (aiMarkersFound.length > 0) {
    note = `Embedded metadata references editing or AI tooling (${aiMarkersFound.join(', ')}).`;
  } else if (hasExifHeader && cameraHint) {
    note = `EXIF header present with device signature (${cameraHint}). Note that EXIF tags can still be edited or copied.`;
  } else if (hasExifHeader) {
    note = 'EXIF metadata header is present in this file.';
  }

  return {
    width: dimensions.width,
    height: dimensions.height,
    fileSizeBytes,
    mimeType,
    hasExifHeader,
    detectedSoftware,
    cameraHint,
    aiMarkersFound,
    note,
  };
}

export type ForensicFilterMode = 'original' | 'edges' | 'noise';

export async function renderForensicCanvas(
  sourceUrl: string,
  mode: Exclude<ForensicFilterMode, 'original'>,
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for forensic filter'));
    el.src = sourceUrl;
  });

  const maxSide = 720;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || 300) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D unavailable');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const srcData = ctx.getImageData(0, 0, width, height);
  const dstData = ctx.createImageData(width, height);
  const src = srcData.data;
  const dst = dstData.data;

  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2];
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      const outIdx = p * 4;

      if (mode === 'edges') {
        // Sobel edge gradient highlights pasted boundaries and sharpness mismatches
        const gx =
          -gray[p - width - 1] +
          gray[p - width + 1] -
          2 * gray[p - 1] +
          2 * gray[p + 1] -
          gray[p + width - 1] +
          gray[p + width + 1];
        const gy =
          -gray[p - width - 1] -
          2 * gray[p - width] -
          gray[p - width + 1] +
          gray[p + width - 1] +
          2 * gray[p + width] +
          gray[p + width + 1];
        const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 0.9);
        dst[outIdx] = Math.min(255, mag * 0.45);
        dst[outIdx + 1] = Math.min(255, mag * 0.85);
        dst[outIdx + 2] = Math.min(255, mag * 1.25);
        dst[outIdx + 3] = 255;
      } else {
        // High-frequency local residual reveals compression blocks & synthetic smoothing
        const mean =
          (gray[p - width] + gray[p + width] + gray[p - 1] + gray[p + 1] + gray[p]) / 5;
        const diff = Math.abs(gray[p] - mean) * 14;
        const val = Math.min(255, diff);
        dst[outIdx] = Math.min(255, val * 1.15);
        dst[outIdx + 1] = Math.min(255, val * 0.55);
        dst[outIdx + 2] = Math.min(255, 40 + val * 1.1);
        dst[outIdx + 3] = 255;
      }
    }
  }

  ctx.putImageData(dstData, 0, 0);
  return canvas.toDataURL('image/png');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
