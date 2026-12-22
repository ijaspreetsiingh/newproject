import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { NotFoundError } from "../lib/errors";
import { drawBrandMark, loadOrgBranding } from "./branding";
import { drawCoverImage, loadPdfImage } from "./pdf-image";

/**
 * Package PDFs. Two modes share one layout:
 *
 * - "proposal"  → customer-facing sales document. Highlights, day-wise plan,
 *                 hotels, transport, inclusions/exclusions, occupancy pricing
 *                 (selling price only), add-ons, terms and contact details.
 * - "internal"  → proposal content plus supplier-wise costing, markup/margin,
 *                 profit per traveller, tax config, internal notes and version
 *                 history. Never sent to the client.
 */

export type PackagePdfMode = "proposal" | "internal";

const PAGE_MARGIN = 50;
const NAVY = "#1e3a5f";
const INK = "#111827";
const INK2 = "#374151";
const MUTED = "#6b7280";
const LINE = "#d1d5db";
const LINE2 = "#e5e7eb";
const SOFT = "#f9fafb";
const SOFT2 = "#f3f4f6";
const GREEN = "#059669";
const GREEN_SOFT = "#ecfdf5";
const RED = "#dc2626";
const RED_SOFT = "#fef2f2";
const AMBER = "#d97706";
const AMBER_SOFT = "#fffbeb";

type Ctx = {
  y: number;
  page: number;
  orgName: string;
  title: string;
  ref: string;
  mode: PackagePdfMode;
};

/* ------------------------------------------------------------------ */
/* Public entry points                                                 */
/* ------------------------------------------------------------------ */

export async function generatePackagePdf(input: {
  organizationId: string;
  reference: string;
  mode?: PackagePdfMode;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument }> {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });
  if (!organization) throw new NotFoundError("Organization");

  const record = await prisma.record.findFirst({
    where: {
      organizationId: input.organizationId,
      reference: input.reference,
      moduleId: "packages",
      deletedAt: null,
    },
  });
  if (!record) throw new NotFoundError("Package");

  const pkg: Record<string, unknown> = {
    ...parseJson<Record<string, unknown>>(record.extra, {}),
    name: record.name,
    detail: record.detail,
    destination: record.destination,
    reference: record.reference,
    status: record.status,
    amount: record.amount,
    currency: record.currency,
  };
  return renderPackagePdf({
    organizationId: input.organizationId,
    organizationName: organization.name,
    pkg,
    reference: record.reference,
    mode: input.mode ?? "proposal",
  });
}

export async function generateInventoryPackagePdf(input: {
  organizationId: string;
  id: string;
  mode?: PackagePdfMode;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument }> {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });
  if (!organization) throw new NotFoundError("Organization");

  const row = await prisma.inventoryItem.findFirst({
    where: {
      organizationId: input.organizationId,
      collection: "tourPackages",
      externalId: input.id,
      deletedAt: null,
    },
  });
  if (!row) throw new NotFoundError("Tour package");

  let pkg: Record<string, unknown> = {};
  try {
    pkg = JSON.parse(row.data) as Record<string, unknown>;
  } catch {
    pkg = {};
  }
  const reference = asString(pkg["code"]) || `PKG-${row.externalId}`;
  return renderPackagePdf({
    organizationId: input.organizationId,
    organizationName: organization.name,
    pkg,
    reference,
    mode: input.mode ?? "proposal",
    currency: organization.currency || "INR",
  });
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

async function renderPackagePdf(input: {
  organizationId: string;
  organizationName: string;
  pkg: Record<string, unknown>;
  reference: string;
  mode: PackagePdfMode;
  currency?: string;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument }> {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });
  const branding = await loadOrgBranding(input.organizationId);
  const accent = branding.brandColor || NAVY;
  const currency = input.currency || asString(input.pkg["currency"]) || "INR";
  const pkg = input.pkg;
  const mode = input.mode;

  const data = extractPackage(pkg);
  const heroImage = await loadPdfImage(data.heroImage);
  const galleryImages = (
    await Promise.all(data.galleryImages.slice(0, 9).map((url) => loadPdfImage(url)))
  ).filter((buffer): buffer is Buffer => Boolean(buffer));
  const hotelPhotoImages = (
    await Promise.all(data.hotelPhotos.slice(0, 6).map((url) => loadPdfImage(url)))
  ).filter((buffer): buffer is Buffer => Boolean(buffer));

  const doc = new PDFDocument({ size: "A4", margin: PAGE_MARGIN, bufferPages: true });
  usePdfFonts(doc);

  const state: Ctx = {
    y: 50,
    page: 1,
    orgName: input.organizationName,
    title: data.name || "Travel Package",
    ref: input.reference,
    mode,
  };

  const contentW = doc.page.width - PAGE_MARGIN * 2;

  /* ---------------- Masthead / cover ---------------- */
  if (mode === "internal") {
    doc.rect(0, 0, doc.page.width, 22).fill(RED);
    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor("#ffffff")
      .text("INTERNAL — TEAM ONLY — NOT FOR CLIENT", PAGE_MARGIN, 7, {
        width: contentW,
        align: "center",
      });
    state.y = 44;
  }

  // Navy cover band with brand and title; a hero photo is used when it loads.
  const bandTop = state.y;
  if (heroImage) {
    drawCoverImage(doc, heroImage, 0, bandTop, doc.page.width, 148);
    doc.save();
    doc.fillOpacity(0.74);
    doc.rect(0, bandTop, doc.page.width, 148).fill(NAVY);
    doc.fillOpacity(1);
    doc.restore();
  } else {
    doc.rect(0, bandTop, doc.page.width, 148).fill(NAVY);
  }
  const onAccent = "#ffffff";
  drawBrandMark(doc, branding, {
    x: PAGE_MARGIN,
    y: bandTop + 18,
    size: 34,
    accent: "#ffffff",
    onAccent: NAVY,
  });
  doc
    .fillColor(onAccent)
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(input.organizationName, PAGE_MARGIN + 44, bandTop + 20, {
      width: contentW - 180,
      lineBreak: false,
    });
  const contact = [organization?.phone, organization?.supportEmail]
    .filter((line): line is string => Boolean(line && String(line).trim()))
    .join("  ·  ");
  if (contact) {
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#cbd5e1")
      .text(contact, PAGE_MARGIN + 44, bandTop + 36, { width: contentW - 180 });
  }
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor("#cbd5e1")
    .text(mode === "internal" ? "INTERNAL PACKAGE FILE" : "TRAVEL PACKAGE PROPOSAL", 0, bandTop + 20, {
      width: doc.page.width - PAGE_MARGIN,
      align: "right",
      lineBreak: false,
    });
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#cbd5e1")
    .text(`Ref: ${input.reference}`, 0, bandTop + 34, {
      width: doc.page.width - PAGE_MARGIN,
      align: "right",
      lineBreak: false,
    });

  const titleY = bandTop + 68;
  doc
    .font("Helvetica-Bold")
    .fontSize(26)
    .fillColor("#ffffff")
    .text(data.name || "Travel Package", PAGE_MARGIN, titleY, { width: contentW - 20 });
  const tagline = data.tagline || data.destination || "";
  if (tagline) {
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#dbeafe")
      .text(tagline.slice(0, 220), PAGE_MARGIN, titleY + 36, { width: contentW - 40 });
  }
  state.y = bandTop + 160;

  /* ---------------- Facts strip ---------------- */
  const facts: Array<{ label: string; value: string; sub?: string }> = [];
  facts.push({
    label: "Duration",
    value: data.nights > 0 ? `${data.nights} Nights` : `${data.days} Days`,
    sub: `${data.days} Days`,
  });
  facts.push({
    label: "Destination",
    value: data.destination || "—",
    sub: [data.city, data.country].filter(Boolean).join(", "),
  });
  facts.push({
    label: "Travel Window",
    value: data.startDate ? formatDate(data.startDate) : data.validFrom ? formatDate(data.validFrom) : "Flexible",
    sub: data.endDate ? `to ${formatDate(data.endDate)}` : data.validTo ? `valid till ${formatDate(data.validTo)}` : "",
  });
  facts.push({
    label: "Best For",
    value: data.type || "Custom",
    sub: data.season ? `${data.season} season` : "",
  });

  const factW = contentW / 4;
  const factTop = state.y;
  doc.rect(PAGE_MARGIN, factTop, contentW, 6).fill(accent);
  doc.rect(PAGE_MARGIN, factTop + 6, contentW, 52).fill(SOFT);
  facts.forEach((fact, index) => {
    const x = PAGE_MARGIN + index * factW;
    doc
      .font("Helvetica-Bold")
      .fontSize(7)
      .fillColor(MUTED)
      .text(fact.label.toUpperCase(), x + 8, factTop + 14, { width: factW - 12, lineBreak: false });
    doc
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .fillColor(NAVY)
      .text(fact.value || "—", x + 8, factTop + 26, { width: factW - 12, ellipsis: true });
    if (fact.sub) {
      doc
        .font("Helvetica")
        .fontSize(7.5)
        .fillColor(MUTED)
        .text(fact.sub, x + 8, factTop + 42, { width: factW - 12, ellipsis: true });
    }
  });
  state.y = factTop + 72;
  doc.fillColor(INK);

  /* ---------------- Highlights ---------------- */
  if (data.highlights.length > 0) {
    sectionTitle(doc, state, "+", "Package Highlights");
    const half = Math.ceil(data.highlights.length / 2);
    const colW = contentW / 2 - 8;
    const left = data.highlights.slice(0, half);
    const right = data.highlights.slice(half);
    const rows = Math.max(left.length, right.length);
    for (let i = 0; i < rows; i++) {
      ensure(doc, state, 16);
      let rowH = 12;
      for (const [col, list] of [left, right].entries()) {
        const text = list[i];
        if (!text) continue;
        const x = PAGE_MARGIN + col * (colW + 16);
        doc.font("Helvetica").fontSize(9).fillColor(INK2);
        const h = doc.heightOfString(`•  ${text}`, { width: colW });
        doc.text(`•  ${text}`, x, state.y, { width: colW });
        rowH = Math.max(rowH, h);
      }
      state.y += rowH + 3;
    }
    state.y += 8;
  }

  /* ---------------- Photo gallery ---------------- */
  if (galleryImages.length > 0) {
    sectionTitle(doc, state, "*", "Photo Gallery", "A glimpse of the destination and stays");
    drawPhotoGrid(doc, state, galleryImages.slice(0, 9), contentW, 3, 86);
  }

  if (mode === "internal") {
    /* ---------------- Internal summary: costing, margin, tax ---------------- */
    drawInternalCosting(doc, state, data, currency, contentW);
    drawInternalPricing(doc, state, data, currency, contentW);
  }

  /* ---------------- Day-wise itinerary ---------------- */
  if (data.itinerary.length > 0) {
    sectionTitle(
      doc,
      state,
      "1",
      "Day-wise Itinerary",
      "What each day looks like — hotels, meals and experiences",
    );
    data.itinerary.forEach((day, index) => {
      const meals = day.meals.join(" · ");
      const height = 52 + (day.description ? 22 : 0);
      ensure(doc, state, height);
      const rowTop = state.y;
      // Day number block
      doc.rect(PAGE_MARGIN, rowTop, 44, height).fill(SOFT);
      doc
        .font("Helvetica-Bold")
        .fontSize(15)
        .fillColor(NAVY)
        .text(String(day.day || index + 1).padStart(2, "0"), PAGE_MARGIN, rowTop + 8, {
          width: 44,
          align: "center",
          lineBreak: false,
        });
      const dateText = day.dateOffset !== null && data.startDate ? offsetDate(data.startDate, day.dateOffset) : "";
      doc
        .font("Helvetica-Bold")
        .fontSize(6.5)
        .fillColor(MUTED)
        .text("DAY", PAGE_MARGIN, rowTop + 28, { width: 44, align: "center", lineBreak: false });
      if (dateText) {
        doc
          .font("Helvetica")
          .fontSize(7)
          .fillColor(MUTED)
          .text(dateText, PAGE_MARGIN, rowTop + 38, { width: 44, align: "center", lineBreak: false });
      }
      const tx = PAGE_MARGIN + 54;
      const tw = contentW - 60;
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor(INK)
        .text(day.title || `Day ${day.day || index + 1}`, tx, rowTop + 7, { width: tw, ellipsis: true });
      let ty = rowTop + 21;
      if (day.description) {
        doc.font("Helvetica").fontSize(8.5).fillColor(INK2);
        doc.text(day.description, tx, ty, { width: tw, height: 20, ellipsis: true });
        ty += 21;
      }
      const metaParts: string[] = [];
      if (meals) metaParts.push(`Meals: ${meals}`);
      if (day.hotel) metaParts.push(`Stay: ${day.hotel}`);
      if (day.transport) metaParts.push(`Transport: ${day.transport}`);
      if (metaParts.length) {
        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor(MUTED)
          .text(metaParts.join("   ·   "), tx, ty, { width: tw, ellipsis: true });
      }
      state.y += height;
      doc.moveTo(PAGE_MARGIN, state.y).lineTo(PAGE_MARGIN + contentW, state.y).strokeColor(LINE2).lineWidth(0.6).stroke();
    });
    state.y += 12;
  }

  /* ---------------- Hotels ---------------- */
  if (data.hotels.length > 0) {
    ensure(doc, state, 130);
    sectionTitle(doc, state, "2", "Hotel Details", "Handpicked stays as per the plan");
    drawTable(
      doc,
      state,
      contentW,
      ["City", "Hotel", "Category", "Room Type", "Meal", "Nights"],
      data.hotels,
      [0.14, 0.34, 0.16, 0.18, 0.09, 0.09],
    );
    if (hotelPhotoImages.length > 0) {
      ensure(doc, state, 18);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(NAVY).text("Hotel Photos", PAGE_MARGIN, state.y, {
        width: contentW,
        lineBreak: false,
      });
      state.y += 14;
      drawPhotoGrid(doc, state, hotelPhotoImages.slice(0, 6), contentW, 3, 78);
    }
  }

  /* ---------------- Transport ---------------- */
  if (data.transports.length > 0) {
    ensure(doc, state, 110);
    sectionTitle(doc, state, "3", "Transport", "Vehicle and transfer details");
    drawTable(
      doc,
      state,
      contentW,
      ["Service", "Vehicle / Mode", "Route"],
      data.transports,
      [0.24, 0.36, 0.4],
    );
  }

  /* ---------------- Inclusions / exclusions ---------------- */
  if (data.inclusions.length > 0 || data.exclusions.length > 0) {
    sectionTitle(
      doc,
      state,
      "4",
      "Inclusions & Exclusions",
      "What is covered and what is not",
    );
    const boxW = (contentW - 12) / 2;
    const boxTop = state.y;
    const incH = listHeight(doc, data.inclusions, boxW - 24);
    const excH = listHeight(doc, data.exclusions, boxW - 24);
    const boxH = Math.max(incH, excH) + 42;
    ensure(doc, state, boxH);
    const startY = state.y;

    doc.rect(PAGE_MARGIN, startY, boxW, boxH).fillAndStroke(GREEN_SOFT, "#d1fae5");
    doc.rect(PAGE_MARGIN + boxW + 12, startY, boxW, boxH).fillAndStroke(RED_SOFT, "#fecaca");
    drawListBox(
      doc,
      PAGE_MARGIN + 12,
      startY + 10,
      boxW - 24,
      "+  Included in Package",
      GREEN,
      data.inclusions,
      30,
    );
    drawListBox(
      doc,
      PAGE_MARGIN + boxW + 24,
      startY + 10,
      boxW - 24,
      "-  Not Included",
      RED,
      data.exclusions,
      30,
    );
    state.y = startY + boxH + 14;
  }

  /* ---------------- Pricing (selling only) ---------------- */
  if (data.price > 0 || data.occupancy.length > 0) {
    // Keep the heading, occupancy cards and price callout together.
    ensure(doc, state, 118 + (data.occupancy.length > 0 ? 74 : 0));
    sectionTitle(doc, state, "5", "Package Pricing", "Selling price — all inclusive of applicable taxes");
    if (data.occupancy.length > 0) {
      const cardCount = Math.min(data.occupancy.length, 5);
      const gap = 8;
      const cardW = (contentW - gap * (cardCount - 1)) / cardCount;
      ensure(doc, state, 74);
      const top = state.y;
      data.occupancy.slice(0, 5).forEach((card, index) => {
        const x = PAGE_MARGIN + index * (cardW + gap);
        doc.rect(x, top, cardW, 64).fillAndStroke(index === 0 ? "#eff6ff" : "#ffffff", index === 0 ? NAVY : LINE2);
        doc
          .font("Helvetica-Bold")
          .fontSize(7)
          .fillColor(MUTED)
          .text(card.label.toUpperCase(), x + 4, top + 8, {
            width: cardW - 8,
            align: "center",
            height: 20,
            ellipsis: true,
          });
        doc
          .font("Helvetica-Bold")
          .fontSize(11.5)
          .fillColor(NAVY)
          .text(formatMoney(card.value, currency), x + 4, top + 30, {
            width: cardW - 8,
            align: "center",
            lineBreak: false,
          });
        doc
          .font("Helvetica")
          .fontSize(6.5)
          .fillColor(MUTED)
          .text(card.note, x + 4, top + 48, {
            width: cardW - 8,
            align: "center",
            lineBreak: false,
          });
      });
      state.y = top + 74;
    }

    // Price callout.
    ensure(doc, state, 74);
    const calloutTop = state.y;
    const calloutH = 66;
    doc.rect(PAGE_MARGIN, calloutTop, contentW, calloutH).fill(NAVY);
    doc
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .fillColor("#cbd5e1")
      .text("PACKAGE PRICE", PAGE_MARGIN + 16, calloutTop + 12, { width: contentW * 0.6, lineBreak: false });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#e2e8f0")
      .text(
        data.price > 0
          ? "Selling price per traveller. Inclusive of applicable taxes. Final quotation is shared separately with payment schedule and terms."
          : "Price on request — a final quotation is shared separately with payment schedule and terms.",
        PAGE_MARGIN + 16,
        calloutTop + 24,
        { width: contentW * 0.6 },
      );
    if (data.price > 0) {
      doc
        .font("Helvetica-Bold")
        .fontSize(22)
        .fillColor("#ffffff")
        .text(formatMoney(data.price, currency), 0, calloutTop + 14, {
          width: doc.page.width - PAGE_MARGIN - 16,
          align: "right",
          lineBreak: false,
        });
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#cbd5e1")
        .text("per traveller", 0, calloutTop + 42, {
          width: doc.page.width - PAGE_MARGIN - 16,
          align: "right",
          lineBreak: false,
        });
    }
    state.y = calloutTop + calloutH + 14;
    doc.fillColor(INK);
  }

  /* ---------------- Add-ons ---------------- */
  if (data.addOns.length > 0) {
    sectionTitle(doc, state, "6", "Optional Add-ons", "Enhance the trip with these experiences");
    data.addOns.forEach((addOn) => {
      ensure(doc, state, 34);
      const top = state.y;
      doc.rect(PAGE_MARGIN, top, contentW, 28).fillAndStroke(AMBER_SOFT, "#fde68a");
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(INK)
        .text(addOn.name || "Add-on", PAGE_MARGIN + 10, top + 6, { width: contentW * 0.45, lineBreak: false });
      if (addOn.note) {
        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor(MUTED)
          .text(addOn.note, PAGE_MARGIN + 10, top + 17, { width: contentW * 0.6, lineBreak: false });
      }
      doc
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .fillColor(AMBER)
        .text(
          `${formatMoney(addOn.price, currency)}${addOn.unit ? ` / ${addOn.unit}` : ""}`,
          0,
          top + 9,
          { width: doc.page.width - PAGE_MARGIN - 10, align: "right", lineBreak: false },
        );
      state.y = top + 34;
    });
    state.y += 4;
  }

  /* ---------------- Terms ---------------- */
  const terms: string[] = [];
  if (data.validTo) terms.push(`Validity: Package rates are valid until ${formatDate(data.validTo)}. Rates may change after this date subject to availability.`);
  if (data.advancePct > 0) terms.push(`Confirmation: Booking is confirmed on receipt of ${data.advancePct}% advance${data.balanceDueDays > 0 ? `, with balance due ${data.balanceDueDays} days before travel` : ""}.`);
  if (data.cancellation.moreThan30 || data.cancellation.between15And29 || data.cancellation.lessThan14) {
    const parts: string[] = [];
    if (data.cancellation.moreThan30) parts.push(`30+ days before travel — ${data.cancellation.moreThan30}`);
    if (data.cancellation.between15And29) parts.push(`15–29 days — ${data.cancellation.between15And29}`);
    if (data.cancellation.lessThan14) parts.push(`less than 14 days — ${data.cancellation.lessThan14}`);
    terms.push(`Cancellation: ${parts.join("; ")}.`);
  }
  if (data.terms) terms.push(data.terms);
  if (terms.length === 0) terms.push("Rates and availability are subject to supplier confirmation at the time of booking.");

  sectionTitle(doc, state, "7", "Terms & Conditions", "Please read before confirming");
  doc.font("Helvetica").fontSize(8.5).fillColor(INK2);
  terms.forEach((term, index) => {
    const label = `${index + 1}.`;
    const h = doc.heightOfString(`${label} ${term}`, { width: contentW - 18 });
    ensure(doc, state, h + 6);
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(NAVY).text(label, PAGE_MARGIN, state.y, { width: 16, lineBreak: false });
    doc.font("Helvetica").fontSize(8.5).fillColor(INK2).text(term, PAGE_MARGIN + 18, state.y, { width: contentW - 18 });
    state.y += h + 5;
  });
  state.y += 8;

  if (mode === "internal") {
    drawInternalNotes(doc, state, data, contentW);
    drawVersionHistory(doc, state, data.versions, contentW);
  }

  /* ---------------- Contact block ---------------- */
  ensure(doc, state, 74);
  const contactTop = state.y;
  doc.moveTo(PAGE_MARGIN, contactTop).lineTo(PAGE_MARGIN + contentW, contactTop).strokeColor(NAVY).lineWidth(1.5).stroke();
  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor(NAVY)
    .text(input.organizationName, PAGE_MARGIN, contactTop + 10, { width: contentW * 0.62, lineBreak: false });
  const orgAddr = asString(organization?.address);
  const contactLine = [orgAddr, organization?.phone, organization?.supportEmail]
    .filter((line): line is string => Boolean(line && String(line).trim()))
    .join(" · ");
  if (contactLine) {
    doc.font("Helvetica").fontSize(8).fillColor(INK2).text(contactLine, PAGE_MARGIN, contactTop + 26, {
      width: contentW * 0.62,
    });
  }
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(NAVY)
    .text("Package Ref", 0, contactTop + 12, {
      width: doc.page.width - PAGE_MARGIN,
      align: "right",
      lineBreak: false,
    });
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor(INK2)
    .text(input.reference, 0, contactTop + 24, {
      width: doc.page.width - PAGE_MARGIN,
      align: "right",
      lineBreak: false,
    });

  // Footers for every buffered page.
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    state.page = i + 1;
    drawFooter(doc, state);
  }

  return { filename: `package-${input.reference}-${mode}.pdf`, stream: doc };
}

/* ------------------------------------------------------------------ */
/* Internal sections                                                   */
/* ------------------------------------------------------------------ */

function drawInternalCosting(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  data: ExtractedPackage,
  currency: string,
  contentW: number,
): void {
  // Keep the heading, line-item table and category summary on one page.
  ensure(doc, state, 220);
  sectionTitle(doc, state, "C", "Supplier-wise Costing (internal)", "Net cost per traveller — never shown to the client");

  const rows: Array<[string, string, string, string]> = [];
  data.costLines.hotels.forEach((line) => {
    rows.push([
      "Hotel",
      `${line.name}${line.city ? `, ${line.city}` : ""}`,
      `${line.vendor || "—"} · ${line.nights}N × ${formatMoney(line.rate, currency)}`,
      formatMoney(line.total, currency),
    ]);
  });
  data.costLines.transport.forEach((line) => {
    rows.push([
      "Transport",
      `${line.vehicle || line.service}`,
      `${line.vendor || "—"} · ${line.days}D × ${formatMoney(line.rate, currency)}`,
      formatMoney(line.total, currency),
    ]);
  });
  data.costLines.sightseeing.forEach((line) => {
    rows.push([
      "Sightseeing",
      line.site,
      `${line.vendor || "—"} · guide + entry`,
      formatMoney(line.total, currency),
    ]);
  });
  data.costLines.services.forEach((line) => {
    rows.push(["Service", line.name, line.vendor || "—", formatMoney(line.total, currency)]);
  });
  if (data.flightCost > 0) {
    rows.push(["Flights", "Flight cost", "Per traveller", formatMoney(data.flightCost, currency)]);
  }
  if (data.miscCost > 0) {
    rows.push(["Misc", "Permits, parking, misc", "Per traveller", formatMoney(data.miscCost, currency)]);
  }

  if (rows.length === 0) {
    doc.font("Helvetica").fontSize(8.5).fillColor(MUTED).text("No line-item costing captured. Category totals below.", PAGE_MARGIN, state.y, { width: contentW });
    state.y += 16;
  } else {
    drawTable(doc, state, contentW, ["Category", "Item", "Vendor / basis", "Cost"], rows, [0.16, 0.34, 0.32, 0.18]);
  }

  // Category summary + total.
  ensure(doc, state, 26 + 14 * 6);
  const summaryRows: Array<[string, string]> = [
    ["Hotels", formatMoney(data.costBreakdown.hotels, currency)],
    ["Transport", formatMoney(data.costBreakdown.transport, currency)],
    ["Sightseeing", formatMoney(data.costBreakdown.sightseeing, currency)],
    ["Flights", formatMoney(data.costBreakdown.flights, currency)],
    ["Services", formatMoney(data.costBreakdown.services, currency)],
    ["Misc", formatMoney(data.costBreakdown.misc, currency)],
  ];
  summaryRows.forEach(([label, value]) => {
    ensure(doc, state, 14);
    doc.font("Helvetica").fontSize(8.5).fillColor(INK2).text(label, PAGE_MARGIN + 8, state.y, { width: contentW * 0.5, lineBreak: false });
    doc.font("Helvetica").fontSize(8.5).fillColor(INK2).text(value, 0, state.y, { width: doc.page.width - PAGE_MARGIN - 8, align: "right", lineBreak: false });
    state.y += 13;
  });
  ensure(doc, state, 18);
  doc.moveTo(PAGE_MARGIN, state.y).lineTo(PAGE_MARGIN + contentW, state.y).strokeColor(LINE).lineWidth(0.8).stroke();
  state.y += 5;
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor(INK).text("Total cost per traveller", PAGE_MARGIN + 8, state.y, { width: contentW * 0.5, lineBreak: false });
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor(INK).text(formatMoney(data.totalCost, currency), 0, state.y, { width: doc.page.width - PAGE_MARGIN - 8, align: "right", lineBreak: false });
  state.y += 20;
}

function drawInternalPricing(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  data: ExtractedPackage,
  currency: string,
  contentW: number,
): void {
  sectionTitle(doc, state, "P", "Pricing, Margin & Tax (internal)", "Commercial working — keep this copy inside the team");

  const margin = data.price > 0 ? Math.round(((data.price - data.totalCost) / data.price) * 1000) / 10 : 0;
  const markup = data.totalCost > 0 ? Math.round(((data.price - data.totalCost) / data.totalCost) * 1000) / 10 : 0;
  const profit = data.price - data.totalCost;

  const rows: Array<[string, string]> = [
    ["Selling price / traveller", formatMoney(data.price, currency)],
    ["Net cost / traveller", formatMoney(data.totalCost, currency)],
    ["Profit / traveller", formatMoney(profit, currency)],
    ["Margin %", `${margin}%`],
    ["Markup %", `${markup}%`],
    ["Seasonal surcharge", `${data.seasonalSurchargePct}%`],
    ["GST", `${data.gstRate}% ${data.gstInclusive ? "(inclusive)" : "(exclusive)"}`],
    ["TCS applicable", data.tcsApplicable ? "Yes" : "No"],
  ];
  ensure(doc, state, rows.length * 13 + 16);
  rows.forEach(([label, value]) => {
    ensure(doc, state, 14);
    doc.font("Helvetica").fontSize(8.5).fillColor(INK2).text(label, PAGE_MARGIN + 8, state.y, { width: contentW * 0.5, lineBreak: false });
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(profit < 0 ? RED : INK).text(value, 0, state.y, {
      width: doc.page.width - PAGE_MARGIN - 8,
      align: "right",
      lineBreak: false,
    });
    state.y += 13;
  });
  state.y += 12;
}

function drawInternalNotes(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  data: ExtractedPackage,
  contentW: number,
): void {
  const notes: Array<[string, string]> = [];
  if (data.supplierNotes) notes.push(["Supplier notes", data.supplierNotes]);
  if (data.permitReminders) notes.push(["Permit reminders", data.permitReminders]);
  if (data.seasonalCaveats) notes.push(["Seasonal caveats", data.seasonalCaveats]);
  if (data.notes) notes.push(["Internal notes", data.notes]);
  if (notes.length === 0) return;

  sectionTitle(doc, state, "N", "Internal Notes (team only)", "Never share this page with the client");
  notes.forEach(([label, value]) => {
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(NAVY);
    const labelH = doc.heightOfString(label, { width: contentW });
    ensure(doc, state, labelH + 10);
    doc.text(label, PAGE_MARGIN, state.y, { width: contentW });
    state.y += labelH + 2;
    doc.font("Helvetica").fontSize(8.5).fillColor(INK2);
    const h = doc.heightOfString(value, { width: contentW });
    ensure(doc, state, h + 6);
    doc.text(value, PAGE_MARGIN, state.y, { width: contentW });
    state.y += h + 8;
  });
  state.y += 4;
}

function drawVersionHistory(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  versions: Array<{ version: number; at: string; by: string; note: string }>,
  contentW: number,
): void {
  if (versions.length === 0) return;
  sectionTitle(doc, state, "V", "Version History", "Package audit trail");
  versions.forEach((v) => {
    ensure(doc, state, 16);
    const line = `v${v.version}  ·  ${v.note || "Package updated"}  ·  ${v.by || "—"}  ·  ${v.at ? v.at.slice(0, 10) : "—"}`;
    doc.font("Helvetica").fontSize(8).fillColor(INK2).text(line, PAGE_MARGIN, state.y, { width: contentW, lineBreak: false });
    state.y += 13;
  });
  state.y += 10;
}

/* ------------------------------------------------------------------ */
/* Data extraction                                                     */
/* ------------------------------------------------------------------ */

type ExtractedPackage = {
  name: string;
  destination: string;
  country: string;
  city: string;
  tagline: string;
  heroImage: string;
  galleryImages: string[];
  hotelPhotos: string[];
  type: string;
  season: string;
  nights: number;
  days: number;
  startDate: string;
  endDate: string;
  validFrom: string;
  validTo: string;
  adults: number;
  children: number;
  infants: number;
  price: number;
  totalCost: number;
  flightCost: number;
  miscCost: number;
  seasonalSurchargePct: number;
  gstRate: number;
  gstInclusive: boolean;
  tcsApplicable: boolean;
  advancePct: number;
  balanceDueDays: number;
  inclusions: string[];
  exclusions: string[];
  highlights: string[];
  terms: string;
  notes: string;
  supplierNotes: string;
  permitReminders: string;
  seasonalCaveats: string;
  costBreakdown: {
    hotels: number;
    transport: number;
    sightseeing: number;
    flights: number;
    services: number;
    misc: number;
  };
  costLines: {
    hotels: Array<{ name: string; city: string; nights: number; rate: number; total: number; vendor: string }>;
    transport: Array<{ service: string; vehicle: string; days: number; rate: number; total: number; vendor: string }>;
    sightseeing: Array<{ site: string; total: number; vendor: string }>;
    services: Array<{ name: string; total: number; vendor: string }>;
  };
  itinerary: Array<{
    day: number;
    title: string;
    description: string;
    meals: string[];
    hotel: string;
    transport: string;
    dateOffset: number | null;
  }>;
  hotels: string[][];
  transports: string[][];
  occupancy: Array<{ label: string; value: number; note: string }>;
  addOns: Array<{ name: string; price: number; unit: string; note: string }>;
  cancellation: { moreThan30: string; between15And29: string; lessThan14: string };
  versions: Array<{ version: number; at: string; by: string; note: string }>;
};

function extractPackage(pkg: Record<string, unknown>): ExtractedPackage {
  const extraRaw = pkg["extra"];
  const extra =
    extraRaw && typeof extraRaw === "object" && !Array.isArray(extraRaw)
      ? (extraRaw as Record<string, unknown>)
      : readObject(extraRaw);
  const get = (key: string): unknown => (pkg[key] !== undefined ? pkg[key] : extra[key]);

  const nights = Math.max(0, Math.round(asNumber(get("nights"))));
  let days = Math.max(1, Math.round(asNumber(get("days"), 1) || 1));
  const itineraryRaw = asArray(get("itinerary"));
  if (itineraryRaw.length > 0) days = Math.max(days, itineraryRaw.length);

  const hotelLines = asArray(get("hotelCosts")).map((entry) => {
    const line = readObject(entry);
    const lineNights = Math.max(0, Math.round(asNumber(line["nights"])));
    const rate = Math.max(0, asNumber(line["rate"]));
    return {
      name: asString(line["name"]) || "Hotel",
      city: asString(line["city"]),
      category: asString(line["category"]),
      room: asString(line["room"]),
      mealPlan: asString(line["mealPlan"]),
      nights: lineNights,
      rate,
      total: lineNights * rate,
      vendor: asString(line["vendor"]),
    };
  });
  const transportLines = asArray(get("transportCosts")).map((entry) => {
    const line = readObject(entry);
    const lineDays = Math.max(0, Math.round(asNumber(line["days"])));
    const rate = Math.max(0, asNumber(line["rate"]));
    return {
      service: asString(line["service"]) || "Transfer",
      vehicle: asString(line["vehicle"]) || "Vehicle",
      route: asString(line["route"]),
      days: lineDays,
      rate,
      total: lineDays * rate,
      vendor: asString(line["vendor"]),
    };
  });
  const sightLines = asArray(get("sightseeingCosts")).map((entry) => {
    const line = readObject(entry);
    const guide = Math.max(0, asNumber(line["guide"]));
    const entryFee = Math.max(0, asNumber(line["entryFee"]));
    return {
      site: asString(line["site"]) || "Sightseeing",
      total: guide + entryFee,
      vendor: asString(line["vendor"]),
    };
  });
  const serviceLines = asArray(get("serviceCosts")).map((entry) => {
    const line = readObject(entry);
    return {
      name: asString(line["name"]) || "Service",
      total: Math.max(0, asNumber(line["amount"])),
      vendor: asString(line["vendor"]),
    };
  });

  const flightCost = Math.max(0, asNumber(get("flightCost")));
  const miscCost = Math.max(0, asNumber(get("miscCost")));
  const cbRaw = readObject(get("costBreakdown"));
  const costBreakdown = {
    hotels: hotelLines.length
      ? hotelLines.reduce((s, l) => s + l.total, 0)
      : Math.max(0, asNumber(cbRaw["hotels"])),
    transport: transportLines.length
      ? transportLines.reduce((s, l) => s + l.total, 0)
      : Math.max(0, asNumber(cbRaw["transport"])),
    sightseeing: sightLines.length
      ? sightLines.reduce((s, l) => s + l.total, 0)
      : Math.max(0, asNumber(cbRaw["sightseeing"])),
    flights: flightCost || Math.max(0, asNumber(cbRaw["flights"])),
    services: serviceLines.length
      ? serviceLines.reduce((s, l) => s + l.total, 0)
      : Math.max(0, asNumber(cbRaw["services"])),
    misc: miscCost || Math.max(0, asNumber(cbRaw["misc"])),
  };
  const totalCost =
    costBreakdown.hotels +
    costBreakdown.transport +
    costBreakdown.sightseeing +
    costBreakdown.flights +
    costBreakdown.services +
    costBreakdown.misc;

  const occRaw = readObject(get("occupancy"));
  const occupancy: Array<{ label: string; value: number; note: string }> = [];
  const double = asNumber(occRaw["double"]);
  const triple = asNumber(occRaw["triple"]);
  const single = asNumber(occRaw["single"]);
  const childWithBed = asNumber(occRaw["childWithBed"]);
  const childWithoutBed = asNumber(occRaw["childWithoutBed"]);
  const infant = asNumber(occRaw["infant"]);
  if (double > 0) occupancy.push({ label: "Double (2 Adults)", value: double, note: "Total for 2" });
  if (triple > 0) occupancy.push({ label: "Triple (3 Adults)", value: triple, note: "Total for 3" });
  if (single > 0) occupancy.push({ label: "Single (1 Adult)", value: single, note: "Total for 1" });
  if (childWithBed > 0)
    occupancy.push({
      label: `Child with Bed${asString(occRaw["childWithBedAge"]) ? ` (${asString(occRaw["childWithBedAge"])})` : ""}`,
      value: childWithBed,
      note: "Per child",
    });
  if (childWithoutBed > 0)
    occupancy.push({
      label: `Child without Bed${asString(occRaw["childWithoutBedAge"]) ? ` (${asString(occRaw["childWithoutBedAge"])})` : ""}`,
      value: childWithoutBed,
      note: "Per child",
    });
  if (infant > 0)
    occupancy.push({
      label: `Infant${asString(occRaw["infantAge"]) ? ` (${asString(occRaw["infantAge"])})` : ""}`,
      value: infant,
      note: "Per infant",
    });

  // Hotel table rows: prefer structured lines, fallback to legacy hotel names.
  const hotels: string[][] = hotelLines.length
    ? hotelLines.map((line) => [
        line.city || "—",
        line.name,
        line.category || "—",
        line.room || "—",
        line.mealPlan || "—",
        String(line.nights || "—"),
      ])
    : uniqueStrings([
        ...asList(get("hotels")),
        ...asArray(get("itinerary")).map((d) => asString(readObject(d)["hotel"])),
      ]).map((name) => [asString(get("destination")) || "—", name, "—", "—", "—", String(nights || "—")]);

  const transports: string[][] = transportLines.length
    ? transportLines.map((line) => [line.service || "Transfer", line.vehicle || "—", line.route || "—"])
    : uniqueStrings([
        ...asList(get("transports")),
        ...asArray(get("itinerary")).map((d) => asString(readObject(d)["transport"])),
      ]).map((item) => ["Transfer", item, asString(get("destination")) || "—"]);

  const itineraryDays = itineraryRaw
    .map((entry, index) => {
      const day = readObject(entry);
      const offsetRaw = day["dateOffset"];
      const offset =
        offsetRaw === undefined || offsetRaw === null || !Number.isFinite(Number(offsetRaw))
          ? null
          : Math.max(0, Math.round(Number(offsetRaw)));
      return {
        day: Math.round(asNumber(day["day"], index + 1)) || index + 1,
        title: asString(day["title"]),
        description: asString(day["description"]) || asString(day["detail"]),
        meals: asList(day["meals"]),
        hotel: asString(day["hotel"]),
        transport: asString(day["transport"]),
        dateOffset: offset,
      };
    })
    .filter((day) => day.title || day.description);

  const addOns = asArray(get("addOns")).map((entry) => {
    const addOn = readObject(entry);
    return {
      name: asString(addOn["name"]) || "Add-on",
      price: Math.max(0, asNumber(addOn["price"])),
      unit: asString(addOn["unit"]),
      note: asString(addOn["note"]),
    };
  });

  const cancelRaw = readObject(get("cancellationPolicy"));
  const cancellation = {
    moreThan30: asString(cancelRaw["moreThan30"]),
    between15And29: asString(cancelRaw["between15And29"]),
    lessThan14: asString(cancelRaw["lessThan14"]),
  };

  const versions = asArray(get("versions")).map((entry, index) => {
    const v = readObject(entry);
    return {
      version: Math.round(asNumber(v["version"], index + 1)) || index + 1,
      at: asString(v["at"]),
      by: asString(v["by"]),
      note: asString(v["note"]),
    };
  });

  return {
    name: asString(get("name")) || asString(pkg["name"]),
    destination: asString(get("destination")),
    country: asString(get("country")),
    city: asString(get("city")),
    tagline: asString(get("tagline")),
    heroImage: asString(get("heroImage")),
    galleryImages: asList(get("galleryImages")),
    hotelPhotos: asList(get("hotelPhotos")),
    type: asString(get("type")) || "Custom",
    season: asString(get("season")),
    nights,
    days,
    startDate: asString(get("startDate")),
    endDate: asString(get("endDate")),
    validFrom: asString(get("validFrom")),
    validTo: asString(get("validTo")),
    adults: Math.max(1, Math.round(asNumber(get("adults"), 2))),
    children: Math.max(0, Math.round(asNumber(get("children")))),
    infants: Math.max(0, Math.round(asNumber(get("infants")))),
    price: Math.max(0, asNumber(get("price"))),
    totalCost,
    flightCost: costBreakdown.flights,
    miscCost: costBreakdown.misc,
    seasonalSurchargePct: Math.max(0, asNumber(get("seasonalSurchargePct"))),
    gstRate: Math.max(0, asNumber(get("gstRate"), 5)),
    gstInclusive: Boolean(get("gstInclusive")),
    tcsApplicable: Boolean(get("tcsApplicable")),
    advancePct: Math.max(0, asNumber(get("advancePct"), 30)),
    balanceDueDays: Math.max(0, Math.round(asNumber(get("balanceDueDays"), 7))),
    inclusions: asList(get("inclusions")),
    exclusions: asList(get("exclusions")),
    highlights: asList(get("highlights")),
    terms: asString(get("terms")),
    notes: asString(get("notes")),
    supplierNotes: asString(get("supplierNotes")),
    permitReminders: asString(get("permitReminders")),
    seasonalCaveats: asString(get("seasonalCaveats")),
    costBreakdown,
    costLines: {
      hotels: hotelLines,
      transport: transportLines,
      sightseeing: sightLines,
      services: serviceLines,
    },
    itinerary: itineraryDays,
    hotels,
    transports,
    occupancy,
    addOns,
    cancellation,
    versions,
  };
}

/* ------------------------------------------------------------------ */
/* Drawing helpers                                                     */
/* ------------------------------------------------------------------ */

function ensure(doc: PDFKit.PDFDocument, state: Ctx, needed: number): void {
  if (state.y + needed > doc.page.height - 56) {
    doc.addPage();
    state.page += 1;
    state.y = 56;
    // compact running header
    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor(NAVY)
      .text(state.orgName, PAGE_MARGIN, 32, { width: doc.page.width / 2 - PAGE_MARGIN, lineBreak: false });
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(MUTED)
      .text(state.title + (state.mode === "internal" ? " · Internal" : ""), doc.page.width / 2, 32, {
        width: doc.page.width / 2 - PAGE_MARGIN,
        align: "right",
        lineBreak: false,
      });
    doc.moveTo(PAGE_MARGIN, 46).lineTo(doc.page.width - PAGE_MARGIN, 46).strokeColor(LINE).lineWidth(0.8).stroke();
    state.y = 58;
    doc.fillColor(INK);
  }
}

function drawFooter(doc: PDFKit.PDFDocument, state: Ctx): void {
  const y = doc.page.height - 32;
  const contentW = doc.page.width - PAGE_MARGIN * 2;
  // Footer sits inside the bottom margin; lift it so PDFKit never auto-adds a page.
  const oldBottom = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc
    .font("Helvetica")
    .fontSize(7.5)
    .fillColor(MUTED)
    .text(`${state.orgName}  ·  ${state.ref}${state.mode === "internal" ? "  ·  INTERNAL" : ""}`, PAGE_MARGIN, y, {
      width: contentW - 60,
      lineBreak: false,
    });
  doc
    .font("Helvetica")
    .fontSize(7.5)
    .fillColor(MUTED)
    .text(`Page ${state.page}`, PAGE_MARGIN + contentW - 60, y, {
      width: 60,
      align: "right",
      lineBreak: false,
    });
  doc.page.margins.bottom = oldBottom;
  doc.fillColor(INK);
}

function sectionTitle(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  num: string,
  title: string,
  subtitle?: string,
): void {
  const contentW = doc.page.width - PAGE_MARGIN * 2;
  ensure(doc, state, subtitle ? 48 : 36);
  doc.circle(PAGE_MARGIN + 10, state.y + 10, 10).fill(NAVY);
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor("#ffffff")
    .text(num, PAGE_MARGIN, state.y + 6, { width: 20, align: "center", lineBreak: false });
  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor(NAVY)
    .text(title, PAGE_MARGIN + 28, state.y, { width: contentW - 28, lineBreak: false });
  state.y += 18;
  if (subtitle) {
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(MUTED)
      .text(subtitle, PAGE_MARGIN + 28, state.y, { width: contentW - 28 });
    state.y += 14;
  }
  state.y += 6;
  doc.fillColor(INK);
}

function drawTable(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  contentW: number,
  headers: string[],
  rows: string[][],
  ratios: number[],
): void {
  const widths = ratios.map((r) => r * contentW);
  const paintHeader = () => {
    const headerTop = state.y;
    doc.rect(PAGE_MARGIN, headerTop, contentW, 20).fill(SOFT2);
    let hx = PAGE_MARGIN;
    doc.font("Helvetica-Bold").fontSize(7).fillColor(MUTED);
    headers.forEach((header, i) => {
      const w = widths[i] ?? 0;
      doc.text(header.toUpperCase(), hx + 4, headerTop + 7, { width: w - 8, lineBreak: false });
      hx += w;
    });
    state.y = headerTop + 20;
  };
  // header
  ensure(doc, state, 50);
  paintHeader();
  let cx = PAGE_MARGIN;

  rows.forEach((row) => {
    // compute row height
    let rowH = 12;
    row.forEach((cell, i) => {
      const w = (widths[i] ?? 0) - 8;
      doc.font((i === 0 ? "Helvetica-Bold" : "Helvetica")).fontSize(8);
      rowH = Math.max(rowH, doc.heightOfString(cell || "—", { width: w }) + 10);
    });
    if (state.y + rowH > doc.page.height - 56) {
      ensure(doc, state, rowH);
      // Repeat the column header after a page break so rows stay readable.
      paintHeader();
    }
    cx = PAGE_MARGIN;
    row.forEach((cell, i) => {
      const w = widths[i] ?? 0;
      doc
        .font(i === 0 ? "Helvetica-Bold" : "Helvetica")
        .fontSize(8)
        .fillColor(i === 0 ? INK : INK2);
      doc.text(cell || "—", cx + 4, state.y + 5, { width: w - 8 });
      cx += w;
    });
    state.y += rowH;
    doc.moveTo(PAGE_MARGIN, state.y).lineTo(PAGE_MARGIN + contentW, state.y).strokeColor(LINE2).lineWidth(0.5).stroke();
  });
  state.y += 10;
  doc.fillColor(INK);
}

function drawListBox(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  title: string,
  titleColor: string,
  items: string[],
  maxItems: number,
): void {
  doc.font("Helvetica-Bold").fontSize(9).fillColor(titleColor).text(title, x, y, { width, lineBreak: false });
  let cy = y + 16;
  doc.font("Helvetica").fontSize(8).fillColor(INK2);
  items.slice(0, maxItems).forEach((item) => {
    const h = doc.heightOfString(`•  ${item}`, { width });
    doc.text(`•  ${item}`, x, cy, { width });
    cy += h + 2;
  });
  if (items.length === 0) {
    doc.fillColor(MUTED).text("—", x, cy, { width });
  }
}

function listHeight(doc: PDFKit.PDFDocument, items: string[], width: number): number {
  doc.font("Helvetica").fontSize(8);
  return items.slice(0, 30).reduce((sum, item) => sum + doc.heightOfString(`•  ${item}`, { width }) + 2, 0) + 30;
}

/* ------------------------------------------------------------------ */
/* Small value helpers                                                 */
/* ------------------------------------------------------------------ */

function readObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>;
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return {};
}

function asArray(raw: unknown): unknown[] {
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

function asList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    if (raw.trim().startsWith("[")) {
      return asList(asArray(raw));
    }
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

function asString(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Draws a grid of photos. Grid rows break to a new page when needed. */
function drawPhotoGrid(
  doc: PDFKit.PDFDocument,
  state: Ctx,
  images: Buffer[],
  contentW: number,
  columns: number,
  cellHeight: number,
): void {
  if (images.length === 0) return;
  const gap = 8;
  const cellW = (contentW - gap * (columns - 1)) / columns;
  for (let i = 0; i < images.length; i += columns) {
    ensure(doc, state, cellHeight + gap);
    const rowTop = state.y;
    for (let col = 0; col < columns; col++) {
      const image = images[i + col];
      if (!image) break;
      const x = PAGE_MARGIN + col * (cellW + gap);
      drawCoverImage(doc, image, x, rowTop, cellW, cellHeight);
      doc
        .rect(x, rowTop, cellW, cellHeight)
        .strokeColor(LINE2)
        .lineWidth(0.5)
        .stroke();
    }
    state.y = rowTop + cellHeight + gap;
  }
  state.y += 6;
}

function uniqueStrings(items: string[]): string[] {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function offsetDate(start: string, offset: number): string {
  const date = new Date(start);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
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
  return `${symbol}${Math.round(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

