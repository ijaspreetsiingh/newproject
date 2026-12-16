/**
 * Hotel Voucher PDF — the confirmation document a hotel asks for at check-in.
 *
 * Simpler than an invoice: hotel name, guest names, room details, dates,
 * meal plan, booking reference and the agency's contact block. No tax
 * computation — the voucher is a confirmation, not a financial document.
 */
import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { NotFoundError } from "../lib/errors";
import { drawBrandMark, loadOrgBranding, readableOn } from "./branding";

/**
 * The same voucher as a finished buffer, for attaching to an email.
 * The stream version stays for downloads; this one waits for the document to
 * finish so nodemailer never gets a half-written file.
 */
export async function renderVoucherPdf(input: {
  organizationId: string;
  recordId: string;
}): Promise<{ filename: string; buffer: Buffer; voucherNo: string }> {
  const { filename, stream, voucherNo } = await generateVoucherPdf(input);
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve());
    stream.on("error", (error: Error) => reject(error));
  });
  return { filename, buffer: Buffer.concat(chunks), voucherNo };
}

export async function generateVoucherPdf(input: {
  organizationId: string;
  recordId: string;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument; voucherNo: string }> {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });
  if (!organization) throw new NotFoundError("Organization");

  const record = await prisma.record.findFirst({
    where: { id: input.recordId, organizationId: input.organizationId, moduleId: "hotels", deletedAt: null },
  });
  if (!record) throw new NotFoundError("Hotel booking");

  const extra = parseJson<Record<string, unknown>>(record.extra as string, {});

  // Get group members if this is a group booking
  let guests: Array<{ name: string; roomType: string }> = [];
  if (extra["groupId"]) {
    const members = await prisma.groupMember.findMany({
      where: { organizationId: input.organizationId, groupRecordId: String(extra["groupId"]), status: { not: "Cancelled" } },
      orderBy: { name: "asc" },
      take: 50,
    });
    guests = members.map((m) => ({ name: m.name, roomType: m.roomType }));
  }
  if (guests.length === 0 && record.name) {
    guests = [{ name: record.name, roomType: String(extra["roomType"] ?? "Double") }];
  }

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  usePdfFonts(doc);
  const filename = `voucher-${record.reference}.pdf`;

  // Agency branding drives the letterhead: real logo when uploaded, else the
  // initials block; the accent follows the organisation's brand colour and
  // falls back to the shipped teal when the agency has not set one.
  const branding = await loadOrgBranding(input.organizationId);
  const accent = branding.brandColor || "#2f5c50";
  const onAccent = branding.brandColor ? readableOn(accent) : "#fbf8f2";

  // Header
  drawBrandMark(doc, branding, { x: 50, y: 44, size: 54, accent, onAccent });
  doc.fontSize(18).font("Helvetica-Bold").fillColor("#17191a").text(organization.name, 118, 52);
  doc.fontSize(8).fillColor("#555555");
  if (organization.address) doc.text(organization.address, 118, doc.y + 2);
  const contact: string[] = [];
  if (organization.supportEmail) contact.push(`Email: ${organization.supportEmail}`);
  if (organization.phone) contact.push(`Phone: ${organization.phone}`);
  if (contact.length) doc.text(contact.join("  |  "), 118, doc.y + 2);

  doc.moveDown(2);

  // Voucher title
  doc.fontSize(16).font("Helvetica-Bold").fillColor(accent).text("HOTEL VOUCHER", { align: "center" });
  doc.fontSize(9).fillColor("#555555");
  doc.text(`Voucher No: ${record.reference}`, { align: "center" });
  doc.text(`Date: ${new Date().toLocaleDateString("en-IN")}`, { align: "center" });
  doc.moveDown(1.5);

  // Hotel details box
  const boxY = doc.y;
  doc.rect(50, boxY, 495, 100).fillColor("#f8f9fa").fill();
  doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(10);
  doc.text("Hotel Details", 60, boxY + 8);
  doc.font("Helvetica").fontSize(9).fillColor("#555555");
  doc.text(`Hotel: ${extra["hotelName"] ?? record.name}`, 60, boxY + 24);
  doc.text(`Address: ${extra["hotelAddress"] ?? record.destination ?? ""}`, 60, boxY + 36);
  doc.text(`Check-in: ${extra["checkIn"] ?? record.date ?? "—"}`, 60, boxY + 48);
  doc.text(`Check-out: ${extra["checkOut"] ?? "—"}`, 60, boxY + 60);
  doc.text(`Rooms: ${guests.length} · Meal Plan: ${extra["mealPlan"] ?? "CP"}`, 60, boxY + 72);
  doc.text(`Booking Ref: ${extra["supplierReference"] ?? "Manual booking"}`, 60, boxY + 84);

  doc.moveDown(4);

  // Guest list
  doc.fontSize(10).font("Helvetica-Bold").fillColor("#17191a").text("Guest Names", 50, doc.y);
  doc.font("Helvetica").fontSize(9).fillColor("#555555");
  let guestY = doc.y + 4;
  guests.slice(0, 20).forEach((g, i) => {
    doc.text(`${i + 1}. ${g.name} (${g.roomType})`, 60, guestY);
    guestY += 14;
  });
  if (guests.length > 20) {
    doc.text(`... and ${guests.length - 20} more guests`, 60, guestY);
  }

  doc.moveDown(2);

  // Notes / special requests
  if (record.notes) {
    doc.fontSize(10).font("Helvetica-Bold").fillColor("#17191a").text("Special Requests", 50, doc.y);
    doc.font("Helvetica").fontSize(9).fillColor("#555555").text(record.notes, 50, doc.y + 4, { width: 495 });
    doc.moveDown(1);
  }

  // Footer
  const footerY = doc.page.height - 80;
  doc.fontSize(8).fillColor("#777777");
  doc.text(`Generated by ${organization.name} on ${new Date().toLocaleString("en-IN")}`, 50, footerY, { width: 495 });
  doc.text("This voucher confirms your hotel booking. Please present it at check-in.", 50, footerY + 12, { width: 495 });

  return { filename, stream: doc, voucherNo: record.reference };
}
