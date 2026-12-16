import { describe, expect, it } from "vitest";
import {
  calculateSellingPrice,
  netPriceBreakup,
  priceOffer,
  type MarkupRule,
} from "../src/services/pricing";
import type { Offer } from "../src/services/suppliers/types";

const markup10: MarkupRule = {
  name: "Retail 10%",
  product: "FLIGHT",
  type: "PERCENT",
  value: 10,
};

describe("pricing engine", () => {
  it("adds markup, service fee and 5% GST for economy air", () => {
    const { breakup, appliedMarkup, appliedTaxes } = calculateSellingPrice({
      supplierNet: 5000,
      currency: "INR",
      product: "FLIGHT",
      scope: "DOMESTIC",
      cabin: "ECONOMY",
      passengers: { adults: 1 },
      markupRules: [markup10],
      serviceFee: { type: "FLAT", value: 200 },
    });

    expect(appliedMarkup?.name).toBe("Retail 10%");
    expect(breakup.supplierNet.amount).toBe(5000);
    expect(breakup.markup.amount).toBe(500);
    expect(breakup.serviceFee.amount).toBe(200);
    // Taxable value 5,700 × 5%
    expect(breakup.tax.amount).toBe(285);
    expect(breakup.tcs.amount).toBe(0);
    expect(breakup.total.amount).toBe(5985);
    expect(appliedTaxes.map((rule) => rule.ratePercent)).toContain(5);

    // Every rupee has its own component, and they add up to the total.
    const componentTotal = breakup.components.reduce(
      (sum, component) => sum + component.amount.amount,
      0,
    );
    expect(componentTotal).toBeCloseTo(5985, 2);
    expect(breakup.components.map((component) => component.type)).toEqual([
      "BASE_FARE",
      "MARKUP",
      "SERVICE_FEE",
      "GST",
    ]);
  });

  it("charges 18% GST on business class", () => {
    const { breakup } = calculateSellingPrice({
      supplierNet: 5000,
      product: "FLIGHT",
      cabin: "BUSINESS",
      passengers: { adults: 1 },
    });
    expect(breakup.tax.amount).toBe(900);
    expect(breakup.total.amount).toBe(5900);
  });

  it("uses the hotel GST slab at ₹7,500", () => {
    const low = calculateSellingPrice({
      supplierNet: 7000,
      product: "HOTEL",
      passengers: { adults: 2 },
    });
    expect(low.breakup.tax.amount).toBe(350);
    expect(low.breakup.total.amount).toBe(7350);

    const high = calculateSellingPrice({
      supplierNet: 9000,
      product: "HOTEL",
      passengers: { adults: 2 },
    });
    expect(high.breakup.tax.amount).toBe(1620);
    expect(high.breakup.total.amount).toBe(10620);
  });

  it("adds 5% TCS on an international package", () => {
    const { breakup } = calculateSellingPrice({
      supplierNet: 100_000,
      product: "PACKAGE",
      scope: "INTERNATIONAL",
      passengers: { adults: 2 },
    });
    expect(breakup.tax.amount).toBe(0);
    expect(breakup.tcs.amount).toBe(5000);
    expect(breakup.total.amount).toBe(105_000);
  });

  it("does not add TCS to a domestic package", () => {
    const { breakup } = calculateSellingPrice({
      supplierNet: 100_000,
      product: "PACKAGE",
      scope: "DOMESTIC",
    });
    expect(breakup.tcs.amount).toBe(0);
    expect(breakup.total.amount).toBe(100_000);
  });

  it("supports flat, per-passenger and per-segment markup", () => {
    const flat = calculateSellingPrice({
      supplierNet: 1000,
      product: "FLIGHT",
      cabin: "ECONOMY",
      markupRules: [{ type: "FLAT", value: 150 }],
    });
    expect(flat.breakup.markup.amount).toBe(150);

    const perPax = calculateSellingPrice({
      supplierNet: 1000,
      product: "FLIGHT",
      cabin: "ECONOMY",
      passengers: { adults: 2, children: 1 },
      markupRules: [{ type: "PER_PAX", value: 100 }],
    });
    expect(perPax.breakup.markup.amount).toBe(300);

    const perSegment = calculateSellingPrice({
      supplierNet: 1000,
      product: "FLIGHT",
      cabin: "ECONOMY",
      segmentCount: 2,
      markupRules: [{ type: "PER_SEGMENT", value: 75 }],
    });
    expect(perSegment.breakup.markup.amount).toBe(150);
  });

  it("clamps markup to its configured maximum", () => {
    const capped = calculateSellingPrice({
      supplierNet: 10_000,
      product: "FLIGHT",
      cabin: "ECONOMY",
      markupRules: [{ type: "PERCENT", value: 20, maxAmount: 500 }],
    });
    expect(capped.breakup.markup.amount).toBe(500);
  });

  it("splits the total across passenger types", () => {
    const { breakup } = calculateSellingPrice({
      supplierNet: 10_000,
      product: "FLIGHT",
      cabin: "ECONOMY",
      passengers: { adults: 2, children: 1 },
    });
    // 10,000 + 5% GST = 10,500 over three passengers.
    expect(breakup.total.amount).toBe(10_500);
    expect(breakup.perPax.map((entry) => entry.type)).toEqual(["ADT", "CHD"]);
    expect(breakup.perPax[0]?.total.amount).toBe(3500);
  });

  it("re-prices an offer without mutating its net price", () => {
    const offer: Offer = {
      supplier: "tbo-flight",
      supplierOfferId: "OB1",
      product: "FLIGHT",
      itineraryKey: "key",
      price: netPriceBreakup(4000, "INR"),
      refundable: false,
      expiresAt: "2026-12-10T10:15:00.000Z",
    };

    const priced = priceOffer(offer, {
      scope: "DOMESTIC",
      cabin: "ECONOMY",
      passengers: { adults: 1 },
      markupRules: [{ type: "PERCENT", value: 12.5 }],
      serviceFee: { type: "FLAT", value: 100 },
    });

    expect(priced.price.supplierNet.amount).toBe(4000);
    expect(priced.price.markup.amount).toBe(500);
    expect(priced.price.tax.amount).toBe(230); // 4,600 × 5%
    expect(priced.price.total.amount).toBe(4830);
    // The original offer is untouched.
    expect(offer.price.total.amount).toBe(4000);
  });
});
