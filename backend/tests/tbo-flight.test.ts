import { describe, expect, it } from "vitest";
import searchFixture from "./fixtures/tbo/search-success.json";
import {
  mockTboBooking,
  normalizeTboSearchResponse,
} from "../src/services/suppliers/tbo-flight";
import { SupplierError, type BookInput } from "../src/services/suppliers/types";

const receivedAt = new Date("2026-12-04T10:00:00.000Z");

describe("TBO flight search normalisation", () => {
  it("normalises every priced result into a canonical offer", () => {
    const { offers, traceId, currency } = normalizeTboSearchResponse(searchFixture, {
      receivedAt,
    });

    expect(traceId).toBe("trace-fixture-001");
    expect(currency).toBe("INR");
    expect(offers).toHaveLength(2);

    const lcc = offers[0]!;
    expect(lcc.supplier).toBe("tbo-flight");
    expect(lcc.supplierOfferId).toBe("OB1");
    expect(lcc.product).toBe("FLIGHT");
    expect(lcc.price.supplierNet).toEqual({ amount: 5200, currency: "INR" });
    expect(lcc.price.total).toEqual({ amount: 5200, currency: "INR" });
    // Search results carry no agency markup yet.
    expect(lcc.price.markup.amount).toBe(0);
    expect(lcc.refundable).toBe(false);
    expect(lcc.baggageSummary).toBe("15KG");
    expect(lcc.segments?.map((segment) => segment.origin)).toEqual(["DEL", "BLR"]);
    expect(lcc.segments?.[1]?.destination).toBe("BOM");
    expect(lcc.segments?.[0]?.cabin).toBe("ECONOMY");
    expect(lcc.expiresAt).toBe(new Date(receivedAt.getTime() + 15 * 60_000).toISOString());
    // The raw supplier payload stays server-side.
    expect(lcc.raw).toMatchObject({ ResultIndex: "OB1", traceId: "trace-fixture-001" });
  });

  it("falls back to TotalFare when OfferedFare is zero", () => {
    const { offers } = normalizeTboSearchResponse(searchFixture, { receivedAt });
    expect(offers[1]?.price.supplierNet.amount).toBe(9000);
    expect(offers[1]?.refundable).toBe(true);
    expect(offers[1]?.segments).toHaveLength(1);
  });

  it("gives each itinerary a stable but distinct key", () => {
    const { offers } = normalizeTboSearchResponse(searchFixture, { receivedAt });
    expect(offers[0]?.itineraryKey).not.toBe(offers[1]?.itineraryKey);

    const again = normalizeTboSearchResponse(searchFixture, { receivedAt });
    expect(again.offers[0]?.itineraryKey).toBe(offers[0]?.itineraryKey);
  });

  it("skips results that cannot be priced or have no segments", () => {
    const { offers } = normalizeTboSearchResponse({
      Response: {
        Error: { ErrorCode: 0, ErrorMessage: "" },
        TraceId: "trace-empty",
        Results: [
          { ResultIndex: "OBX", Fare: { TotalFare: 5200 }, Segments: [] },
          { ResultIndex: "OBY", Fare: { TotalFare: 0 }, Segments: [[{ Origin: "DEL" }]] },
        ],
      },
    });
    expect(offers).toEqual([]);
  });

  it("maps a TBO auth error to AUTH_FAILED instead of returning empty results", () => {
    expect(() =>
      normalizeTboSearchResponse({
        Response: {
          Error: { ErrorCode: 2, ErrorMessage: "Invalid Token Id" },
          Results: [],
        },
      }),
    ).toThrowError(SupplierError);

    try {
      normalizeTboSearchResponse({
        Response: {
          Error: { ErrorCode: 2, ErrorMessage: "Invalid Token Id" },
          Results: [],
        },
      });
    } catch (error) {
      expect((error as SupplierError).code).toBe("AUTH_FAILED");
      // Supplier wording is kept out of the user-facing message.
      expect((error as SupplierError).message).not.toContain("Invalid Token Id");
    }
  });
});

describe("TBO mock booking", () => {
  const input: BookInput = {
    offer: {
      supplier: "tbo-flight",
      supplierOfferId: "OB1",
      product: "FLIGHT",
      itineraryKey: "key",
      price: {
        supplierNet: { amount: 5200, currency: "INR" },
        components: [],
        markup: { amount: 0, currency: "INR" },
        serviceFee: { amount: 0, currency: "INR" },
        discount: { amount: 0, currency: "INR" },
        tax: { amount: 0, currency: "INR" },
        tcs: { amount: 0, currency: "INR" },
        total: { amount: 5200, currency: "INR" },
        perPax: [],
      },
      refundable: false,
      expiresAt: "2026-12-10T10:15:00.000Z",
    },
    passengers: [
      {
        type: "ADT",
        firstName: "Asha",
        lastName: "Verma",
        dateOfBirth: "1990-01-01",
        gender: "FEMALE",
      },
    ],
    contact: { email: "asha@example.com", phone: "9876543210" },
    clientReference: "TD-TEST-001",
    idempotencyKey: "TD-TEST-001",
  };

  it("is deterministic, so a retry cannot look like a second booking", () => {
    const first = mockTboBooking(input);
    const second = mockTboBooking(input);
    expect(first.supplierBookingId).toBe(second.supplierBookingId);
    expect(first.supplierPnr).toBe(second.supplierPnr);
    expect(first.supplierPnr).toMatch(/^MOCK/);
    expect(first.status).toBe("CONFIRMED");
  });

  it("produces a different booking for a different client reference", () => {
    const other = mockTboBooking({ ...input, clientReference: "TD-TEST-002" });
    expect(other.supplierBookingId).not.toBe(mockTboBooking(input).supplierBookingId);
  });
});
