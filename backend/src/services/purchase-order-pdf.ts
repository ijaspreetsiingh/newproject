/**
 * Purchase Order PDF — the document a supplier receives when we commit to buy.
 *
 * Modelled on the hotel voucher: the agency letterhead, a supplier block, one
 * row per ordered service and the amounts exactly as recorded. Nothing is
 * invented — a value that was never captured prints as "—". The recorded GST is
 * carved out of the committed amount (the amount is what we pay, tax included),
 * the same rule the invoice PDF follows, so the two never disagree.
 */
import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { NotFoundError } from "../lib/errors";
import { drawBrandMark, loadOrgBranding, readableOn } from "./branding";

/**
 * The same purchase order as a finished buffer, for attaching to an email.
 * The stream version stays for downloads; this one waits for the document to
 * finish so nodemailer never gets a half-written file.
 */
export async function renderPurchaseOrderPdf(input: {
  organizationId: string;
  recordId: string;
}): Promise<{ filename: string; buffer: Buffer; poNo: string }> {
  const { filename, stream, poNo } = await generatePurchaseOrderPdf(input);
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve());
    stream.on("error", (error: Error) => reject(error));
  });
  return { filename, buffer: Buffer.concat(chunks), poNo };
}

export async function generatePurchaseOrderPdf(input: {
  organizationId: string;
  recordId: string;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument; poNo: string }> {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });
  if (!organization) throw new NotFoundError("Organization");

  const record = await prisma.record.findFirst({
    where: {
      id: input.recordId,
      organizationId: input.organizationId,
      moduleId: "suppliers",
      tab: "Purchase orders",
      deletedAt: null,
    },
  });
  if (!record) throw new NotFoundError("Purchase order");

  const extra = parseJson<Record<string, unknown>>(record.extra as string, {});
  const currency = record.currency || organization.currency || "INR";
  const amount = Number(record.amount);
  const gstRate = Number(extra["gstRate"] ?? 0);
  const settled = Number(extra["settled"] ?? 0);
  const balance = Math.round((amount - settled) * 100) / 100;
  const poNo = record.reference;

  // The committed amount is what we pay, tax included — so the recorded rate
  // is carved back out, never added on top a second time.
  const taxable = gstRate > 0 ? Math.round((amount / (1 + gstRate / 100)) * 100) / 100 : amount;
  const gstAmount = Math.round((amount - taxable) * 100) / 100;

  // Line items come from `extra.items` when the PO was raised with a breakdown;
  // otherwise the single recorded description is the whole order.
  type PoLine = { label: string; qty: number; amount: number };
  const rawItems: unknown[] = Array.isArray(extra["items"]) ? (extra["items"] as unknown[]) : [];
  const parsedLines: PoLine[] = rawItems
    .filter((item) => Boolean(item) && typeof item === "object")
    .map((item) => {
      const line = item as { label?: unknown; qty?: unknown; amount?: unknown; rate?: unknown };
      const qty = Number(line.qty) > 0 ? Number(line.qty) : 1;
      const rate = Number(line.rate);
      const lineAmount = Number.isFinite(Number(line.amount))
        ? Number(line.amount)
        : Number.isFinite(rate)
          ? qty * rate
          : 0;
      return {
        label: String(line.label ?? record.detail ?? "Travel service").slice(0, 70),
        qty,
        amount: Math.round(lineAmount * 100) / 100,
      };
    });
  const exclusiveTotal = parsedLines.reduce((sum, line) => sum + line.amount, 0);
  const poLines: PoLine[] =
    parsedLines.length > 0 && exclusiveTotal > 0 && taxable > 0
      ? parsedLines.map((line) => ({
          ...line,
          amount: Math.round((line.amount / exclusiveTotal) * taxable * 100) / 100,
        }))
      : [{ label: record.detail || "Travel service", qty: 1, amount: taxable }];

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  usePdfFonts(doc);
  const filename = `purchase-order-${poNo}.pdf`;

  // Agency branding drives the letterhead: real logo when uploaded, else the
  // initials block; the accent follows the organisation's brand colour and
  // falls back to the shipped teal when the agency has not set one.
  const branding = await loadOrgBranding(input.organizationId);
  const accent = branding.brandColor || "#2f5c50";
  const onAccent = branding.brandColor ? readableOn(accent) : "#fbf8f2";

  // Header — agency letterhead
  drawBrandMark(doc, branding, { x: 50, y: 44, size: 54, accent, onAccent });
  doc.fontSize(18).font("Helvetica-Bold").fillColor("#17191a").text(organization.name, 118, 52);
  doc.fontSize(8).fillColor("#555555");
  if (organization.legalName) doc.text(organization.legalName, 118, doc.y + 2);
  if (organization.address) doc.text(organization.address, 118, doc.y + 2);
  const contact: string[] = [];
  if (organization.gstin) contact.push(`GSTIN: ${organization.gstin}`);
  if (organization.supportEmail) contact.push(`Email: ${organization.supportEmail}`);
  if (organization.phone) contact.push(`Phone: ${organization.phone}`);
  if (contact.length) doc.text(contact.join("  |  "), 118, doc.y + 2);

  doc.moveDown(2.5);

  // Title
  doc
    .fontSize(16)
    .font("Helvetica-Bold")
    .fillColor(accent)
    .text("PURCHASE ORDER", { align: "center" });
  doc.fontSize(9).fillColor("#555555");
  doc.text(`PO No: ${poNo}`, { align: "center" });
  doc.text(`Date: ${new Date(record.createdAt).toLocaleDateString("en-IN")}`, { align: "center" });
  doc.text(`Status: ${record.status}`, { align: "center" });
  doc.moveDown(1.5);

  // Supplier block
  const boxY = doc.y;
  doc.rect(50, boxY, 495, 74).fillColor("#f8f9fa").fill();
  doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(10);
  doc.text("Supplier", 60, boxY + 8);
  doc.font("Helvetica").fontSize(9).fillColor("#555555");
  doc.text(`Name: ${record.name}`, 60, boxY + 24);
  doc.text(`GSTIN: ${extra["supplierGstin"] || "—"}`, 60, boxY + 36);
  doc.text(`Booking Ref: ${extra["bookingReference"] || "—"}`, 60, boxY + 48);
  doc.text(`Due Date: ${record.date || "—"}`, 60, boxY + 60);

  doc.moveDown(4.5);

  // Line items table
  const tableTop = doc.y;
  const colDesc = 50;
  const colQty = 350;
  const colAmt = 495;
  doc.rect(50, tableTop, colAmt - 50, 26).fill(accent);
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(9);
  doc.text("Description", colDesc, tableTop + 7);
  doc.text("Qty", colQty, tableTop + 7, { width: 50, align: "right" });
  doc.text("Amount", colAmt, tableTop + 7, { width: 80, align: "right" });
  doc.fillColor("#17191a").font("Helvetica").fontSize(9);

  let y = tableTop + 30;
  const MAX_ROWS = 14;
  const shownLines = poLines.slice(0, MAX_ROWS);
  for (const line of shownLines) {
    doc.text(line.label, colDesc, y, { width: colQty - colDesc - 8 });
    doc.text(String(line.qty), colQty, y, { width: 50, align: "right" });
    doc.text(formatMoney(line.amount, currency), colAmt, y, { width: 80, align: "right" });
    y += 18;
  }
  if (poLines.length > MAX_ROWS) {
    const remaining = poLines.length - MAX_ROWS;
    const rest = poLines.slice(MAX_ROWS).reduce((sum, line) => sum + line.amount, 0);
    doc.text(`${remaining} more service${remaining === 1 ? "" : "s"}`, colDesc, y, {
      width: colQty - colDesc - 8,
    });
    doc.text("—", colQty, y, { width: 50, align: "right" });
    doc.text(formatMoney(rest, currency), colAmt, y, { width: 80, align: "right" });
    y += 18;
  }
  y += 6;

  doc.moveTo(50, y).lineTo(colAmt, y).strokeColor("#dddddd").stroke();
  y += 16;

  // Totals
  const totalRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: gstRate > 0 ? "Taxable value" : "Order value", value: formatMoney(taxable, currency) },
  ];
  if (gstRate > 0) {
    totalRows.push({
      label: `GST @ ${gstRate}% (included)`,
      value: formatMoney(gstAmount, currency),
    });
  }
  totalRows.push({
    label: "Order value (tax included)",
    value: formatMoney(amount, currency),
    bold: true,
  });
  if (settled > 0) {
    totalRows.push({ label: "Paid to date", value: formatMoney(settled, currency) });
    totalRows.push({ label: "Balance due", value: formatMoney(balance, currency), bold: true });
  }

  for (const row of totalRows) {
    doc.fontSize(row.bold ? 10 : 9).font(row.bold ? "Helvetica-Bold" : "Helvetica");
    doc.text(row.label, colAmt - 180, y, { width: 120, align: "right" });
    doc.text(row.value, colAmt, y, { width: 80, align: "right" });
    y += 16;
  }

  y += 6;

  // Terms / notes
  if (record.notes) {
    doc.fontSize(10).font("Helvetica-Bold").fillColor("#17191a").text("Terms & notes", 50, y);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#555555")
      .text(record.notes, 50, y + 14, { width: 495 });
  }

  // Footer
  const footerY = doc.page.height - 90;
  doc.fontSize(8).fillColor("#777777");
  doc.text(
    `Generated by ${organization.name} on ${new Date().toLocaleString("en-IN")}`,
    50,
    footerY,
    {
      width: 495,
    },
  );
  doc.text(
    "Please confirm this order and quote this PO number on your invoice.",
    50,
    footerY + 12,
    { width: 495 },
  );

  return { filename, stream: doc, poNo };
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
