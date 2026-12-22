/**
 * Image loader for printed PDFs (cover photos, day photos).
 *
 * Accepts a `data:` URL or a public `http(s)` PNG/JPEG link and returns the
 * bytes pdfkit can embed. Any failure — bad URL, slow host, wrong file type,
 * oversized file — returns null so the PDF still renders without the photo.
 */

const SUPPORTED_IMAGE = /^image\/(png|jpe?g)/i;
const MAX_IMAGE_BYTES = 5_000_000;
const FETCH_TIMEOUT_MS = 5000;

/**
 * Draws an image into an exact x/y/width/height box, cropping the overflow on
 * both sides (like CSS object-fit: cover). pdfkit's built-in image sizing keeps
 * the aspect ratio, so the crop is done here with a clipped canvas.
 */
export function drawCoverImage(
  doc: PDFKit.PDFDocument,
  image: Buffer,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  let saved = false;
  try {
    const opener = doc as unknown as {
      openImage: (source: Buffer) => { width: number; height: number };
    };
    const opened = opener.openImage(image);
    if (!opened.width || !opened.height) return false;
    const scale = Math.max(width / opened.width, height / opened.height);
    const drawWidth = opened.width * scale;
    const drawHeight = opened.height * scale;
    const offsetX = x - (drawWidth - width) / 2;
    const offsetY = y - (drawHeight - height) / 2;
    doc.save();
    saved = true;
    doc.rect(x, y, width, height).clip();
    doc.image(image, offsetX, offsetY, { width: drawWidth, height: drawHeight });
    doc.restore();
    return true;
  } catch {
    if (saved) {
      try {
        doc.restore();
      } catch {
        /* ignore */
      }
    }
    return false;
  }
}

export async function loadPdfImage(url: unknown): Promise<Buffer | null> {
  if (typeof url !== "string") return null;
  const value = url.trim();
  if (!value) return null;
  try {
    if (value.startsWith("data:")) {
      const comma = value.indexOf(",");
      if (comma === -1) return null;
      const meta = value.slice(5, comma);
      if (!SUPPORTED_IMAGE.test(meta)) return null;
      const payload = value.slice(comma + 1);
      const buffer = Buffer.from(payload, /;base64/i.test(meta) ? "base64" : "utf8");
      return buffer.length > 0 && buffer.length <= MAX_IMAGE_BYTES ? buffer : null;
    }
    if (!/^https?:\/\//i.test(value)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(value, { signal: controller.signal });
      if (!response.ok) return null;
      const contentType = response.headers.get("content-type") ?? "";
      // Some CDNs serve a generic type; accept the bytes and let pdfkit decide.
      if (contentType && !SUPPORTED_IMAGE.test(contentType) && !/^application\/octet-stream/i.test(contentType)) {
        return null;
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      return buffer.length > 0 && buffer.length <= MAX_IMAGE_BYTES ? buffer : null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}
