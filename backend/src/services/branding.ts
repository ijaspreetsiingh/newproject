import { prisma } from "../lib/prisma";

/**
 * Organisation branding, resolved once and shared by every printed document
 * (quotation, invoice, itinerary, voucher, brochure, purchase order) and the
 * customer portal.
 *
 * `Organization.logoUrl` and `Organization.brandColor` have always existed on
 * the model but were never read — documents shipped with a hardcoded accent and
 * an initials block. This module is the single source of truth so the agency's
 * real logo and colour appear everywhere, consistently.
 */

export type OrgBranding = {
  /** Display name, never empty (falls back to a generic label). */
  name: string;
  /** Two-letter fallback mark when there is no usable logo image. */
  initials: string;
  /** Agency accent colour as `#rrggbb`, or `""` when unset/invalid. */
  brandColor: string;
  /** Decoded PNG/JPEG bytes for pdfkit, or null when absent/unsupported. */
  logo: Buffer | null;
};

const FALLBACK_NAME = "Travel Company";
/** pdfkit can only decode PNG and JPEG — SVG/WEBP/GIF must fall back to initials. */
const SUPPORTED_IMAGE = /^image\/(png|jpe?g)/i;
/** Refuse absurdly large logos so a bad URL cannot stall a PDF render. */
const MAX_LOGO_BYTES = 2_000_000;
const FETCH_TIMEOUT_MS = 4000;

/** "Blue Lagoon Travels" → "BL". Always at least one character. */
export function initialsOf(name: string): string {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
  return initials || "T";
}

/** True for a 3- or 6-digit hex colour such as `#fff` or `#1f4d44`. */
export function isHexColor(value: string | null | undefined): boolean {
  return typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

/** Normalises `#abc` → `#aabbcc` so downstream maths is consistent. */
export function normaliseHex(value: string): string {
  const hex = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(hex)) {
    return `#${hex[1]!}${hex[1]!}${hex[2]!}${hex[2]!}${hex[3]!}${hex[3]!}`;
  }
  return hex;
}

/**
 * Mixes a hex colour toward white. `amount` 0 keeps the colour, 1 is white.
 * Used to derive a soft section band from the agency accent so the document
 * stays coherent when an agency picks an arbitrary brand colour.
 */
export function lighten(value: string, amount: number): string {
  const hex = normaliseHex(value);
  if (!/^#[0-9a-f]{6}$/.test(hex)) return "#f3f4f6";
  const ratio = Math.min(1, Math.max(0, amount));
  const channel = (index: number) => {
    const original = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
    const mixed = Math.round(original + (255 - original) * ratio);
    return mixed.toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(1)}${channel(2)}`;
}

/**
 * Picks the darker of black/white to print on top of `background`, so text on
 * an arbitrary brand colour is always legible.
 */
export function readableOn(background: string): string {
  const hex = normaliseHex(background);
  if (!/^#[0-9a-f]{6}$/.test(hex)) return "#ffffff";
  const luma =
    0.299 * parseInt(hex.slice(1, 3), 16) +
    0.587 * parseInt(hex.slice(3, 5), 16) +
    0.114 * parseInt(hex.slice(5, 7), 16);
  return luma > 165 ? "#17191a" : "#ffffff";
}

/** Decodes a `data:`/`http(s):` PNG or JPEG into bytes pdfkit can embed. */
async function fetchLogoBuffer(url: string): Promise<Buffer | null> {
  const value = url.trim();
  try {
    if (value.startsWith("data:")) {
      const comma = value.indexOf(",");
      if (comma === -1) return null;
      const meta = value.slice(5, comma);
      if (!SUPPORTED_IMAGE.test(meta)) return null;
      const payload = value.slice(comma + 1);
      const buffer = Buffer.from(payload, /;base64/i.test(meta) ? "base64" : "utf8");
      return buffer.length > 0 && buffer.length <= MAX_LOGO_BYTES ? buffer : null;
    }
    if (!/^https?:\/\//i.test(value)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(value, { signal: controller.signal });
      if (!response.ok) return null;
      if (!SUPPORTED_IMAGE.test(response.headers.get("content-type") ?? "")) return null;
      const buffer = Buffer.from(await response.arrayBuffer());
      return buffer.length > 0 && buffer.length <= MAX_LOGO_BYTES ? buffer : null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // A broken logo URL must never break document generation.
    return null;
  }
}

/** Resolves an organisation's printable branding. Never throws. */
export async function loadOrgBranding(organizationId: string): Promise<OrgBranding> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { name: true, logoUrl: true, brandColor: true },
  });
  const name = organization?.name?.trim() || FALLBACK_NAME;
  const rawColor = (organization?.brandColor ?? "").trim();
  const logoUrl = (organization?.logoUrl ?? "").trim();
  return {
    name,
    initials: initialsOf(name),
    brandColor: isHexColor(rawColor) ? normaliseHex(rawColor) : "",
    logo: logoUrl ? await fetchLogoBuffer(logoUrl) : null,
  };
}

/**
 * Draws the logo block at `(x, y)` in a `size × size` box: the real logo image
 * when available, otherwise a coloured square with the initials. Shared by all
 * PDFs so every document carries the same masthead mark.
 */
export function drawBrandMark(
  doc: PDFKit.PDFDocument,
  branding: OrgBranding,
  options: { x: number; y: number; size: number; accent: string; onAccent: string },
): void {
  const { x, y, size, accent, onAccent } = options;
  if (branding.logo) {
    try {
      doc.image(branding.logo, x, y, { fit: [size, size] });
      return;
    } catch {
      // Corrupt/unsupported image — fall through to the initials block.
    }
  }
  doc.rect(x, y, size, size).fill(accent);
  doc
    .fillColor(onAccent)
    .font("Helvetica-Bold")
    .fontSize(Math.round(size * 0.42))
    .text(branding.initials, x, y + size * 0.3, { width: size, align: "center" });
}
