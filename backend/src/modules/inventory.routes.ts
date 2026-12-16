import { Router } from "express";
import PDFDocument from "pdfkit";
import { usePdfFonts } from "../services/pdf-fonts";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { requirePermission } from "../middlewares/rbac";
import {
  appendInventoryItem,
  deleteInventoryItem,
  patchInventoryItem,
  purgeInventoryItem,
  readCollectionVersion,
  readInventoryCollection,
  readInventoryItem,
  readInventoryTrash,
  restoreInventoryItem,
  writeInventoryCollection,
} from "../services/table-datasets";
import { createTableCollectionRouter } from "./table-collection.routes";

type PackageDay = {
  day?: number;
  title?: string;
  city?: string;
  description?: string;
  hotel?: string;
  transport?: string;
  sightseeing?: string;
  meals?: string[];
  activities?: string[];
};

type TourPackage = {
  id: number;
  code?: string;
  name: string;
  destination?: string;
  type?: string;
  duration?: string;
  nights?: number;
  days?: number;
  pax?: number;
  price?: number;
  inclusions?: string[];
  exclusions?: string[];
  terms?: string;
  itinerary?: PackageDay[];
};

/**
 * Every collection the Packages & Inventory module owns. Whitelisting the
 * names keeps a mistyped URL from creating an arbitrary collection and lets
 * the router reject unknown names with a 400 instead of silently returning [].
 */
export const INVENTORY_COLLECTIONS = [
  "tourPackages",
  "webPackages",
  "additionalServices",
  "oneDayPackages",
  "groupDepartures",
  "flightInventory",
  "flightDates",
  "cityTransport",
  "vehicleTypes",
  "packageHotelRates",
  "roomCategories",
  "hotelAvailability",
  "sightseeing",
] as const;

/**
 * Packages & Inventory. Each tab keeps its own table-backed collection; the
 * brochure PDF reads the same saved row as the screen, so a printed package
 * always matches the current package revision.
 */
export default createTableCollectionRouter({
  collections: INVENTORY_COLLECTIONS,
  auditModuleId: "inventory",
  setup: (router: Router) => {
    router.get(
      "/tourPackages/:id/pdf",
      requirePermission("view"),
      asyncHandler(async (req, res) => {
        const organizationId = req.auth!.organizationId;
        const [organization, stored] = await Promise.all([
          prisma.organization.findUnique({ where: { id: organizationId } }),
          readInventoryItem(organizationId, "tourPackages", req.params.id),
        ]);
        const pkg = stored as TourPackage | null;
        if (!pkg) throw new NotFoundError("Tour package");

        const filename = String(pkg.code || pkg.id).replace(/[^a-zA-Z0-9_-]/g, "");
        const doc = new PDFDocument({ size: "A4", margin: 48 });
        usePdfFonts(doc);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}-package.pdf"`);
        doc.pipe(res);

        doc.font("Helvetica-Bold").fontSize(18).fillColor("#183b35").text(organization?.name ?? "Travel Company");
        if (organization?.address) doc.font("Helvetica").fontSize(9).fillColor("#555555").text(organization.address);
        const contact = [organization?.supportEmail, organization?.phone].filter(Boolean).join("  |  ");
        if (contact) doc.text(contact);
        doc.moveDown(1.2);
        doc.font("Helvetica-Bold").fontSize(20).fillColor("#17191a").text(pkg.name);
        doc.font("Helvetica").fontSize(10).fillColor("#374151");
        doc.text(`Package: ${pkg.code || "—"}    Destination: ${pkg.destination || "—"}`);
        doc.text(`Duration: ${pkg.duration || `${pkg.nights ?? "—"} nights / ${pkg.days ?? "—"} days`}    Travellers: ${pkg.pax ?? "—"}`);
        doc.moveDown(0.6);
        doc.font("Helvetica-Bold").fontSize(13).fillColor("#183b35").text("Day-wise itinerary");
        for (const [index, day] of (pkg.itinerary ?? []).entries()) {
          if (doc.y > 700) doc.addPage();
          doc.moveDown(0.55);
          doc.font("Helvetica-Bold").fontSize(10).fillColor("#17191a").text(`Day ${day.day ?? index + 1}: ${day.title || "Travel plan"}`);
          doc.font("Helvetica").fontSize(9).fillColor("#374151");
          if (day.city) doc.text(`City: ${day.city}`);
          if (day.description) doc.text(day.description, { width: 500 });
          if (day.hotel) doc.text(`Stay: ${day.hotel}`);
          if (day.transport) doc.text(`Transport: ${day.transport}`);
          if (day.sightseeing) doc.text(`Sightseeing: ${day.sightseeing}`);
          if (day.meals?.length) doc.text(`Meals: ${day.meals.join(", ")}`);
          if (day.activities?.length) doc.text(`Activities: ${day.activities.join(", ")}`);
        }
        doc.moveDown(0.8);
        if (doc.y > 700) doc.addPage();
        doc.font("Helvetica-Bold").fontSize(11).fillColor("#183b35").text("Inclusions");
        doc.font("Helvetica").fontSize(9).fillColor("#374151").text((pkg.inclusions ?? []).map((item) => `• ${item}`).join("\n") || "To be confirmed in the quotation.");
        doc.moveDown(0.5);
        doc.font("Helvetica-Bold").fontSize(11).fillColor("#183b35").text("Exclusions");
        doc.font("Helvetica").fontSize(9).fillColor("#374151").text((pkg.exclusions ?? []).map((item) => `• ${item}`).join("\n") || "To be confirmed in the quotation.");
        doc.moveDown(0.7);
        doc.font("Helvetica-Bold").fontSize(11).fillColor("#183b35").text("Indicative package price");
        doc.font("Helvetica").fontSize(10).fillColor("#374151").text(`INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(pkg.price) || 0)} per traveller`);
        doc.moveDown(0.6);
        doc.font("Helvetica").fontSize(8).fillColor("#6b7280").text(pkg.terms || "Rates and availability are subject to supplier confirmation. Final terms are stated in the customer quotation and booking documents.", { width: 500 });
        doc.end();
      }),
    );
  },
  store: {
    read: (organizationId, collection) =>
      readInventoryCollection(organizationId, collection),
    version: (organizationId, collection) =>
      readCollectionVersion(organizationId, "inventory", collection),
    write: (organizationId, collection, value, actorId, expected) =>
      writeInventoryCollection(organizationId, collection, value, actorId, expected),
    readTrash: (organizationId, collection) =>
      readInventoryTrash(organizationId, collection),
    restore: (organizationId, collection, id, actorId, expected) =>
      restoreInventoryItem(organizationId, collection, id, actorId, expected),
    purge: (organizationId, collection, id, expected) =>
      purgeInventoryItem(organizationId, collection, id, expected),
    append: (organizationId, collection, item, actorId, expected) =>
      appendInventoryItem(organizationId, collection, item, actorId, expected),
    patch: (organizationId, collection, id, patch, actorId, expected) =>
      patchInventoryItem(organizationId, collection, id, patch, actorId, expected),
    remove: (organizationId, collection, id, actorId, expected) =>
      deleteInventoryItem(organizationId, collection, id, actorId, expected),
  },
});
