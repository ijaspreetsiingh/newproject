/**
 * Rate validity + meal-plan supplement rules.
 *
 * A rate card is only sellable for the dates and season it was contracted for.
 * The composer asks these pure helpers before offering a rate, and the quote
 * save path re-runs them so a stale browser tab cannot sell an expired rate.
 */

export const MEAL_PLANS = ["EP", "CP", "MAP", "AP"] as const;
export type MealPlan = (typeof MEAL_PLANS)[number];
export const MEAL_PLAN_HIERARCHY: Record<MealPlan, number> = {
  EP: 0,
  CP: 1,
  MAP: 2,
  AP: 3,
};

export function isMealPlan(value: unknown): value is MealPlan {
  return typeof value === "string" && (MEAL_PLANS as readonly string[]).includes(value);
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MM_DD = /^(\d{2})-(\d{2})$/;

/** True for a real calendar date in YYYY-MM-DD form. */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_DATE.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

/** Night dates for a stay (check-out day is not a night). */
export function stayNightDates(checkIn?: string | null, checkOut?: string | null): string[] {
  const start = typeof checkIn === "string" ? checkIn.trim() : "";
  const end = typeof checkOut === "string" ? checkOut.trim() : "";
  if (!isValidIsoDate(start)) return [];
  if (!isValidIsoDate(end)) return [start];
  if (end <= start) return [];
  const nights: string[] = [];
  let cursor = start;
  // Hard ceiling keeps a malformed year from building an unbounded array.
  for (let index = 0; index < 3660 && cursor < end; index += 1) {
    nights.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return nights;
}

export function countNights(checkIn?: string | null, checkOut?: string | null): number {
  return stayNightDates(checkIn, checkOut).length;
}

function parseMonthDay(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  const match = MM_DD.exec(clean);
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return clean;
}

/** Whether a date's MM-DD falls inside a seasonal window (year-wrap aware). */
export function isInSeasonWindow(
  isoDate: string,
  seasonFrom?: string | null,
  seasonTo?: string | null,
): boolean {
  const from = parseMonthDay(seasonFrom);
  const to = parseMonthDay(seasonTo);
  if (!from && !to) return true;
  const mmdd = isoDate.slice(5, 10);
  if (from && to) {
    if (from <= to) return mmdd >= from && mmdd <= to;
    // Wraps across new year (e.g. 11-01 → 02-28).
    return mmdd >= from || mmdd <= to;
  }
  if (from) return mmdd >= from;
  return mmdd <= (to as string);
}

export type ValidityStatus = "valid" | "expired" | "not-yet-valid" | "out-of-season" | "unknown";

export type RateValidityFields = {
  validFrom?: string | null;
  validTo?: string | null;
  seasonFrom?: string | null;
  seasonTo?: string | null;
  season?: string | null;
  cancellation?: string | null;
};

export type RateValidity = {
  status: ValidityStatus;
  /** null when no stay dates were supplied and validity cannot be judged. */
  validForStay: boolean | null;
  warnings: string[];
  nights: number;
  nightDates: string[];
  cancellation: string;
};

/**
 * Checks a rate against every night of a stay.
 *
 * `validFrom` / `validTo` are full dates (YYYY-MM-DD); `seasonFrom` / `seasonTo`
 * are recurring MM-DD windows. No dates at all returns status "unknown" so the
 * composer can still show the rate with a prompt to pick dates.
 */
export function evaluateRateValidity(
  rate: RateValidityFields,
  stay: { checkIn?: string | null; checkOut?: string | null } = {},
): RateValidity {
  const cancellation = String(rate.cancellation ?? "");
  const checkIn = stay.checkIn?.trim() ?? "";
  const checkOut = stay.checkOut?.trim() ?? "";
  const nightDates = stayNightDates(checkIn, checkOut);

  if (!checkIn) {
    return {
      status: "unknown",
      validForStay: null,
      warnings: [],
      nights: 0,
      nightDates: [],
      cancellation,
    };
  }

  if (!isValidIsoDate(checkIn)) {
    return {
      status: "unknown",
      validForStay: false,
      warnings: ["Check-in date is not a valid date (use YYYY-MM-DD)"],
      nights: 0,
      nightDates: [],
      cancellation,
    };
  }
  if (checkOut && !isValidIsoDate(checkOut)) {
    return {
      status: "unknown",
      validForStay: false,
      warnings: ["Check-out date is not a valid date (use YYYY-MM-DD)"],
      nights: 0,
      nightDates: [],
      cancellation,
    };
  }
  if (checkOut && checkOut <= checkIn) {
    return {
      status: "unknown",
      validForStay: false,
      warnings: ["Check-out must be after check-in"],
      nights: 0,
      nightDates: [],
      cancellation,
    };
  }

  const validFrom = rate.validFrom?.trim() || null;
  const validTo = rate.validTo?.trim() || null;
  const seasonFrom = rate.seasonFrom?.trim() || null;
  const seasonTo = rate.seasonTo?.trim() || null;

  let expired = false;
  let notYetValid = false;
  let outOfSeason = false;
  const warnings: string[] = [];

  for (const date of nightDates) {
    if (validTo && date > validTo) expired = true;
    if (validFrom && date < validFrom) notYetValid = true;
    if (seasonFrom || seasonTo) {
      if (!isInSeasonWindow(date, seasonFrom, seasonTo)) outOfSeason = true;
    }
  }

  if (expired) {
    warnings.push(`Rate expired on ${validTo} — stay date ${nightDates[nightDates.length - 1]} is outside validity`);
  }
  if (notYetValid) {
    warnings.push(`Rate is valid from ${validFrom} — stay starts before that`);
  }
  if (outOfSeason) {
    const label = rate.season?.trim() ? `"${rate.season.trim()}"` : "seasonal";
    warnings.push(
      `Stay falls outside the ${label} window (${seasonFrom || "open"} to ${seasonTo || "open"})`,
    );
  }

  const status: ValidityStatus = expired
    ? "expired"
    : notYetValid
      ? "not-yet-valid"
      : outOfSeason
        ? "out-of-season"
        : "valid";

  return {
    status,
    validForStay: status === "valid",
    warnings,
    nights: nightDates.length,
    nightDates,
    cancellation,
  };
}

export type MealSupplementResult = {
  baseMealPlan: MealPlan;
  requestedMealPlan: MealPlan;
  /** Extra cost per person per night over the base plan. */
  supplementPerPersonPerNight: number;
  /** Extra cost applied to a unit priced from the base plan. */
  changesBase: boolean;
};

export function readMealSupplements(raw: unknown): Partial<Record<MealPlan, number>> {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    if (!raw.trim()) return {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const source = parsed as Record<string, unknown>;
  const result: Partial<Record<MealPlan, number>> = {};
  for (const plan of MEAL_PLANS) {
    const value = Number(source[plan]);
    if (Number.isFinite(value) && value >= 0) result[plan] = value;
  }
  return result;
}

/**
 * Resolves a requested meal plan against a rate's base plan and supplement table.
 *
 * Returns an `error` instead of silently charging 0 when the chosen plan has no
 * configured supplement — under-charging an MAP guest is worse than a prompt.
 */
export function resolveMealPlanSupplement(input: {
  baseMealPlan: string;
  requestedMealPlan?: string | null;
  mealSupplements?: unknown;
}): MealSupplementResult & { error?: string } {
  const baseMealPlan = (isMealPlan(input.baseMealPlan) ? input.baseMealPlan : "EP") as MealPlan;
  const requestedRaw = (input.requestedMealPlan ?? "").trim().toUpperCase();
  const requestedMealPlan = (isMealPlan(requestedRaw) ? requestedRaw : baseMealPlan) as MealPlan;

  if (requestedRaw && !isMealPlan(requestedRaw)) {
    return {
      baseMealPlan,
      requestedMealPlan: baseMealPlan,
      supplementPerPersonPerNight: 0,
      changesBase: false,
      error: `Meal plan must be one of ${MEAL_PLANS.join(", ")}`,
    };
  }
  if (requestedMealPlan === baseMealPlan) {
    return {
      baseMealPlan,
      requestedMealPlan,
      supplementPerPersonPerNight: 0,
      changesBase: false,
    };
  }

  const supplements = readMealSupplements(input.mealSupplements);
  const configured = supplements[requestedMealPlan];
  if (configured === undefined) {
    return {
      baseMealPlan,
      requestedMealPlan,
      supplementPerPersonPerNight: 0,
      changesBase: false,
      error: `Meal plan ${requestedMealPlan} is not configured as a supplement on this ${baseMealPlan} rate`,
    };
  }

  return {
    baseMealPlan,
    requestedMealPlan,
    supplementPerPersonPerNight: configured,
    changesBase: configured > 0,
  };
}
