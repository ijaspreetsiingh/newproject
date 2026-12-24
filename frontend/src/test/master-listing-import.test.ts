import { describe, expect, it } from "vitest";
import {
  buildBulkImportBatch,
  parseBulkListingsCsv,
  parseBulkTags,
  parseCsv,
  parsePriceValue,
} from "@/lib/master-listing-import";
import type { MasterListing } from "@/lib/master-listings";

describe("parseCsv", () => {
  it("keeps quoted values that contain commas together", () => {
    const rows = parseCsv('"The Oberoi, Shimla","₹6,500",Shimla');
    expect(rows).toEqual([["The Oberoi, Shimla", "₹6,500", "Shimla"]]);
  });

  it("unescapes doubled quotes and ignores blank lines", () => {
    const rows = parseCsv('name,price\n"Say ""hi""",1000\n\n');
    expect(rows).toEqual([
      ["name", "price"],
      ['Say "hi"', "1000"],
    ]);
  });
});

describe("parsePriceValue", () => {
  it("parses INR symbol, spaces and Indian digit grouping", () => {
    expect(parsePriceValue("₹4,500")).toBe(4500);
    expect(parsePriceValue("₹ 1,25,000.50")).toBe(125000.5);
    expect(parsePriceValue("0")).toBe(0);
  });

  it("rejects empty, non-numeric and negative prices", () => {
    expect(parsePriceValue("")).toBeNull();
    expect(parsePriceValue("abc")).toBeNull();
    expect(parsePriceValue("-500")).toBeNull();
  });
});

describe("parseBulkTags", () => {
  it("supports pipe and comma separated tags and deduplicates case-insensitively", () => {
    expect(parseBulkTags("Luxury|Pool, spa|luxury")).toEqual(["Luxury", "Pool", "spa"]);
  });
});

describe("parseBulkListingsCsv", () => {
  it("parses CSV with header row, ₹ prices, pipe/comma tags and tracks invalid rows", () => {
    const csv = [
      "name,price,city,tags,description,image",
      '"Snow Valley Resort","₹4,500",Manali,"5 Star|Mountain View","Scenic stay",https://example.com/a.jpg',
      'Hilltop Inn,2800,Shimla,"Budget,Family","Near Mall Road",',
      ',3000,Goa,Beach,"Missing name",',
      'Bad Price Hotel,-100,Goa,Beach,"Negative price",',
    ].join("\n");

    const parsed = parseBulkListingsCsv(csv);
    expect(parsed.hasHeader).toBe(true);
    expect(parsed.invalid).toBe(2);
    expect(parsed.rows).toEqual([
      {
        name: "Snow Valley Resort",
        price: 4500,
        city: "Manali",
        tags: ["5 Star", "Mountain View"],
        description: "Scenic stay",
        image: "https://example.com/a.jpg",
      },
      {
        name: "Hilltop Inn",
        price: 2800,
        city: "Shimla",
        tags: ["Budget", "Family"],
        description: "Near Mall Road",
        image: "",
      },
    ]);
  });

  it("works when header row is omitted", () => {
    const csv = [
      "Solang Paragliding,₹2500,Manali,Adventure|Thrill,Tandem flight,",
      "River Rafting,1200,Kullu,Water Sports,14 km stretch,",
    ].join("\n");

    const parsed = parseBulkListingsCsv(csv);
    expect(parsed.hasHeader).toBe(false);
    expect(parsed.invalid).toBe(0);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0]?.name).toBe("Solang Paragliding");
    expect(parsed.rows[0]?.price).toBe(2500);
  });
});

describe("buildBulkImportBatch", () => {
  it("skips duplicates against existing items and inside the same CSV (case-insensitive)", () => {
    const existing: MasterListing[] = [
      {
        id: "ml-1",
        type: "hotels",
        name: "Manali Grand Resort",
        price: 4500,
        unit: "night",
        city: "Manali",
        tags: [],
        description: "",
        image: "",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];

    const parsed = parseBulkListingsCsv(
      [
        "manali grand resort,5000,Manali,,dup of existing,",
        "Apple Orchard Stay,3200,Manali,,new stay,",
        "apple orchard stay,3500,Manali,,dup inside csv,",
      ].join("\n"),
    );

    const { toCreate, duplicates } = buildBulkImportBatch(parsed.rows, existing, "hotels", "night");

    expect(toCreate).toHaveLength(1);
    expect(toCreate[0]?.name).toBe("Apple Orchard Stay");
    expect(toCreate[0]?.type).toBe("hotels");
    expect(toCreate[0]?.unit).toBe("night");
    expect(duplicates).toBe(2);
  });
});
