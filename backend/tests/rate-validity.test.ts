import { describe, expect, it } from "vitest";
import {
  countNights,
  evaluateRateValidity,
  isInSeasonWindow,
  isMealPlan,
  isValidIsoDate,
  readMealSupplements,
  resolveMealPlanSupplement,
  stayNightDates,
} from "../src/services/rate-validity";

describe("rate validity", () => {
  it("recognises real ISO calendar dates only", () => {
    expect(isValidIsoDate("2026-01-31")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("31-01-2026")).toBe(false);
    expect(isValidIsoDate("")).toBe(false);
    expect(isValidIsoDate(20260101)).toBe(false);
  });

  it("counts nights and excludes the checkout day", () => {
    expect(stayNightDates("2026-03-10", "2026-03-12")).toEqual(["2026-03-10", "2026-03-11"]);
    expect(countNights("2026-03-10", "2026-03-12")).toBe(2);
    expect(countNights("2026-03-12", "2026-03-12")).toBe(0);
    expect(countNights("2026-03-12", "2026-03-10")).toBe(0);
    expect(stayNightDates("2026-03-10")).toEqual(["2026-03-10"]);
    expect(stayNightDates("", "2026-03-12")).toEqual([]);
  });

  it("matches seasonal windows including year-wrap", () => {
    expect(isInSeasonWindow("2026-04-15", "04-01", "06-30")).toBe(true);
    expect(isInSeasonWindow("2026-07-01", "04-01", "06-30")).toBe(false);
    // Peak season wrapping over new year.
    expect(isInSeasonWindow("2026-12-15", "11-01", "02-28")).toBe(true);
    expect(isInSeasonWindow("2026-01-15", "11-01", "02-28")).toBe(true);
    expect(isInSeasonWindow("2026-06-15", "11-01", "02-28")).toBe(false);
    expect(isInSeasonWindow("2026-06-15", "", "")).toBe(true);
    expect(isInSeasonWindow("2026-06-15", "05-01", "")).toBe(true);
    expect(isInSeasonWindow("2026-06-15", null, "05-31")).toBe(false);
  });

  it("returns unknown when no stay dates are supplied", () => {
    const result = evaluateRateValidity({ validFrom: "2026-01-01", validTo: "2026-12-31" });
    expect(result.status).toBe("unknown");
    expect(result.validForStay).toBeNull();
    expect(result.warnings).toEqual([]);
  });

  it("accepts a stay inside the validity window and season", () => {
    const result = evaluateRateValidity(
      {
        validFrom: "2026-01-01",
        validTo: "2026-12-31",
        seasonFrom: "04-01",
        seasonTo: "06-30",
        season: "Summer",
        cancellation: "Free cancellation up to 48h",
      },
      { checkIn: "2026-05-10", checkOut: "2026-05-12" },
    );
    expect(result.status).toBe("valid");
    expect(result.validForStay).toBe(true);
    expect(result.nights).toBe(2);
    expect(result.cancellation).toBe("Free cancellation up to 48h");
    expect(result.warnings).toEqual([]);
  });

  it("flags expired, not-yet-valid and out-of-season stays with warnings", () => {
    const expired = evaluateRateValidity(
      { validFrom: "2025-01-01", validTo: "2025-12-31", cancellation: "Non-refundable" },
      { checkIn: "2026-02-01", checkOut: "2026-02-03" },
    );
    expect(expired.status).toBe("expired");
    expect(expired.validForStay).toBe(false);
    expect(expired.warnings.join(" ")).toContain("expired");

    const early = evaluateRateValidity(
      { validFrom: "2026-06-01", validTo: "2026-12-31" },
      { checkIn: "2026-05-30", checkOut: "2026-06-01" },
    );
    // 31 May is before validFrom even though 1 June is inside.
    expect(early.status).toBe("not-yet-valid");
    expect(early.validForStay).toBe(false);

    const season = evaluateRateValidity(
      { season: "Peak", seasonFrom: "11-01", seasonTo: "12-31" },
      { checkIn: "2026-06-10", checkOut: "2026-06-11" },
    );
    expect(season.status).toBe("out-of-season");
    expect(season.validForStay).toBe(false);
    expect(season.warnings.join(" ")).toContain("Peak");
  });

  it("rejects malformed stay ranges", () => {
    expect(
      evaluateRateValidity({}, { checkIn: "not-a-date" }).warnings[0],
    ).toContain("Check-in");
    expect(
      evaluateRateValidity({}, { checkIn: "2026-03-10", checkOut: "2026-03-09" }).warnings[0],
    ).toContain("Check-out");
    expect(
      evaluateRateValidity({}, { checkIn: "2026-03-10", checkOut: "oops" }).validForStay,
    ).toBe(false);
  });
});

describe("meal plan supplements", () => {
  it("validates the EP/CP/MAP/AP enum", () => {
    expect(isMealPlan("EP")).toBe(true);
    expect(isMealPlan("MAP")).toBe(true);
    expect(isMealPlan("HB")).toBe(false);
    expect(isMealPlan(null)).toBe(false);
  });

  it("parses supplement tables and ignores invalid entries", () => {
    expect(readMealSupplements('{"CP": 600, "MAP": 1200, "AP": -5, "bogus": 10}')).toEqual({
      CP: 600,
      MAP: 1200,
    });
    expect(readMealSupplements("{not json")).toEqual({});
    expect(readMealSupplements(undefined)).toEqual({});
  });

  it("resolves a configured supplement and refuses an unconfigured plan", () => {
    const same = resolveMealPlanSupplement({ baseMealPlan: "CP", requestedMealPlan: "CP" });
    expect(same.supplementPerPersonPerNight).toBe(0);
    expect(same.error).toBeUndefined();

    const map = resolveMealPlanSupplement({
      baseMealPlan: "CP",
      requestedMealPlan: "MAP",
      mealSupplements: '{"MAP": 1500}',
    });
    expect(map.supplementPerPersonPerNight).toBe(1500);
    expect(map.changesBase).toBe(true);
    expect(map.error).toBeUndefined();

    const missing = resolveMealPlanSupplement({
      baseMealPlan: "EP",
      requestedMealPlan: "AP",
      mealSupplements: '{"CP": 500}',
    });
    expect(missing.error).toContain("not configured");

    const invalid = resolveMealPlanSupplement({ baseMealPlan: "EP", requestedMealPlan: "HB" });
    expect(invalid.error).toContain("Meal plan must be");
  });
});
