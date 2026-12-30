import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { NotFoundError } from "../lib/errors";
import { drawBrandMark, loadOrgBranding, readableOn } from "./branding";
import { computeInvoiceGst, GST_STATE_NAMES, resolveGstTreatment } from "./gst";
import {
  composeCompanyAddress,
  normaliseStateCode,
  parseOrgSettings,
  readAboutCompany,
  readBankAccounts,
  readBrandingSettings,
  readInvoiceSettings,
  readTaxSettings,
} from "./org-settings";
import QRCode from "qrcode";

const DEFAULT_FX: Record<string, number> = {
  INR: 1,
  USD: 84,
  EUR: 91,
  GBP: 108,
  AED: 23,
  SGD: 63,
};

/** How this invoice must be taxed, and why. */
export type TaxSplit = {
  /** IGST applies: the supply crosses a state line. */
  interState: boolean;
  /** Foreign currency: an export of services, to be zero-rated where eligible. */
  isExport: boolean;
  /** Two-digit state code used as the place of supply, or "" when unknown. */
  placeOfSupply: string;
};

/**
 * Decides IGST vs CGST + SGST from the place of supply.
 *
 * Rules, in order:
 *   1. A foreign-currency invoice is an export of services.
 *   2. The place of supply is the state code on the invoice, falling back to
 *      the first two digits of the buyer's GSTIN.
 *   3. With both state codes known and different, it is inter-state (IGST).
 *      With either code missing, it stays intra-state, which is what the
 *      invoice footnote tells the user to fix by adding the buyer's GSTIN.
 *
 * Currency is deliberately *not* used to decide this: a rupee invoice to
 * another state is still inter-state.
 */
export function resolveTaxSplit(input: {
  currency: string;
  sellerState: string;
  buyerGstin?: string;
  placeOfSupply?: string;
}): TaxSplit {
  // Kept for callers/tests that predate the shared GST module; the rules live
  // in `services/gst.ts` so they cannot drift apart.
  const treatment = resolveGstTreatment(input);
  return {
    interState: treatment.interState,
    isExport: treatment.isExport,
    placeOfSupply: treatment.placeOfSupply,
  };
}

type Settings = {
  taxRegime?: string;
  taxRate?: number;
  defaultTaxRate?: number;
  invoicePrefix?: string;
  fxRates?: Record<string, number>;
  gstin?: string;
  /** Company PAN; derived from GSTIN when not set here. */
  pan?: string;
  /** Company website printed in the seller contact block. */
  website?: string;
  stateCode?: string;
  /**
   * TCS under section 206C(1G). Zero by default: only a person with a PAN and
   * a turnover that triggers it collects TCS, so it is opt-in per organisation
   * and can be overridden on a single invoice as `extra.tcsRate`.
   */
  tcsPercent?: number;
  /** Printed under the TCS line, e.g. "TCS collected on international packages". */
  tcsNote?: string;
  /**
   * True (the default) when exports are zero-rated under a Letter of
   * Undertaking. Set false when the agency pays IGST on exports and claims a
   * refund instead.
   */
  exportUnderLut?: boolean;
};

type InvoicePdfItem = {
  label: string;
  hsn: string;
  qty: number;
  rate: number;
  gstRate: number | null;
};

/** Flatten a structured billing/shipping address into one printable line. */
function formatAddress(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const raw = value as Record<string, unknown>;
  const street = String(raw["street"] ?? "").trim();
  const city = String(raw["city"] ?? "").trim();
  const state = String(raw["state"] ?? "").trim();
  const pin = String(raw["pin"] ?? "").trim();
  const country = String(raw["country"] ?? "").trim();
  const region = [state, pin].filter(Boolean).join(" ");
  return [street, city, region, country].filter(Boolean).join(", ");
}

function readItemArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim().startsWith("[")) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function invoicePdfItems(
  extra: Record<string, unknown>,
  defaultHsn = "9985",
): InvoicePdfItem[] {
  const canonicalItems = readItemArray(extra.quoteItems);
  const rawItems = canonicalItems.length ? canonicalItems : readItemArray(extra.items);
  const fallbackHsn = defaultHsn.trim() || "9985";
  return rawItems
    .filter((item) => Boolean(item) && typeof item === "object")
    .map((raw) => {
      const item = raw as Record<string, unknown>;
      const discount = Math.min(100, Math.max(0, Number(item.discount ?? item.disc ?? 0) || 0));
      const rate = Number(item.rate);
      const tax = Number(item.gstRate ?? item.tax);
      return {
        label: String(item.label ?? item.desc ?? item.description ?? "Travel service").slice(0, 70),
        hsn: String(item.hsn || fallbackHsn).slice(0, 12),
        qty: Number(item.qty) > 0 ? Number(item.qty) : 1,
        rate: Math.max(0, rate) * (1 - discount / 100),
        gstRate:
          Number.isFinite(tax) && tax >= 0
            ? tax
            : null,
      };
    })
    .filter((item) => Number.isFinite(item.rate) && item.rate >= 0);
}

/**
 * Generates a GST tax invoice PDF.
 *
 * Layout: header block on left, QR code on right, seller/buyer side by side
 * (with GSTIN and place of supply), itemised table built from the quotation's
 * line items, tax summary that follows the place of supply, then totals.
 *
 * It never invents a registration number. An IRN is printed only when one was
 * actually saved on the invoice after IRP registration.
 */
export async function generateInvoicePdf(input: {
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
  });
  if (!record) throw new NotFoundError("Invoice record");

  const settings = parseJson<Settings>(organization.settings, {});
  const rawSettings = parseOrgSettings(organization.settings);
  const invoiceSettings = readInvoiceSettings(rawSettings);
  const taxSettings = readTaxSettings(rawSettings);
  const about = readAboutCompany(rawSettings);
  const brandingSettings = readBrandingSettings(rawSettings);
  const bankAccounts = readBankAccounts(rawSettings);
  const defaultHsn = taxSettings.hsn || invoiceSettings.hsn || "9985";
  const taxRate =
    typeof settings.taxRate === "number"
      ? settings.taxRate
      : typeof settings.defaultTaxRate === "number"
        ? settings.defaultTaxRate
        : 18;
  const currency = record.currency || invoiceSettings.currency || organization.currency || "INR";
  const fxRates = { ...DEFAULT_FX, ...(settings.fxRates ?? {}) };
  const fxRate = currency === "INR" ? 1 : (fxRates[currency] ?? 0);
  const amountInr = currency === "INR" ? record.amount : Math.round(record.amount * (fxRate || 1));

  /**
   * One rule for the whole product: the amount stored on an invoice is what
   * the customer pays, tax included. The form adds GST to the line items and
   * saves that total, so the PDF must carve the tax back out — never add it a
   * second time. The Tax & GST working paper does the same sum, which is why
   * the two now agree to the rupee.
   *
   * Very old invoices stored `gst` as rupees of tax instead of a rate; a real
   * rate never crosses 50%, so anything above that is read as an amount.
   * New invoices use `gstRate` (percentage) or `gstAmount` (rupees) explicitly.
   */
  const recordExtra = parseJson<Record<string, unknown>>(record.extra, {});

  /*
   * One shared GST calculation, used by the PDF, the tax working paper, the
   * GSTR-1/3B exports and the Tally journal — so none of them can disagree.
   *
   * Place of supply decides the tax: IGST for another state, CGST + SGST
   * inside one state, nothing at all for a zero-rated export. It is taken from
   * the seller's and buyer's GSTIN state codes, never from the currency alone.
   *
   * Nothing here invents an IRN: an IRN only exists once the invoice has been
   * registered on the GST IRP, and printing a made-up number on a tax invoice
   * is worse than printing none.
   */
  const gstinValue = settings.gstin || organization.gstin || "";
  const sellerState = (
    settings.stateCode ||
    normaliseStateCode(about.state) ||
    gstinValue.slice(0, 2) ||
    ""
  ).trim();
  const buyerGstin = String(recordExtra["buyerGstin"] ?? "").trim();
  const gst = computeInvoiceGst({
    reference: record.reference,
    name: record.name,
    date: record.date,
    currency,
    amount: amountInr,
    extra: recordExtra,
    defaultRate: taxRate,
    sellerState,
    // Zero-rated exports are the norm for service exporters; an organisation
    // that pays IGST and claims a refund sets `exportUnderLut: false`.
    zeroRatedExports: settings.exportUnderLut !== false,
    defaultTcsPercent: settings.tcsPercent,
    ...(taxSettings.placeOfSupply
      ? { defaultPlaceOfSupply: taxSettings.placeOfSupply }
      : {}),
    ...(taxSettings.mode ? { defaultTaxMode: taxSettings.mode } : {}),
  });

  const grossInr = amountInr;
  const totalTax = gst.tax;
  const taxableValue = gst.taxable;
  const tcsRatePercent = gst.tcsRate;
  const tcsAmount = gst.tcs;
  const grandTotal = Math.round((grossInr + tcsAmount) * 100) / 100;
  const isExport = gst.treatment.isExport;
  const interState = gst.treatment.interState;
  const placeOfSupply = gst.treatment.placeOfSupply;

  /*
   * Line items come from the quotation this invoice was raised from
   * (`extra.quoteItems`). Their rates are tax-exclusive, while the amount
   * stored on the invoice is what the customer actually pays, tax included.
   * So the lines are scaled to the taxable value of the stored amount: the
   * invoice total can never disagree with the ledger, and a package with
   * several services still shows each service on its own row.
   */
  // GST invoice rules want the rate of tax on each service, not only in the
  // summary. `null` means the line had no rate of its own.
  type InvoiceLine = {
    label: string;
    hsn: string;
    qty: number;
    amount: number;
    gstRate: number | null;
  };
  const parsedLines = invoicePdfItems(recordExtra, defaultHsn).map((line) => ({
    ...line,
    amount: Math.round(line.qty * line.rate * 100) / 100,
  }));
  const exclusiveTotal = parsedLines.reduce((sum, line) => sum + line.amount, 0);
  const invoiceLines: InvoiceLine[] =
    parsedLines.length > 0 && taxableValue > 0 && exclusiveTotal > 0
      ? parsedLines.map((line) => ({
          ...line,
          amount: Math.round((line.amount / exclusiveTotal) * taxableValue * 100) / 100,
        }))
      : [
          {
            label: record.detail || "Travel services",
            hsn: defaultHsn,
            qty: 1,
            amount: taxableValue,
            gstRate: gst.treatment.zeroRated ? 0 : gst.rate,
          },
        ];
  // Keep the printed rows adding up to the taxable value to the rupee.
  const lineDrift =
    Math.round((taxableValue - invoiceLines.reduce((sum, line) => sum + line.amount, 0)) * 100) /
    100;
  if (invoiceLines.length > 0 && lineDrift !== 0) {
    invoiceLines[invoiceLines.length - 1]!.amount =
      Math.round((invoiceLines[invoiceLines.length - 1]!.amount + lineDrift) * 100) / 100;
  }

  // The invoice form can override the workspace default per document.
  const showQr =
    typeof recordExtra["showQr"] === "boolean" ? recordExtra["showQr"] : invoiceSettings.qr;

  // Generate QR code data (invoice facts only — no invented registration id)
  const qrData = {
    gstin: gstinValue,
    inv: record.reference,
    dat: record.date
      ? new Date(record.date).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    val: grandTotal.toString(),
    chtax: totalTax.toString(),
  };
  const qrString = JSON.stringify(qrData);

  let qrCodeBuffer: Buffer | null = null;
  if (showQr) {
    try {
      qrCodeBuffer = await QRCode.toBuffer(qrString, {
        type: "png",
        width: 200,
        margin: 2,
        errorCorrectionLevel: "M",
      });
    } catch {
      // QR code generation failed — continue without QR
    }
  }

  const doc = new PDFDocument({ size: "A4", margin: 36 });
  usePdfFonts(doc);
  const filename = `invoice-${record.reference}.pdf`;

  const branding = await loadOrgBranding(input.organizationId);
  const M = 36;
  const PW = doc.page.width;
  const CW = PW - 2 * M;

  const registeredIrn = String(recordExtra["irn"] ?? "").trim();
  const ackNumber = String(recordExtra["ackNo"] ?? "").trim();
  const ackDate = String(recordExtra["ackDate"] ?? "").trim();

  const paymentsArr = Array.isArray(recordExtra["payments"])
    ? (recordExtra["payments"] as Array<Record<string, unknown>>)
    : [];
  const paidAmt =
    typeof recordExtra["received"] === "number"
      ? (recordExtra["received"] as number)
      : paymentsArr.reduce((s, p) => s + (Number(p["amount"]) || 0), 0);
  const advanceDateStr = paymentsArr[0]?.["date"]
    ? new Date(String(paymentsArr[0]["date"])).toLocaleDateString("en-IN")
    : record.date
      ? new Date(record.date).toLocaleDateString("en-IN")
      : new Date().toLocaleDateString("en-IN");
  const dueDateStr = recordExtra["dueISO"]
    ? new Date(String(recordExtra["dueISO"])).toLocaleDateString("en-IN")
    : recordExtra["due"]
      ? String(recordExtra["due"])
      : record.date
        ? new Date(record.date).toLocaleDateString("en-IN")
        : new Date().toLocaleDateString("en-IN");
  const balanceAmt = grandTotal - paidAmt;

  const quoteRef = String(recordExtra["sourceQuotationNo"] ?? recordExtra["quotationNumber"] ?? "").trim();
  const bookingRef = String(
    recordExtra["sourceBookingRef"] ?? recordExtra["bookingReference"] ?? recordExtra["bookingId"] ?? "",
  ).trim();
  const referenceVal = quoteRef || bookingRef || "-";

  const companyName = organization.name || "Company";
  const companyLegalName =
    organization.legalName && organization.legalName.trim() !== companyName
      ? organization.legalName.trim()
      : "";
  const companyAddress = composeCompanyAddress(organization, rawSettings);
  const companyGstin = gstinValue;
  const companyPhone = organization.phone || "";
  const companyEmail = organization.supportEmail || "";
  const companyPan =
    about.pan ||
    String(settings.pan ?? "").trim() ||
    (gstinValue.length >= 12 ? gstinValue.slice(2, 12) : "");
  const companyCin = about.cin || "";
  const companyWebsite = about.website || String(settings.website ?? "").trim();

  const billToAddress = formatAddress(recordExtra["billing"]);
  const shipToAddress =
    recordExtra["shipSame"] === true ? "" : formatAddress(recordExtra["shipping"]);
  const buyerName = record.name || "Customer";
  const buyerCompany = String(recordExtra["company"] ?? "").trim();
  const buyerPhone = record.phone || "";
  const buyerEmail = record.email || "";
  const buyerGstinStr = buyerGstin || "";

  const travelDates = String(recordExtra["travelDates"] ?? "").trim();
  const duration = String(recordExtra["duration"] ?? "").trim();
  const travellers = String(recordExtra["travellers"] ?? (record.pax ? `${record.pax} Pax` : "")).trim();
  const serviceSubject = record.detail || record.name || "Travel services";

  const stateName = placeOfSupply ? GST_STATE_NAMES[placeOfSupply] || "" : "";

  // ── Title ──
  doc.moveTo(M, 30).lineTo(PW - M, 30).lineWidth(2).strokeColor("#000").stroke();
  doc.fontSize(16).font("Helvetica-Bold").fillColor("#000").text("TAX INVOICE", M, 34, {
    width: CW,
    align: "center",
  });
  doc.moveTo(M, doc.y + 2).lineTo(PW - M, doc.y + 2).lineWidth(2).strokeColor("#000").stroke();
  let y = doc.y + 8;

  if (registeredIrn) {
    doc.fontSize(7.5).font("Helvetica").fillColor("#555555");
    doc.text(`IRN: ${registeredIrn}`, M, y, { width: CW });
    y = doc.y + 1;
    if (ackNumber) {
      doc.text(`Ack No: ${ackNumber}${ackDate ? `  ·  Ack Date: ${ackDate}` : ""}`, M, y, { width: CW });
      y = doc.y + 4;
    }
  }

  // ── Header: company (left) + invoice details table (right) ──
  const leftW = Math.round(CW * 0.56);
  const rightW = CW - leftW - 6;
  const headerY = y;
  // left company block
  doc.fontSize(15).font("Helvetica-Bold").fillColor("#000").text(companyName, M, headerY, { width: leftW });
  let ly = doc.y + 2;
  doc.fontSize(10).font("Helvetica").fillColor("#000");
  if (companyLegalName) {
    doc.text(`(${companyLegalName})`, M, ly, { width: leftW });
    ly = doc.y + 1;
  }
  if (companyAddress) {
    doc.text(companyAddress, M, ly, { width: leftW });
    ly = doc.y + 1;
  }
  const contactParts: string[] = [];
  if (companyPhone) contactParts.push(`Tel: ${companyPhone}`);
  if (companyEmail) contactParts.push(`Email: ${companyEmail}`);
  if (companyWebsite) contactParts.push(`Website: ${companyWebsite}`);
  if (contactParts.length) {
    doc.text(contactParts.join("  ·  "), M, ly, { width: leftW });
    ly = doc.y + 1;
  }
  if (companyPan) {
    doc.text(`PAN: ${companyPan}`, M, ly, { width: leftW });
    ly = doc.y + 1;
  }
  if (companyCin) {
    doc.text(`CIN: ${companyCin}`, M, ly, { width: leftW });
    ly = doc.y + 1;
  }
  if (companyGstin) {
    doc.fontSize(10.5).font("Helvetica-Bold").text(`GSTIN: ${companyGstin}`, M, ly, { width: leftW });
    ly = doc.y + 2;
  }

  // right invoice details table
  const rx = M + leftW + 6;
  const invoiceRows: Array<[string, string]> = [
    ["Invoice No.", record.reference],
    ["Invoice Date", record.date ? new Date(record.date).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN")],
    ["Due Date", dueDateStr],
    ["Place of Supply", placeOfSupply ? `${stateName || placeOfSupply} (${placeOfSupply})` : "-"],
    ["Reverse Charge", "No"],
    ["Reference", referenceVal],
  ];
  const rowH = 15;
  const tableH = invoiceRows.length * rowH;
  doc.rect(rx, headerY, rightW, tableH).strokeColor("#000").stroke();
  let ty = headerY;
  for (const [k, v] of invoiceRows) {
    doc.fontSize(10).font("Helvetica").fillColor("#000").text(k, rx + 4, ty + 2, { width: rightW / 2 - 4 });
    doc.font("Helvetica-Bold").text(v, rx + rightW / 2, ty + 2, { width: rightW / 2 - 4, align: "right" });
    ty += rowH;
    doc.moveTo(rx, ty).lineTo(rx + rightW, ty).strokeColor("#000").stroke();
  }
  y = Math.max(ly, headerY + tableH) + 6;

  // ── Parties ──
  const partyW = Math.floor((CW - 6) / 2);
  const partyY = y;
  const billedX = M;
  const serviceX = M + partyW + 6;

  // Billed To content height calc
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#000");
  // left
  let py = partyY + 4;
  doc.text("BILLED TO", billedX + 4, py);
  doc.moveTo(billedX, partyY + 16).lineTo(billedX + partyW, partyY + 16).strokeColor("#000").stroke();
  let ly2 = partyY + 20;
  doc.fontSize(11.5).font("Helvetica-Bold").text(buyerName, billedX + 4, ly2, { width: partyW - 8 });
  ly2 = doc.y + 1;
  doc.fontSize(10).font("Helvetica").fillColor("#000");
  if (buyerCompany) {
    doc.text(buyerCompany, billedX + 4, ly2, { width: partyW - 8 });
    ly2 = doc.y + 1;
  }
  const billedLines: string[] = [];
  if (billToAddress) billedLines.push(billToAddress);
  if (buyerPhone) billedLines.push(buyerPhone);
  if (buyerEmail) billedLines.push(buyerEmail);
  for (const l of billedLines) {
    doc.text(l, billedX + 4, ly2, { width: partyW - 8 });
    ly2 = doc.y + 1;
  }
  if (buyerGstinStr) {
    doc.fontSize(10).font("Helvetica-Bold").text(`GSTIN: ${buyerGstinStr}`, billedX + 4, ly2, { width: partyW - 8 });
    ly2 = doc.y + 2;
  }
  const leftPartyBottom = ly2 + 4;

  // Service Details
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#000").text("SERVICE DETAILS", serviceX + 4, partyY + 4);
  doc.moveTo(serviceX, partyY + 16).lineTo(serviceX + partyW, partyY + 16).strokeColor("#000").stroke();
  let qy = partyY + 20;
  doc.fontSize(11.5).font("Helvetica-Bold").text(serviceSubject, serviceX + 4, qy, { width: partyW - 8 });
  qy = doc.y + 1;
  doc.fontSize(10).font("Helvetica").fillColor("#000");
  const serviceLines: string[] = [];
  if (travelDates) serviceLines.push(`Travel Dates: ${travelDates}`);
  if (duration) serviceLines.push(`Duration: ${duration}`);
  if (travellers) serviceLines.push(`Travellers: ${travellers}`);
  if (bookingRef) serviceLines.push(`Booking Ref: ${bookingRef}`);
  for (const l of serviceLines) {
    doc.text(l, serviceX + 4, qy, { width: partyW - 8 });
    qy = doc.y + 1;
  }
  const rightPartyBottom = qy + 4;

  const partyBottom = Math.max(leftPartyBottom, rightPartyBottom);
  doc.rect(billedX, partyY, partyW, partyBottom - partyY).strokeColor("#000").stroke();
  doc.rect(serviceX, partyY, partyW, partyBottom - partyY).strokeColor("#000").stroke();
  y = partyBottom + 8;

  // ── Items table ──
  const cNum = M;
  const cDesc = M + Math.round(CW * 0.05);
  const cHsn = M + Math.round(CW * 0.41);
  const cQty = M + Math.round(CW * 0.50);
  const cRate = M + Math.round(CW * 0.56);
  const cTaxable = M + Math.round(CW * 0.68);
  const cGst = M + Math.round(CW * 0.82);
  const cAmt = M + Math.round(CW * 0.90);
  const wNum = cDesc - cNum;
  const wDesc = cHsn - cDesc;
  const wHsn = cQty - cHsn;
  const wQty = cRate - cQty;
  const wRate = cTaxable - cRate;
  const wTaxable = cGst - cTaxable;
  const wGst = cAmt - cGst;
  const wAmt = M + CW - cAmt;

  const headerH = 18;
  doc.rect(M, y, CW, headerH).fill("#000");
  doc.fillColor("#fff").font("Helvetica-Bold").fontSize(9);
  doc.text("#", cNum + 2, y + 4, { width: wNum - 4, align: "center" });
  doc.text("Description", cDesc + 2, y + 4, { width: wDesc - 4 });
  doc.text("HSN/SAC", cHsn + 2, y + 4, { width: wHsn - 4, align: "center" });
  doc.text("Qty", cQty + 2, y + 4, { width: wQty - 4, align: "center" });
  doc.text("Rate", cRate + 2, y + 4, { width: wRate - 4, align: "right" });
  doc.text("Taxable Value", cTaxable + 2, y + 4, { width: wTaxable - 4, align: "right" });
  doc.text("GST %", cGst + 2, y + 4, { width: wGst - 4, align: "right" });
  doc.text("Amount", cAmt + 2, y + 4, { width: wAmt - 4, align: "right" });
  y += headerH;

  doc.fillColor("#000").font("Helvetica").fontSize(10);
  for (let i = 0; i < invoiceLines.length; i++) {
    const line = invoiceLines[i]!;
    const unitRate = line.qty > 0 ? line.amount / line.qty : line.amount;
    const taxAmt = Math.round(line.amount * ((line.gstRate ?? 0) / 100) * 100) / 100;
    const descH = doc.heightOfString(line.label, { width: wDesc - 6 });
    const rowHeight = Math.max(16, descH + 6);
    doc.text(String(i + 1), cNum + 2, y + 3, { width: wNum - 4, align: "center" });
    doc.font("Helvetica-Bold").text(line.label, cDesc + 2, y + 3, { width: wDesc - 6 });
    doc.font("Helvetica").text(line.hsn, cHsn + 2, y + 3, { width: wHsn - 4, align: "center" });
    doc.text(String(line.qty), cQty + 2, y + 3, { width: wQty - 4, align: "center" });
    doc.text(formatMoney(unitRate, currency), cRate + 2, y + 3, { width: wRate - 4, align: "right" });
    doc.text(formatMoney(line.amount, currency), cTaxable + 2, y + 3, { width: wTaxable - 4, align: "right" });
    doc.text(line.gstRate === null ? "-" : `${line.gstRate}%`, cGst + 2, y + 3, {
      width: wGst - 4,
      align: "right",
    });
    doc.text(formatMoney(taxAmt, "INR"), cAmt + 2, y + 3, { width: wAmt - 4, align: "right" });
    y += rowHeight;
    doc.moveTo(M, y).lineTo(M + CW, y).strokeColor("#ccc").stroke();
  }
  // total row
  doc.rect(M, y, CW, 18).fill("#f0f0f0");
  doc.fillColor("#000").font("Helvetica-Bold").fontSize(10.5);
  doc.text("Total", cDesc + 2, y + 4, { width: wDesc + wNum - 6 });
  doc.text(formatMoney(taxableValue, currency), cTaxable + 2, y + 4, { width: wTaxable - 4, align: "right" });
  doc.text(formatMoney(totalTax, "INR"), cAmt + 2, y + 4, { width: wAmt - 4, align: "right" });
  y += 18;
  doc.rect(M, y - (18 + invoiceLines.length * 0 + 0), CW, 0); // noop
  doc.moveTo(M, y - 18).lineTo(M + CW, y - 18).strokeColor("#000").stroke();
  doc.rect(M, y - 18 - (y - 18 - (y - 18)), 0, 0);
  // outer border for table (top header + bottom)
  // draw outer border around header+rows+total by re-stroking full block is complex; skip extra
  y += 4;

  // SAC note
  doc.fontSize(9).font("Helvetica").fillColor("#000").text(
    `HSN/SAC ${defaultHsn} — Tour operator services. GST as per applicable notification.`,
    M,
    y,
    { width: CW },
  );
  y = doc.y + 6;

  // Amount in words
  doc.rect(M, y, CW, 26).strokeColor("#000").stroke();
  doc.fontSize(8.5).font("Helvetica-Bold").fillColor("#000").text("TOTAL INVOICE VALUE IN WORDS", M + 4, y + 3);
  doc.fontSize(11).font("Helvetica-Bold").text(amountToWordsFull(grandTotal), M + 4, y + 12, { width: CW - 8 });
  y += 32;

  // Tax summary: 2 boxes
  const boxW = Math.floor((CW - 6) / 2);
  const boxX2 = M + boxW + 6;
  const taxBoxY = y;
  // left Tax Breakup
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#000").text("TAX BREAKUP", M + 4, taxBoxY + 3);
  doc.rect(M, taxBoxY, boxW, 14).fill("#f0f0f0");
  doc.fillColor("#000").text("TAX BREAKUP", M + 4, taxBoxY + 3);
  // header underline
  doc.moveTo(M, taxBoxY + 14).lineTo(M + boxW, taxBoxY + 14).strokeColor("#000").stroke();
  const taxBreakupRows: Array<[string, string]> = [];
  taxBreakupRows.push(["Taxable Value", formatMoney(taxableValue, currency)]);
  if (isExport) {
    taxBreakupRows.push(["IGST (export, zero-rated)", formatMoney(0, "INR")]);
  } else if (interState) {
    taxBreakupRows.push(["IGST", formatMoney(totalTax, "INR")]);
  } else {
    taxBreakupRows.push(["CGST", formatMoney(totalTax / 2, "INR")]);
    taxBreakupRows.push(["SGST", formatMoney(totalTax / 2, "INR")]);
  }
  taxBreakupRows.push(["Total Tax", formatMoney(totalTax, "INR")]);
  taxBreakupRows.push(["Total Invoice Value", formatMoney(grandTotal, "INR")]);
  let ty2 = taxBoxY + 16;
  for (const [k, v] of taxBreakupRows) {
    const isTotal = k === "Total Invoice Value" || k === "Total Tax";
    if (isTotal) doc.font("Helvetica-Bold").fontSize(10);
    else doc.font("Helvetica").fontSize(10);
    doc.fillColor("#000").text(k, M + 4, ty2, { width: boxW / 2 });
    doc.text(v, M + boxW / 2, ty2, { width: boxW / 2 - 4, align: "right" });
    ty2 += 14;
    doc.moveTo(M, ty2 - 2).lineTo(M + boxW, ty2 - 2).strokeColor("#ccc").stroke();
  }
  const taxBoxBottom = ty2 + 2;
  doc.rect(M, taxBoxY, boxW, taxBoxBottom - taxBoxY).strokeColor("#000").stroke();

  // right Payment Status
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#000").text("PAYMENT STATUS", boxX2 + 4, taxBoxY + 3);
  doc.rect(boxX2, taxBoxY, boxW, 14).fill("#f0f0f0");
  doc.fillColor("#000").text("PAYMENT STATUS", boxX2 + 4, taxBoxY + 3);
  doc.moveTo(boxX2, taxBoxY + 14).lineTo(boxX2 + boxW, taxBoxY + 14).strokeColor("#000").stroke();
  const payRows: Array<[string, string]> = [
    [`Advance Received (${advanceDateStr})`, formatMoney(paidAmt, "INR")],
    [`Balance Due (${dueDateStr})`, formatMoney(balanceAmt > 0 ? balanceAmt : 0, "INR")],
    ["Balance Payable", `₹ ${balanceAmt > 0 ? balanceAmt.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "0.00"}`],
  ];
  let ty3 = taxBoxY + 16;
  for (let i = 0; i < payRows.length; i++) {
    const [k, v] = payRows[i]!;
    const isLast = i === payRows.length - 1;
    if (isLast) doc.font("Helvetica-Bold").fontSize(10);
    else doc.font("Helvetica").fontSize(10);
    doc.fillColor("#000").text(k, boxX2 + 4, ty3, { width: boxW / 2 });
    doc.text(v, boxX2 + boxW / 2, ty3, { width: boxW / 2 - 4, align: "right" });
    ty3 += 14;
    doc.moveTo(boxX2, ty3 - 2).lineTo(boxX2 + boxW, ty3 - 2).strokeColor("#ccc").stroke();
  }
  const payBoxBottom = ty3 + 2;
  doc.rect(boxX2, taxBoxY, boxW, payBoxBottom - taxBoxY).strokeColor("#000").stroke();
  y = Math.max(taxBoxBottom, payBoxBottom) + 8;

  // ── Declarations ──
  doc.moveTo(M, y).lineTo(M + CW, y).strokeColor("#000").stroke();
  y += 4;
  const declW = Math.floor((CW - 6) / 2);
  const declX2 = M + declW + 6;
  doc.fontSize(8.5).font("Helvetica-Bold").fillColor("#000").text("REVERSE CHARGE DECLARATION", M + 4, y);
  doc.text("PLACE OF SUPPLY", declX2 + 4, y);
  y += 12;
  doc.fontSize(9.5).font("Helvetica").fillColor("#000").text(
    "Reverse charge: No. Tax is payable by the recipient on forward charge basis under Section 9(3) of CGST Act, 2017.",
    M + 4,
    y,
    { width: declW - 8 },
  );
  const declLeftBottom = doc.y;
  doc.text(
    placeOfSupply
      ? `${stateName || placeOfSupply} (${placeOfSupply}) — As per Section 12 of IGST Act, 2017. ${interState ? "Inter-state supply; IGST applicable." : "Supplier and recipient in same state; CGST + SGST applicable."}`
      : "Place of supply not determined — add buyer GSTIN or state.",
    declX2 + 4,
    y,
    { width: declW - 8 },
  );
  const declRightBottom = doc.y;
  y = Math.max(declLeftBottom, declRightBottom) + 6;
  doc.moveTo(M, y).lineTo(M + CW, y).strokeColor("#000").stroke();
  y += 4;

  // ── Bank details ──
  const requestedBankId =
    typeof recordExtra["bankAccountId"] === "string" ? recordExtra["bankAccountId"] : "";
  const bankAccount =
    bankAccounts.find((account) => account.id === requestedBankId) ?? bankAccounts[0] ?? null;
  if (bankAccount && (bankAccount.accountNumber || bankAccount.name)) {
    const bankNeeded = 16 + (bankAccount.branch ? 12 : 0);
    if (y + bankNeeded > doc.page.height - 110) {
      doc.addPage();
      y = 40;
    }
    doc.fontSize(8.5).font("Helvetica-Bold").fillColor("#000").text("BANK DETAILS FOR PAYMENT", M + 4, y);
    y += 12;
    doc.fontSize(9).font("Helvetica").fillColor("#000");
    const bankLine1 = [
      bankAccount.name ? `Bank: ${bankAccount.name}` : "",
      bankAccount.accountNumber ? `A/c No: ${bankAccount.accountNumber}` : "",
    ]
      .filter(Boolean)
      .join("  ·  ");
    if (bankLine1) {
      doc.text(bankLine1, M + 4, y, { width: CW - 8 });
      y = doc.y + 1;
    }
    const bankLine2 = [
      bankAccount.ifsc ? `IFSC: ${bankAccount.ifsc}` : "",
      bankAccount.branch ? `Branch: ${bankAccount.branch}` : "",
    ]
      .filter(Boolean)
      .join("  ·  ");
    if (bankLine2) {
      doc.text(bankLine2, M + 4, y, { width: CW - 8 });
      y = doc.y + 1;
    }
    y += 4;
    doc.moveTo(M, y).lineTo(M + CW, y).strokeColor("#000").stroke();
    y += 6;
  }

  // ── Terms ──
  if (y + 40 > doc.page.height - 110) {
    doc.addPage();
    y = 40;
  }
  doc.fontSize(8.5).font("Helvetica-Bold").fillColor("#000").text("TERMS & CONDITIONS", M + 4, y);
  y += 12;
  const termsText =
    (typeof recordExtra["terms"] === "string" ? recordExtra["terms"].trim() : "") ||
    invoiceSettings.terms ||
    brandingSettings.terms ||
    "";
  const termsLines = termsText
    ? termsText.split(/\n+/).map((l) => l.trim()).filter(Boolean)
    : [
        "Payment: Balance due by due date. Interest @ 12% p.a. on delayed payments.",
        "Cancellation: As per quotation shared separately.",
        "Services: As per detailed quotation and itinerary shared separately.",
        "Disputes: Subject to local jurisdiction only.",
        "GST as applicable on tour operator services.",
        "E&OE — Errors and omissions excepted.",
      ];
  doc.fontSize(9).font("Helvetica").fillColor("#000");
  let ti = 1;
  for (const line of termsLines) {
    if (y + 24 > doc.page.height - 90) {
      doc.addPage();
      y = 40;
    }
    doc.text(`${ti}. ${line}`, M + 4, y, { width: CW - 8 });
    y = doc.y + 1;
    ti++;
  }
  y += 4;
  doc.moveTo(M, y).lineTo(M + CW, y).strokeColor("#000").stroke();
  y += 6;

  // ── Payment / verification QR ──
  if (showQr && qrCodeBuffer) {
    if (y + 96 > doc.page.height - 100) {
      doc.addPage();
      y = 40;
    }
    const qrSize = 72;
    const qrX = M + CW - qrSize - 4;
    doc.image(qrCodeBuffer, qrX, y, { width: qrSize, height: qrSize });
    doc.fontSize(7.5).font("Helvetica").fillColor("#555555").text(
      "Scan to verify invoice",
      qrX - 10,
      y + qrSize + 2,
      { width: qrSize + 20, align: "center" },
    );
    doc.fontSize(8.5).font("Helvetica-Bold").fillColor("#000").text(
      "PAYMENT QR",
      M + 4,
      y + 6,
    );
    doc.fontSize(8).font("Helvetica").fillColor("#555555").text(
      `Invoice ${record.reference} · Amount ${formatMoney(grandTotal, "INR")}`,
      M + 4,
      y + 20,
      { width: CW - qrSize - 24 },
    );
    y += qrSize + 18;
    doc.fillColor("#000");
  }

  // ── Signatures ──
  const signY = y;
  const signW = Math.floor((CW - 8) / 2);
  const signX2 = M + signW + 8;
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#000").text(`FOR ${companyName.toUpperCase()}`, M, signY);
  doc.text("RECEIVED BY CLIENT", signX2, signY);
  const lineY = signY + 30;
  doc.moveTo(M, lineY).lineTo(M + signW, lineY).strokeColor("#000").stroke();
  doc.moveTo(signX2, lineY).lineTo(signX2 + signW, lineY).strokeColor("#000").stroke();
  doc.fontSize(10.5).font("Helvetica-Bold").text("Authorised Signatory", M, lineY + 4);
  doc.text(buyerName, signX2, lineY + 4);
  doc.fontSize(9).font("Helvetica").text(`Date: ${record.date ? new Date(record.date).toLocaleDateString("en-IN") : ""}`, M, lineY + 16);
  doc.text("Date: _______________", signX2, lineY + 16);
  y = lineY + 32;

  // ── Footer (absolute bottom) ──
  const footerY = doc.page.height - 90;
  doc.fontSize(8).fillColor("#000");
  doc.moveTo(M, footerY - 4).lineTo(PW - M, footerY - 4).strokeColor("#000").stroke();
  doc.text(
    `This is a computer-generated invoice. Valid without physical signature.`,
    M,
    footerY,
    { width: CW, align: "center" },
  );
  doc.text(
    `${companyName}  ·  GSTIN ${companyGstin || "-"}  ·  PAN ${companyPan || "-"}  ·  Invoice ${record.reference}`,
    M,
    footerY + 12,
    { width: CW, align: "center" },
  );
  if (record.notes) {
    doc.fontSize(8).fillColor("#555555").text(`Remarks: ${record.notes}`, M, footerY + 24, { width: CW, align: "center" });
  }

  return { filename, stream: doc };
}

function amountToWordsFull(num: number): string {
  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);
  let s = `${amountToWords(rupees)} rupees`;
  if (paise > 0) s += ` ${amountToWords(paise)} paise`;
  return s;
}


function amountToWords(num: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function convertHundreds(n: number): string {
    if (n === 0) return "";
    if (n < 20) return ones[n];
    if (n < 100) return `${tens[Math.floor(n / 10)]}${n % 10 !== 0 ? " " + ones[n % 10] : ""}`;
    return `${ones[Math.floor(n / 100)]} Hundred${n % 100 !== 0 ? " and " + convertHundreds(n % 100) : ""}`;
  }

  if (num === 0) return "Zero";
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  let result = "";
  if (crore > 0) result += `${convertHundreds(crore)} Crore`;
  if (lakh > 0) result += `${result ? " " : ""}${convertHundreds(lakh)} Lakh`;
  if (thousand > 0) result += `${result ? " " : ""}${convertHundreds(thousand)} Thousand`;
  if (rest > 0) result += `${result ? " " : ""}${convertHundreds(rest)}`;

  return result.trim();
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
