import { Router } from "express";
import PDFDocument from "pdfkit";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { parseJson } from "../lib/utils";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";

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
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}.pdf"`);
    doc.pipe(res);

    doc.font("Helvetica-Bold").fontSize(18).fillColor("#183b35").text(organization?.name ?? "Travel Company");
    if (organization?.address) doc.font("Helvetica").fontSize(9).fillColor("#555555").text(organization.address);
    const contact = [organization?.supportEmail, organization?.phone].filter(Boolean).join("  |  ");
    if (contact) doc.text(contact);
    doc.moveDown(1.5);
    doc.font("Helvetica-Bold").fontSize(20).fillColor("#17191a").text(itinerary.subject || `${itinerary.dest} itinerary`);
    doc.moveDown(0.35);
    doc.font("Helvetica").fontSize(10).fillColor("#374151");
    doc.text(`Reference: ${itinerary.ref}    Status: ${itinerary.status}`);
    doc.text(`Prepared for: ${itinerary.client}    Travellers: ${itinerary.pax}`);
    doc.text(`Destination: ${itinerary.dest}    Dates: ${itinerary.startDate} to ${itinerary.endDate}`);
    doc.text(`Duration: ${itinerary.duration}    Route: ${itinerary.locations}`);
    doc.moveDown(0.7);
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#183b35").text("Day-wise plan");

    for (const [index, day] of (itinerary.days ?? []).entries()) {
      if (doc.y > 690) doc.addPage();
      doc.moveDown(0.65);
      doc.font("Helvetica-Bold").fontSize(11).fillColor("#17191a").text(`Day ${index + 1}: ${day.title || "Travel plan"}`);
      doc.font("Helvetica").fontSize(9).fillColor("#374151");
      if (day.desc) doc.text(day.desc, { width: 500 });
      if (day.hotel) doc.text(`Stay: ${day.hotel}`);
      if (day.meals) doc.text(`Meals: ${day.meals}`);
      if (day.transport) doc.text(`Transport: ${day.transport}`);
      if (day.activities) doc.text(`Activities: ${day.activities}`, { width: 500 });
      const dayIncludes = (day.inclusions ?? []).filter((item) => item && item.trim());
      const dayExcludes = (day.exclusions ?? []).filter((item) => item && item.trim());
      if (dayIncludes.length) doc.text(`Included: ${dayIncludes.join(", ")}`, { width: 500 });
      if (dayExcludes.length) doc.text(`Excluded: ${dayExcludes.join(", ")}`, { width: 500 });
    }

    const packageInclusions = (itinerary.inclusions ?? []).filter((item) => item && item.trim());
    const packageExclusions = (itinerary.exclusions ?? []).filter((item) => item && item.trim());
    const bulletList = (items: string[]) =>
      doc.list(items, { bulletRadius: 1.5, textIndent: 10, bulletIndent: 2, width: 500, lineGap: 1 });
    if (packageInclusions.length || packageExclusions.length) {
      if (doc.y > 640) doc.addPage();
      doc.moveDown(1);
      if (packageInclusions.length) {
        doc.font("Helvetica-Bold").fontSize(12).fillColor("#183b35").text("Inclusions");
        doc.font("Helvetica").fontSize(9).fillColor("#374151");
        bulletList(packageInclusions);
      }
      if (packageExclusions.length) {
        if (doc.y > 720) doc.addPage();
        doc.moveDown(0.6);
        doc.font("Helvetica-Bold").fontSize(12).fillColor("#183b35").text("Exclusions");
        doc.font("Helvetica").fontSize(9).fillColor("#374151");
        bulletList(packageExclusions);
      }
    }

    doc.moveDown(1.2);
    if (doc.y > 700) doc.addPage();
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#183b35").text("Package price");
    doc.font("Helvetica").fontSize(10).fillColor("#374151").text(
      `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(itinerary.price) || 0)} for ${itinerary.pax} traveller(s). Supplier availability and final booking confirmation are subject to written confirmation.`,
      { width: 500 },
    );
    doc.moveDown(1);
    doc.fontSize(8).fillColor("#6b7280").text("This itinerary is a travel proposal. Final services and prices are confirmed in the issued quotation and booking documents.", { width: 500 });
    doc.end();
  }),
);

export default router;
