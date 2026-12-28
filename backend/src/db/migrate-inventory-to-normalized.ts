/**
 * Idempotent Phase 1 data migration from the legacy `InventoryItem`
 * collections into the normalized rate tables.
 *
 *   packageHotelRates -> HotelRate + HotelAllotment (+ Supplier)
 *   roomCategories    -> reference metadata for HotelRate.roomType (no
 *                        standalone table; preserved read-only in place)
 *   cityTransport     -> TransportRate
 *   vehicleTypes      -> TransportRate (for vehicle types no city row uses)
 *   sightseeing       -> ActivityRate (one row per nested rate card)
 *   suppliers records -> Supplier directory rows (legacyRecordId link)
 *
 * Sources are never deleted — the legacy collections stay readable (GET) and
 * refuse writes (410). Rows are keyed by `legacyExternalId` so re-running the
 * script updates in place instead of duplicating.
 *
 * Usage:
 *   npm run migrate:inventory
 *   npm run migrate:inventory -- --dry-run
 *   npm run migrate:inventory -- --org=<organizationId>
 */
import { PrismaClient } from "@prisma/client";
import { parseJson, stringifyJson } from "../lib/utils";
import { findOrCreateSupplierByName, SUPPLIER_CATEGORIES } from "../services/supplier-directory";

const dateOnly = (value: unknown): string => {
  const text = String(value ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(text.slice(0, 10)) ? text.slice(0, 10) : "";
};
const numberOr = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const round2 = (value: number) => Math.round(value * 100) / 100;
const text = (value: unknown, fallback = ""): string => {
  const out = String(value ?? "").trim();
  return out || fallback;
};

const MEAL_PLANS = ["EP", "CP", "MAP", "AP"] as const;
export function normalizeMealPlan(value: unknown): (typeof MEAL_PLANS)[number] {
  const raw = String(value ?? "").trim().toUpperCase();
  if (raw === "BB" || raw === "B&B" || raw === "BREAKFAST") return "CP";
  if (raw === "HB" || raw === "HALF BOARD") return "MAP";
  if (raw === "FB" || raw === "FULL BOARD") return "AP";
  return (MEAL_PLANS as readonly string[]).includes(raw)
    ? (raw as (typeof MEAL_PLANS)[number])
    : "EP";
}

export type LegacyHotelRateMapping = {
  legacyExternalId: string;
  supplierName: string;
  hotelName: string;
  city: string;
  roomType: string;
  mealPlan: string;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  costPrice: number;
  sellingPrice: number;
  occupancyPricing: string;
  arrivalWindow: { seasonFrom: string; seasonTo: string };
  sourceMeta: string;
  notes: string;
  active: boolean;
  allotment: {
    totalRooms: number;
    usedRooms: number;
    contractFrom: string;
    contractTo: string;
    status: "Open" | "Closed";
  } | null;
};

/** Pure mapping of one legacy `packageHotelRates` row. */
export function mapPackageHotelRate(
  externalId: string,
  raw: Record<string, unknown>,
  roomCategoryNames: Map<string, string> = new Map(),
): LegacyHotelRateMapping {
  const hotelName = text(raw["hotel"] ?? raw["hotelName"] ?? raw["name"], "Unnamed hotel");
  const city = text(raw["city"]);
  const roomType = text(
    raw["roomCategory"] ?? raw["roomType"] ?? roomCategoryNames.get(String(raw["roomCategoryId"] ?? "")),
    "Standard",
  );
  const markupPct = Math.max(0, numberOr(raw["markup"], 0));
  const doubleRate = numberOr(raw["double"], 0);
  const singleRate = numberOr(raw["single"], 0);
  const tripleRate = numberOr(raw["triple"], 0);
  // Legacy rows only carried a selling grid; use the double-sharing rate as
  // the net base and derive selling through the stored markup percentage.
  const base = doubleRate > 0 ? doubleRate : singleRate > 0 ? singleRate : tripleRate;
  const selling = round2(base * (1 + markupPct / 100));

  const occupancy: Record<string, number> = {};
  for (const key of [
    "single",
    "double",
    "triple",
    "extraBed",
    "childWithBed",
    "childNoBed",
  ]) {
    if (raw[key] !== undefined && raw[key] !== null && Number.isFinite(Number(raw[key]))) {
      occupancy[key] = numberOr(raw[key]);
    }
  }

  const allocation = Math.max(0, numberOr(raw["allocation"], 0));
  const sold = Math.max(0, numberOr(raw["sold"], 0));
  const available = Math.max(0, numberOr(raw["available"], 0));
  const totalRooms = allocation > 0 ? allocation : sold + available;
  const statusText = text(raw["status"], "Active");
  const active = !/^(inactive|archived|disabled)$/i.test(statusText);
  const legacyId = `${externalId}`;
  const meta = {
    legacyCollection: "packageHotelRates",
    legacyId: Number.isFinite(Number(legacyId)) ? Number(legacyId) : legacyId,
    packageId: raw["packageId"] ?? null,
    packageName: raw["packageName"] ?? "",
    roomCategoryId: raw["roomCategoryId"] ?? null,
    markupPct,
    allocation,
    sold,
    available,
    legacyStatus: statusText,
  };

  return {
    legacyExternalId: `packageHotelRates:${externalId}`,
    supplierName: hotelName,
    hotelName,
    city,
    roomType,
    mealPlan: normalizeMealPlan(raw["mealPlan"]),
    season: text(raw["season"], "All year"),
    validFrom: dateOnly(raw["validFrom"]) || null,
    validTo: dateOnly(raw["validTo"]) || null,
    costPrice: base,
    sellingPrice: selling,
    occupancyPricing: stringifyJson(occupancy),
    arrivalWindow: { seasonFrom: "", seasonTo: "" },
    sourceMeta: stringifyJson(meta),
    notes: `Migrated from legacy package hotel rate #${externalId}`,
    active,
    allotment:
      totalRooms > 0
        ? {
            totalRooms,
            usedRooms: Math.min(sold, totalRooms),
            contractFrom: dateOnly(raw["validFrom"]),
            contractTo: dateOnly(raw["validTo"]),
            status: active ? "Open" : "Closed",
          }
        : null,
  };
}

export type LegacyTransportMapping = {
  legacyExternalId: string;
  city: string;
  vehicleType: string;
  vehicleCode: string;
  capacity: number;
  ac: boolean;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightHalt: number;
  tollParking: number;
  active: boolean;
  notes: string;
  sourceMeta: string;
};

/** Pure mapping of one legacy `cityTransport` row (+ its vehicle type). */
export function mapCityTransportRow(
  externalId: string,
  raw: Record<string, unknown>,
  vehicle?: Record<string, unknown>,
): LegacyTransportMapping {
  const ratePerKm = Math.max(0, numberOr(raw["ratePerKm"] ?? raw["rate"], 0));
  const statusText = text(raw["status"], "Active");
  const active = !/^(inactive|archived|disabled)$/i.test(statusText);
  const meta = {
    legacyCollection: "cityTransport",
    legacyId: Number.isFinite(Number(externalId)) ? Number(externalId) : externalId,
    vehicleTypeId: raw["vehicleTypeId"] ?? vehicle?.["id"] ?? null,
    fuelType: vehicle?.["fuelType"] ?? null,
    bags: vehicle?.["bags"] ?? null,
    garageToGarage: raw["garageToGarage"] ?? null,
    legacyStatus: statusText,
  };
  return {
    legacyExternalId: `cityTransport:${externalId}`,
    city: text(raw["city"]),
    vehicleType: text(vehicle?.["name"] ?? raw["vehicleType"], "Vehicle"),
    vehicleCode: text(vehicle?.["code"] ?? raw["vehicleCode"]),
    capacity: Math.max(1, Math.round(numberOr(vehicle?.["capacity"], 4))),
    ac: String(vehicle?.["ac"] ?? "AC").toUpperCase() !== "NON-AC",
    basis: "Per km",
    costPrice: ratePerKm,
    sellingPrice: ratePerKm,
    minKmPerDay: Math.max(0, numberOr(raw["minKmPerDay"] ?? raw["minKm"] ?? raw["minKmPerDay"], 0)),
    driverAllowance: Math.max(0, numberOr(raw["driverAllowance"], 0)),
    nightHalt: Math.max(0, numberOr(raw["nightHalt"], 0)),
    tollParking: Math.max(0, numberOr(raw["tollParking"], 0)),
    active,
    notes: `Migrated from legacy city transport #${externalId}`,
    sourceMeta: stringifyJson(meta),
  };
}

/** Fallback mapping for a legacy `vehicleTypes` row no city row referenced. */
export function mapStandaloneVehicleType(
  externalId: string,
  raw: Record<string, unknown>,
): LegacyTransportMapping {
  const statusText = text(raw["status"], "Active");
  return {
    legacyExternalId: `vehicleTypes:${externalId}`,
    city: "",
    vehicleType: text(raw["name"] ?? raw["vehicleType"], "Vehicle"),
    vehicleCode: text(raw["code"]),
    capacity: Math.max(1, Math.round(numberOr(raw["capacity"], 4))),
    ac: String(raw["ac"] ?? "AC").toUpperCase() !== "NON-AC",
    basis: "Per day",
    costPrice: 0,
    sellingPrice: 0,
    minKmPerDay: 0,
    driverAllowance: 0,
    nightHalt: 0,
    tollParking: 0,
    active: !/^(inactive|archived|disabled)$/i.test(statusText),
    notes: `Migrated from legacy vehicle type #${externalId} (no city rate configured)`,
    sourceMeta: stringifyJson({
      legacyCollection: "vehicleTypes",
      legacyId: Number.isFinite(Number(externalId)) ? Number(externalId) : externalId,
      fuelType: raw["fuelType"] ?? null,
      bags: raw["bags"] ?? null,
      category: raw["category"] ?? null,
      legacyStatus: statusText,
    }),
  };
}

export type LegacyActivityMapping = {
  legacyExternalId: string;
  name: string;
  city: string;
  category: string;
  description: string;
  durationHours: number | null;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  minPax: number;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  active: boolean;
  sourceMeta: string;
};

const parseDurationHours = (value: unknown): number | null => {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return null;
  if (raw.includes("full day") || raw.includes("full-day")) return 8;
  if (raw.includes("half day") || raw.includes("half-day")) return 4;
  const match = raw.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const hours = Number(match[1]);
  return Number.isFinite(hours) && hours > 0 ? Math.round(hours * 10) / 10 : null;
};

const mapActivityBasis = (value: unknown, hasVehicle: boolean): string => {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw.startsWith("per vehicle") || raw === "fixed") return hasVehicle ? "Per vehicle" : "Per group";
  if (raw.startsWith("per group") || raw.startsWith("per trip")) return "Per group";
  if (raw.startsWith("per day")) return "Per day";
  if (raw.startsWith("per pax") || raw.startsWith("per person")) return "Per person";
  return "Per person";
};

/** Pure mapping: one legacy `sightseeing` item expands to one entry per rate card. */
export function mapSightseeingRates(
  externalId: string,
  raw: Record<string, unknown>,
): LegacyActivityMapping[] {
  const name = text(raw["name"] ?? raw["title"], "Sightseeing");
  const city = text(raw["city"]);
  const category = text(raw["category"], "Sightseeing");
  const description = text(raw["description"]);
  const durationHours = parseDurationHours(raw["duration"]);
  const statusText = text(raw["status"], "Active");
  const itemActive = !/^(inactive|archived|disabled)$/i.test(statusText);
  const rawRates = Array.isArray(raw["rates"])
    ? (raw["rates"] as unknown[]).filter(
        (entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object",
      )
    : [];

  const cards: Array<{ key: string; entry: Record<string, unknown> }> =
    rawRates.length > 0
      ? rawRates.map((entry, index) => ({
          key: entry["id"] !== undefined ? String(entry["id"]) : String(index),
          entry,
        }))
      : [{ key: "base", entry: {} }];

  return cards.map(({ key, entry }) => {
    const basis = mapActivityBasis(entry["basis"], numberOr(entry["perVehicle"], 0) > 0);
    const perPax = Math.max(0, numberOr(entry["perPax"], 0));
    const perVehicle = Math.max(0, numberOr(entry["perVehicle"], 0));
    const fixed = Math.max(0, numberOr(entry["fixed"] ?? entry["perGroup"], 0));
    const price =
      basis === "Per vehicle" || basis === "Per group"
        ? perVehicle > 0
          ? perVehicle
          : fixed
        : perPax > 0
          ? perPax
          : fixed || perVehicle;
    const entryStatus = text(entry["status"], statusText);
    const active = itemActive && !/^(inactive|archived|disabled)$/i.test(entryStatus);
    return {
      legacyExternalId: `sightseeing:${externalId}:${key}`,
      name,
      city,
      category,
      description,
      durationHours,
      basis,
      costPrice: price,
      sellingPrice: price,
      minPax: Math.max(1, Math.round(numberOr(entry["minPax"], 1))),
      season: text(entry["season"], "All year"),
      validFrom: dateOnly(entry["validFrom"]) || null,
      validTo: dateOnly(entry["validTo"]) || null,
      active,
      sourceMeta: stringifyJson({
        legacyCollection: "sightseeing",
        legacyId: Number.isFinite(Number(externalId)) ? Number(externalId) : externalId,
        sightseeingId: raw["sightseeingId"] ?? null,
        rateId: entry["id"] ?? null,
        basis: entry["basis"] ?? null,
        perPax,
        perVehicle,
        guide: Math.max(0, numberOr(entry["guide"], 0)),
        vehicleType: entry["vehicleType"] ?? null,
        legacyStatus: entryStatus,
      }),
    };
  });
}

export type MigrationSummary = {
  dryRun: boolean;
  organizationId: string;
  suppliersFromRecords: number;
  suppliersFromRates: number;
  hotelRates: { created: number; updated: number };
  hotelAllotments: { created: number; updated: number };
  transportRates: { created: number; updated: number };
  activityRates: { created: number; updated: number };
  payablesLinked: number;
  roomCategoriesRead: number;
  skippedRows: number;
};

type Db = Pick<
  PrismaClient,
  | "organization"
  | "record"
  | "supplier"
  | "payable"
  | "inventoryItem"
  | "hotelRate"
  | "hotelAllotment"
  | "transportRate"
  | "activityRate"
>;

function asRecord(value: string): Record<string, unknown> {
  return parseJson<Record<string, unknown>>(value ?? "{}", {});
}

export async function migrateInventoryForOrganization(
  db: Db,
  organizationId: string,
  options: { dryRun?: boolean } = {},
): Promise<MigrationSummary> {
  const dryRun = Boolean(options.dryRun);
  const summary: MigrationSummary = {
    dryRun,
    organizationId,
    suppliersFromRecords: 0,
    suppliersFromRates: 0,
    hotelRates: { created: 0, updated: 0 },
    hotelAllotments: { created: 0, updated: 0 },
    transportRates: { created: 0, updated: 0 },
    activityRates: { created: 0, updated: 0 },
    payablesLinked: 0,
    roomCategoriesRead: 0,
    skippedRows: 0,
  };

  const ensureSupplier = async (name: string, city: string, category: string): Promise<string | null> => {
    if (!name.trim()) return null;
    const matches = await db.supplier.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true, name: true },
    });
    const match = matches.find((row) => row.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (match) return match.id;
    if (dryRun) {
      summary.suppliersFromRates += 1;
      return null;
    }
    const createdId = await findOrCreateSupplierByName({
      db: db as never,
      organizationId,
      name,
      category,
      city,
    });
    if (createdId) summary.suppliersFromRates += 1;
    return createdId;
  };

  // 1. Seed the canonical directory from suppliers-module records (legacy link).
  const supplierRecords = await db.record.findMany({
    where: { organizationId, moduleId: "suppliers", deletedAt: null },
    orderBy: { createdAt: "asc" },
  });
  for (const record of supplierRecords) {
    const existing = await db.supplier.findFirst({
      where: { organizationId, legacyRecordId: record.id },
      select: { id: true },
    });
    if (existing) continue;
    const extra = asRecord(record.extra);
    const rawCategory = String(extra["category"] ?? extra["type"] ?? "").toLowerCase();
    const category = (SUPPLIER_CATEGORIES as readonly string[]).includes(rawCategory)
      ? rawCategory
      : "other";
    if (dryRun) {
      summary.suppliersFromRecords += 1;
      continue;
    }
    const duplicateName = await db.supplier.findFirst({
      where: { organizationId, deletedAt: null, name: record.name.trim() },
      select: { id: true },
    });
    if (duplicateName) {
      await db.supplier.update({
        where: { id: duplicateName.id },
        data: { legacyRecordId: record.id },
      });
    } else {
      await db.supplier.create({
        data: {
          organizationId,
          name: record.name.trim() || "Unnamed supplier",
          category,
          email: record.email,
          phone: record.phone,
          gstin: String(extra["gstin"] ?? extra["gst"] ?? "").trim().toUpperCase(),
          city: record.destination,
          notes: record.notes,
          legacyRecordId: record.id,
          createdById: record.ownerId ?? null,
        },
      });
    }
    summary.suppliersFromRecords += 1;
  }

  // 2. Link existing payables to directory rows by name (case-insensitive).
  const suppliers = await db.supplier.findMany({
    where: { organizationId, deletedAt: null },
    select: { id: true, name: true },
  });
  const supplierIdByName = new Map(
    suppliers.map((row) => [row.name.trim().toLowerCase(), row.id] as const),
  );
  const unlinkedPayables = await db.payable.findMany({
    where: { organizationId, supplierId: null, supplierName: { not: "" } },
    select: { id: true, supplierName: true },
  });
  for (const payable of unlinkedPayables) {
    const directoryId =
      supplierIdByName.get(payable.supplierName.trim().toLowerCase()) ??
      (dryRun ? null : await ensureSupplier(payable.supplierName, "", "other"));
    if (!directoryId) continue;
    if (!dryRun) {
      await db.payable.update({ where: { id: payable.id }, data: { supplierId: directoryId } });
    }
    summary.payablesLinked += 1;
  }

  const legacy = await db.inventoryItem.findMany({
    where: {
      organizationId,
      deletedAt: null,
      collection: {
        in: ["packageHotelRates", "roomCategories", "cityTransport", "vehicleTypes", "sightseeing"],
      },
    },
    orderBy: { position: "asc" },
  });
  const byCollection = new Map<string, typeof legacy>();
  for (const row of legacy) {
    const list = byCollection.get(row.collection) ?? [];
    list.push(row);
    byCollection.set(row.collection, list);
  }
  const rowsOf = (collection: string) => byCollection.get(collection) ?? [];

  const roomCategories = rowsOf("roomCategories");
  summary.roomCategoriesRead = roomCategories.length;
  const roomNames = new Map<string, string>();
  for (const row of roomCategories) {
    const item = asRecord(row.data);
    roomNames.set(row.externalId, text(item["name"], "Standard"));
    if (item["id"] !== undefined) roomNames.set(String(item["id"]), text(item["name"], "Standard"));
  }
  // Unmapped room categories are reference metadata only (old cats stay read-only).
  if (roomCategories.length > 0 && rowsOf("packageHotelRates").length === 0) {
    summary.skippedRows += roomCategories.length;
  }

  // 3. packageHotelRates -> HotelRate + HotelAllotment
  for (const row of rowsOf("packageHotelRates")) {
    const raw = asRecord(row.data);
    if (!raw || Object.keys(raw).length === 0) {
      summary.skippedRows += 1;
      continue;
    }
    const mapping = mapPackageHotelRate(row.externalId, raw, roomNames);
    const supplierId = await ensureSupplier(mapping.supplierName, mapping.city, "hotel");
    const existing = await db.hotelRate.findFirst({
      where: { organizationId, legacyExternalId: mapping.legacyExternalId },
    });
    let rateId = existing?.id ?? null;
    const rateData = {
      hotelName: mapping.hotelName,
      city: mapping.city,
      country: "",
      roomType: mapping.roomType,
      mealPlan: mapping.mealPlan,
      season: mapping.season,
      seasonFrom: mapping.arrivalWindow.seasonFrom,
      seasonTo: mapping.arrivalWindow.seasonTo,
      validFrom: mapping.validFrom,
      validTo: mapping.validTo,
      costPrice: mapping.costPrice,
      sellingPrice: mapping.sellingPrice,
      currency: "INR",
      basis: "Per room per night",
      cancellation: "",
      supplierName: mapping.supplierName,
      supplierId,
      mealSupplements: "{}",
      occupancyPricing: mapping.occupancyPricing,
      sourceMeta: mapping.sourceMeta,
      legacyExternalId: mapping.legacyExternalId,
      notes: mapping.notes,
      active: mapping.active,
    };
    if (dryRun) {
      if (existing) summary.hotelRates.updated += 1;
      else summary.hotelRates.created += 1;
    } else if (existing) {
      await db.hotelRate.update({ where: { id: existing.id }, data: rateData });
      summary.hotelRates.updated += 1;
    } else {
      const created = await db.hotelRate.create({
        data: { organizationId, ...rateData, createdById: row.createdById ?? null },
      });
      rateId = created.id;
      summary.hotelRates.created += 1;
    }

    if (!mapping.allotment) continue;
    const existingAllotment = rateId
      ? await db.hotelAllotment.findFirst({
          where: {
            organizationId,
            hotelRateId: rateId,
            contractFrom: mapping.allotment.contractFrom,
            contractTo: mapping.allotment.contractTo,
            roomType: mapping.roomType,
          },
        })
      : null;
    if (dryRun) {
      if (existingAllotment) summary.hotelAllotments.updated += 1;
      else summary.hotelAllotments.created += 1;
      continue;
    }
    const allotmentData = {
      hotelName: mapping.hotelName,
      city: mapping.city,
      roomType: mapping.roomType,
      mealPlan: mapping.mealPlan,
      supplierName: mapping.supplierName,
      supplierId,
      hotelRateId: rateId,
      contractFrom: mapping.allotment.contractFrom,
      contractTo: mapping.allotment.contractTo,
      totalRooms: mapping.allotment.totalRooms,
      usedRooms: mapping.allotment.usedRooms,
      costPrice: mapping.costPrice,
      sellingPrice: mapping.sellingPrice,
      currency: "INR",
      releaseDays: 0,
      status: mapping.allotment.status,
      notes: mapping.notes,
    };
    if (existingAllotment) {
      await db.hotelAllotment.update({
        where: { id: existingAllotment.id },
        data: allotmentData,
      });
      summary.hotelAllotments.updated += 1;
    } else {
      await db.hotelAllotment.create({
        data: { organizationId, ...allotmentData },
      });
      summary.hotelAllotments.created += 1;
    }
  }

  // 4. cityTransport (+ vehicleTypes metadata) -> TransportRate
  const vehicleRows = rowsOf("vehicleTypes");
  const vehiclesById = new Map<string, Record<string, unknown>>();
  const vehiclesByName = new Map<string, Record<string, unknown>>();
  const referencedVehicleIds = new Set<string>();
  for (const row of vehicleRows) {
    const item = asRecord(row.data);
    vehiclesById.set(row.externalId, item);
    if (item["id"] !== undefined) vehiclesById.set(String(item["id"]), item);
    vehiclesByName.set(text(item["name"] ?? item["vehicleType"]).toLowerCase(), item);
  }

  for (const row of rowsOf("cityTransport")) {
    const raw = asRecord(row.data);
    const vehicle =
      vehiclesById.get(String(raw["vehicleTypeId"] ?? "")) ??
      vehiclesByName.get(text(raw["vehicleType"]).toLowerCase());
    if (vehicle) referencedVehicleIds.add(String(vehicle["id"] ?? ""));
    const mapping = mapCityTransportRow(row.externalId, raw, vehicle);
    const existing = await db.transportRate.findFirst({
      where: { organizationId, legacyExternalId: mapping.legacyExternalId },
    });
    const data = {
      city: mapping.city,
      vehicleType: mapping.vehicleType,
      vehicleCode: mapping.vehicleCode,
      capacity: mapping.capacity,
      ac: mapping.ac,
      basis: mapping.basis,
      costPrice: mapping.costPrice,
      sellingPrice: mapping.sellingPrice,
      minKmPerDay: mapping.minKmPerDay,
      driverAllowance: mapping.driverAllowance,
      nightHalt: mapping.nightHalt,
      tollParking: mapping.tollParking,
      currency: "INR",
      season: "All year",
      validFrom: null,
      validTo: null,
      active: mapping.active,
      notes: mapping.notes,
      sourceMeta: mapping.sourceMeta,
      legacyExternalId: mapping.legacyExternalId,
    };
    if (dryRun) {
      if (existing) summary.transportRates.updated += 1;
      else summary.transportRates.created += 1;
    } else if (existing) {
      await db.transportRate.update({ where: { id: existing.id }, data });
      summary.transportRates.updated += 1;
    } else {
      await db.transportRate.create({
        data: { organizationId, ...data, createdById: row.createdById ?? null },
      });
      summary.transportRates.created += 1;
    }
  }

  for (const row of vehicleRows) {
    const item = asRecord(row.data);
    const key = String(item["id"] ?? row.externalId);
    if (referencedVehicleIds.has(key)) continue;
    const mapping = mapStandaloneVehicleType(row.externalId, item);
    const existing = await db.transportRate.findFirst({
      where: { organizationId, legacyExternalId: mapping.legacyExternalId },
    });
    const data = {
      city: mapping.city,
      vehicleType: mapping.vehicleType,
      vehicleCode: mapping.vehicleCode,
      capacity: mapping.capacity,
      ac: mapping.ac,
      basis: mapping.basis,
      costPrice: mapping.costPrice,
      sellingPrice: mapping.sellingPrice,
      minKmPerDay: 0,
      driverAllowance: 0,
      nightHalt: 0,
      tollParking: 0,
      currency: "INR",
      season: "All year",
      validFrom: null,
      validTo: null,
      active: mapping.active,
      notes: mapping.notes,
      sourceMeta: mapping.sourceMeta,
      legacyExternalId: mapping.legacyExternalId,
    };
    if (dryRun) {
      if (existing) summary.transportRates.updated += 1;
      else summary.transportRates.created += 1;
    } else if (existing) {
      await db.transportRate.update({ where: { id: existing.id }, data });
      summary.transportRates.updated += 1;
    } else {
      await db.transportRate.create({
        data: { organizationId, ...data, createdById: row.createdById ?? null },
      });
      summary.transportRates.created += 1;
    }
  }

  // 5. sightseeing -> ActivityRate (one row per nested rate card)
  for (const row of rowsOf("sightseeing")) {
    const raw = asRecord(row.data);
    const mappings = mapSightseeingRates(row.externalId, raw);
    for (const mapping of mappings) {
      const existing = await db.activityRate.findFirst({
        where: { organizationId, legacyExternalId: mapping.legacyExternalId },
      });
      const data = {
        name: mapping.name,
        city: mapping.city,
        country: "",
        category: mapping.category,
        description: mapping.description,
        durationHours: mapping.durationHours,
        basis: mapping.basis,
        costPrice: mapping.costPrice,
        sellingPrice: mapping.sellingPrice,
        currency: "INR",
        minPax: mapping.minPax,
        guideIncluded: numberOr(asRecord(mapping.sourceMeta)["guide"], 0) > 0,
        season: mapping.season,
        validFrom: mapping.validFrom,
        validTo: mapping.validTo,
        cancellation: "",
        active: mapping.active,
        notes: `Migrated from legacy sightseeing #${row.externalId}`,
        sourceMeta: mapping.sourceMeta,
        legacyExternalId: mapping.legacyExternalId,
      };
      if (dryRun) {
        if (existing) summary.activityRates.updated += 1;
        else summary.activityRates.created += 1;
      } else if (existing) {
        await db.activityRate.update({ where: { id: existing.id }, data });
        summary.activityRates.updated += 1;
      } else {
        await db.activityRate.create({
          data: { organizationId, ...data, createdById: row.createdById ?? null },
        });
        summary.activityRates.created += 1;
      }
    }
  }

  return summary;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const orgFilter = args.find((arg) => arg.startsWith("--org="))?.slice("--org=".length);
  const db = new PrismaClient({ log: ["warn", "error"] });
  try {
    const organizations = await db.organization.findMany({
      where: orgFilter ? { id: orgFilter } : undefined,
      select: { id: true, name: true },
      orderBy: { createdAt: "asc" },
    });
    if (organizations.length === 0) {
      console.log(orgFilter ? `No organization found with id ${orgFilter}` : "No organizations found");
      return;
    }
    for (const org of organizations) {
      const summary = await migrateInventoryForOrganization(db, org.id, { dryRun });
      console.log(
        `${dryRun ? "[dry-run] " : ""}${org.name} (${org.id}): ` +
          `suppliers +${summary.suppliersFromRecords}/+${summary.suppliersFromRates}, ` +
          `hotelRates +${summary.hotelRates.created}/~${summary.hotelRates.updated}, ` +
          `allotments +${summary.hotelAllotments.created}/~${summary.hotelAllotments.updated}, ` +
          `transportRates +${summary.transportRates.created}/~${summary.transportRates.updated}, ` +
          `activityRates +${summary.activityRates.created}/~${summary.activityRates.updated}, ` +
          `payablesLinked=${summary.payablesLinked}, roomCategories=${summary.roomCategoriesRead}, ` +
          `skipped=${summary.skippedRows}`,
      );
    }
  } finally {
    await db.$disconnect();
  }
}

const invokedDirectly = Boolean(
  process.argv[1] && /migrate-inventory-to-normalized\.(ts|js)$/.test(process.argv[1]),
);
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
