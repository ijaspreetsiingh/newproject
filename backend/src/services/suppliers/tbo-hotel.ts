/**
 * TBO Hotels adapter — mock mode.
 *
 * The live TBO hotel connector (search → pre-book → book → cancel) needs TBO's
 * hotel credentials and certification, so Phase 1 ships the same contract in
 * mock mode: deterministic inventory, deterministic confirmations, and an
 * honest error when real credentials are supplied before the live connector
 * exists. Nothing here pretends to be a real reservation.
 */
import crypto from "node:crypto";
import { z } from "zod";
import { buildMockHotelOffers } from "./mock-inventory";
import {
  SupplierError,
  type BookInput,
  type BookResult,
  type HealthResult,
  type HotelSearchInput,
  type Offer,
  type SupplierAdapter,
  type SupplierContext,
  type SupplierCredentials,
} from "./types";

/** Deterministic confirmation, so a retried request cannot create a second stay. */
export function mockTboHotelBooking(input: BookInput): BookResult {
  const seed = crypto
    .createHash("sha256")
    .update(`${input.clientReference}:${input.idempotencyKey}:${input.offer.supplierOfferId}`)
    .digest("hex")
    .toUpperCase();
  const confirmation = `MOCKHB${seed.slice(0, 6)}`;

  return {
    supplierBookingId: `MOCK-HB-${seed.slice(0, 10)}`,
    supplierPnr: confirmation,
    status: "CONFIRMED",
    confirmationNo: confirmation,
    ticketNumbers: [],
    raw: {
      mock: true,
      clientReference: input.clientReference,
      rateKey: input.offer.supplierOfferId,
    },
  };
}

export const tboHotelAdapter: SupplierAdapter = {
  key: "tbo-hotel",
  name: "TBO Hotels",
  category: "hotel",
  credentialSchema: z.object({
    clientId: z.string().min(1).max(200),
    username: z.string().min(1).max(200),
    password: z.string().min(1).max(500),
    agencyCode: z.string().max(100).optional(),
  }),
  capabilities: [{ product: "HOTEL", scope: "BOTH" }],

  async health(
    credentials: SupplierCredentials,
    _ctx: SupplierContext,
  ): Promise<HealthResult> {
    if (credentials.mock === "true") {
      return {
        ok: true,
        message: "TBO Hotels mock mode is active — searches and bookings stay on the server.",
        latencyMs: 0,
      };
    }
    return {
      ok: false,
      code: "ADAPTER_NOT_IMPLEMENTED",
      message:
        "TBO Hotels live connector is not installed yet. Mock mode works without credentials, so the UI can be tested end to end.",
      latencyMs: 0,
    };
  },

  async searchHotel(input: HotelSearchInput, ctx: SupplierContext): Promise<Offer[]> {
    if (ctx.credentials.mock !== "true") {
      throw new SupplierError(
        "ADAPTER_NOT_IMPLEMENTED",
        "TBO Hotels live search is not installed yet. Use mock mode until hotel credentials are certified.",
      );
    }

    const guests = input.rooms.reduce((sum, room) => sum + room.adults + room.children, 0);
    return buildMockHotelOffers({
      city: input.destinationCode,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests,
    });
  },

  async book(input: BookInput, ctx: SupplierContext): Promise<BookResult> {
    if (ctx.credentials.mock !== "true") {
      throw new SupplierError(
        "ADAPTER_NOT_IMPLEMENTED",
        "TBO Hotels live booking is not installed yet. Use mock mode until hotel credentials are certified.",
      );
    }
    return mockTboHotelBooking(input);
  },
};
