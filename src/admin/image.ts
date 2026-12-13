/**
 * Prepares a phone photo for the shop before it is uploaded: turned the right way up
 * (EXIF orientation), at most 1400 px on the long side, WebP (JPEG where the browser
 * cannot encode WebP), and well under the 4 MB upload limit.
 */

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 1400;

export type PreparedPhoto = { blob: Blob; width: number; height: number };

export class PhotoError extends Error {
  constructor(readonly reason: "unreadable" | "too_big") {
    super(reason);
  }
}

type Source = { image: CanvasImageSource; width: number; height: number; release: () => void };

async function decode(file: Blob): Promise<Source> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Older browsers reject the options object or the format; try an <img> below.
    }
  }
  // Browsers apply EXIF orientation to <img> by default (CSS image-orientation: from-image).
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new PhotoError("unreadable");
  }
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const source = await decode(file);
  try {
    if (!source.width || !source.height) throw new PhotoError("unreadable");

    let side = MAX_SIDE;
    // Try smaller sizes / lower quality until it fits (a 1400 px WebP is normally ~200 KB).
    for (let attempt = 0; attempt < 4; attempt++) {
      const scale = Math.min(1, side / Math.max(source.width, source.height));
      const width = Math.max(1, Math.round(source.width * scale));
      const height = Math.max(1, Math.round(source.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new PhotoError("unreadable");
      ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background, not black
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(source.image, 0, 0, width, height);

      const quality = attempt === 0 ? 0.82 : 0.72;
      let blob = await encode(canvas, "image/webp", quality);
      // Safari versions without a WebP encoder silently return PNG; use JPEG instead.
      if (!blob || blob.type !== "image/webp") blob = await encode(canvas, "image/jpeg", quality + 0.03);
      if (!blob || (blob.type !== "image/webp" && blob.type !== "image/jpeg")) throw new PhotoError("unreadable");

      canvas.width = 0; // free the pixels right away on low-memory phones
      canvas.height = 0;

      if (blob.size <= MAX_UPLOAD_BYTES) return { blob, width, height };
      side = Math.round(side * 0.75);
    }
    throw new PhotoError("too_big");
  } finally {
    source.release();
  }
}
