/**
 * DB-aware preparation of quotation lines before pricing.
 *
 * When a line was picked from a master rate (hotel / activity / transport), the
 * server re-reads that rate row: it trusts the master's cost — never a cost
 * posted by the browser — re-checks stay-date/season validity, validates the
 * requested meal plan supplement and attaches warnings to the saved line.
 */
import { prisma, type Tx } from "../lib/prisma";
import { roundMoney } from "../lib/money";
import { BadRequestError } from "../lib/errors";
import {
  countNights,
  evaluateRateValidity,
  readMealSupplements,
  resolveMealPlanSupplement,
} from "./rate-validity";
import type { PricingLineInput, QuotePricingContext } from "./quote-pricing";

type Db = Tx | typeof prisma;

function deriveMarkup(cost: number, selling: number): {
  markupType: "NONE" | "PERCENT" | "FLAT";
  markupValue: number;
  discountPct: number;
} {
  if (!(selling > 0)) return { markupType: "NONE", markupValue: 0, discountPct: 0 };
  if (selling >= cost) {
    if (cost > 0) {
      return {
        markupType: "PERCENT",
        markupValue: roundMoney(((selling - cost) / cost) * 100),
        discountPct: 0,
      };
    }
    return { markupType: "FLAT", markupValue: roundMoney(selling), discountPct: 0 };
  }
  const discountPct = cost > 0 ? Math.min(100, roundMoney(((cost - selling) / cost) * 100)) : 0;
  return { markupType: "NONE", markupValue: 0, discountPct };
}

function hasExplicitMarkup(line: PricingLineInput): boolean {
  return (
    line.markupType !== undefined &&
    String(line.markupType).trim() !== "" &&
    line.markupValue !== undefined
  );
}

export async function prepareQuoteLines(args: {
  db?: Db;
  organizationId: string;
  lines: PricingLineInput[];
  context: QuotePricingContext;
  allowInvalidRates?: boolean;
}): Promise<PricingLineInput[]> {
  const db = args.db ?? prisma;
  const prepared: PricingLineInput[] = [];

  for (const raw of args.lines) {
    const kind = raw.kind === "inclusion" || raw.kind === "exclusion" ? raw.kind : "item";
    if (kind !== "item") {
      prepared.push({ ...raw, kind });
      continue;
    }
    const line: PricingLineInput = { ...raw, meta: { ...(raw.meta ?? {}) } };
    const meta = line.meta as Record<string, unknown>;
    const sourceType = String(line.sourceType ?? "manual");
    const sourceId = line.sourceId ? String(line.sourceId) : null;

    if (sourceType === "hotel_rate" && sourceId) {
      const rate = await db.hotelRate.findFirst({
        where: { id: sourceId, organizationId: args.organizationId, deletedAt: null },
      });
      if (!rate || !rate.active) {
        throw new BadRequestError("The selected hotel rate is no longer available");
      }
      const checkIn = typeof meta["checkIn"] === "string" ? (meta["checkIn"] as string) : null;
      const checkOut = typeof meta["checkOut"] === "string" ? (meta["checkOut"] as string) : null;
      const validity = evaluateRateValidity(
        {
          validFrom: rate.validFrom,
          validTo: rate.validTo,
          seasonFrom: (rate as unknown as { seasonFrom?: string }).seasonFrom ?? "",
          seasonTo: (rate as unknown as { seasonTo?: string }).seasonTo ?? "",
          season: rate.season,
          cancellation: rate.cancellation,
        },
        { checkIn, checkOut },
      );
      const overrideValidity =
        meta["overrideValidity"] === true || meta["overrideValidity"] === "true";
      if (validity.validForStay === false && !overrideValidity && !args.allowInvalidRates) {
        throw new BadRequestError(
          `${rate.hotelName} ${rate.roomType}: ${validity.warnings.join("; ")}`,
        );
      }
      const requestedMealPlan =
        typeof meta["mealPlan"] === "string" ? (meta["mealPlan"] as string) : "";
      const meal = resolveMealPlanSupplement({
        baseMealPlan: rate.mealPlan,
        requestedMealPlan,
        mealSupplements:
          (rate as unknown as { mealSupplements?: string }).mealSupplements ?? readMealSupplements({}),
      });
      if (meal.error) {
        throw new BadRequestError(`${rate.hotelName} ${rate.roomType}: ${meal.error}`);
      }
      const nights =
        Number(meta["nights"]) > 0
          ? Math.floor(Number(meta["nights"]))
          : validity.nights || countNights(checkIn, checkOut) || 1;
      const pax =
        Number(meta["pax"]) > 0
          ? Math.floor(Number(meta["pax"]))
          : Math.max(1, Number(args.context.pax ?? 1));
      const supplementTotal = roundMoney(meal.supplementPerPersonPerNight * pax * nights);

      line.productType = line.productType ?? "HOTEL";
      line.sourceType = "hotel_rate";
      line.supplierId = line.supplierId ?? ((rate as unknown as { supplierId?: string }).supplierId ?? null);
      line.currency = line.currency || rate.currency;
      line.supplierNetCost = rate.costPrice;
      if (!line.description) line.description = `${rate.hotelName} — ${rate.roomType}`;
      if (!line.hsn) line.hsn = "";
      if (!hasExplicitMarkup(raw)) {
        const derived = deriveMarkup(rate.costPrice, rate.sellingPrice);
        line.markupType = derived.markupType;
        line.markupValue = derived.markupValue;
        line.discountPct = line.discountPct ?? derived.discountPct;
      }
      line.extraNetCost = roundMoney((line.extraNetCost ?? 0) + supplementTotal);
      const warnings = [...validity.warnings];
      meta["validity"] = {
        status: validity.status,
        validForStay: validity.validForStay,
        nights: validity.nights || nights,
        cancellation: validity.cancellation || rate.cancellation,
      };
      meta["effectiveMealPlan"] = meal.requestedMealPlan;
      meta["baseMealPlan"] = meal.baseMealPlan;
      meta["nights"] = nights;
      meta["pax"] = pax;
      if (meal.supplementPerPersonPerNight > 0) {
        meta["mealSupplement"] = {
          plan: meal.requestedMealPlan,
          perPersonPerNight: meal.supplementPerPersonPerNight,
          pax,
          nights,
          total: supplementTotal,
        };
        meta["mealSupplementTotal"] = supplementTotal;
      }
      if (warnings.length > 0) meta["warnings"] = warnings;
      line.meta = meta;
      line.warnings = warnings;
      prepared.push(line);
      continue;
    }

    if ((sourceType === "activity_rate" || sourceType === "transport_rate") && sourceId) {
      const isActivity = sourceType === "activity_rate";
      const rate = isActivity
        ? await db.activityRate.findFirst({
            where: { id: sourceId, organizationId: args.organizationId, deletedAt: null },
          })
        : await db.transportRate.findFirst({
            where: { id: sourceId, organizationId: args.organizationId, deletedAt: null },
          });
      if (!rate || !rate.active) {
        throw new BadRequestError(
          `The selected ${isActivity ? "activity" : "transport"} rate is no longer available`,
        );
      }
      const checkIn = typeof meta["checkIn"] === "string" ? (meta["checkIn"] as string) : null;
      const checkOut = typeof meta["checkOut"] === "string" ? (meta["checkOut"] as string) : null;
      const validity = evaluateRateValidity(
        { validFrom: rate.validFrom, validTo: rate.validTo, season: rate.season },
        { checkIn, checkOut },
      );
      const overrideValidity =
        meta["overrideValidity"] === true || meta["overrideValidity"] === "true";
      if (validity.validForStay === false && !overrideValidity && !args.allowInvalidRates) {
        throw new BadRequestError(
          `${(rate as unknown as { name?: string; vehicleType?: string }).name ?? (rate as unknown as { vehicleType?: string }).vehicleType ?? "Rate"}: ${validity.warnings.join("; ")}`,
        );
      }
      line.productType = line.productType ?? (isActivity ? "ACTIVITY" : "TRANSPORT");
      line.sourceType = sourceType;
      line.supplierId = line.supplierId ?? ((rate as unknown as { supplierId?: string }).supplierId ?? null);
      line.currency = line.currency || rate.currency;
      line.supplierNetCost = rate.costPrice;
      if (!line.description) {
        const label = isActivity
          ? String((rate as unknown as { name?: string }).name ?? "Activity")
          : String((rate as unknown as { vehicleType?: string }).vehicleType ?? "Transport");
        line.description = label;
      }
      if (!hasExplicitMarkup(raw)) {
        const derived = deriveMarkup(rate.costPrice, rate.sellingPrice);
        line.markupType = derived.markupType;
        line.markupValue = derived.markupValue;
        line.discountPct = line.discountPct ?? derived.discountPct;
      }
      if (validity.warnings.length > 0) {
        meta["warnings"] = [...validity.warnings];
        line.warnings = validity.warnings;
      }
      meta["validity"] = {
        status: validity.status,
        validForStay: validity.validForStay,
        nights: validity.nights,
      };
      line.meta = meta;
      prepared.push(line);
      continue;
    }

    prepared.push(line);
  }

  return prepared;
}
