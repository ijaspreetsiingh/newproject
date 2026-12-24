import { describe, expect, it } from "vitest";
import {
  DEFAULT_LISTING_TYPES,
  buildQuoteItemsFromItinerary,
  defaultHsnForType,
  defaultServiceForType,
  defaultTaxForType,
  deriveTypeDef,
  formatInrPrice,
  groupMasterListingsByType,
  hasDuplicateName,
  migrateLegacyListings,
  normalizeListingTypes,
  parseTagsInput,
  quoteUnitForListingUnit,
  singularizeTypeName,
  slugifyTypeName,
  type MasterListing,
} from "@/lib/master-listings";

describe("formatInrPrice", () => {
  it("formats INR values with Indian digit grouping", () => {
    expect(formatInrPrice(4500)).toBe("₹4,500");
    expect(formatInrPrice(125000)).toBe("₹1,25,000");
    expect(formatInrPrice(0)).toBe("₹0");
  });
});

describe("type derivation helpers", () => {
  it("derives slug, singular label and default unit for custom types", () => {
    expect(deriveTypeDef("Flights")).toEqual({
      slug: "flights",
      name: "Flights",
      singular: "Flight",
      unit: "person",
      nameLabel: "Airline / Flight No",
      priceLabel: "Base Fare per Person (₹)",
    });

    expect(deriveTypeDef("Visa Services")).toMatchObject({
      slug: "visa-services",
      name: "Visa Services",
      singular: "Visa Service",
      unit: "unit",
    });

    expect(singularizeTypeName("Cabs")).toBe("Cab");
    expect(singularizeTypeName("Visa")).toBe("Visa");
    expect(singularizeTypeName("Properties")).toBe("Property");
    expect(slugifyTypeName("Airport Transfers")).toBe("airport-transfers");
  });

  it("ships flights and services as default master listing types", () => {
    expect(DEFAULT_LISTING_TYPES.map((t) => t.slug)).toEqual([
      "hotels",
      "transports",
      "activities",
      "flights",
      "services",
    ]);
    expect(DEFAULT_LISTING_TYPES.find((t) => t.slug === "flights")?.unit).toBe("person");
    expect(DEFAULT_LISTING_TYPES.find((t) => t.slug === "services")?.unit).toBe("person");
    expect(DEFAULT_LISTING_TYPES.find((t) => t.slug === "activities")?.name).toBe("Sightseeing & Activities");
  });

  it("falls back to default types when stored types are empty or invalid", () => {
    expect(normalizeListingTypes(null)).toEqual(DEFAULT_LISTING_TYPES);
    expect(normalizeListingTypes([])).toEqual(DEFAULT_LISTING_TYPES);
  });
});

describe("parseTagsInput", () => {
  it("trims and deduplicates comma-separated tags case-insensitively", () => {
    expect(parseTagsInput("5 Star, mountain view, 5 star, , Honeymoon")).toEqual([
      "5 Star",
      "mountain view",
      "Honeymoon",
    ]);
  });
});

describe("hasDuplicateName", () => {
  const items: MasterListing[] = [
    {
      id: "1",
      type: "hotels",
      name: "Snow Valley Resort",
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

  it("matches case-insensitively within the same type and ignores excluded id", () => {
    expect(hasDuplicateName(items, "hotels", "snow valley resort")).toBe(true);
    expect(hasDuplicateName(items, "hotels", "snow valley resort", "1")).toBe(false);
    expect(hasDuplicateName(items, "activities", "snow valley resort")).toBe(false);
  });
});

describe("migrateLegacyListings", () => {
  it("converts legacy hotels, transports and activities into canonical MasterListing items", () => {
    const migrated = migrateLegacyListings(
      [
        {
          id: 1,
          name: "Manali Grand",
          city: "Manali",
          category: "5 Star",
          roomType: "Deluxe",
          price: 4500,
        },
      ],
      [{ id: 2, vehicle: "Innova Crysta", city: "Manali", seats: 7, ac: "AC", perKm: 18 }],
      [{ id: 3, name: "Paragliding", city: "Manali", duration: "2 Hours", price: 2500 }],
    );

    expect(migrated).toHaveLength(3);
    expect(migrated[0]).toMatchObject({
      type: "hotels",
      name: "Manali Grand",
      price: 4500,
      unit: "night",
      city: "Manali",
      tags: ["5 Star", "Deluxe"],
    });
    expect(migrated[1]).toMatchObject({
      type: "transports",
      name: "Innova Crysta",
      price: 18,
      unit: "day",
      city: "Manali",
    });
    expect(migrated[2]).toMatchObject({
      type: "activities",
      name: "Paragliding",
      price: 2500,
      unit: "person",
      tags: ["2 Hours"],
    });
  });
});

describe("snapshot helpers for quotations and invoices", () => {
  const catalog: MasterListing[] = [
    {
      id: "h1",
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
    {
      id: "t1",
      type: "transports",
      name: "Innova Crysta",
      price: 4200,
      unit: "day",
      city: "Manali",
      tags: [],
      description: "",
      image: "",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "a1",
      type: "activities",
      name: "Solang Valley Paragliding",
      price: 2500,
      unit: "person",
      city: "Manali",
      tags: [],
      description: "",
      image: "",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "f1",
      type: "flights",
      name: "IndiGo 6E-2041 DEL → GOI",
      price: 5600,
      unit: "person",
      city: "DEL → GOI",
      tags: ["IndiGo", "Economy"],
      description: "",
      image: "",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ];

  it("maps listing types to default HSN/SAC, GST, service label and quote unit", () => {
    expect(defaultHsnForType("hotels")).toBe("996311");
    expect(defaultHsnForType("transports")).toBe("996412");
    expect(defaultHsnForType("activities")).toBe("998551");
    expect(defaultHsnForType("flights")).toBe("996425");
    expect(defaultTaxForType("hotels")).toBe(12);
    expect(defaultTaxForType("transports")).toBe(5);
    expect(defaultServiceForType("hotels")).toBe("Hotel / Stay");
    expect(defaultServiceForType("transports")).toBe("Transfer / Cab");
    expect(defaultServiceForType("activities")).toBe("Activity / Sightseeing");
    expect(quoteUnitForListingUnit("night")).toBe("Night");
    expect(quoteUnitForListingUnit("day")).toBe("Day");
    expect(quoteUnitForListingUnit("person")).toBe("Pax");
    expect(quoteUnitForListingUnit("unit")).toBe("Unit");
  });

  it("groups master listings by type for dropdown optgroups", () => {
    const groups = groupMasterListingsByType(catalog, DEFAULT_LISTING_TYPES);
    expect(groups.map((g) => g.type.slug)).toEqual([
      "hotels",
      "transports",
      "activities",
      "flights",
    ]);
  });

  it("builds grouped snapshotted quote items from itinerary days", () => {
    const items = buildQuoteItemsFromItinerary(
      {
        subject: "Manali Trip",
        duration: "3N / 4D",
        pax: 2,
        price: 35000,
        days: [
          { hotel: "Manali Grand Resort", transport: "Innova Crysta", activities: "Check-in" },
          {
            hotel: "Manali Grand Resort",
            transport: "Innova Crysta",
            activities: "Solang Valley Paragliding, Mall Road",
          },
          { hotel: "Manali Grand Resort", transport: "Innova Crysta", activities: "Leisure" },
        ],
      },
      catalog,
    );

    expect(items).toEqual([
      {
        id: 1,
        desc: "Hotel — Manali Grand Resort (Manali)",
        hsn: "996311",
        qty: 3,
        unit: "Night",
        rate: 4500,
        discount: 0,
        tax: 12,
      },
      {
        id: 2,
        desc: "Transport — Innova Crysta (Manali)",
        hsn: "996412",
        qty: 3,
        unit: "Day",
        rate: 4200,
        discount: 0,
        tax: 5,
      },
      {
        id: 3,
        desc: "Activity — Solang Valley Paragliding (Manali)",
        hsn: "998551",
        qty: 2,
        unit: "Pax",
        rate: 2500,
        discount: 0,
        tax: 5,
      },
    ]);
  });

  it("resolves linked master IDs first, falling back to name matching", () => {
    const items = buildQuoteItemsFromItinerary(
      {
        subject: "Manali Trip",
        duration: "3N / 4D",
        pax: 2,
        price: 35000,
        days: [
          { hotelMasterId: "h1", hotel: "Wrong Name Hotel" },
          { transportMasterId: "t1", transport: "Wrong Vehicle" },
          { activityMasterId: "a1", activities: "Wrong Activity" },
        ],
      },
      catalog,
    );

    expect(items.map((i) => i.desc)).toEqual([
      "Hotel — Manali Grand Resort (Manali)",
      "Transport — Innova Crysta (Manali)",
      "Activity — Solang Valley Paragliding (Manali)",
    ]);
  });

  it("builds quote items for a hotel with rooms using the master base rate", () => {
    const hotelWithRooms: MasterListing = {
      id: "ml-hotel-rooms",
      type: "hotels",
      name: "Roomed Hotel",
      price: 3000,
      unit: "night",
      city: "Delhi",
      tags: [],
      description: "",
      image: "",
      rooms: [
        { id: "room-dlx", name: "Deluxe", rate: 3000, maxPax: 2, baseOccupancy: 2 },
      ],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const items = buildQuoteItemsFromItinerary(
      {
        subject: "Delhi Stay",
        duration: "2N / 3D",
        pax: 2,
        price: 0,
        days: [{ hotelMasterId: "ml-hotel-rooms", hotel: "Roomed Hotel" }],
      },
      [hotelWithRooms, ...catalog],
    );

    expect(items.find((i) => i.desc.includes("Roomed Hotel"))).toEqual({
      id: 1,
      desc: "Hotel — Roomed Hotel (Delhi)",
      hsn: "996311",
      qty: 1,
      unit: "Night",
      rate: 3000,
      discount: 0,
      tax: 12,
    });
  });

  it("falls back to single package line when itinerary has no matching master items", () => {
    const items = buildQuoteItemsFromItinerary(
      {
        subject: "Custom Goa",
        duration: "4N / 5D",
        pax: 2,
        price: 28000,
        days: [{ hotel: "Unknown Hotel", transport: "Scooter", activities: "Beach" }],
      },
      catalog,
    );

    expect(items).toEqual([
      {
        id: 1,
        desc: "Custom Goa · 4N / 5D",
        hsn: "998551",
        qty: 1,
        unit: "Package",
        rate: 28000,
        discount: 0,
        tax: 5,
      },
    ]);
  });
});
