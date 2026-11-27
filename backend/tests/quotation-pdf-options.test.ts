import { describe, expect, it } from "vitest";
import { readQuoteAlternatives } from "../src/services/quotation-pdf";

/**
 * The quotation PDF prints the other plans a traveller was shown. The rule that
 * matters: a plan nobody priced must never print as if it were an offer, and a
 * half-broken options blob must not break the document.
 */

const option = (over: Record<string, unknown> = {}) => ({
  name: "Option A",
  days: [{ title: "Arrival" }, { title: "Beach" }],
  travellers: 2,
  sellingPrice: 100000,
  ...over,
});

describe("readQuoteAlternatives", () => {
  it("reads the JSON string a quotation actually stores", () => {
    const alternatives = readQuoteAlternatives({
      options: JSON.stringify([option(), option({ name: "Option B", sellingPrice: 120000 })]),
    });
    expect(alternatives.map((item) => item.name)).toEqual(["Option A", "Option B"]);
    expect(alternatives[0]).toMatchObject({ days: 2, travellers: 2, price: 100000 });
  });

  it("keeps an unpriced plan but marks the price unknown", () => {
    const [first] = readQuoteAlternatives({
      options: JSON.stringify([option({ sellingPrice: null })]),
    });
    expect(first?.price).toBeNull();
  });

  it("refuses to treat zero or garbage as a price", () => {
    const alternatives = readQuoteAlternatives({
      options: JSON.stringify([
        option({ name: "Free?", sellingPrice: 0 }),
        option({ name: "Broken", sellingPrice: "many" }),
      ]),
    });
    expect(alternatives.map((item) => item.price)).toEqual([null, null]);
  });

  it("drops nameless leftovers and caps the list", () => {
    const list = [
      { sellingPrice: 5000 },
      ...Array.from({ length: 9 }, (_, index) => option({ name: `Option ${index + 1}` })),
    ];
    const alternatives = readQuoteAlternatives({ options: JSON.stringify(list) });
    expect(alternatives).toHaveLength(6);
    expect(alternatives.every((item) => item.name.length > 0)).toBe(true);
  });

  it("survives an options value that is not JSON, and a missing one", () => {
    expect(readQuoteAlternatives({ options: "{not json" })).toEqual([]);
    expect(readQuoteAlternatives({})).toEqual([]);
  });

  it("defaults a missing day count and party size instead of inventing zero", () => {
    const [first] = readQuoteAlternatives({
      options: JSON.stringify([{ name: "Weekend", travellers: 0 }]),
    });
    expect(first).toMatchObject({ days: 0, travellers: 2, price: null });
  });
});
