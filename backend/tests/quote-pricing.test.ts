import { describe, expect, it } from "vitest";
import {
  assertFiniteTotals,
  normalizeLegacyQuoteItems,
  priceQuoteLine,
  priceQuoteLines,
  pricedLineToLegacyQuoteItem,
  readPricingSettings,
  resolveQuoteScope,
  resolveQuoteTaxMode,
  summarizePricedLines,
} from "../src/services/quote-pricing";

describe("server-authoritative quote pricing", () => {
  it("applies markup before GST on a cost-up hotel line (intra-state split)", () => {
    const line = priceQuoteLine(
      {
        description: "Taj — Deluxe",
        quantity: 2,
        productType: "HOTEL",
        sourceType: "hotel_rate",
        sourceId: "rate_1",
        supplierId: "sup_1",
        supplierNetCost: 1000,
        markupType: "PERCENT",
        markupValue: 20,
      },
      { taxMode: "intra" },
    );

    expect(line.supplierNetCost).toBe(1000);
    expect(line.markupAmount).toBe(400); // 20% of 2 × 1000
    expect(line.taxableValue).toBe(2400);
    expect(line.taxRate).toBe(5); // hotel slab for a ≤ ₹7,500 room night
    expect(line.gstAmount).toBe(120);
    expect(line.cgst).toBe(60);
    expect(line.sgst).toBe(60);
    expect(line.igst).toBe(0);
    expect(line.tcsAmount).toBe(0);
    expect(line.totalAmount).toBe(2520);
    expect(line.rate).toBe(1200);
    expect(line.amount).toBe(2520);
  });

  it("splits IGST for an inter-state hotel stay and uses the 18% slab above ₹7,500", () => {
    const line = priceQuoteLine(
      {
        description: "Luxury suite",
        quantity: 1,
        productType: "HOTEL",
        supplierNetCost: 9000,
        markupType: "FLAT",
        markupValue: 1000,
      },
      { taxMode: "inter" },
    );
    expect(line.taxableValue).toBe(10000);
    expect(line.taxRate).toBe(18);
    expect(line.igst).toBe(1800);
    expect(line.cgst).toBe(0);
    expect(line.sgst).toBe(0);
    expect(line.totalAmount).toBe(11800);
  });

  it("charges international package GST and 5% TCS on total", () => {
    const line = priceQuoteLine(
      {
        description: "Bali package",
        quantity: 1,
        productType: "PACKAGE",
        supplierNetCost: 100000,
        markupType: "PERCENT",
        markupValue: 10,
      },
      { scope: "INTERNATIONAL", taxMode: "intra" },
    );
    // Taxable 110,000; GST 5% = 5,500; TCS 5% of (110,000 + 5,500) = 5,775.
    expect(line.taxableValue).toBe(110000);
    expect(line.gstAmount).toBe(5500);
    expect(line.tcsRate).toBe(5);
    expect(line.tcsAmount).toBe(5775);
    expect(line.totalAmount).toBe(121275);
    expect(line.cgst).toBe(2750);
    expect(line.sgst).toBe(2750);
  });

  it("does not charge TCS on a domestic package", () => {
    const line = priceQuoteLine(
      {
        description: "Kerala package",
        quantity: 1,
        productType: "PACKAGE",
        supplierNetCost: 50000,
        markupType: "NONE",
      },
      { scope: "DOMESTIC" },
    );
    expect(line.gstAmount).toBe(2500);
    expect(line.tcsAmount).toBe(0);
    expect(line.totalAmount).toBe(52500);
  });

  it("supports PER_PAX and PERCENT/flat discounts", () => {
    const line = priceQuoteLine(
      {
        description: "Guide",
        quantity: 2,
        productType: "ACTIVITY",
        supplierNetCost: 1000,
        markupType: "PER_PAX",
        markupValue: 250,
        discountPct: 10,
        meta: { pax: 3 },
      },
      { taxMode: "intra" },
    );
    // net 2000, markup 250 × 3 = 750, discount 10% of 2750 = 275 → taxable 2475
    expect(line.markupAmount).toBe(750);
    expect(line.discountAmount).toBe(275);
    expect(line.taxableValue).toBe(2475);
    expect(line.taxRate).toBe(5);
    expect(line.gstAmount).toBe(123.75);
    expect(line.totalAmount).toBe(2598.75);
  });

  it("keeps legacy/manual pre-tax rates intact and taxes them", () => {
    const legacy = priceQuoteLine({
      description: "Manually priced item",
      quantity: 1,
      rate: 1000,
      taxRate: 18,
      productType: "OTHER",
    });
    expect(legacy.rate).toBe(1000);
    expect(legacy.supplierNetCost).toBe(0);
    expect(legacy.taxableValue).toBe(1000);
    expect(legacy.gstAmount).toBe(180);
    expect(legacy.totalAmount).toBe(1180);
  });

  it("never prices inclusions or exclusions", () => {
    const [inc, exc] = priceQuoteLines([
      { kind: "inclusion", description: "Breakfast" },
      { kind: "exclusion", description: "Tips" },
    ]);
    expect(inc.totalAmount).toBe(0);
    expect(inc.gstAmount).toBe(0);
    expect(exc.totalAmount).toBe(0);
  });

  it("adds extraNetCost (meal supplement) before markup", () => {
    const line = priceQuoteLine({
      description: "Hotel with MAP",
      quantity: 1,
      productType: "HOTEL",
      supplierNetCost: 4000,
      extraNetCost: 1000,
      markupType: "PERCENT",
      markupValue: 10,
      meta: { mealSupplementTotal: 1000 },
    });
    // netTotal 5000, markup 500 → taxable 5500, GST 5% 275
    expect(line.supplierNetTotal).toBe(5000);
    expect(line.taxableValue).toBe(5500);
    expect(line.gstAmount).toBe(275);
    expect(line.totalAmount).toBe(5775);
  });

  it("rolls lines up into quote totals and keeps supplier net visible", () => {
    const lines = priceQuoteLines(
      [
        {
          description: "Hotel",
          quantity: 2,
          productType: "HOTEL",
          supplierNetCost: 5000,
          markupType: "FLAT",
          markupValue: 500,
        },
        {
          description: "Transfer",
          quantity: 1,
          productType: "TRANSPORT",
          supplierNetCost: 2000,
          markupType: "PERCENT",
          markupValue: 10,
        },
        { kind: "inclusion", description: "Airport meet & greet" },
      ],
      { taxMode: "inter" },
    );
    const totals = summarizePricedLines(lines);
    expect(totals.supplierNet).toBe(12000);
    expect(totals.markup).toBe(700);
    expect(totals.taxable).toBe(12700);
    expect(totals.igst).toBe(635); // 5% of 10,500 + 5% of 2,200
    expect(totals.total).toBe(13335);
    assertFiniteTotals(totals);
  });

  it("reads settings, scope and tax mode", () => {
    expect(resolveQuoteScope({ tripType: "international" })).toBe("INTERNATIONAL");
    expect(resolveQuoteScope({ international: true })).toBe("INTERNATIONAL");
    expect(resolveQuoteScope({})).toBe("DOMESTIC");
    const settings = readPricingSettings(
      JSON.stringify({
        settings: { stateCode: "27", gstin: "27ABCDE1234F1Z5", gstPackagePercent: 5, tcsPercent: 5 },
      }),
    );
    expect(settings.stateCode).toBe("27");
    expect(settings.gstPackagePercent).toBe(5);
    expect(
      resolveQuoteTaxMode({
        sellerState: "27",
        buyerGstin: "29ABCDE1234F1Z5",
      }),
    ).toBe("inter");
    expect(resolveQuoteTaxMode({ sellerState: "27", buyerGstin: "27ABCDE1234F1Z5" })).toBe("intra");
    expect(resolveQuoteTaxMode({ sellerState: "27", placeOfSupply: "33" })).toBe("inter");
    expect(resolveQuoteTaxMode({ sellerState: "27", forced: "intra" })).toBe("intra");
  });

  it("normalizes legacy composer items and strips cost from legacy rows", () => {
    const inputs = normalizeLegacyQuoteItems([
      { label: "Hotel", qty: 2, rate: 1500, gstRate: 12, productType: "HOTEL" },
      { description: "", rate: 100 },
      null,
    ]);
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toMatchObject({
      description: "Hotel",
      quantity: 2,
      rate: 1500,
      taxRate: 12,
      productType: "HOTEL",
    });

    const priced = priceQuoteLine({
      description: "Secret cost",
      quantity: 1,
      productType: "HOTEL",
      supplierNetCost: 1000,
      markupType: "PERCENT",
      markupValue: 25,
    });
    const legacy = pricedLineToLegacyQuoteItem(priced);
    expect(legacy).not.toHaveProperty("supplierNetCost");
    expect(legacy).not.toHaveProperty("markupAmount");
    expect(legacy["total"]).toBe(priced.totalAmount);
  });
});
