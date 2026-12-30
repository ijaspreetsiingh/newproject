/**
 * Server-authoritative quotation pricing.
 *
 * Wraps the generic `pricing.ts` engine and turns each quotation line into a
 * complete, persisted breakdown: supplier net, markup, discount, taxable value,
 * GST split (CGST/SGST vs IGST), TCS and the final customer total. The browser
 * may preview numbers, but only this module decides what is saved.
 *
 * Two input shapes are accepted so old clients keep working:
 *   1. Cost-up line — has `supplierNetCost`. Markup is applied on top of net.
 *   2. Legacy/manual line — has only `rate` (pre-tax selling) and optionally
 *      `taxRate`. `rate` is preserved as the unit selling price.
 */
import { BadRequestError } from "../lib/errors";
import { roundMoney } from "../lib/money";
import {
  calculateSellingPrice,
  type MarkupRule,
  type PricingInput,
  type PricingProduct,
  type PricingScope,
  type TaxRule,
} from "./pricing";
import { stateCodeFromGstin } from "./gst";
import { normaliseGstMode, normaliseStateCode } from "./org-settings";
import { parseJson } from "../lib/utils";

export const PRODUCT_TYPES = [
  "HOTEL",
  "FLIGHT",
  "PACKAGE",
  "TRANSPORT",
  "ACTIVITY",
  "SERVICE_FEE",
  "OTHER",
] as const;
export type QuoteProductType = (typeof PRODUCT_TYPES)[number];

export const MARKUP_TYPES = ["NONE", "PERCENT", "FLAT", "PER_PAX"] as const;
export type MarkupType = (typeof MARKUP_TYPES)[number];

export type QuotePricingSettings = {
  stateCode?: string;
  gstin?: string;
  taxMode?: "intra" | "inter";
  gstPackagePercent?: number;
  gstActivityPercent?: number;
  gstTransportPercent?: number;
  gstOtherPercent?: number;
  gstDefaultPercent?: number;
  tcsPercent?: number;
  cabin?: string;
  hsn?: string;
};

export type QuotePricingContext = {
  currency?: string;
  taxMode?: "intra" | "inter";
  scope?: PricingScope;
  sellerState?: string;
  buyerGstin?: string;
  placeOfSupply?: string;
  pax?: number;
  cabin?: string;
  tcsPercent?: number;
  settings?: QuotePricingSettings;
};

export type PricingLineInput = {
  kind?: "item" | "inclusion" | "exclusion";
  description?: string;
  quantity?: number;
  rate?: number;
  taxRate?: number;
  order?: number;
  productType?: string;
  sourceType?: string;
  sourceId?: string | null;
  supplierId?: string | null;
  hsn?: string;
  currency?: string;
  fxRate?: number;
  supplierNetCost?: number | null;
  markupType?: string;
  markupValue?: number;
  discountPct?: number;
  cabin?: string;
  meta?: Record<string, unknown>;
  /** Line-total add-on to supplier net (e.g. meal supplement), added before markup. */
  extraNetCost?: number;
  warnings?: string[];
};

export type PricedLine = {
  kind: "item" | "inclusion" | "exclusion";
  description: string;
  quantity: number;
  /** Pre-tax selling price per unit. */
  rate: number;
  /** GST rate percentage. */
  taxRate: number;
  /** Inclusive line total (taxable + GST + TCS). Mirrors `totalAmount`. */
  amount: number;
  order: number;
  productType: QuoteProductType;
  sourceType: string;
  sourceId: string | null;
  supplierId: string | null;
  hsn: string;
  currency: string;
  fxRate: number;
  /** Supplier net per unit (tax-exclusive). */
  supplierNetCost: number;
  markupType: MarkupType;
  markupValue: number;
  markupAmount: number;
  discountPct: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcsRate: number;
  tcsAmount: number;
  totalAmount: number;
  taxMode: "intra" | "inter";
  meta: Record<string, unknown>;
  // Non-persisted conveniences used by callers/tests.
  supplierNetTotal: number;
  discountAmount: number;
  gstAmount: number;
  warnings: string[];
};

export type QuoteTotals = {
  supplierNet: number;
  markup: number;
  discount: number;
  taxable: number;
  gst: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcs: number;
  total: number;
};

const finiteNumber = (value: unknown, fallback = 0): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const nonNegative = (value: unknown, fallback = 0): number =>
  Math.max(0, finiteNumber(value, fallback));

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => {
  const clean = typeof value === "string" ? value.trim().toUpperCase() : "";
  return (allowed as readonly string[]).includes(clean) ? (clean as T) : fallback;
};

/** Reads pricing-related keys from `Organization.settings` JSON. */
export function readPricingSettings(raw: unknown): QuotePricingSettings {
  const settings =
    typeof raw === "string"
      ? parseJson<Record<string, unknown>>(raw, {})
      : raw && typeof raw === "object"
        ? (raw as Record<string, unknown>)
        : {};
  const settingsObj =
    settings["settings"] && typeof settings["settings"] === "object"
      ? (settings["settings"] as Record<string, unknown>)
      : settings;
  const pick = (...keys: string[]): number | undefined => {
    for (const key of keys) {
      const value = Number(settingsObj[key]);
      if (Number.isFinite(value) && settingsObj[key] !== undefined && settingsObj[key] !== "") {
        return value;
      }
    }
    return undefined;
  };
  // Nested sections written by Settings → Invoice / About Company take
  // precedence; the legacy top-level keys remain as a fallback.
  const taxSection =
    settingsObj["tax"] && typeof settingsObj["tax"] === "object"
      ? (settingsObj["tax"] as Record<string, unknown>)
      : {};
  const invoiceSection =
    settingsObj["invoice"] && typeof settingsObj["invoice"] === "object"
      ? (settingsObj["invoice"] as Record<string, unknown>)
      : {};
  const aboutSection =
    settingsObj["aboutCompany"] && typeof settingsObj["aboutCompany"] === "object"
      ? (settingsObj["aboutCompany"] as Record<string, unknown>)
      : {};
  const mode =
    normaliseGstMode(taxSection["mode"]) ??
    normaliseGstMode(invoiceSection["gstMode"]) ??
    normaliseGstMode(settingsObj["taxMode"] ?? settingsObj["gstMode"]);
  const rawHsn = String(
    taxSection["hsn"] ?? invoiceSection["hsn"] ?? settingsObj["hsn"] ?? "",
  ).trim();
  const rawState = String(
    settingsObj["stateCode"] ??
      aboutSection["state"] ??
      taxSection["placeOfSupply"] ??
      "",
  ).trim();
  const stateCode = normaliseStateCode(rawState) || rawState;
  return {
    stateCode,
    gstin: String(settingsObj["gstin"] ?? "").trim(),
    taxMode: mode,
    gstPackagePercent: pick("gstPackagePercent", "packageGstPercent"),
    gstActivityPercent: pick("gstActivityPercent"),
    gstTransportPercent: pick("gstTransportPercent"),
    gstOtherPercent: pick("gstOtherPercent"),
    gstDefaultPercent: pick("gstDefaultPercent", "defaultGstRate", "defaultTaxRate"),
    tcsPercent: pick("tcsPercent", "defaultTcsPercent"),
    cabin: typeof settingsObj["cabinClass"] === "string" ? settingsObj["cabinClass"] : undefined,
    ...(rawHsn ? { hsn: rawHsn } : {}),
  };
}

/** Resolves quote-wide trip scope from the record's extra JSON. */
export function resolveQuoteScope(extra: Record<string, unknown> | null | undefined): PricingScope {
  if (!extra) return "DOMESTIC";
  const rawScope = String(extra["scope"] ?? extra["tripScope"] ?? extra["tripType"] ?? "").toUpperCase();
  if (rawScope === "INTERNATIONAL" || rawScope === "INTL" || rawScope === "INT") return "INTERNATIONAL";
  if (extra["international"] === true) return "INTERNATIONAL";
  return "DOMESTIC";
}

/**
 * Intra-state (CGST + SGST) vs inter-state (IGST).
 *
 * Explicit context wins; otherwise compare the seller's state code with the
 * customer's GSTIN state or place of supply. Unknown sides stay intra-state,
 * matching the invoice GST behaviour.
 */
export function resolveQuoteTaxMode(input: {
  sellerState?: string;
  settings?: QuotePricingSettings;
  buyerGstin?: string;
  placeOfSupply?: string;
  forced?: "intra" | "inter";
}): "intra" | "inter" {
  if (input.forced === "inter" || input.forced === "intra") return input.forced;
  if (input.settings?.taxMode) return input.settings.taxMode;
  const seller = (
    input.sellerState ||
    input.settings?.stateCode ||
    stateCodeFromGstin(input.settings?.gstin)
  ).trim();
  const buyer =
    stateCodeFromGstin(input.buyerGstin ?? "") ||
    String(input.placeOfSupply ?? "").trim().slice(0, 2);
  if (seller && buyer && seller !== buyer) return "inter";
  return "intra";
}

function normalizeProduct(value: unknown, fallback: QuoteProductType = "OTHER"): QuoteProductType {
  const clean = typeof value === "string" ? value.trim().toUpperCase() : "";
  return (PRODUCT_TYPES as readonly string[]).includes(clean) ? (clean as QuoteProductType) : fallback;
}

function gstRateForLine(input: {
  productType: QuoteProductType;
  netPerUnit: number;
  explicitTaxRate?: number;
  cabin?: string;
  settings?: QuotePricingSettings;
}): number {
  const { productType, netPerUnit, settings } = input;
  switch (productType) {
    case "HOTEL":
      // GST 2.0: 5% per room night up to ₹7,500, 18% above. Use the per-unit
      // (room/night) value, not the line total.
      return netPerUnit <= 7500 ? 5 : 18;
    case "FLIGHT": {
      const cabin = String(input.cabin ?? settings?.cabin ?? "ECONOMY").toUpperCase();
      return cabin === "BUSINESS" || cabin === "FIRST" ? 18 : 5;
    }
    case "PACKAGE":
      return settings?.gstPackagePercent ?? 5;
    case "SERVICE_FEE":
      return 18;
    case "ACTIVITY":
      return settings?.gstActivityPercent ?? 5;
    case "TRANSPORT":
      return settings?.gstTransportPercent ?? 5;
    case "OTHER":
    default: {
      if (input.explicitTaxRate !== undefined && Number.isFinite(input.explicitTaxRate)) {
        return Math.min(100, Math.max(0, input.explicitTaxRate));
      }
      return settings?.gstOtherPercent ?? settings?.gstDefaultPercent ?? 0;
    }
  }
}

function pricingProductFor(productType: QuoteProductType): PricingProduct {
  switch (productType) {
    case "HOTEL":
      return "HOTEL";
    case "FLIGHT":
      return "FLIGHT";
    case "SERVICE_FEE":
      return "SERVICE_FEE";
    default:
      return "PACKAGE";
  }
}

function buildTaxRules(input: {
  product: PricingProduct;
  gstRate: number;
  tcsRate: number;
  tcsApplicable: boolean;
}): TaxRule[] {
  const rules: TaxRule[] = [
    {
      name: "Quote GST",
      taxType: "GST",
      product: input.product,
      ratePercent: input.gstRate,
      priority: 1,
    },
  ];
  if (input.tcsApplicable && input.tcsRate > 0) {
    rules.push({
      name: "Quote TCS",
      taxType: "TCS",
      product: input.product,
      scope: "INTERNATIONAL",
      ratePercent: input.tcsRate,
      basis: "TOTAL",
      priority: 1,
    });
  }
  return rules;
}

function splitGst(gst: number, taxMode: "intra" | "inter") {
  if (taxMode === "inter") {
    return { cgst: 0, sgst: 0, igst: roundMoney(gst) };
  }
  const cgst = roundMoney(gst / 2);
  return { cgst, sgst: roundMoney(gst - cgst), igst: 0 };
}

/** Prices one quotation line. Pure and deterministic. */
export function priceQuoteLine(
  input: PricingLineInput,
  context: QuotePricingContext = {},
): PricedLine {
  const kind: PricedLine["kind"] =
    input.kind === "inclusion" || input.kind === "exclusion" ? input.kind : "item";
  const description = String(input.description ?? "").trim().slice(0, 300);
  const order = Math.max(0, Math.floor(finiteNumber(input.order, 0)));
  const quantity = Math.max(0, finiteNumber(input.quantity, 1));
  const productType = normalizeProduct(input.productType);
  const sourceType = String(input.sourceType ?? "manual").trim() || "manual";
  const sourceId = input.sourceId ? String(input.sourceId) : null;
  const supplierId = input.supplierId ? String(input.supplierId) : null;
  const hsn = String(input.hsn ?? context.settings?.hsn ?? "").trim();
  const currency = String(input.currency || context.currency || "INR").toUpperCase();
  const fxRate = Math.max(0, finiteNumber(input.fxRate, 1)) || 1;
  const meta = input.meta && typeof input.meta === "object" ? { ...input.meta } : {};
  const warnings = [
    ...(Array.isArray(input.warnings) ? input.warnings.map(String) : []),
    ...(Array.isArray(meta["warnings"]) ? (meta["warnings"] as unknown[]).map(String) : []),
  ];

  const settings = context.settings ?? {};
  const taxMode = resolveQuoteTaxMode({
    sellerState: context.sellerState,
    settings,
    buyerGstin: context.buyerGstin,
    placeOfSupply: context.placeOfSupply,
    forced: context.taxMode,
  });

  // Inclusions/exclusions are descriptive rows — never priced.
  if (kind !== "item") {
    const empty: PricedLine = {
      kind,
      description,
      quantity,
      rate: 0,
      taxRate: 0,
      amount: 0,
      order,
      productType,
      sourceType,
      sourceId,
      supplierId,
      hsn,
      currency,
      fxRate,
      supplierNetCost: 0,
      markupType: "NONE",
      markupValue: 0,
      markupAmount: 0,
      discountPct: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      tcsRate: 0,
      tcsAmount: 0,
      totalAmount: 0,
      taxMode,
      meta,
      supplierNetTotal: 0,
      discountAmount: 0,
      gstAmount: 0,
      warnings,
    };
    return empty;
  }

  const discountPct = Math.min(100, nonNegative(input.discountPct, 0));
  const costUp = input.supplierNetCost !== undefined && input.supplierNetCost !== null;
  const supplierNetCost = costUp ? nonNegative(input.supplierNetCost, 0) : 0;
  const lineRate = nonNegative(input.rate, 0);
  const extraNetCost = nonNegative(input.extraNetCost, 0);

  const markupType: MarkupType =
    input.markupType === undefined
      ? "NONE"
      : (oneOf(input.markupType, MARKUP_TYPES, "NONE") as MarkupType);
  const markupValue = nonNegative(input.markupValue, 0);

  // The base each line starts from.
  const sellingBaseTotal = roundMoney(quantity * lineRate);
  const netTotal = costUp
    ? roundMoney(supplierNetCost * quantity + extraNetCost)
    : sellingBaseTotal;

  const explicitTaxRate =
    input.taxRate === undefined || input.taxRate === null
      ? undefined
      : Math.min(100, nonNegative(input.taxRate, 0));
  const netPerUnit = costUp
    ? supplierNetCost
    : quantity > 0
      ? roundMoney(netTotal / quantity)
      : netTotal;
  const gstRate = gstRateForLine({
    productType,
    netPerUnit,
    explicitTaxRate,
    cabin: input.cabin ?? (typeof meta["cabin"] === "string" ? (meta["cabin"] as string) : undefined),
    settings: { ...settings, cabin: context.cabin ?? settings.cabin },
  });

  const tcsExplicit = meta["tcsApplicable"] === true || meta["tcsApplicable"] === "true";
  const international = (context.scope ?? "DOMESTIC") === "INTERNATIONAL";
  const tcsApplies =
    productType === "PACKAGE" && (tcsExplicit || international) && (meta["tcsApplicable"] !== false);
  const tcsPercent = costUp || productType === "PACKAGE"
    ? nonNegative(context.tcsPercent ?? settings.tcsPercent ?? 5, 5)
    : 0;
  const tcsRate = tcsApplies ? tcsPercent : 0;

  const pax = Math.max(
    1,
    Math.floor(
      nonNegative(
        meta["pax"] ?? context.pax ?? quantity,
        quantity > 0 ? quantity : 1,
      ),
    ),
  );
  const mappedProduct = pricingProductFor(productType);
  const taxRules = buildTaxRules({
    product: mappedProduct,
    gstRate,
    tcsRate,
    tcsApplicable: tcsApplies,
  });
  const effectiveScope: PricingScope = tcsApplies ? "INTERNATIONAL" : (context.scope ?? "DOMESTIC");

  // Discount applies on the selling base (net + markup) after markup.
  // calculateSellingPrice takes a rupee discount, so estimate markup first via
  // a dry call without discount — or compute directly. Doing the arithmetic
  // here keeps the discount base explicit and avoids ordering surprises.
  let markupAmount = 0;
  if (costUp && markupType !== "NONE" && markupValue > 0) {
    if (markupType === "PERCENT") markupAmount = roundMoney((netTotal * markupValue) / 100);
    else if (markupType === "FLAT") markupAmount = roundMoney(markupValue);
    else if (markupType === "PER_PAX") markupAmount = roundMoney(markupValue * pax);
  }
  const discountAmount = costUp
    ? roundMoney(Math.min(netTotal + markupAmount, (netTotal + markupAmount) * (discountPct / 100)))
    : roundMoney((sellingBaseTotal * discountPct) / 100);

  let calculationInput: PricingInput;
  if (costUp) {
    // `calculateSellingPrice` treats supplierNet as the pre-tax selling base
    // when markupRules is empty, so feed it net + markup to tax the margin too.
    calculationInput = {
      supplierNet: roundMoney(netTotal + markupAmount),
      currency,
      product: mappedProduct,
      scope: effectiveScope,
      cabin: (input.cabin ?? context.cabin ?? "ECONOMY") as never,
      passengers: { adults: pax },
      // Use the tenant's configured rules only; markup is already explicit.
      markupRules: [] as MarkupRule[],
      discount: discountAmount,
      taxRules,
    };
  } else {
    // Legacy/manual: `rate` is pre-tax selling. Taxable is qty*rate minus
    // discount; feeding it as supplierNet gives GST/TCS with zero markup.
    const taxableBase = roundMoney(Math.max(0, sellingBaseTotal - discountAmount));
    calculationInput = {
      supplierNet: taxableBase,
      currency,
      product: mappedProduct,
      scope: effectiveScope,
      cabin: (input.cabin ?? context.cabin ?? "ECONOMY") as never,
      passengers: { adults: pax },
      markupRules: [] as MarkupRule[],
      discount: 0,
      taxRules,
    };
  }

  const { breakup } = calculateSellingPrice(calculationInput);
  const gstAmount = roundMoney(breakup.tax.amount);
  const tcsAmount = tcsApplies ? roundMoney(breakup.tcs.amount) : 0;
  const taxableValue = costUp
    ? roundMoney(netTotal + markupAmount - discountAmount)
    : roundMoney(Math.max(0, sellingBaseTotal - discountAmount));
  const totalAmount = roundMoney(taxableValue + gstAmount + tcsAmount);
  const split = splitGst(gstAmount, taxMode);
  const rate = quantity > 0 ? roundMoney(taxableValue / quantity) : costUp ? roundMoney(supplierNetCost + markupValue) : lineRate;

  const storedMarkupAmount = costUp ? markupAmount : 0;

  return {
    kind,
    description,
    quantity,
    rate,
    taxRate: gstRate,
    amount: totalAmount,
    order,
    productType,
    sourceType,
    sourceId,
    supplierId,
    hsn,
    currency,
    fxRate,
    supplierNetCost,
    markupType,
    markupValue,
    markupAmount: storedMarkupAmount,
    discountPct,
    taxableValue,
    cgst: split.cgst,
    sgst: split.sgst,
    igst: split.igst,
    tcsRate,
    tcsAmount,
    totalAmount,
    taxMode,
    meta: {
      ...meta,
      ...(discountAmount > 0 ? { discountAmount } : {}),
      ...(warnings.length ? { warnings } : {}),
    },
    supplierNetTotal: costUp ? netTotal : 0,
    discountAmount,
    gstAmount,
    warnings,
  };
}

export function priceQuoteLines(
  inputs: PricingLineInput[],
  context: QuotePricingContext = {},
): PricedLine[] {
  return inputs.map((input, index) =>
    priceQuoteLine({ ...input, order: input.order ?? index }, context),
  );
}

type LineLike = {
  kind?: string | null;
  supplierNetCost?: unknown;
  quantity?: unknown;
  markupAmount?: unknown;
  discountPct?: unknown;
  discountAmount?: unknown;
  rate?: unknown;
  taxableValue?: unknown;
  taxRate?: unknown;
  gstAmount?: unknown;
  cgst?: unknown;
  sgst?: unknown;
  igst?: unknown;
  tcsAmount?: unknown;
  totalAmount?: unknown;
  amount?: unknown;
  meta?: unknown;
};

/** Aggregates persisted or freshly priced line items into quote totals. */
export function summarizePricedLines(lines: LineLike[]): QuoteTotals {
  const totals: QuoteTotals = {
    supplierNet: 0,
    markup: 0,
    discount: 0,
    taxable: 0,
    gst: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    tcs: 0,
    total: 0,
  };
  for (const line of lines) {
    if ((line.kind ?? "item") !== "item") continue;
    const quantity = nonNegative(line.quantity, 1);
    const meta =
      typeof line.meta === "string"
        ? parseJson<Record<string, unknown>>(line.meta, {})
        : line.meta && typeof line.meta === "object"
          ? (line.meta as Record<string, unknown>)
          : {};
    const extraNet =
      finiteNumber(meta["mealSupplementTotal"], 0) + finiteNumber(meta["extraNetCost"], 0);
    const supplierNet = roundMoney(finiteNumber(line.supplierNetCost, 0) * quantity + Math.max(0, extraNet));
    const markup = roundMoney(finiteNumber(line.markupAmount, 0));
    const discountPctValue = finiteNumber(line.discountPct, 0);
    const discount =
      line.discountAmount !== undefined
        ? roundMoney(finiteNumber(line.discountAmount, 0))
        : meta["discountAmount"] !== undefined
          ? roundMoney(finiteNumber(meta["discountAmount"], 0))
          : discountPctValue > 0 && discountPctValue < 100
            ? roundMoney(
                (finiteNumber(line.taxableValue, 0) * discountPctValue) / (100 - discountPctValue),
              )
            : 0;
    const taxable =
      line.taxableValue !== undefined
        ? roundMoney(finiteNumber(line.taxableValue, 0))
        : roundMoney(
            line.totalAmount !== undefined
              ? finiteNumber(line.totalAmount, 0) -
                  finiteNumber(line.gstAmount, 0) -
                  finiteNumber(line.tcsAmount, 0)
              : finiteNumber(line.amount, 0) -
                  finiteNumber(line.gstAmount, 0) -
                  finiteNumber(line.tcsAmount, 0),
          );
    const cgst = roundMoney(finiteNumber(line.cgst, 0));
    const sgst = roundMoney(finiteNumber(line.sgst, 0));
    const igst = roundMoney(finiteNumber(line.igst, 0));
    const gst =
      line.gstAmount !== undefined ? roundMoney(finiteNumber(line.gstAmount, 0)) : roundMoney(cgst + sgst + igst);
    const tcs = roundMoney(finiteNumber(line.tcsAmount, 0));
    const total =
      line.totalAmount !== undefined
        ? roundMoney(finiteNumber(line.totalAmount, 0))
        : roundMoney(finiteNumber(line.amount, 0));

    totals.supplierNet = roundMoney(totals.supplierNet + supplierNet);
    totals.markup = roundMoney(totals.markup + markup);
    totals.discount = roundMoney(totals.discount + discount);
    totals.taxable = roundMoney(totals.taxable + taxable);
    totals.gst = roundMoney(totals.gst + gst);
    totals.cgst = roundMoney(totals.cgst + cgst);
    totals.sgst = roundMoney(totals.sgst + sgst);
    totals.igst = roundMoney(totals.igst + igst);
    totals.tcs = roundMoney(totals.tcs + tcs);
    totals.total = roundMoney(totals.total + total);
  }
  return totals;
}

/** Maps a legacy composer `extra.quoteItems` row to the normalized line input. */
export function normalizeLegacyQuoteItem(raw: unknown, index = 0): PricingLineInput | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const description = String(
    item["description"] ?? item["label"] ?? item["name"] ?? `Item ${index + 1}`,
  ).trim();
  if (!description) return null;
  const quantity = item["quantity"] ?? item["qty"] ?? 1;
  const rate = item["rate"] ?? item["sellingPrice"] ?? item["price"] ?? 0;
  const taxRate = item["taxRate"] ?? item["gstRate"] ?? item["gstPercent"];
  const meta =
    item["meta"] && typeof item["meta"] === "object"
      ? (item["meta"] as Record<string, unknown>)
      : {};
  return {
    kind: "item",
    description,
    quantity: nonNegative(quantity, 1),
    rate: nonNegative(rate, 0),
    taxRate: taxRate === undefined || taxRate === null || taxRate === "" ? undefined : nonNegative(taxRate, 0),
    order: index,
    productType: typeof item["productType"] === "string" ? (item["productType"] as string) : "OTHER",
    sourceType: typeof item["sourceType"] === "string" ? (item["sourceType"] as string) : "manual",
    sourceId: typeof item["sourceId"] === "string" ? (item["sourceId"] as string) : null,
    supplierId: typeof item["supplierId"] === "string" ? (item["supplierId"] as string) : null,
    hsn: typeof item["hsn"] === "string" ? (item["hsn"] as string) : "",
    supplierNetCost:
      item["supplierNetCost"] === undefined || item["supplierNetCost"] === null
        ? null
        : nonNegative(item["supplierNetCost"], 0),
    markupType: typeof item["markupType"] === "string" ? (item["markupType"] as string) : undefined,
    markupValue:
      item["markupValue"] === undefined ? undefined : nonNegative(item["markupValue"], 0),
    discountPct:
      item["discountPct"] === undefined ? undefined : nonNegative(item["discountPct"], 0),
    cabin: typeof item["cabin"] === "string" ? (item["cabin"] as string) : undefined,
    meta,
  };
}

export function normalizeLegacyQuoteItems(raw: unknown): PricingLineInput[] {
  let list: unknown = raw;
  if (typeof raw === "string") list = parseJson<unknown>(raw, []);
  if (!Array.isArray(list)) return [];
  return list
    .map((item, index) => normalizeLegacyQuoteItem(item, index))
    .filter((item): item is PricingLineInput => item !== null);
}

/** Legacy/PDF-compatible `extra.quoteItems` row (never carries supplier cost). */
export function pricedLineToLegacyQuoteItem(line: PricedLine): Record<string, unknown> {
  return {
    label: line.description,
    hsn: line.hsn,
    qty: line.quantity,
    rate: line.rate,
    gstRate: line.taxRate,
    productType: line.productType,
    sourceType: line.sourceType,
    sourceId: line.sourceId ?? "",
    supplierId: line.supplierId ?? "",
    taxableValue: line.taxableValue,
    cgst: line.cgst,
    sgst: line.sgst,
    igst: line.igst,
    tcs: line.tcsAmount,
    total: line.totalAmount,
    ...(line.kind !== "item" ? { kind: line.kind } : {}),
    ...(line.warnings.length ? { warnings: line.warnings } : {}),
  };
}

/** Validates the sum of a quote before saving (used by tests and callers). */
export function assertFiniteTotals(totals: QuoteTotals): void {
  for (const [key, value] of Object.entries(totals)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestError(`Invalid quote total for ${key}`);
    }
  }
}
