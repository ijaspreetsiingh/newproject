import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../lib/errors";
import { parseJson } from "../lib/utils";
import { drawBrandMark, lighten, loadOrgBranding, readableOn } from "./branding";
import { drawCoverImage, loadPdfImage } from "./pdf-image";

type ItineraryDay = {
  id?: number;
  title?: string;
  desc?: string;
  hotel?: string;
  meals?: string;
  transport?: string;
  activities?: string;
  supplier?: string;
  rooming?: string;
  dayCost?: number;
  inclusions?: string[];
  exclusions?: string[];
  image?: string;
};

type Itinerary = {
  id: number;
  ref: string;
  subject: string;
  client: string;
  dest: string;
  duration: string;
  nights: number;
  pax: number;
  startDate: string;
  endDate: string;
  price: number;
  template: string;
  locations: string;
  status: string;
  days: ItineraryDay[];
  inclusions: string[];
  exclusions: string[];
};

export async function generateItineraryPdf(input: {
  organizationId: string;
  recordId: string;
}): Promise<{ filename: string; stream: PDFKit.PDFDocument }> {
  const organizationId = input.organizationId;
  const recordId = input.recordId;
  const [organization, record] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.record.findFirst({
      where: {
        id: recordId,
        organizationId,
        moduleId: "itineraries",
        deletedAt: null,
      },
    }),
  ]);
  if (!record) throw new NotFoundError("Itinerary");

  const extra = parseJson<Record<string, unknown>>(record.extra, {});
  const itinerary: Itinerary = {
    id: 0,
    ref: record.reference || record.id,
    subject: record.detail || record.name,
    client: record.name,
    dest: record.destination || String(extra["dest"] ?? ""),
    duration: String(extra["duration"] ?? ""),
    nights: Number(extra["nights"] ?? 0),
    pax: record.pax ?? Number(extra["pax"] ?? 1),
    startDate: String(extra["startDate"] ?? record.date.slice(0, 10)),
    endDate: String(extra["endDate"] ?? ""),
    price: Number(record.amount),
    template: String(extra["template"] ?? ""),
    locations: String(extra["locations"] ?? ""),
    status: record.status,
    days: Array.isArray(extra["itineraryDays"])
      ? (extra["itineraryDays"] as ItineraryDay[])
      : [],
    inclusions: Array.isArray(extra["inclusions"]) ? (extra["inclusions"] as string[]) : [],
    exclusions: Array.isArray(extra["exclusions"]) ? (extra["exclusions"] as string[]) : [],
  };

  const safeName = String(itinerary.ref || itinerary.id).replace(/[^a-zA-Z0-9_-]/g, "");
  const doc = new PDFDocument({ size: "A4", margin: 50, bufferPages: true });
  usePdfFonts(doc);

  const branding = await loadOrgBranding(organizationId);
  const orgName = branding.name;
  const accent = branding.brandColor || "#1f4d44";
  const band = branding.brandColor ? lighten(accent, 0.9) : "#eef3f0";
  const onAccent = branding.brandColor ? readableOn(accent) : "#f7faf8";
  const fmt = (d: string) => {
    if (!d) return "—";
    const dt = new Date(`${d}T00:00:00`);
    return isNaN(dt.getTime()) ? d : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };
  const cleanRoute = String(itinerary.locations ?? "").replace(/\s*[→➝⇒›]\s*/g, " > ");
  const coverImage = await loadPdfImage(extra["coverImage"] ?? extra["heroImage"] ?? extra["image"]);
  const dayImages = new Map<number, Buffer>();
  await Promise.all(
    (itinerary.days ?? []).map(async (day, index) => {
      const buffer = await loadPdfImage(day.image);
      if (buffer) dayImages.set(index, buffer);
    }),
  );

  drawBrandMark(doc, branding, { x: 50, y: 44, size: 54, accent, onAccent });
  doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(19).text(orgName, 118, 52);
  doc.fontSize(9).font("Helvetica").fillColor("#555555");
  let headY = 76;
  if (organization?.address) { doc.text(organization.address, 118, headY, { width: 300 }); headY += 12; }
  const contact: string[] = [];
  if (organization?.gstin) contact.push(`GSTIN: ${organization.gstin}`);
  if (organization?.supportEmail) contact.push(organization.supportEmail);
  if (organization?.phone) contact.push(organization.phone);
  if (contact.length) doc.text(contact.join("   ·   "), 118, headY, { width: 340 });

  let heroHeight = 0;
  if (coverImage && drawCoverImage(doc, coverImage, 50, 112, 495, 112)) {
    doc.save().fillOpacity(0.48).rect(50, 112, 495, 112).fill("#0b0f14").restore();
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(18).text("TRAVEL ITINERARY", 64, 152, { width: 300 });
    doc.font("Helvetica").fontSize(9.5).fillColor("#f1f5f9").text(
      itinerary.dest
        ? `${itinerary.dest}${itinerary.duration ? `  ·  ${itinerary.duration}` : ""}${itinerary.pax ? `  ·  ${itinerary.pax} traveller(s)` : ""}`
        : itinerary.subject,
      64, 178, { width: 300 },
    );
    doc.fontSize(8.5).fillColor("#e5e7eb")
      .text(`Ref: ${itinerary.ref}`, 340, 124, { width: 195, align: "right" })
      .text(`Status: ${itinerary.status}`, 340, 137, { width: 195, align: "right" })
      .text(`Issued: ${fmt(new Date().toISOString().slice(0, 10))}`, 340, 150, { width: 195, align: "right" });
    doc.fillColor("#17191a");
    heroHeight = 112;
  }
  if (!heroHeight) {
    doc.rect(50, 112, 495, 30).fill(band);
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(13).text("TRAVEL ITINERARY", 66, 121);
    doc.fillColor("#555555").font("Helvetica").fontSize(9)
      .text(`Ref: ${itinerary.ref}`, 330, 118)
      .text(`Status: ${itinerary.status}`, 330, 130);
    doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(9)
      .text(`Issued: ${fmt(new Date().toISOString().slice(0, 10))}`, 460, 118, { width: 90, align: "right" });
  }

  let y = 160 + heroHeight;
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#17191a").text("Prepared for", 50, y);
  doc.font("Helvetica").fontSize(10).fillColor("#374151");
  y += 16;
  doc.text(itinerary.client, 50, y); y += 14;
  if (record.email) { doc.text(`Email: ${record.email}`, 50, y); y += 13; }
  if (record.phone) { doc.text(`Phone: ${record.phone}`, 50, y); y += 13; }
  if (itinerary.dest) { doc.text(`Destination: ${itinerary.dest}`, 50, y); y += 13; }
  doc.text(`Travellers: ${itinerary.pax}`, 50, y); y += 13;
  doc.text(`Travel: ${fmt(itinerary.startDate)} – ${fmt(itinerary.endDate)}`, 50, y); y += 13;
  if (itinerary.duration) { doc.text(`Duration: ${itinerary.duration}`, 50, y); y += 13; }

  const facts: string[] = [];
  if (itinerary.template) facts.push(`Package     ${itinerary.template}`);
  if (cleanRoute) facts.push(`Route       ${cleanRoute}`);
  if (facts.length) {
    doc.fontSize(9.5).fillColor("#374151").text(facts.join("\n"), 330, 160 + heroHeight, { width: 215 });
  }

  y = Math.max(y + 18, 250 + heroHeight);
  doc.rect(50, y, 495, 24).fill(accent);
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(11).text("Day-wise plan", 62, y + 7);
  y += 34;
  const pageBottom = () => doc.page.height - 86;

  for (const [index, day] of (itinerary.days ?? []).entries()) {
    if (y + 96 > pageBottom()) { doc.addPage(); y = 60; }
    const dayImage = dayImages.get(index);
    const textWidth = dayImage ? 324 : 470;
    const dayStart = y;
    doc.rect(50, y, 46, 18).fill(band);
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(9).text(`Day ${index + 1}`, 50, y + 5, { width: 46, align: "center" });
    doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(11).text(day.title || "Travel plan", 104, y + 4, { width: dayImage ? 290 : 440 });
    if (dayImage) {
      drawCoverImage(doc, dayImage, 414, dayStart - 2, 131, 82);
    }
    y += 26;

    doc.font("Helvetica").fontSize(9).fillColor("#374151");
    if (day.desc) {
      const descHeight = doc.heightOfString(day.desc, { width: textWidth });
      doc.text(day.desc, 62, y, { width: textWidth });
      y += Math.max(12, descHeight) + 4;
      if (y > pageBottom() - 30) { doc.addPage(); y = 60; }
    }
    if (dayImage && y < dayStart + 86) y = dayStart + 86;
    const meta: string[] = [];
    if (day.hotel) meta.push(`Stay: ${day.hotel}`);
    if (day.meals) meta.push(`Meals: ${day.meals}`);
    if (day.transport) meta.push(`Transport: ${day.transport}`);
    if (day.supplier) meta.push(`Supplier: ${day.supplier}`);
    if (day.rooming) meta.push(`Rooming: ${day.rooming}`);
    if (day.dayCost && day.dayCost > 0) meta.push(`Cost: INR ${new Intl.NumberFormat("en-IN").format(day.dayCost)}`);
    if (meta.length) {
      const metaText = meta.join("    ");
      const metaHeight = doc.heightOfString(metaText, { width: textWidth });
      doc.text(metaText, 62, y, { width: textWidth });
      y += Math.max(12, metaHeight) + 3;
    }
    if (day.activities) {
      const actText = `Activities: ${day.activities}`;
      doc.text(actText, 62, y, { width: textWidth });
      y += Math.max(12, doc.heightOfString(actText, { width: textWidth })) + 2;
    }
    const dayInc = (day.inclusions ?? []).filter((i) => i && i.trim());
    if (dayInc.length) {
      doc.fillColor("#555").fontSize(8);
      const incText = `Included: ${dayInc.join(", ")}`;
      doc.text(incText, 62, y, { width: textWidth });
      y += Math.max(11, doc.heightOfString(incText, { width: textWidth })) + 2;
      doc.fillColor("#374151").fontSize(9);
    }
    y += 4;
    doc.moveTo(62, y).lineTo(540, y).strokeColor("#e5e7eb").lineWidth(0.5).stroke();
    y += 12;
  }

  const packageInclusions = (itinerary.inclusions ?? []).filter((i) => i && i.trim());
  const packageExclusions = (itinerary.exclusions ?? []).filter((i) => i && i.trim());
  if (packageInclusions.length || packageExclusions.length) {
    if (y > 640) { doc.addPage(); y = 60; }
    doc.moveDown(0.6);
    const sectionBar = (title: string) => {
      doc.rect(50, y, 495, 20).fill(band);
      doc.fillColor(accent).font("Helvetica-Bold").fontSize(10).text(title, 62, y + 6);
      y += 28;
    };
    if (packageInclusions.length) {
      sectionBar("Inclusions");
      doc.font("Helvetica").fontSize(9).fillColor("#374151");
      for (const inc of packageInclusions.slice(0, 30)) {
        if (y > pageBottom() - 20) { doc.addPage(); y = 60; }
        doc.text(`•  ${inc}`, 62, y, { width: 470 });
        y += 13;
      }
      y += 6;
    }
    if (packageExclusions.length) {
      if (y > 700) { doc.addPage(); y = 60; }
      sectionBar("Exclusions");
      doc.font("Helvetica").fontSize(9).fillColor("#374151");
      for (const exc of packageExclusions.slice(0, 30)) {
        if (y > pageBottom() - 20) { doc.addPage(); y = 60; }
        doc.text(`•  ${exc}`, 62, y, { width: 470 });
        y += 13;
      }
      y += 6;
    }
  }

  if (y > pageBottom() - 80) { doc.addPage(); y = 60; }
  y += 8;
  doc.rect(50, y, 495, 20).fill(accent);
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(10).text("Package price", 62, y + 6);
  y += 28;
  doc.rect(50, y - 4, 495, 42).fill(band);
  doc.font("Helvetica").fontSize(12).font("Helvetica-Bold").fillColor("#17191a").text(
    `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(itinerary.price) || 0)} for ${itinerary.pax} traveller(s)`,
    62, y + 2, { width: 470 },
  );
  doc.font("Helvetica").fontSize(8.5).fillColor("#555555").text(
    "This itinerary is a travel proposal. Final services, availability and prices are confirmed in the issued quotation and booking documents.",
    62, y + 20, { width: 470 },
  );
  y += 52;

  if (itinerary.price > 0) {
    if (y > pageBottom() - 70) { doc.addPage(); y = 60; }
    doc.rect(50, y, 495, 20).fill(accent);
    doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(10).text("Payment schedule", 62, y + 6);
    y += 28;
    const advance = Math.round(itinerary.price * 0.25);
    const balance = itinerary.price - advance;
    doc.font("Helvetica").fontSize(9.5).fillColor("#374151");
    doc.text(`Advance (25%): INR ${new Intl.NumberFormat("en-IN").format(advance)} — payable on confirmation.`, 62, y); y += 14;
    doc.text(`Balance (75%): INR ${new Intl.NumberFormat("en-IN").format(balance)} — payable 15 days before departure.`, 62, y); y += 18;
  }

  if (y > pageBottom() - 90) { doc.addPage(); y = 60; }
  doc.rect(50, y, 495, 20).fill(accent);
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(10).text("Terms & conditions", 62, y + 6);
  y += 28;
  const terms = [
    `This itinerary is valid till the travel dates shown above; prices may change after that.`,
    `25% advance confirms the booking; balance due 15 days before departure.`,
    `Inclusions and exclusions are listed above — anything not listed is not covered.`,
    `Cancellations are subject to supplier and hotel policies.`,
    `For queries contact ${organization?.supportEmail || organization?.phone || "our office"}.`,
  ];
  doc.font("Helvetica").fontSize(9).fillColor("#374151");
  for (const t of terms) {
    if (y > pageBottom() - 20) { doc.addPage(); y = 60; }
    doc.text(`•  ${t}`, 62, y, { width: 470 });
    y += 13;
  }
  y += 8;

  const range = doc.bufferedPageRange();
  for (let index = 0; index < range.count; index += 1) {
    doc.switchToPage(range.start + index);
    const oldBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.rect(0, 0, doc.page.width, 6).fill(accent);
    doc.moveTo(50, doc.page.height - 58).lineTo(545, doc.page.height - 58).strokeColor("#e5e7eb").lineWidth(0.5).stroke();
    doc.font("Helvetica").fontSize(7.5).fillColor("#6b7280")
      .text(`${orgName}  ·  Ref ${itinerary.ref}`, 50, doc.page.height - 50, { width: 380, lineBreak: false });
    doc.text(`Page ${index + 1} of ${range.count}`, 440, doc.page.height - 50, { width: 105, align: "right", lineBreak: false });
    doc.page.margins.bottom = oldBottom;
  }
  return { filename: `${safeName}.pdf`, stream: doc };
}

/** Streams an itinerary PDF straight to an HTTP response. */
export async function streamItineraryPdf(res: any, organizationId: string, recordId: string): Promise<void> {
  const { filename, stream } = await generateItineraryPdf({ organizationId, recordId });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  stream.pipe(res);
  stream.end();
}
