import PDFDocument from "pdfkit";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { requirePermission } from "../middlewares/rbac";
import { readDataset } from "../services/org-dataset";
import { createDatasetRouter } from "./dataset.routes";

type ItineraryDay = {
  id?: number;
  title?: string;
  desc?: string;
  hotel?: string;
  meals?: string;
  transport?: string;
  activities?: string;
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
};

const itineraryRouter = createDatasetRouter({
  settingsKey: "crmItineraries",
  setup: (router) => {
    router.get(
      "/pdf/:id",
      requirePermission("view"),
      asyncHandler(async (req, res) => {
        const organizationId = req.auth!.organizationId;
        const [organization, dataset] = await Promise.all([
          prisma.organization.findUnique({ where: { id: organizationId } }),
          readDataset(organizationId, "crmItineraries"),
        ]);
        const items = Array.isArray(dataset["itineraries"])
          ? (dataset["itineraries"] as Itinerary[])
          : [];
        const itinerary = items.find((row) => String(row.id) === req.params.id);
        if (!itinerary) throw new NotFoundError("Itinerary");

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
  },
});

export default itineraryRouter;
