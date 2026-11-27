import { describe, expect, it } from "vitest";
import { buildEInvoiceItems, eInvoiceLinesFromExtra } from "../src/services/einvoice";
import { computeInvoiceGst } from "../src/services/gst";

/**
 * An IRN is only accepted when its items and its totals describe the same
 * invoice. A travel package mixes rates, so the payload has to carry each
 * service's own rate instead of one blended number.
 */
const base = {
  date: "2026-05-10",
  currency: "INR",
  defaultRate: 18,
  sellerState: "27",
  zeroRatedExports: true,
};

const mixedExtra = {
  buyerGstin: "27AABCU9603R1ZM",
  quoteItems: JSON.stringify([
    { label: "Delhi–Dubai air", qty: 1, rate: 10000, hsn: "9985", gstRate: 5 },
    { label: "Dubai hotel 5★", qty: 1, rate: 10000, gstRate: 18 },
  ]),
};

describe("e-invoice line items", () => {
  it("keeps each service's own rate and adds up to the invoice", () => {
    const invoice = computeInvoiceGst({
      ...base,
      reference: "INV-1",
      name: "Aarav Sharma",
      amount: 22300,
      extra: mixedExtra,
    });
    const { items, totals } = buildEInvoiceItems({
      invoice,
      lines: eInvoiceLinesFromExtra(mixedExtra),
      fallbackDescription: "Travel services",
    });

    expect(items).toHaveLength(2);
    expect(items.map((item) => item.gstRt)).toEqual([5, 18]);
    expect(items.map((item) => item.assAmt)).toEqual([10000, 10000]);
    expect(items[0]!.hsnCd).toBe("9985");
    expect(totals.assessableValue).toBe(20000);
    expect(totals.cgst + totals.sgst).toBe(2300);
    expect(totals.igst).toBe(0);
    expect(totals.invoiceValue).toBe(22300);
  });

  it("puts the whole tax under IGST for another state", () => {
    const extra = { ...mixedExtra, buyerGstin: "29AABCU9603R1Z5" };
    const invoice = computeInvoiceGst({
      ...base,
      reference: "INV-2",
      name: "Bengaluru customer",
      amount: 22300,
      extra,
    });
    const { totals } = buildEInvoiceItems({
      invoice,
      lines: eInvoiceLinesFromExtra(extra),
      fallbackDescription: "Travel services",
    });

    expect(totals.igst).toBe(2300);
    expect(totals.cgst).toBe(0);
    expect(totals.sgst).toBe(0);
  });

  it("charges no tax on a zero-rated export", () => {
    const extra = { ...mixedExtra, export: true };
    const invoice = computeInvoiceGst({
      ...base,
      reference: "INV-3",
      name: "Global traveller",
      amount: 22300,
      extra,
    });
    const { items, totals } = buildEInvoiceItems({
      invoice,
      lines: eInvoiceLinesFromExtra(extra),
      fallbackDescription: "Travel services",
    });

    expect(items.every((item) => item.gstRt === 0)).toBe(true);
    expect(items.every((item) => item.igstAmt + item.cgstAmt + item.sgstAmt === 0)).toBe(true);
    expect(totals.assessableValue).toBe(22300);
    expect(totals.invoiceValue).toBe(22300);
  });

  it("falls back to one line when the invoice stores no items", () => {
    const invoice = computeInvoiceGst({
      ...base,
      reference: "INV-4",
      name: "Priya Mehta",
      amount: 11800,
      extra: { gstRate: 18, buyerGstin: "27AABCU9603R1ZM" },
    });
    const { items, totals } = buildEInvoiceItems({
      invoice,
      lines: [],
      fallbackDescription: "Bali package",
    });

    expect(items).toHaveLength(1);
    expect(items[0]!.prdDesc).toBe("Bali package");
    expect(totals.assessableValue).toBe(10000);
    expect(totals.invoiceValue).toBe(11800);
  });

  it("reads quote lines as a JSON string and older items as an array", () => {
    const quotes = eInvoiceLinesFromExtra(mixedExtra);
    expect(quotes).toHaveLength(2);
    expect(quotes[1]!.gstRate).toBe(18);

    const legacy = eInvoiceLinesFromExtra({
      items: [{ description: "Visa fee", qty: 2, amount: 6000, hsnCode: "9985" }],
    });
    expect(legacy).toEqual([{ description: "Visa fee", hsn: "9985", qty: 2, amount: 6000 }]);
  });
});
