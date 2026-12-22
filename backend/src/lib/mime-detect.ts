/**
 * Magic-byte (file signature) verification from a buffer.
 *
 * The Content-Type header is trivially spoofable, so we read the first few bytes
 * and check they match the claimed type. A file that announces itself as a PDF
 * but is actually an executable never enters the workspace.
 *
 * Returns the detected MIME type, or null when the bytes don't match any known
 * signature.
 */
export function detectMimeTypeFromBuffer(buffer: Buffer, claimedMime: string): string | null {
  if (buffer.length < 4) return null;

  // PDF: %PDF
  if (buffer.subarray(0, 4).equals(Buffer.from([0x25, 0x50, 0x44, 0x46]))) return "application/pdf";

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return "image/png";

  // GIF: GIF87a or GIF89a
  if (buffer.subarray(0, 6).toString("ascii").startsWith("GIF8")) return "image/gif";

  // RIFF....WEBP (WebP)
  if (
    buffer.subarray(0, 4).equals(Buffer.from([0x52, 0x49, 0x46, 0x46])) && // "RIFF"
    buffer.subarray(8, 12).equals(Buffer.from([0x57, 0x45, 0x42, 0x50])) // "WEBP"
  )
    return "image/webp";

  // Common WhatsApp audio containers and codecs.
  if (buffer.subarray(0, 4).toString("ascii") === "OggS" && (claimedMime === "audio/ogg" || claimedMime === "audio/opus")) return claimedMime;
  if (buffer.subarray(0, 3).toString("ascii") === "ID3" || (buffer[0] === 0xff && buffer[1] !== undefined && (buffer[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WAVE") return "audio/wav";
  // ISO Base Media File Format (M4A / MP4). WhatsApp accepts audio/mp4 and video/mp4.
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp" && (claimedMime === "audio/mp4" || claimedMime === "video/mp4")) return claimedMime;
  if (buffer[0] === 0xff && buffer[1] === 0xf1 && claimedMime === "audio/aac") return "audio/aac";

  // OLE2 compound document (DOC, XLS — legacy MS Office)
  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
    )
  )
    return "application/msword";

  // ZIP archive (DOCX, XLSX are ZIP-based OOXML)
  if (
    buffer[0] === 0x50 && buffer[1] === 0x4b && (buffer[2] === 0x03 || buffer[2] === 0x05) && (buffer[3] === 0x04 || buffer[3] === 0x06)
  ) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }

  // Plain text (CSV / TXT) — check for printable ASCII/UTF-8 with no binary control chars
  const sample = buffer.subarray(0, Math.min(buffer.length, 512));
  let isText = true;
  for (let i = 0; i < sample.length; i++) {
    const byte = sample[i];
    // Allow tab (9), newline (10), carriage return (13), printable ASCII (32-126),
    // and common UTF-8 continuation bytes (128+). Reject other control chars (0-8, 11, 12, 14-31).
    if (byte < 9 || (byte > 13 && byte < 32)) {
      isText = false;
      break;
    }
  }
  if (isText) return "text/plain";

  return null;
}