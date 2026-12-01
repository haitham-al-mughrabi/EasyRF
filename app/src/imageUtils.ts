// Raster images the system webview renders natively. Everything else
// (tiff/heic/psd/raw/…) falls through to the binary placeholder card.
// SVG stays a text file: it opens in the editor so its source is editable.
// Extracted from ImageViewer.tsx so ImageViewer.tsx only exports components
// (Fast Refresh: consistent-components-exports).
const IMAGE_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
};

export function imageMimeFor(path: string): string | null {
  const dot = path.lastIndexOf(".");
  const ext = dot === -1 ? "" : path.slice(dot).toLowerCase();
  return IMAGE_MIME[ext] ?? null;
}

export function isImageFile(path: string): boolean {
  return imageMimeFor(path) != null;
}
