/**
 * Pricing engine — supplier net → customer selling price.
 *
 * The supplier's price is never the customer's price. This module applies, in
 * order:
 *   1. markup / commission (percent, flat, per passenger or per segment);
 *   2. service fee;
 *   3. discount;
 *   4. GST on the taxable value (5% economy air, 18% business/first, hotel
 *      slabs, service fee);
 *   5. TCS where it applies (overseas packages).
 *
 * Every rupee is returned as its own component, so an invoice line can be
 * generated from the breakup without recomputing anything. Rates live in
 * `DEFAULT_TAX_RULES` and can be overridden per call (or later per workspace)
 * because GST/TCS rates change.
 */
import type {
  CabinClass,
  FareComponent,
  Money,
  PaxType,
  PriceBreakup,
  Offer,
} from "./suppliers/types";

export type PricingProduct = "FLIGHT" | "HOTEL" | "PACKAGE" | "SERVICE_FEE";
export type PricingScope = "DOMESTIC" | "INTERNATIONAL";

export type MarkupRule = {
  name?: string;
  /** "ALL" (or omitted) applies to every product. */
  product?: PricingProduct | "ALL";
  supplierKey?: string;
  scope?: PricingScope | "ALL";
  cabin?: CabinClass | "ALL";
  type: "PERCENT" | "FLAT" | "PER_PAX" | "PER_SEGMENT";
  value: number;
  /** Clamp after calculation. Zero/undefined = no bound. */
  minAmount?: number;
  maxAmount?: number;
  /** Lower number wins when several rules match. Default 100. */
  priority?: number;
};

export type TaxRule = {
  name?: string;
  taxType: "GST" | "TCS";
  product?: PricingProduct | "ALL";
  cabin?: CabinClass | "ALL";
  scope?: PricingScope | "ALL";
  ratePercent: number;
  /** Supplier net ceiling for this slab (for example hotel room ≤ ₹7,500). */
  maxSupplierNet?: number;
  /** Supplier net floor for this slab. */
  minSupplierNet?: number;
  /**
   * TAXABLE_VALUE = supplier net + markup + service fee - discount (default),
   * SUPPLIER_NET = supplier net only, TOTAL = taxable value + GST (TCS only).
   */
  basis?: "TAXABLE_VALUE" | "SUPPLIER_NET" | "TOTAL";
  priority?: number;
};

export type ServiceFee = {
  type: "FLAT" | "PERCENT";
  value: number;
};

export type PricingInput = {
  supplierNet: number;
  currency?: string;
  product: PricingProduct;
  scope?: PricingScope;
  cabin?: CabinClass;
  supplierKey?: string;
  passengers?: { adults: number; children?: number; infants?: number };
  segmentCount?: number;
  markupRules?: MarkupRule[];
  serviceFee?: ServiceFee;
  discount?: number;
  taxRules?: TaxRule[];
};

export type PricingResult = {
  breakup: PriceBreakup;
  appliedMarkup?: MarkupRule;
  appliedTaxes: TaxRule[];
};

/**
 * GST 2.0 slabs in force for Indian travel agencies.
 *   air: 5% economy / 18% business & first
 *   hotel: 5% up to ₹7,500 per night, 18% above
 *   service fee: 18%
 *   TCS: 5% on overseas tour packages
 * These are defaults; callers may pass their own rules.
 */
export const DEFAULT_TAX_RULES: TaxRule[] = [
  {
    name: "GST air economy",
    taxType: "GST",
    product: "FLIGHT",
    cabin: "ECONOMY",
    ratePercent: 5,
    priority: 10,
  },
  {
    name: "GST air premium economy",
    taxType: "GST",
    product: "FLIGHT",
    cabin: "PREMIUM_ECONOMY",
    ratePercent: 5,
    priority: 10,
  },
  {
    name: "GST air business",
    taxType: "GST",
    product: "FLIGHT",
    cabin: "BUSINESS",
    ratePercent: 18,
    priority: 10,
  },
  {
    name: "GST air first",
    taxType: "GST",
    product: "FLIGHT",
    cabin: "FIRST",
    ratePercent: 18,
    priority: 10,
  },
  {
    // Unknown cabin: treat as premium rather than under-charging GST.
    name: "GST air other cabins",
    taxType: "GST",
    product: "FLIGHT",
    cabin: "ALL",
    ratePercent: 18,
    priority: 50,
  },
  {
    name: "GST hotel up to 7500",
    taxType: "GST",
    product: "HOTEL",
    ratePercent: 5,
    maxSupplierNet: 7500,
    priority: 10,
  },
  {
    name: "GST hotel above 7500",
    taxType: "GST",
    product: "HOTEL",
    ratePercent: 18,
    minSupplierNet: 7500.01,
    priority: 20,
  },
  {
    name: "GST service fee",
    taxType: "GST",
    product: "SERVICE_FEE",
    ratePercent: 18,
    priority: 10,
  },
  {
    name: "TCS overseas package",
    taxType: "TCS",
    product: "PACKAGE",
    scope: "INTERNATIONAL",
    ratePercent: 5,
    basis: "TOTAL",
    priority: 10,
  },
];

const round2 = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const money = (amount: number, currency: string): Money => ({
  amount: round2(amount),
  currency,
});

/** Net-only breakup for adapters: search results carry no agency markup yet. */
export function netPriceBreakup(supplierNet: number, currency = "INR"): PriceBreakup {
  const net = round2(Math.max(0, supplierNet));
  return {
    supplierNet: money(net, currency),
    components: [{ type: "BASE_FARE", amount: money(net, currency), label: "Supplier net" }],
    markup: money(0, currency),
    serviceFee: money(0, currency),
    discount: money(0, currency),
    tax: money(0, currency),
    tcs: money(0, currency),
    total: money(net, currency),
    perPax: [{ type: "ADT", total: money(net, currency) }],
  };
}

function matchesMarkup(rule: MarkupRule, input: PricingInput): boolean {
  if (rule.product && rule.product !== "ALL" && rule.product !== input.product) return false;
  if (rule.supplierKey && rule.supplierKey !== (input.supplierKey ?? "")) return false;
  if (rule.scope && rule.scope !== "ALL" && rule.scope !== input.scope) return false;
  if (rule.cabin && rule.cabin !== "ALL" && rule.cabin !== input.cabin) return false;
  return true;
}

function pickMarkupRule(rules: MarkupRule[], input: PricingInput): MarkupRule | undefined {
  return rules
    .filter((rule) => matchesMarkup(rule, input))
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))[0];
}

function matchesTaxRule(rule: TaxRule, input: PricingInput, supplierNet: number): boolean {
  if (rule.product && rule.product !== "ALL" && rule.product !== input.product) return false;
  if (rule.cabin && rule.cabin !== "ALL" && rule.cabin !== input.cabin) return false;
  if (rule.scope && rule.scope !== "ALL" && rule.scope !== input.scope) return false;
  if (rule.maxSupplierNet !== undefined && supplierNet > rule.maxSupplierNet) return false;
  if (rule.minSupplierNet !== undefined && supplierNet < rule.minSupplierNet) return false;
  return true;
}

function pickTaxRule(
  rules: TaxRule[],
  taxType: "GST" | "TCS",
  input: PricingInput,
  supplierNet: number,
): TaxRule | undefined {
  return rules
    .filter((rule) => rule.taxType === taxType && matchesTaxRule(rule, input, supplierNet))
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))[0];
}

/**
 * Calculates the selling price. Amounts are rounded to paise once, after each
 * component, so the printed breakup always adds up to the total.
 */
export function calculateSellingPrice(input: PricingInput): PricingResult {
  const currency = input.currency ?? "INR";
  const supplierNet = round2(Math.max(0, Number.isFinite(input.supplierNet) ? input.supplierNet : 0));

  const adults = Math.max(1, Math.floor(input.passengers?.adults ?? 1));
  const children = Math.max(0, Math.floor(input.passengers?.children ?? 0));
  const infants = Math.max(0, Math.floor(input.passengers?.infants ?? 0));
  const passengers = adults + children + infants;
  const segments = Math.max(1, Math.floor(input.segmentCount ?? 1));

  // ── Markup ────────────────────────────────────────────────────────────────
  const markupRule = pickMarkupRule(input.markupRules ?? [], input);
  let markupAmount = 0;
  if (markupRule) {
    switch (markupRule.type) {
      case "PERCENT":
        markupAmount = (supplierNet * markupRule.value) / 100;
        break;
      case "FLAT":
        markupAmount = markupRule.value;
        break;
      case "PER_PAX":
        markupAmount = markupRule.value * passengers;
        break;
      case "PER_SEGMENT":
        markupAmount = markupRule.value * segments;
        break;
    }
    if (markupRule.minAmount !== undefined) {
      markupAmount = Math.max(markupAmount, markupRule.minAmount);
    }
    if (markupRule.maxAmount !== undefined && markupRule.maxAmount > 0) {
      markupAmount = Math.min(markupAmount, markupRule.maxAmount);
    }
  }
  const markup = round2(Math.max(0, markupAmount));

  // ── Service fee ───────────────────────────────────────────────────────────
  const feeConfig = input.serviceFee;
  const serviceFee = round2(
    Math.max(
      0,
      !feeConfig
        ? 0
        : feeConfig.type === "PERCENT"
          ? (supplierNet * feeConfig.value) / 100
          : feeConfig.value,
    ),
  );

  const discount = round2(Math.min(Math.max(0, input.discount ?? 0), supplierNet + markup + serviceFee));

  // ── GST ───────────────────────────────────────────────────────────────────
  const taxRules = input.taxRules ?? DEFAULT_TAX_RULES;
  const taxableValue = round2(supplierNet + markup + serviceFee - discount);

  const gstRule = pickTaxRule(taxRules, "GST", input, supplierNet);
  const gstBase =
    gstRule?.basis === "SUPPLIER_NET" ? supplierNet : taxableValue;
  const gst = round2(gstRule ? (gstBase * gstRule.ratePercent) / 100 : 0);

  // ── TCS ───────────────────────────────────────────────────────────────────
  const tcsRule = pickTaxRule(taxRules, "TCS", input, supplierNet);
  const tcsBase =
    tcsRule?.basis === "SUPPLIER_NET"
      ? supplierNet
      : tcsRule?.basis === "TOTAL"
        ? round2(taxableValue + gst)
        : taxableValue;
  const tcs = round2(tcsRule ? (tcsBase * tcsRule.ratePercent) / 100 : 0);

  const total = round2(taxableValue + gst + tcs);

  // ── Itemised breakup ──────────────────────────────────────────────────────
  const components: FareComponent[] = [
    { type: "BASE_FARE", amount: money(supplierNet, currency), label: "Supplier net" },
  ];
  if (markup > 0) components.push({ type: "MARKUP", amount: money(markup, currency), label: "Markup" });
  if (serviceFee > 0) {
    components.push({ type: "SERVICE_FEE", amount: money(serviceFee, currency), label: "Service fee" });
  }
  if (discount > 0) {
    components.push({ type: "DISCOUNT", amount: money(-discount, currency), label: "Discount" });
  }
  if (gst > 0) components.push({ type: "GST", amount: money(gst, currency), label: `${gstRule?.ratePercent ?? 0}% GST` });
  if (tcs > 0) components.push({ type: "TCS", amount: money(tcs, currency), label: `${tcsRule?.ratePercent ?? 0}% TCS` });

  const perPaxTotal = passengers > 0 ? round2(total / passengers) : total;
  const perPax: PriceBreakup["perPax"] = [];
  if (adults > 0) perPax.push({ type: "ADT" as PaxType, total: money(perPaxTotal, currency) });
  if (children > 0) perPax.push({ type: "CHD" as PaxType, total: money(perPaxTotal, currency) });
  if (infants > 0) perPax.push({ type: "INF" as PaxType, total: money(perPaxTotal, currency) });

  const breakup: PriceBreakup = {
    supplierNet: money(supplierNet, currency),
    components,
    markup: money(markup, currency),
    serviceFee: money(serviceFee, currency),
    discount: money(discount, currency),
    tax: money(gst, currency),
    tcs: money(tcs, currency),
    total: money(total, currency),
    perPax,
  };

  const appliedTaxes = [gstRule, tcsRule].filter((rule): rule is TaxRule => Boolean(rule));
  return { breakup, appliedMarkup: markupRule, appliedTaxes };
}

/** Re-prices an offer without mutating the adapter's net price. */
export function priceOffer(
  offer: Offer,
  options: Omit<PricingInput, "supplierNet" | "product" | "currency" | "supplierKey"> & {
    product?: PricingProduct;
    currency?: string;
    supplierKey?: string;
  },
): Offer {
  const { breakup } = calculateSellingPrice({
    ...options,
    product: options.product ?? (offer.product === "FLIGHT" ? "FLIGHT" : "HOTEL"),
    supplierNet: offer.price.supplierNet.amount,
    currency: options.currency ?? offer.price.supplierNet.currency,
    supplierKey: options.supplierKey ?? offer.supplier,
  });
  return { ...offer, price: breakup };
}
