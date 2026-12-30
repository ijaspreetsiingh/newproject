import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import QRCode from "qrcode";
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { NotFoundError } from "../lib/errors";
import { drawBrandMark, isHexColor, lighten, loadOrgBranding, normaliseHex, readableOn } from "./branding";
import { drawCoverImage, loadPdfImage } from "./pdf-image";
import {
  composeCompanyAddress,
  parseOrgSettings,
  readAboutCompany,
  readBrandingSettings,
} from "./org-settings";

const VALIDITY_DAYS = 15;

/**
 * The designs an agency can pick for its quotation. The text, the numbers and
 * the layout never change — only the colours do, so a themed quote is the same
 * honest document in the agency's colours.
 */
export type QuoteTheme = {
  key: string;
  label: string;
  /** Headings, masthead block and the total row. */
  accent: string;
  /** Section bars and the amount-in-words strip. */
  band: string;
  /** Text printed on top of `accent`. */
  onAccent: string;
};

export const QUOTE_THEMES: QuoteTheme[] = [
  { key: "classic", label: "Classic", accent: "#2f5c50", band: "#f3efe6", onAccent: "#fbf8f2" },
  { key: "sunset", label: "Sunset", accent: "#b4472a", band: "#fdeee4", onAccent: "#fffaf6" },
  { key: "ocean", label: "Ocean", accent: "#1d4e6b", band: "#eaf2f6", onAccent: "#f5fbff" },
  { key: "forest", label: "Forest", accent: "#33573a", band: "#eef3ea", onAccent: "#f7fbf4" },
  { key: "midnight", label: "Midnight", accent: "#1f2439", band: "#ececf4", onAccent: "#f7f7fb" },
];

/** A stored theme key, or Classic when it is missing or unknown. */
export function quoteTheme(name: unknown): QuoteTheme {
  const key = typeof name === "string" ? name.trim().toLowerCase() : "";
  return QUOTE_THEMES.find((item) => item.key === key) ?? QUOTE_THEMES[0]!;
}

type Settings = {
  upiId?: string;
  gstin?: string;
  taxRegime?: string;
  /** The frontend saves taxRate; defaultTaxRate is the older key. */
  taxRate?: number;
  defaultTaxRate?: number;
  fxRates?: Record<string, number>;
};

type QuoteItem = {
  label: string;
  /** How many units (nights, pax, vehicles…). Default 1. */
  qty?: number;
  /** Price per unit. */
  rate: number;
  /** GST % this service attracts. Absent means the quote's own rate. */
  gstRate?: number;
};

export function quotationPdfItems(extra: Record<string, unknown>): QuoteItem[] {
  const canonicalItems = readTextArray(extra.quoteItems);
  const rawItems = canonicalItems.length ? canonicalItems : readTextArray(extra.items);
  return rawItems
    .filter((item) => Boolean(item) && typeof item === "object")
    .map((raw) => {
      const item = raw as Record<string, unknown>;
      const rate = Number(item.rate);
      const discount = Math.min(100, Math.max(0, Number(item.discount ?? item.disc ?? 0) || 0));
      const tax = Number(item.gstRate ?? item.tax);
      return {
        label: String(item.label ?? item.desc ?? item.description ?? "Package component")
          .trim()
          .slice(0, 90),
        qty: Number(item.qty) > 0 ? Number(item.qty) : 1,
        rate: Math.max(0, rate) * (1 - discount / 100),
        ...(Number.isFinite(tax) && tax >= 0 ? { gstRate: Math.min(50, tax) } : {}),
      };
    })
    .filter((item) => Number.isFinite(item.rate) && item.rate >= 0);
}

export function quotationPdfPlanDays(extra: Record<string, unknown>) {
  const canonicalDays = readTextArray(extra.itinerary);
  const rawDays = canonicalDays.length ? canonicalDays : readTextArray(extra.itineraryDays);
  return rawDays
    .map((entry) => {
      const day = (entry ?? {}) as Record<string, unknown>;
      const activities = Array.isArray(day.activities)
        ? day.activities.filter((item): item is string => typeof item === "string").join(", ")
        : typeof day.activities === "string"
          ? day.activities
          : "";
      const detail = [
        day.detail ?? day.description ?? day.desc,
        activities ? `Activities: ${activities}` : "",
        day.meals ? `Meals: ${String(day.meals)}` : "",
        day.hotel ? `Stay: ${String(day.hotel)}` : "",
        day.transport ? `Transport: ${String(day.transport)}` : "",
      ]
        .map((part) => String(part ?? "").trim())
        .filter(Boolean)
        .join(" · ");
      return {
        title: String(day.title ?? "").trim().slice(0, 90),
        detail: detail.slice(0, 600),
      };
    })
    .filter((day) => day.title.length > 0 || day.detail.length > 0);
}

/**
 * A real, professional travel quotation PDF. Not a bare number — a document a
 * customer can sign off on:
 *   · company masthead with logo block and GSTIN
 *   · quote number, issue date and a hard validity date
 *   · itemised packages (hotels, flights, transport, sightseeing…)
 *   · tax, total, amount in words
 *   · terms, inclusions/exclusions and a signature block
 */
export async function generateQuotationPdf(input: {
  organizationId: string;
  reference: string;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument }> {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });
  if (!organization) throw new NotFoundError("Organization");

  const record = await prisma.record.findFirst({
    where: {
      organizationId: input.organizationId,
      reference: input.reference,
      deletedAt: null,
    },
    include: {
      lineItems: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      quoteOptions: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { lines: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
      },
    },
  });
  if (!record) throw new NotFoundError("Quotation record");

  const settings = parseJson<Settings>(organization.settings, {});
  const rawSettings = parseOrgSettings(organization.settings);
  const about = readAboutCompany(rawSettings);
  const brandingSettings = readBrandingSettings(rawSettings);
  const taxRate =
    typeof settings.taxRate === "number"
      ? settings.taxRate
      : typeof settings.defaultTaxRate === "number"
        ? settings.defaultTaxRate
        : 5;
  const currency = record.currency || organization.currency || "INR";

  const extra = parseJson<Record<string, unknown>>(record.extra, {});
  // UPI id for the payment QR. Prefer the value stored on the quotation (Bank tab),
  // then organisation settings, then a sensible default so the QR is always useful.
  const upiId =
    (typeof extra.upiId === "string" && extra.upiId.trim()) ||
    (typeof settings.upiId === "string" && settings.upiId.trim()) ||
    "";
  // The agency's chosen design. Unknown keys fall back to Classic rather than
  // failing the document. When the quote carries no explicit theme, the
  // organisation's brand colour (if set) becomes the accent so proposals arrive
  // in the agency's own colours by default.
  const explicitThemeKey = typeof extra.quoteTheme === "string" ? extra.quoteTheme.trim() : "";
  const theme: QuoteTheme = explicitThemeKey
    ? quoteTheme(explicitThemeKey)
    : isHexColor(organization.brandColor)
      ? {
          key: "brand",
          label: "Brand",
          accent: normaliseHex(organization.brandColor),
          band: lighten(organization.brandColor, 0.9),
          onAccent: readableOn(normaliseHex(organization.brandColor)),
        }
      : quoteTheme(undefined);
  const serverLineItems = (record.lineItems as unknown as Array<Record<string, unknown>>)
    .filter((line) => !line["optionId"] && line["kind"] === "item")
    .map((line) => {
      const qty = Number(line["quantity"]) > 0 ? Number(line["quantity"]) : 1;
      const rate = Number(line["rate"]) >= 0 ? Number(line["rate"]) : 0;
      const tax = Number(line["taxRate"]);
      return {
        label: String(line["description"] ?? "Package component").trim().slice(0, 90),
        qty,
        rate,
        ...(Number.isFinite(tax) && tax >= 0 ? { gstRate: Math.min(50, tax) } : {}),
      };
    })
    .filter((item) => Number.isFinite(item.rate) && item.rate >= 0);
  const usingServerLines = serverLineItems.length > 0;
  const items = usingServerLines ? serverLineItems : quotationPdfItems(extra);
  // No line items maintained? The quoted amount stands as one package line.
  if (items.length === 0 && record.amount > 0) {
    items.push({
      label:
        record.detail?.slice(0, 120) ||
        `Complete trip package — ${record.destination || "as discussed"}`,
      qty: 1,
      rate: record.amount,
    });
  }

  // The day-by-day plan, inclusions and exclusions travel with the quote so a
  // customer can read what they are paying for, not just the total.
  const planDays = quotationPdfPlanDays(extra);
  const inclusions = readStringList(extra.inclusions);
  const exclusions = readStringList(extra.exclusions);
  // A quote can carry the other plans the traveller was shown. Server options
  // (Budget/Standard/Luxury) win over the legacy extra.options array.
  const serverAlternatives = (record.quoteOptions as unknown as Array<Record<string, unknown>>)
    .map((option) => ({
      name: String(option["name"] ?? "").trim().slice(0, 40),
      days: Array.isArray(extra.itineraryDays) ? extra.itineraryDays.length : 0,
      travellers: record.pax && record.pax > 0 ? record.pax : 2,
      price: Number(option["total"]) > 0 ? Number(option["total"]) : null,
    }))
    .filter((option) => option.name.length > 0)
    .slice(0, 6);
  const alternatives =
    serverAlternatives.length > 0 ? serverAlternatives : readQuoteAlternatives(extra);
  const planTerms =
    (typeof extra.terms === "string" ? extra.terms.trim() : "") ||
    brandingSettings.terms ||
    "";
  const subtotal = items.reduce((sum, item) => sum + item.qty! * item.rate, 0);
  // Each service is taxed at its own rate. A quote that mixes an air ticket at
  // 5% with a hotel at 18% must not put both under one number — the customer
  // signs this document, and the GST on it has to be defensible.
  const taxByRate = new Map<number, number>();
  for (const item of items) {
    const rate = item.gstRate ?? taxRate;
    const lineTax = (item.qty! * item.rate * rate) / 100;
    taxByRate.set(rate, (taxByRate.get(rate) ?? 0) + lineTax);
  }
  const taxAmount =
    Math.round([...taxByRate.values()].reduce((sum, value) => sum + value, 0) * 100) / 100;
  const taxRateLabel =
    [...taxByRate.keys()]
      .sort((a, b) => a - b)
      .map((rate) => `${rate}%`)
      .join(" + ") || `${taxRate}%`;
  // Server-priced quotes include TCS/rounding in their stored total, so use the
  // stored total when line items came from the database.
  const grandTotal =
    usingServerLines && record.amount > 0
      ? record.amount
      : subtotal + taxAmount;

  const issueDate = record.date ? new Date(record.date) : new Date();
  const validUntil = new Date(issueDate);
  validUntil.setDate(validUntil.getDate() + VALIDITY_DAYS);
  // A package can carry its own validity window; that beats the default.
  const validTo =
    typeof extra.validTo === "string"
      ? extra.validTo
      : typeof extra.validUntil === "string"
        ? extra.validUntil
        : "";
  if (validTo.trim()) {
    const packageValidTo = new Date(validTo);
    if (!Number.isNaN(packageValidTo.getTime())) validUntil.setTime(packageValidTo.getTime());
  }
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  // A proposal is a soft, no-commitment pitch; a quotation is a priced offer.
  const isProposal = extra.docKind === "proposal";
  const docTitle = isProposal ? "TRAVEL PROPOSAL" : "TRAVEL QUOTATION";

  // A destination cover photo makes the proposal feel like a real travel
  // document. Any of these keys may be set by the composer or an import.
  const coverImage = await loadPdfImage(
    extra["coverImage"] ?? extra["heroImage"] ?? extra["image"] ?? extra["quoteCover"],
  );

  const doc = new PDFDocument({ size: "A4", margin: 50, bufferPages: true });
  usePdfFonts(doc);
  const filename = `quotation-${record.reference}.pdf`;

  /* ---------------- Masthead: logo block + company ---------------- */
  const branding = await loadOrgBranding(input.organizationId);
  drawBrandMark(doc, branding, { x: 50, y: 44, size: 54, accent: theme.accent, onAccent: theme.onAccent });
  doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(19).text(organization.name, 118, 52);
  doc.fontSize(9).font("Helvetica").fillColor("#555555");
  let headY = 74;
  if (organization.legalName && organization.legalName.trim() !== organization.name.trim()) {
    doc.text(organization.legalName, 118, headY);
    headY += 12;
  }
  const companyAddress = composeCompanyAddress(organization, rawSettings);
  if (companyAddress) {
    doc.text(companyAddress, 118, headY, { width: 320 });
    headY += 12;
  }
  const contact: string[] = [];
  const gstin = settings.gstin || organization.gstin;
  if (gstin) contact.push(`GSTIN: ${gstin}`);
  if (about.pan) contact.push(`PAN: ${about.pan}`);
  if (about.cin) contact.push(`CIN: ${about.cin}`);
  if (organization.supportEmail) contact.push(organization.supportEmail);
  if (organization.phone) contact.push(organization.phone);
  if (about.website) contact.push(about.website);
  if (contact.length) doc.text(contact.join("   ·   "), 118, headY, { width: 380 });
  doc.fillColor("#17191a");

  /* ---------------- Title band / cover photo ---------------- */
  let heroHeight = 0;
  if (coverImage && drawCoverImage(doc, coverImage, 50, 112, 495, 112)) {
    doc.save().fillOpacity(0.48).rect(50, 112, 495, 112).fill("#0b0f14").restore();
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(18).text(docTitle, 64, 154, { width: 300 });
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor("#f1f5f9")
      .text(record.destination ? `${record.destination}${record.detail ? `  ·  ${record.detail.slice(0, 58)}` : ""}` : record.name, 64, 180, { width: 300 });
    doc
      .fontSize(8.5)
      .fillColor("#e5e7eb")
      .text(`Quote no: ${record.reference}`, 340, 124, { width: 195, align: "right" })
      .text(`Issued: ${fmt(issueDate)}`, 340, 137, { width: 195, align: "right" })
      .text(`Valid until: ${fmt(validUntil)}`, 340, 150, { width: 195, align: "right" });
    doc.fillColor("#17191a");
    heroHeight = 112;
  }
  if (!heroHeight) {
    doc.rect(50, 112, 495, 30).fill(theme.band);
    doc.fillColor(theme.accent).font("Helvetica-Bold").fontSize(13).text(docTitle, 66, 121);
    doc
      .fillColor("#555555")
      .font("Helvetica")
      .fontSize(9)
      .text(`Quote no: ${record.reference}`, 350, 118);
    doc.text(`Issued: ${fmt(issueDate)}`, 350, 130);
    doc
      .fillColor("#17191a")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(`Valid until: ${fmt(validUntil)}`, 460, 118, { width: 90, align: "right" });
  }
  doc.moveDown(0);

  /* ---------------- Customer ---------------- */
  let y = 160 + heroHeight;
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#17191a").text("Prepared for", 50, y);
  doc.fontSize(10).font("Helvetica");
  y += 16;
  doc.text(record.name, 50, y);
  y += 14;
  if (record.email) {
    doc.text(record.email, 50, y);
    y += 13;
  }
  if (record.phone) {
    doc.text(record.phone, 50, y);
    y += 13;
  }
  if (record.destination) {
    doc.text(`Destination: ${record.destination}`, 50, y);
    y += 13;
  }

  // Trip facts on the right
  const facts: string[] = [];
  if (record.destination) facts.push(`Destination      ${record.destination}`);
  const travellerList = Array.isArray(extra.travellers) ? (extra.travellers as unknown[]) : [];
  const travellersCount = travellerList.length || Number(extra.travellers);
  if (Number.isFinite(travellersCount) && travellersCount > 0) {
    facts.push(`Travellers       ${travellersCount}`);
  }
  const nights = Number(extra.nights);
  if (Number.isFinite(nights) && nights > 0) facts.push(`Nights           ${nights}`);
  facts.push(`Currency         ${currency}`);
  doc.fontSize(10).font("Helvetica").fillColor("#17191a");
  doc.text("Trip summary", 330, 160 + heroHeight, { width: 215, align: "left" });
  doc.fontSize(9.5);
  doc.text(facts.join("\n"), 330, 176 + heroHeight, { width: 215 });

  /* ---------------- Travel details ---------------- */
  const travelSection = (title: string) => {
    if (y + 20 > doc.page.height - 120) { doc.addPage(); y = 60; }
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#17191a").text(title, 50, y);
    y += 14;
  };
  if (travellerList.length > 0) {
    travelSection("Traveller details");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const entry of travellerList) {
      const t = (entry ?? {}) as Record<string, unknown>;
      const line = `${String(t.name ?? "")} · ${String(t.type ?? "")} · Age ${String(t.age ?? "")} · ${String(t.passport ?? "")} · ${String(t.meal ?? "")}`;
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  const hotelList = Array.isArray(extra.hotels) ? (extra.hotels as unknown[]) : [];
  if (hotelList.length > 0) {
    travelSection("Hotel details");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const entry of hotelList) {
      const h = (entry ?? {}) as Record<string, unknown>;
      const line = `${String(h.city ?? "")}: ${String(h.hotel ?? "")} (${String(h.category ?? "")}) · ${String(h.room ?? "")} · ${String(h.mealPlan ?? "")} · ${String(h.nights ?? "")} nights`;
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  const transportList = Array.isArray(extra.transports) ? (extra.transports as unknown[]) : [];
  if (transportList.length > 0) {
    travelSection("Transport details");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const entry of transportList) {
      const t = (entry ?? {}) as Record<string, unknown>;
      const line = `${String(t.service ?? "")}: ${String(t.vehicle ?? "")} · ${String(t.route ?? "")} · ${String(t.pickup ?? "")}`;
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  if (typeof extra.flightDetails === "string" && extra.flightDetails.trim()) {
    travelSection("Flight details");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const line of String(extra.flightDetails).split(/\n/)) {
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  const optionalList = Array.isArray(extra.optionalServices) ? (extra.optionalServices as unknown[]) : [];
  if (optionalList.length > 0) {
    travelSection("Additional / optional services");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const entry of optionalList) {
      const o = (entry ?? {}) as Record<string, unknown>;
      const line = `${String(o.service ?? "")} · ${String(o.price ?? "")} · ${String(o.notes ?? "")}`;
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  const occupancyList = Array.isArray(extra.occupancyPricing) ? (extra.occupancyPricing as unknown[]) : [];
  if (occupancyList.length > 0) {
    travelSection("Occupancy-wise pricing");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const entry of occupancyList) {
      const o = (entry ?? {}) as Record<string, unknown>;
      const line = `${String(o.occupancy ?? "")} · per person ${Number(o.perPerson ?? 0).toLocaleString("en-IN")} · pax ${String(o.pax ?? "")} · amount ${Number(o.amount ?? 0).toLocaleString("en-IN")}`;
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  if (typeof extra.cancellationPolicy === "string" && extra.cancellationPolicy.trim()) {
    travelSection("Cancellation policy");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const line of String(extra.cancellationPolicy).split(/\n/)) {
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }
  if (typeof extra.importantNotes === "string" && extra.importantNotes.trim()) {
    travelSection("Important notes");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const line of String(extra.importantNotes).split(/\n/)) {
      if (y + 12 > doc.page.height - 120) { doc.addPage(); y = 60; }
      doc.text(line, 50, y, { width: 495 });
      y += 12;
    }
    y += 6;
  }

  /* ---------------- Line items ---------------- */
  y = Math.max(y + 22, 236 + heroHeight);
  const colRate = 360;
  const colAmount = 445;
  doc.rect(50, y, 495, 26).fill(theme.accent);
  doc.fillColor(theme.onAccent).font("Helvetica-Bold").fontSize(10);
  doc.text("Package details", 62, y + 8);
  doc.text("Rate", colRate, y + 8, { width: 60, align: "right" });
  doc.text("Amount", colAmount, y + 8, { width: 90, align: "right" });
  doc.fillColor("#17191a").font("Helvetica").fontSize(10);

  y += 34;
  for (const item of items) {
    const label = item.qty! > 1 ? `${item.label}  ×${item.qty}` : item.label;
    for (const line of wrapText(label, 64)) {
      doc.text(line, 62, y);
      y += 15;
    }
    doc.text(formatMoney(item.rate, currency), colRate, y - 15, { width: 60, align: "right" });
    doc.text(formatMoney(item.qty! * item.rate, currency), colAmount, y - 15, {
      width: 90,
      align: "right",
    });
    y += 4;
    doc.moveTo(50, y).lineTo(545, y).strokeColor("#e4e0d5").stroke();
    y += 10;
  }

  /* ---------------- Totals ---------------- */
  y += 6;
  doc.font("Helvetica").fontSize(10).fillColor("#17191a");
  doc.text("Subtotal", 300, y);
  doc.text(formatMoney(subtotal, currency), colAmount, y, { width: 90, align: "right" });
  doc.text(`${settings.taxRegime || "GST"} (${taxRateLabel})`, 300, y + 18);
  doc.text(formatMoney(taxAmount, currency), colAmount, y + 18, { width: 90, align: "right" });
  doc.rect(296, y + 36, 253, 24).fill(theme.band);
  doc.font("Helvetica-Bold").fillColor("#17191a");
  doc.text("Total estimate", 302, y + 42);
  doc.text(formatMoney(grandTotal, currency), colAmount, y + 42, { width: 90, align: "right" });
  doc.font("Helvetica");

  if (currency === "INR") {
    doc
      .fontSize(8.5)
      .fillColor("#555555")
      .text(`Amount in words: ${amountInWords(grandTotal)} only`, 50, y + 74, { width: 495 });
  }
  doc.fillColor("#17191a").fontSize(10);

  /* ---------------- Payment schedule ---------------- */
  {
    const advance = Math.round(grandTotal * 0.25);
    const balance = grandTotal - advance;
    const payY = y + (currency === "INR" ? 96 : 78) - 24;
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#17191a").text("Payment schedule", 50, payY);
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    doc.text(`Advance (25%): ${formatMoney(advance, currency)} — payable on confirmation.`, 50, payY + 13, { width: 495 });
    doc.text(`Balance (75%): ${formatMoney(balance, currency)} — payable before departure.`, 50, payY + 26, { width: 495 });
  }

  /* ---------------- Day-by-day plan, inclusions ---------------- */
  let cursorY = y + (currency === "INR" ? 96 : 78);
  const bottomLimit = () => doc.page.height - 130;
  const ensureSpace = (needed: number) => {
    if (cursorY + needed > bottomLimit()) {
      doc.addPage();
      cursorY = 60;
    }
  };
  const sectionBar = (title: string) => {
    ensureSpace(44);
    doc.rect(50, cursorY, 495, 22).fill(theme.band);
    doc
      .fillColor(theme.accent)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(title, 62, cursorY + 7);
    doc.fillColor("#17191a");
    cursorY += 32;
  };
  const bullets = (title: string, list: string[], marker: string) => {
    if (list.length === 0) return;
    sectionBar(title);
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const entry of list.slice(0, 30)) {
      for (const line of wrapText(`${marker}  ${entry}`, 104)) {
        ensureSpace(14);
        doc.text(line, 62, cursorY, { width: 470 });
        cursorY += 12;
      }
      cursorY += 2;
    }
    doc.fillColor("#17191a");
    cursorY += 8;
  };

  if (planDays.length > 0) {
    sectionBar(`Day-by-day plan${planDays.length > 1 ? ` (${planDays.length} days)` : ""}`);
    planDays.slice(0, 40).forEach((day, index) => {
      ensureSpace(40);
      doc
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .fillColor("#17191a")
        .text(`Day ${index + 1}${day.title ? `  ${day.title}` : ""}`, 62, cursorY, { width: 470 });
      cursorY += 14;
      if (day.detail) {
        doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
        for (const line of wrapText(day.detail, 96)) {
          ensureSpace(14);
          doc.text(line, 62, cursorY, { width: 470 });
          cursorY += 12;
        }
      }
      cursorY += 8;
      doc.fillColor("#17191a");
    });
    cursorY += 4;
  }

  if (alternatives.length > 0) {
    sectionBar("Other plans you can choose");
    doc.font("Helvetica").fontSize(8.5).fillColor("#444444");
    for (const option of alternatives) {
      const perPerson =
        option.price === null
          ? "price on request"
          : `${formatMoney(Math.round(option.price / Math.max(1, option.travellers)), currency)} per person`;
      for (const line of wrapText(
        `•  ${option.name} — ${option.days} ${option.days === 1 ? "day" : "days"} — ${perPerson}`,
        104,
      )) {
        ensureSpace(14);
        doc.text(line, 62, cursorY, { width: 470 });
        cursorY += 12;
      }
      cursorY += 2;
    }
    ensureSpace(16);
    doc
      .fontSize(8)
      .fillColor("#777777")
      .text("Only a plan with a price can be booked as quoted.", 62, cursorY, { width: 470 });
    cursorY += 16;
    doc.fillColor("#17191a");
  }

  bullets("What is included", inclusions, "•");
  bullets("Not included", exclusions, "•");

  /* ---------------- Terms ---------------- */
  ensureSpace(150);
  const termsY = cursorY + 10;
  doc
    .moveTo(50, termsY - 14)
    .lineTo(545, termsY - 14)
    .strokeColor("#dddddd")
    .stroke();
  doc
    .fontSize(9)
    .font("Helvetica-Bold")
    .fillColor("#17191a")
    .text("Terms & conditions", 50, termsY);
  doc.fontSize(8.5).font("Helvetica").fillColor("#444444");
  const terms = [
    isProposal
      ? `This proposal is indicative and valid till ${fmt(validUntil)} — final pricing is confirmed at booking.`
      : `This quotation is valid till ${fmt(validUntil)}. Prices may change after that.`,
    // The package terms win; only fall back to the house terms.
    ...(planTerms
      ? [planTerms]
      : ["25% advance confirms the booking; balance due 15 days before departure."]),
    inclusions.length > 0 || exclusions.length > 0
      ? "Inclusions and exclusions are listed above — anything not listed is not covered."
      : record.notes
        ? `Inclusions / notes: ${record.notes}`
        : "Inclusions and exclusions as per the package details above.",
    "Cancellations are subject to supplier and hotel policies.",
  ];
  let termY = termsY + 14;
  for (const term of terms) {
    for (const line of wrapText(`•  ${term}`, 108)) {
      if (termY + 12 > doc.page.height - 110) {
        doc.addPage();
        termY = 60;
      }
      doc.text(line, 50, termY, { width: 495 });
      termY += 12;
    }
    termY += 2;
  }

  /* ---------------- Payment QR ---------------- */
  if (upiId) {
    const pa = encodeURIComponent(upiId);
    const pn = encodeURIComponent(organization.name || "Company");
    const am = Number(record.amount) > 0 ? Number(record.amount).toFixed(2) : "";
    const upiUrl = `upi://pay?pa=${pa}&pn=${pn}${am ? `&am=${am}` : ""}&cu=INR`;
    try {
      const qrBuffer = await QRCode.toBuffer(upiUrl, { type: "png", width: 100, margin: 1 });
      // The QR plus its caption needs ~124pt. Only start a new page when it
      // genuinely will not fit below the terms on this one — measuring where the
      // block actually lands, not a fixed offset, so a short quote stays one page.
      const qrHeight = 124;
      let blockY = termY + 12;
      if (blockY + qrHeight > doc.page.height - 96) {
        doc.addPage();
        blockY = 60;
      }
      doc.fontSize(9).font("Helvetica-Bold").fillColor("#17191a").text("Pay via UPI", 50, blockY);
      doc.image(qrBuffer, 50, blockY + 14, { width: 90, height: 90 });
      doc.fontSize(8).font("Helvetica").fillColor("#444444");
      doc.text(upiId, 50, blockY + 108, { width: 90, align: "center" });
      doc.text("Scan to pay", 150, blockY + 24, { width: 200 });
      if (record.amount > 0) {
        doc.text(`Amount: ${formatMoney(Number(record.amount), currency)}`, 150, blockY + 38, { width: 200 });
      }
      termY = blockY + qrHeight;
    } catch {
      // QR generation failed; continue without it.
    }
  }

  /* ---------------- Signature ---------------- */
  const signY = Math.max(termY + 26, doc.page.height - 150);
  doc.fontSize(9).fillColor("#17191a").font("Helvetica-Bold");
  doc.text(`For ${organization.name}`, 380, signY);
  doc
    .moveTo(380, signY + 40)
    .lineTo(520, signY + 40)
    .strokeColor("#999999")
    .stroke();
  doc.fontSize(8).font("Helvetica").fillColor("#777777");
  doc.text("Authorised signatory", 380, signY + 44);

  /* ---------------- Page accents and footers ---------------- */
  const generatedOn = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const range = doc.bufferedPageRange();
  for (let index = 0; index < range.count; index += 1) {
    doc.switchToPage(range.start + index);
    const oldBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.rect(0, 0, doc.page.width, 6).fill(theme.accent);
    doc
      .moveTo(50, doc.page.height - 58)
      .lineTo(545, doc.page.height - 58)
      .strokeColor("#e4e0d5")
      .lineWidth(0.5)
      .stroke();
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#888888")
      .text(
        `${organization.name}${organization.gstin ? `  ·  GSTIN ${organization.gstin}` : ""}  ·  Generated ${generatedOn}`,
        50,
        doc.page.height - 50,
        { width: 380, lineBreak: false },
      );
    doc.text(`Page ${index + 1} of ${range.count}`, 440, doc.page.height - 50, {
      width: 105,
      align: "right",
      lineBreak: false,
    });
    doc.page.margins.bottom = oldBottom;
  }

  return { filename, stream: doc };
}

/** Array values arrive either as real arrays or as a JSON string (records store text). */
function readTextArray(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export type QuoteAlternative = {
  name: string;
  days: number;
  travellers: number;
  /** Party total. `null` = nobody priced this plan. */
  price: number | null;
};

/**
 * The other plans stored on a quotation (`extra.options`), as the PDF prints
 * them. Only a plan with an entered price is offered — an unpriced alternative
 * is not a free trip, so it is dropped rather than printed as one.
 */
export function readQuoteAlternatives(extra: Record<string, unknown>): QuoteAlternative[] {
  return readTextArray(extra.options)
    .map((entry) => {
      const option = (entry ?? {}) as {
        name?: unknown;
        days?: unknown;
        travellers?: unknown;
        sellingPrice?: unknown;
      };
      const price = Number(option.sellingPrice);
      const travellers = Number(option.travellers);
      return {
        name: String(option.name ?? "")
          .trim()
          .slice(0, 40),
        days: Array.isArray(option.days) ? option.days.length : 0,
        travellers: Number.isFinite(travellers) && travellers > 0 ? Math.round(travellers) : 2,
        price: Number.isFinite(price) && price > 0 ? price : null,
      };
    })
    .filter((option) => option.name.length > 0)
    .slice(0, 6);
}

/** Inclusions and exclusions: a JSON array, or one line of free text. */
function readStringList(raw: unknown): string[] {
  // A stored [] means nothing here, not the literal text "[]".
  const isJsonList = Array.isArray(raw) || (typeof raw === "string" && raw.trim().startsWith("["));
  const list = isJsonList ? (Array.isArray(raw) ? raw : readTextArray(raw)) : [];
  const source = isJsonList
    ? list
    : typeof raw === "string"
      ? raw.split(new RegExp(String.fromCharCode(13, 10) + "+"))
      : [];
  return source
    .map((entry) => (typeof entry === "string" ? entry : "").trim())
    .filter(Boolean)
    .map((entry) => entry.slice(0, 160));
}

function wrapText(text: string, maxChars: number): string[] {
  return text.split(" ").reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1] ?? "";
    if (last && (last + " " + word).length <= maxChars) {
      lines[lines.length - 1] = last + " " + word;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);
}

const ONES = [
  "",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** Indian numbering: crores, lakhs, thousands, hundreds. */
export function amountInWords(amount: number): string {
  const n = Math.floor(Math.abs(amount));
  if (n === 0) return "zero rupees";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  if (crore) parts.push(`${chunkWords(crore)} crore`);
  if (lakh) parts.push(`${chunkWords(lakh)} lakh`);
  if (thousand) parts.push(`${chunkWords(thousand)} thousand`);
  if (hundred) parts.push(`${ONES[hundred]} hundred`);
  if (rest) parts.push(chunkWords(rest));
  return `${parts.join(" ")} rupees`;
}

function chunkWords(n: number): string {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function formatMoney(amount: number, currency: string): string {
  const symbolByCurrency: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    AED: "AED ",
    SGD: "S$",
  };
  const symbol = symbolByCurrency[currency] ?? `${currency} `;
  return `${symbol}${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
