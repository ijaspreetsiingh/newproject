import { Router } from "express";
import { asyncHandler } from "../lib/http";
import { requirePermission } from "../middlewares/rbac";
import {
  appendInventoryItem,
  deleteInventoryItem,
  patchInventoryItem,
  purgeInventoryItem,
  readCollectionVersion,
  readInventoryCollection,
  readInventoryTrash,
  restoreInventoryItem,
  writeInventoryCollection,
} from "../services/table-datasets";
import { createTableCollectionRouter } from "./table-collection.routes";
import { generateInventoryPackagePdf } from "../services/package-pdf";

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
  "hotels",
  "roomCategories",
  "hotelAvailability",
  "sightseeing",
] as const;

/**
 * Packages & Inventory. Each tab keeps its own table-backed collection; the
 * brochure PDF reads the same saved row as the screen, so a printed package
 * always matches the current package revision.
 */
/** Legacy rate collections retired in Phase 1 in favour of normalized tables. */
export const RETIRED_INVENTORY_COLLECTIONS = [
  "packageHotelRates",
  "roomCategories",
  "cityTransport",
  "vehicleTypes",
  "sightseeing",
] as const;

export default createTableCollectionRouter({
  collections: INVENTORY_COLLECTIONS,
  auditModuleId: "inventory",
  retiredCollections: RETIRED_INVENTORY_COLLECTIONS,
  retiredMessage:
    "This legacy inventory collection is retired. Manage hotel, activity and transport rates through /api/v1/hotel-rates, /api/v1/activity-rates and /api/v1/transport-rates.",
  setup: (router: Router) => {
    router.get(
      "/tourPackages/:id/pdf",
      requirePermission("view"),
      asyncHandler(async (req, res) => {
        const mode = req.query.mode === "internal" ? "internal" : "proposal";
        const { filename, stream } = await generateInventoryPackagePdf({
          organizationId: req.auth!.organizationId,
          id: req.params.id,
          mode,
        });
        const chunks: Buffer[] = [];
        stream.on("data", (chunk: Buffer) => chunks.push(chunk));
        await new Promise<void>((resolve, reject) => {
          stream.on("end", resolve);
          stream.on("error", reject);
          stream.end();
        });
        const pdf = Buffer.concat(chunks);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
        res.setHeader("Content-Length", pdf.length);
        res.send(pdf);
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
