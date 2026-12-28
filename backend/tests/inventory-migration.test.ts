import { describe, expect, it } from "vitest";

const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? "";
const canRun = Boolean(testDatabaseUrl) && /@(localhost|127\.0\.0\.1)[:/]/.test(testDatabaseUrl);

// The migration module pulls in `lib/prisma`, which reads DATABASE_URL when
// first imported. Point it at the test database before any dynamic import
// (same convention as money-db.test.ts).
if (canRun) process.env.DATABASE_URL = testDatabaseUrl;
const loadMigration = () => import("../src/db/migrate-inventory-to-normalized");

describe("legacy inventory mapping", () => {
  it("maps a packageHotelRates row to a hotel rate and allotment", async () => {
    const { mapPackageHotelRate } = await loadMigration();
    const mapping = mapPackageHotelRate(
      "42",
      {
        hotel: "Lake Palace",
        city: "Udaipur",
        roomCategoryId: "7",
        mealPlan: "MAP",
        season: "Peak",
        validFrom: "2026-01-01T00:00:00.000Z",
        validTo: "2026-12-31",
        single: 6000,
        double: 4000,
        triple: 3500,
        allocation: 10,
        sold: 2,
        available: 8,
        markup: 25,
        status: "Active",
      },
      new Map([["7", "Lake View"]]),
    );
    expect(mapping.legacyExternalId).toBe("packageHotelRates:42");
    expect(mapping.roomType).toBe("Lake View");
    expect(mapping.mealPlan).toBe("MAP");
    expect(mapping.validFrom).toBe("2026-01-01");
    expect(mapping.costPrice).toBe(4000);
    expect(mapping.sellingPrice).toBe(5000);
    expect(mapping.allotment).toMatchObject({
      totalRooms: 10,
      usedRooms: 2,
      contractFrom: "2026-01-01",
      contractTo: "2026-12-31",
      status: "Open",
    });
    expect(JSON.parse(mapping.occupancyPricing)).toMatchObject({ single: 6000, double: 4000 });
    expect(JSON.parse(mapping.sourceMeta)).toMatchObject({
      legacyCollection: "packageHotelRates",
      legacyId: 42,
      markupPct: 25,
    });
  });

  it("maps city transport + vehicle type metadata", async () => {
    const { mapCityTransportRow } = await loadMigration();
    const mapping = mapCityTransportRow(
      "3",
      {
        city: "Goa",
        vehicleTypeId: "v1",
        ratePerKm: 22,
        minKmPerDay: 250,
        driverAllowance: 500,
        nightHalt: 300,
        tollParking: 100,
        status: "Active",
      },
      { id: "v1", name: "Innova", code: "INN", capacity: 6, ac: "AC", fuelType: "Diesel" },
    );
    expect(mapping.legacyExternalId).toBe("cityTransport:3");
    expect(mapping.vehicleType).toBe("Innova");
    expect(mapping.capacity).toBe(6);
    expect(mapping.ac).toBe(true);
    expect(mapping.costPrice).toBe(22);
    expect(mapping.minKmPerDay).toBe(250);
    expect(mapping.driverAllowance).toBe(500);
    expect(JSON.parse(mapping.sourceMeta)).toMatchObject({
      legacyCollection: "cityTransport",
      fuelType: "Diesel",
    });
  });

  it("expands one sightseeing item into one activity rate per rate card", async () => {
    const { mapSightseeingRates } = await loadMigration();
    const mappings = mapSightseeingRates("9", {
      name: "Old Goa Churches",
      city: "Goa",
      duration: "Half day",
      category: "Heritage",
      status: "Active",
      rates: [
        {
          id: "r1",
          basis: "Per person",
          perPax: 1200,
          guide: 300,
          season: "All year",
          minPax: 2,
          status: "Active",
        },
        {
          id: "r2",
          basis: "Per vehicle",
          perVehicle: 4000,
          status: "Inactive",
        },
      ],
    });
    expect(mappings).toHaveLength(2);
    expect(mappings[0]).toMatchObject({
      legacyExternalId: "sightseeing:9:r1",
      name: "Old Goa Churches",
      durationHours: 4,
      basis: "Per person",
      costPrice: 1200,
      minPax: 2,
      active: true,
    });
    expect(mappings[1]).toMatchObject({
      legacyExternalId: "sightseeing:9:r2",
      basis: "Per vehicle",
      costPrice: 4000,
      active: false,
    });
  });
});

describe.skipIf(!canRun)("inventory migration against the database", () => {
  it("dry-runs without writing and is idempotent on re-run", async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    const { prisma } = await import("../src/lib/prisma");
    const { migrateInventoryForOrganization } = await loadMigration();

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const organization = await prisma.organization.create({
      data: { name: `Migration test ${suffix}`, slug: `migration-test-${suffix}` },
    });
    const organizationId = organization.id;

    try {
      // Legacy supplier record + legacy inventory rows.
      const legacySupplier = await prisma.record.create({
        data: {
          organizationId,
          moduleId: "suppliers",
          reference: `SUP-${suffix}`,
          name: "Lake Palace",
          email: "ops@lake.test",
          destination: "Udaipur",
          extra: JSON.stringify({ category: "hotel", gstin: "08abcde1234f1z5" }),
        },
      });
      await prisma.payable.create({
        data: {
          organizationId,
          supplierName: "lake palace", // case-insensitive link
          amount: 5000,
          description: "Legacy advance",
        },
      });
      await prisma.inventoryItem.createMany({
        data: [
          {
            organizationId,
            collection: "roomCategories",
            externalId: "7",
            data: JSON.stringify({ id: 7, name: "Lake View", code: "LV" }),
          },
          {
            organizationId,
            collection: "packageHotelRates",
            externalId: "42",
            data: JSON.stringify({
              id: 42,
              hotel: "Lake Palace",
              city: "Udaipur",
              roomCategoryId: 7,
              mealPlan: "MAP",
              season: "Peak",
              validFrom: "2026-01-01",
              validTo: "2026-12-31",
              double: 4000,
              allocation: 10,
              sold: 2,
              available: 8,
              markup: 25,
              status: "Active",
            }),
          },
          {
            organizationId,
            collection: "vehicleTypes",
            externalId: "v1",
            data: JSON.stringify({
              id: "v1",
              name: "Innova",
              code: "INN",
              capacity: 6,
              ac: "AC",
            }),
          },
          {
            organizationId,
            collection: "cityTransport",
            externalId: "3",
            data: JSON.stringify({
              id: 3,
              city: "Goa",
              vehicleTypeId: "v1",
              ratePerKm: 22,
              minKmPerDay: 250,
              status: "Active",
            }),
          },
          {
            organizationId,
            collection: "sightseeing",
            externalId: "9",
            data: JSON.stringify({
              id: 9,
              name: "Old Goa Churches",
              city: "Goa",
              duration: "Half day",
              status: "Active",
              rates: [
                { id: "r1", basis: "Per person", perPax: 1200, guide: 300, status: "Active" },
                { id: "r2", basis: "Per vehicle", perVehicle: 4000, status: "Active" },
              ],
            }),
          },
        ],
      });

      // 1. Dry-run reports counts but writes nothing.
      const dry = await migrateInventoryForOrganization(prisma, organizationId, { dryRun: true });
      expect(dry.suppliersFromRecords).toBe(1);
      expect(dry.hotelRates.created).toBe(1);
      expect(dry.hotelAllotments.created).toBe(1);
      expect(dry.transportRates.created).toBe(1);
      expect(dry.activityRates.created).toBe(2);
      expect(await prisma.supplier.count({ where: { organizationId } })).toBe(0);
      expect(await prisma.hotelRate.count({ where: { organizationId } })).toBe(0);
      expect(await prisma.transportRate.count({ where: { organizationId } })).toBe(0);
      expect(await prisma.activityRate.count({ where: { organizationId } })).toBe(0);

      // 2. First real run creates normalized rows and links suppliers.
      const first = await migrateInventoryForOrganization(prisma, organizationId);
      expect(first.hotelRates.created).toBe(1);
      expect(first.hotelAllotments.created).toBe(1);
      expect(first.transportRates.created).toBe(1);
      expect(first.activityRates.created).toBe(2);
      expect(first.payablesLinked).toBe(1);

      const suppliers = await prisma.supplier.findMany({ where: { organizationId } });
      const hotelSupplier = suppliers.find((row) => row.name === "Lake Palace");
      expect(hotelSupplier).toBeTruthy();
      expect(hotelSupplier!.legacyRecordId).toBe(legacySupplier.id);
      expect(hotelSupplier!.gstin).toBe("08ABCDE1234F1Z5");
      expect(hotelSupplier!.category).toBe("hotel");

      const hotelRate = await prisma.hotelRate.findFirstOrThrow({
        where: { organizationId, legacyExternalId: "packageHotelRates:42" },
      });
      expect(hotelRate.roomType).toBe("Lake View");
      expect(hotelRate.mealPlan).toBe("MAP");
      expect(hotelRate.costPrice).toBe(4000);
      expect(hotelRate.sellingPrice).toBe(5000);
      expect(hotelRate.supplierId).toBe(hotelSupplier!.id);

      const allotment = await prisma.hotelAllotment.findFirstOrThrow({
        where: { organizationId, hotelRateId: hotelRate.id },
      });
      expect(allotment.totalRooms).toBe(10);
      expect(allotment.usedRooms).toBe(2);

      const transport = await prisma.transportRate.findMany({ where: { organizationId } });
      expect(transport).toHaveLength(1);
      expect(transport[0].legacyExternalId).toBe("cityTransport:3");
      expect(transport[0].vehicleType).toBe("Innova");

      const activities = await prisma.activityRate.findMany({
        where: { organizationId },
        orderBy: { legacyExternalId: "asc" },
      });
      expect(activities.map((row) => row.legacyExternalId)).toEqual([
        "sightseeing:9:r1",
        "sightseeing:9:r2",
      ]);
      expect(activities[0].guideIncluded).toBe(true);
      expect(activities[1].guideIncluded).toBe(false);

      const payable = await prisma.payable.findFirstOrThrow({ where: { organizationId } });
      expect(payable.supplierId).toBe(hotelSupplier!.id);

      // Legacy source rows are preserved.
      expect(
        await prisma.inventoryItem.count({
          where: { organizationId, collection: "packageHotelRates" },
        }),
      ).toBe(1);

      // 3. Re-run updates in place, never duplicates.
      const second = await migrateInventoryForOrganization(prisma, organizationId);
      expect(second.hotelRates.created).toBe(0);
      expect(second.hotelRates.updated).toBe(1);
      expect(second.hotelAllotments.created).toBe(0);
      expect(second.hotelAllotments.updated).toBe(1);
      expect(second.transportRates.created).toBe(0);
      expect(second.transportRates.updated).toBe(1);
      expect(second.activityRates.created).toBe(0);
      expect(second.activityRates.updated).toBe(2);
      expect(second.suppliersFromRecords).toBe(0);
      expect(second.suppliersFromRates).toBe(0);

      expect(await prisma.hotelRate.count({ where: { organizationId } })).toBe(1);
      expect(await prisma.hotelAllotment.count({ where: { organizationId } })).toBe(1);
      expect(await prisma.transportRate.count({ where: { organizationId } })).toBe(1);
      expect(await prisma.activityRate.count({ where: { organizationId } })).toBe(2);
    } finally {
      await prisma.organization.delete({ where: { id: organizationId } });
      await prisma.$disconnect();
    }
  }, 60000);
});
