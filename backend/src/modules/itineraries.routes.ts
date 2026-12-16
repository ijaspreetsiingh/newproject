import { Router } from "express";
import PDFDocument from "pdfkit";
import { usePdfFonts } from "../services/pdf-fonts";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { parseJson } from "../lib/utils";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { drawBrandMark, lighten, loadOrgBranding, readableOn } from "../services/branding";

type ItineraryDay = {
  id?: number;
  title?: string;
  desc?: string;
  hotel?: string;
  meals?: string;
  transport?: string;
  activities?: string;
  inclusions?: string[];
  exclusions?: string[];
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

const router = Router();
router.use(requireAuth);

/**
 * Itinerary documents.
 *
 * Itineraries are real workspace records (`moduleId: "itineraries"`), so this
 * module only owns the PDF render. The old `crmItineraries` JSON fallback was
 * removed; legacy rows are imported into `Record` by
 * `npm run migrate:legacy-datasets`.
 */
router.get(
  "/pdf/:id",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const [organization, record] = await Promise.all([
      prisma.organization.findUnique({ where: { id: organizationId } }),
      prisma.record.findFirst({
        where: {
          id: req.params.id,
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
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    usePdfFonts(doc);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}.pdf"`);
    doc.pipe(res);

    // Agency branding drives the masthead: real logo when uploaded, else the
    // initials block; the accent follows the organisation's brand colour and
    // falls back to the shipped teal when the agency has not set one.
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
    // Standard PDF fonts don't render unicode arrows; normalise to a clean ASCII separator.
    const cleanRoute = String(itinerary.locations ?? "").replace(/\s*[→➝⇒›]\s*/g, " > ");

    /* ---------------- Masthead ---------------- */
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

    /* ---------------- Title band ---------------- */
    doc.rect(50, 112, 495, 30).fill(band);
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(13).text("TRAVEL ITINERARY", 66, 121);
    doc.fillColor("#555555").font("Helvetica").fontSize(9)
      .text(`Ref: ${itinerary.ref}`, 330, 118)
      .text(`Status: ${itinerary.status}`, 330, 130);
    doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(9)
      .text(`Issued: ${fmt(new Date().toISOString().slice(0, 10))}`, 460, 118, { width: 90, align: "right" });

    /* ---------------- Trip summary ---------------- */
    let y = 160;
    doc.font("Helvetica-Bold").fontSize(11).fillColor("#17191a").text("Prepared for", 50, y);
    doc.font("Helvetica").fontSize(10).fillColor("#374151");
    y += 16;
    doc.text(itinerary.client, 50, y); y += 14;
    if (itinerary.dest) { doc.text(`Destination: ${itinerary.dest}`, 50, y); y += 13; }
    doc.text(`Travellers: ${itinerary.pax}`, 50, y); y += 13;
    doc.text(`Travel: ${fmt(itinerary.startDate)} – ${fmt(itinerary.endDate)}`, 50, y); y += 13;
    if (itinerary.duration) { doc.text(`Duration: ${itinerary.duration}`, 50, y); y += 13; }

    const facts: string[] = [];
    if (itinerary.template) facts.push(`Package     ${itinerary.template}`);
    if (cleanRoute) facts.push(`Route       ${cleanRoute}`);
    if (facts.length) {
      doc.fontSize(9.5).fillColor("#374151").text(facts.join("\n"), 330, 160, { width: 215 });
    }

    /* ---------------- Day-wise plan ---------------- */
    y = Math.max(y + 18, 250);
    doc.rect(50, y, 495, 24).fill(accent);
    doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(11).text("Day-wise plan", 62, y + 7);
    y += 34;

    for (const [index, day] of (itinerary.days ?? []).entries()) {
      if (doc.y > 700) { doc.addPage(); y = 60; }
      // Day badge
      const dayLabel = `Day ${index + 1}`;
      doc.rect(50, y, 46, 18).fill(band);
      doc.fillColor(accent).font("Helvetica-Bold").fontSize(9).text(dayLabel, 50, y + 5, { width: 46, align: "center" });
      doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(11).text(day.title || "Travel plan", 104, y + 4);
      y += 24;

      doc.font("Helvetica").fontSize(9).fillColor("#374151");
      if (day.desc) { doc.text(day.desc, 62, y, { width: 470 }); y += 14; }
      const meta: string[] = [];
      if (day.hotel) meta.push(`Stay: ${day.hotel}`);
      if (day.meals) meta.push(`Meals: ${day.meals}`);
      if (day.transport) meta.push(`Transport: ${day.transport}`);
      if (meta.length) { doc.text(meta.join("    "), 62, y, { width: 470 }); y += 13; }
      if (day.activities) { doc.text(`Activities: ${day.activities}`, 62, y, { width: 470 }); y += 13; }
      const dayInc = (day.inclusions ?? []).filter((i) => i && i.trim());
      if (dayInc.length) { doc.fillColor("#555").fontSize(8).text(`Included: ${dayInc.join(", ")}`, 62, y, { width: 470 }); y += 12; doc.fillColor("#374151").fontSize(9); }
      y += 4;
      doc.moveTo(62, y).lineTo(540, y).strokeColor("#e5e7eb").lineWidth(0.5).stroke();
      y += 10;
    }

    /* ---------------- Inclusions / Exclusions ---------------- */
    const packageInclusions = (itinerary.inclusions ?? []).filter((i) => i && i.trim());
    const packageExclusions = (itinerary.exclusions ?? []).filter((i) => i && i.trim());
    if (packageInclusions.length || packageExclusions.length) {
      if (y > 680) { doc.addPage(); y = 60; }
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
          if (y > 740) { doc.addPage(); y = 60; }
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
          if (y > 740) { doc.addPage(); y = 60; }
          doc.text(`•  ${exc}`, 62, y, { width: 470 });
          y += 13;
        }
        y += 6;
      }
    }

    /* ---------------- Price block ---------------- */
    if (y > 700) doc.addPage();
    y += 8;
    doc.rect(50, y, 495, 20).fill(accent);
    doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(10).text("Package price", 62, y + 6);
    y += 28;
    doc.font("Helvetica").fontSize(10).fillColor("#374151").text(
      `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(itinerary.price) || 0)} for ${itinerary.pax} traveller(s). Final services and pricing are confirmed in the issued quotation.`,
      62, y, { width: 470 },
    );
    y += 22;

    /* ---------------- Footer ---------------- */
    doc.fontSize(8).fillColor("#6b7280").text(
      "This itinerary is a travel proposal. Final services, availability and prices are confirmed in the issued quotation and booking documents.",
      50, doc.page.height - 46, { width: 495 },
    );
    doc.end();
  }),
);

export default router;
