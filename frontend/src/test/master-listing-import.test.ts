import { describe, expect, it } from "vitest";
import { parseCsv, parseListingCsv } from "@/lib/master-listing-import";

describe("parseCsv", () => {
  it("keeps quoted values that contain commas together", () => {
    const rows = parseCsv('"The Oberoi, Shimla",Shimla,5 Star');
    expect(rows).toEqual([["The Oberoi, Shimla", "Shimla", "5 Star"]]);
  });

  it("unescapes doubled quotes and ignores blank lines", () => {
    const rows = parseCsv('Name\n"Say ""hi"""\n\n');
    expect(rows).toEqual([["Name"], ['Say "hi"']]);
  });
});

describe("parseListingCsv", () => {
  it("maps hotel rows to the stored listing shape", () => {
    const csv = [
      "Hotel Name,City,Category,Room Type,Price / Night (₹),Status",
      '"The Oberoi, Shimla",Shimla,5 Star,Deluxe,6500,Active',
      ",Kerala,4 Star,Houseboat,6800,Active",
    ].join("\n");

    const result = parseListingCsv("Hotels", csv);

    expect(result.collection).toBe("hotels");
    expect(result.rows).toHaveLength(1);
    expect(result.skipped).toBe(1);
    expect(result.rows[0]).toEqual({
      name: "The Oberoi, Shimla",
      city: "Shimla",
      category: "5 Star",
      roomType: "Deluxe",
      price: 6500,
      status: "Active",
    });
  });

  it("falls back to sane defaults for the transport columns", () => {
    const csv = [
      "Vehicle Type,City,Seats,AC,Per KM Rate (₹),Status",
      "Innova Crysta,,",
    ].join("\n");

    const rows = parseListingCsv("Transports", csv).rows;

    expect(rows[0]).toMatchObject({
      vehicle: "Innova Crysta",
      seats: 4,
      ac: "AC",
      perKm: 0,
      status: "Active",
    });
    expect(typeof rows[0]!["city"]).toBe("string");
  });

  it("returns nothing when only a header row is present", () => {
    const result = parseListingCsv("Activities", "Activity Name,City,Duration,Price / Person (₹),Status");
    expect(result.rows).toHaveLength(0);
    expect(result.skipped).toBe(0);
  });
});
