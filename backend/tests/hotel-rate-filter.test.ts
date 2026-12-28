import { describe, expect, it } from "vitest";
import { sellingOption, type StayOptionRow } from "../src/modules/hotelRates.routes";

const baseRow = {
  id: "rate_1",
  hotelName: "Lakeview Resort",
  city: "Udaipur",
  country: "India",
  roomType: "Deluxe",
  mealPlan: "CP",
  season: "Summer",
  seasonFrom: "04-01",
  seasonTo: "06-30",
  validFrom: "2026-01-01",
  validTo: "2026-12-31",
  costPrice: 4000,
  sellingPrice: 5000,
  currency: "INR",
  basis: "Per room per night",
  cancellation: "Free cancellation up to 48h",
  supplierName: "Lakeview Resort",
  supplierId: "sup_1",
  mealSupplements: '{"MAP": 1200, "AP": 2200}',
  notes: "",
  active: true,
  sourceMeta: "{}",
  legacyExternalId: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  organizationId: "org_1",
  createdById: null,
  deletedAt: null,
} as unknown as StayOptionRow;

describe("hotel rate quote options", () => {
  it("reports a valid stay with no warnings and base selling price", () => {
    const option = sellingOption(baseRow, {
      checkIn: "2026-05-10",
      checkOut: "2026-05-12",
    });
    expect(option.validForStay).toBe(true);
    expect(option.validityStatus).toBe("valid");
    expect(option.nights).toBe(2);
    expect(option.effectiveMealPlan).toBe("CP");
    expect(option.effectiveSellingPrice).toBe(5000);
    expect(option.mealPlanError).toBeNull();
    expect(option.warnings).toEqual([]);
  });

  it("adds the configured meal supplement to the effective selling price", () => {
    const option = sellingOption(baseRow, {
      checkIn: "2026-05-10",
      checkOut: "2026-05-12",
      mealPlan: "MAP",
    });
    expect(option.mealSupplementPerPersonPerNight).toBe(1200);
    expect(option.effectiveSellingPrice).toBe(6200);
    expect(option.mealPlanError).toBeNull();
    expect(option.mealSupplements).toEqual({ MAP: 1200, AP: 2200 });
  });

  it("flags an unconfigured meal plan as an error and warning", () => {
    const option = sellingOption(baseRow, {
      checkIn: "2026-05-10",
      checkOut: "2026-05-12",
      mealPlan: "EP",
    });
    expect(option.mealPlanError).toContain("not configured");
    expect(option.warnings.join(" ")).toContain("not configured");
    expect(option.effectiveSellingPrice).toBe(5000);
  });

  it("marks stays outside validity or season as not valid for stay", () => {
    const expired = sellingOption(
      { ...baseRow, validTo: "2025-12-31" } as StayOptionRow,
      { checkIn: "2026-05-10", checkOut: "2026-05-12" },
    );
    expect(expired.validForStay).toBe(false);
    expect(expired.validityStatus).toBe("expired");

    const offSeason = sellingOption(baseRow, {
      checkIn: "2026-09-10",
      checkOut: "2026-09-12",
    });
    expect(offSeason.validForStay).toBe(false);
    expect(offSeason.validityStatus).toBe("out-of-season");
  });

  it("warns when the cancellation policy is missing", () => {
    const option = sellingOption(
      { ...baseRow, cancellation: "" } as StayOptionRow,
      { checkIn: "2026-05-10", checkOut: "2026-05-12" },
    );
    expect(option.warnings).toContain("Cancellation policy not specified on this rate");
  });

  it("reports validity status unknown when no stay dates are supplied", () => {
    const option = sellingOption(baseRow, {});
    expect(option.validForStay).toBeNull();
    expect(option.validityStatus).toBe("unknown");
    expect(option.nights).toBe(0);
  });
});
