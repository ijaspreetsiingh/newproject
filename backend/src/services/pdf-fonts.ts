import fs from "node:fs";
import path from "node:path";

/**
 * Embedded PDF fonts.
 *
 * pdfkit's built-in Helvetica is a WinAnsi (single-byte) font, so it has no
 * glyph for characters an Indian travel document actually uses — most visibly
 * the rupee sign (₹). pdfkit did not fail; it silently encoded ₹ as the two
 * bytes `0x20 0xb9` ("space" + "¹"), so every amount printed as garbled text
 * like " ¹1,000" in the downloaded PDF while the on-screen HTML preview (which
 * uses a real system font) looked perfect. The same applied to the arrow, tick
 * and emoji characters that get copied into a day-wise plan.
 *
 * The fix is to embed a Unicode TrueType font that carries those glyphs. Every
 * PDF generator calls `usePdfFonts(doc)` immediately after it creates its
 * document. That registers the embedded font and transparently redirects the
 * existing `font("Helvetica")` / `font("Helvetica-Bold")` calls onto it, so no
 * layout code had to change. Text is also passed through `sanitizePdfText`, so a
 * glyph the font genuinely lacks (an emoji) is dropped instead of printing as an
 * empty box.
 *
 * When the font files are absent (a stripped-down deployment) everything falls
 * back to the previous standard fonts — documents still render, exactly as before.
 */

/** Where the bundled fonts may live, in resolution order. */
const FONT_DIRS = [
  path.resolve(process.cwd(), "assets", "fonts"),
  path.resolve(__dirname, "..", "..", "assets", "fonts"),
  path.resolve(__dirname, "..", "..", "..", "assets", "fonts"),
];

function findFont(fileName: string): string | null {
  for (const dir of FONT_DIRS) {
    const candidate = path.join(dir, fileName);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

const REGULAR_FILE = findFont("NotoSans-Regular.ttf");
const BOLD_FILE = findFont("NotoSans-Bold.ttf");

/** pdfkit font names to use; the standard names when nothing was bundled. */
const REGULAR = REGULAR_FILE ? "PdfBody" : "Helvetica";
const BOLD = BOLD_FILE ? "PdfBody-Bold" : "Helvetica-Bold";

/** The standard font names pages already call, mapped onto the embedded pair. */
const STANDARD_ALIASES: Record<string, string> = {
  Helvetica: REGULAR,
  "Helvetica-Bold": BOLD,
  // No italic is bundled; the regular weight is a closer match than a missing font.
  "Helvetica-Oblique": REGULAR,
  "Helvetica-BoldOblique": BOLD,
};

/** Characters with a common ASCII equivalent, spelled out rather than dropped. */
const REPLACEMENTS: Array<[RegExp, string]> = [
  [/\u2192/g, "->"],
  [/\u2794/g, "->"],
  [/\u279D/g, "->"],
  [/\u21D2/g, "=>"],
  [/\u2190/g, "<-"],
  [/\u203A/g, ">"],
  [/\u2039/g, "<"],
  [/\u2713/g, "*"],
  [/\u2714/g, "*"],
];

/** Pictographs, emoji and most symbol blocks the embedded font has no glyph for. */
const UNSUPPORTED =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{FE0F}]/gu;

/** Replaces or removes characters the embedded font cannot draw. */
export function sanitizePdfText(input: string): string {
  let output = input;
  for (const [pattern, replacement] of REPLACEMENTS) output = output.replace(pattern, replacement);
  return output.replace(UNSUPPORTED, "");
}

let warnedMissing = false;

/**
 * Registers the embedded fonts on `doc` and redirects the standard font names
 * onto them. Safe to call on any pdfkit document; never throws.
 */
export function usePdfFonts(doc: PDFKit.PDFDocument): void {
  if (REGULAR_FILE && BOLD_FILE) {
    try {
      doc.registerFont(REGULAR, REGULAR_FILE);
      doc.registerFont(BOLD, BOLD_FILE);
    } catch {
      // Registration failed; fall through so the standard fonts still work.
    }
  } else if (!warnedMissing) {
    warnedMissing = true;
    console.warn(
      "[pdf-fonts] Embedded Unicode font not found in assets/fonts; PDFs fall back to the " +
        "standard Helvetica and characters such as ₹ may not render.",
    );
  }

  const originalFont = doc.font.bind(doc);
  (doc as unknown as { font: (...args: unknown[]) => unknown }).font = (
    name?: unknown,
    family?: unknown,
    size?: unknown,
  ) => {
    const resolved = typeof name === "string" ? STANDARD_ALIASES[name] ?? name : name;
    return (originalFont as (...args: unknown[]) => unknown)(resolved, family, size);
  };

  const originalText = doc.text.bind(doc);
  (doc as unknown as { text: (...args: unknown[]) => unknown }).text = (
    value?: unknown,
    ...rest: unknown[]
  ) => {
    const safe =
      typeof value === "string"
        ? sanitizePdfText(value)
        : Array.isArray(value)
          ? value.map((entry) => (typeof entry === "string" ? sanitizePdfText(entry) : entry))
          : value;
    return (originalText as (...args: unknown[]) => unknown)(safe, ...rest);
  };

  // Make the embedded regular the default font so any unqualified text uses it.
  if (REGULAR_FILE) doc.font(REGULAR);
}
