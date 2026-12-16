import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { resolveAmadeusAccount } from "../services/channels";
import {
  amadeusConfigured,
  searchFlightOffers,
  createFlightOrder,
  type AmadeusCredentials,
} from "../services/amadeus";
import { AppError, BadRequestError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { resolveSupplierConnection } from "../services/credential-vault";
import {
  bookingIntentDto,
  executeBookingIntent,
  getOrCreateBookingIntent,
  newClientReference,
} from "../services/booking-engine";
import { calculateSellingPrice } from "../services/pricing";
import { tboFlightAdapter } from "../services/suppliers/tbo-flight";
import {
  isSupplierError,
  type CabinClass,
  type Offer,
  type SupplierEnvironment,
} from "../services/suppliers/types";
import { paginate } from "../services/pagination";
import { buildMockFlightOffers } from "../services/suppliers/mock-inventory";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("flights", "view"));

/**
 * Search results are not persisted. Instead the whole Amadeus offer is signed
 * into the id the browser holds, so booking works on any server instance and
 * a tampered offer cannot be booked. 30 minutes is the Amadeus fare-hold
 * window; after that the traveller searches again.
 */
type OfferClaims = { org: string; offer: Record<string, unknown> };

function signOffer(organizationId: string, offer: Record<string, unknown>): string {
  return jwt.sign({ org: organizationId, offer } satisfies OfferClaims, env.JWT_ACCESS_SECRET, {
    audience: "flight-offer",
    expiresIn: "30m",
  });
}

function readOffer(organizationId: string, token: string): Record<string, unknown> {
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      audience: "flight-offer",
    }) as OfferClaims;
    if (claims.org !== organizationId) throw new Error("wrong organisation");
    return claims.offer;
  } catch {
    throw new BadRequestError(
      "This fare has expired. Search again to get a fresh price before booking.",
    );
  }
}

const searchSchema = z.object({
  from: z.string().regex(/^[A-Za-z]{3}$/, "Use the 3-letter airport code (DEL)"),
  to: z.string().regex(/^[A-Za-z]{3}$/, "Use the 3-letter airport code (DPS)"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  adults: z.coerce.number().int().min(1).max(9).default(1),
  /** `mock=true` returns deterministic demo inventory without supplier keys. */
  mock: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"]).optional(),
});

/** UI-facing shape for a mock fare. The canonical offer never leaves the server. */
function mockFlightDto(offer: Offer) {
  const segments = offer.segments ?? [];
  const first = segments[0];
  const last = segments[segments.length - 1];
  return {
    id: offer.supplierOfferId,
    searchId: offer.supplierOfferId,
    supplier: offer.supplier,
    airline: first?.airline ?? "",
    flightNumber: first?.flightNumber ?? "",
    origin: first?.origin ?? "",
    destination: last?.destination ?? "",
    departure: { airport: first?.origin ?? "", time: first?.departureAt ?? "" },
    arrival: { airport: last?.destination ?? "", time: last?.arrivalAt ?? "" },
    durationMinutes: segments.reduce((sum, segment) => sum + segment.durationMinutes, 0),
    stops: Math.max(0, segments.length - 1),
    cabin: first?.cabin ?? "ECONOMY",
    price: offer.price.total.amount,
    supplierNet: offer.price.supplierNet.amount,
    currency: offer.price.supplierNet.currency,
    refundable: offer.refundable,
    baggageSummary: offer.baggageSummary ?? "",
    seatsLeft: offer.seatsLeft ?? 0,
    priceBreakup: offer.price,
    expiresAt: offer.expiresAt,
    mock: true,
  };
}

/** Real flight search through Amadeus when keys are configured (per-company). */
router.get(
  "/search",
  requireModulePermission("flights", "view"),
  validate(searchSchema, "query"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const query = req.query as unknown as z.infer<typeof searchSchema>;

    // Demo inventory: works with no supplier credentials, still paginated
    // server-side (max 500 rows) so the client cannot pull an unbounded list.
    if (query.mock === "true") {
      const offers = buildMockFlightOffers({
        origin: query.from.toUpperCase(),
        destination: query.to.toUpperCase(),
        date: query.date,
        adults: query.adults,
        ...(query.cabin ? { cabin: query.cabin as CabinClass } : {}),
      });
      const page = paginate(offers, { page: query.page, pageSize: query.pageSize });
      return ok(res, {
        configured: false,
        mock: true,
        currency: "INR",
        offers: page.items.map(mockFlightDto),
        pagination: page.pagination,
      });
    }

    const account = await resolveAmadeusAccount(organizationId);
    const creds: AmadeusCredentials | null = account
      ? { apiKey: account.apiKey, apiSecret: account.apiSecret, host: account.host }
      : null;

    if (!amadeusConfigured(creds)) {
      return ok(res, {
        configured: false,
        offers: [],
        message:
          "Live flight search needs Amadeus credentials. Configure them in Workspace → Integrations.",
      });
    }
    try {
      const { offers, currency } = await searchFlightOffers(
        {
          origin: query.from.toUpperCase(),
          destination: query.to.toUpperCase(),
          date: query.date,
          adults: query.adults,
        },
        creds,
      );
      return ok(res, {
        configured: true,
        currency,
        // `id` is the signed booking token; `searchId` is Amadeus' own id, kept
        // for support conversations. The raw offer never leaves the server.
        offers: offers.map((offer) => ({
          id: signOffer(organizationId, offer.raw),
          searchId: offer.id,
          airline: offer.airline,
          price: offer.price,
          currency: offer.currency,
          departure: offer.departure,
          arrival: offer.arrival,
          seatsLeft: offer.seatsLeft,
        })),
      });
    } catch (err) {
      return ok(res, {
        configured: true,
        offers: [],
        message: (err as Error).message,
      });
    }
  }),
);

/** Create a flight order (PNR) through Amadeus API with per-company credentials. */
const bookSchema = z.object({
  /** The signed offer id returned by /flights/search. */
  flightOfferId: z.string().min(1),
  passengers: z.array(
    z.object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
      gender: z.enum(["MALE", "FEMALE"]).default("MALE"),
    }),
  ),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(5),
  recordId: z.string().optional(),
});

/**
 * Travel-supply booking input (TBO). Deliberately flat: the client sends the
 * fare it was shown, the server re-prices it through the pricing engine and
 * never trusts a client-supplied selling price.
 */
const tboBookSchema = z.object({
  offerId: z.string().min(1).max(200),
  origin: z.string().regex(/^[A-Za-z]{3}$/, "Use the 3-letter airport code (DEL)"),
  destination: z.string().regex(/^[A-Za-z]{3}$/, "Use the 3-letter airport code (BOM)"),
  departDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  airline: z.string().max(100).default(""),
  flightNumber: z.string().max(30).default(""),
  departureAt: z.string().max(40).default(""),
  arrivalAt: z.string().max(40).default(""),
  durationMinutes: z.coerce.number().int().min(0).max(10_000).default(0),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"]).default("ECONOMY"),
  /** TBO net fare for all passengers, in `currency`. */
  supplierNet: z.coerce.number().min(0),
  currency: z.string().length(3).default("INR"),
  refundable: z.boolean().default(false),
  baggage: z.string().max(100).default(""),
  scope: z.enum(["DOMESTIC", "INTERNATIONAL"]).default("DOMESTIC"),
  serviceFee: z.coerce.number().min(0).max(100_000).optional(),
  passengers: z
    .array(
      z.object({
        type: z.enum(["ADT", "CHD", "INF"]).default("ADT"),
        title: z.string().max(10).optional(),
        firstName: z.string().min(1).max(80),
        lastName: z.string().min(1).max(80),
        dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        gender: z.enum(["MALE", "FEMALE"]).optional(),
        passportNumber: z.string().max(30).optional(),
        passportExpiry: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        nationality: z.string().max(3).optional(),
      }),
    )
    .min(1)
    .max(9),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(5).max(30),
  /** Reuse the same value to get the same booking back instead of a new one. */
  clientReference: z.string().min(4).max(80).optional(),
  idempotencyKey: z.string().min(4).max(120).optional(),
  recordId: z.string().optional(),
  remarks: z.string().max(500).optional(),
});

const TBO_ENVIRONMENTS: SupplierEnvironment[] = ["sandbox", "production"];

/**
 * POST /flights/book (TBO payload) — idempotent supplier booking.
 *
 * 1. validates the fare the client was shown;
 * 2. re-prices it with the pricing engine (markup, fee, GST, TCS);
 * 3. creates/reuses a BookingIntent keyed by clientReference;
 * 4. claims the intent atomically, so a second click cannot book twice;
 * 5. calls the TBO adapter — mock mode when the workspace has no credentials.
 */
async function bookTboFlight(req: Request, res: Response) {
  const parsed = tboBookSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new BadRequestError(
      parsed.error.errors.map((e) => `${e.path.join(".") || "body"}: ${e.message}`).join("; "),
    );
  }
  const body = parsed.data;
  const organizationId = req.auth!.organizationId;

  if (body.recordId) {
    const target = await prisma.record.findFirst({
      where: { id: body.recordId, organizationId },
      select: { id: true },
    });
    if (!target) throw new BadRequestError("Booking record not found");
  }

  const adults = body.passengers.filter((p) => p.type === "ADT").length;
  const children = body.passengers.filter((p) => p.type === "CHD").length;
  const infants = body.passengers.filter((p) => p.type === "INF").length;

  const { breakup } = calculateSellingPrice({
    supplierNet: body.supplierNet,
    currency: body.currency.toUpperCase(),
    product: "FLIGHT",
    scope: body.scope,
    cabin: body.cabin,
    supplierKey: "tbo-flight",
    passengers: { adults: Math.max(1, adults), children, infants },
    segmentCount: 1,
    ...(body.serviceFee !== undefined
      ? { serviceFee: { type: "FLAT" as const, value: body.serviceFee } }
      : {}),
  });

  const departureAt = body.departureAt || `${body.departDate}T00:00:00`;
  const arrivalAt = body.arrivalAt || departureAt;
  const origin = body.origin.toUpperCase();
  const destination = body.destination.toUpperCase();

  const offer: Offer = {
    supplier: "tbo-flight",
    supplierOfferId: body.offerId,
    product: "FLIGHT",
    itineraryKey: `tbo-flight:${origin}-${destination}:${body.departDate}:${body.flightNumber || body.offerId}`,
    segments: [
      {
        airline: body.airline,
        flightNumber: body.flightNumber,
        origin,
        destination,
        departureAt,
        arrivalAt,
        durationMinutes: body.durationMinutes,
        cabin: body.cabin,
      },
    ],
    price: breakup,
    refundable: body.refundable,
    ...(body.baggage ? { baggageSummary: body.baggage } : {}),
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  };

  const clientReference = body.clientReference ?? newClientReference();
  const idempotencyKey = body.idempotencyKey ?? clientReference;

  const { intent } = await getOrCreateBookingIntent({
    organizationId,
    userId: req.auth!.userId,
    product: "FLIGHT",
    supplierKey: "tbo-flight",
    clientReference,
    idempotencyKey,
    amount: breakup.total.amount,
    currency: breakup.total.currency,
    priceBreakup: breakup,
    requestPayload: {
      offerId: body.offerId,
      origin,
      destination,
      departDate: body.departDate,
      cabin: body.cabin,
      passengers: { adults, children, infants },
    },
    recordId: body.recordId ?? null,
  });

  // Sandbox first, then production. No connection = mock mode, never a fake
  // ticket presented as real (the response says `mock: true`).
  let resolved: Awaited<ReturnType<typeof resolveSupplierConnection>> = null;
  for (const environment of TBO_ENVIRONMENTS) {
    resolved = await resolveSupplierConnection(organizationId, "tbo-flight", {
      environment,
    }).catch(() => null);
    if (resolved) break;
  }

  const environment: SupplierEnvironment = resolved
    ? (resolved.connection.environment as SupplierEnvironment)
    : "sandbox";
  const credentials = resolved ? resolved.credentials : { mock: "true" };
  const mock = !resolved;

  if (!tboFlightAdapter.book) {
    throw new BadRequestError("TBO booking is not available on this deployment.");
  }
  const bookWithTbo = tboFlightAdapter.book.bind(tboFlightAdapter);

  let execution;
  try {
    execution = await executeBookingIntent({
      intentId: intent.id,
      book: () =>
        bookWithTbo(
          {
            offer,
            passengers: body.passengers,
            contact: { email: body.contactEmail, phone: body.contactPhone },
            clientReference: intent.clientReference,
            idempotencyKey: intent.idempotencyKey,
            ...(body.remarks ? { remarks: body.remarks } : {}),
          },
          {
            organizationId,
            supplierKey: "tbo-flight",
            environment,
            credentials,
            correlationId:
              (req as Request & { requestId?: string }).requestId ?? crypto.randomUUID(),
          },
        ),
    });
  } catch (error) {
    if (isSupplierError(error)) {
      throw new AppError(
        error.message,
        error.code === "AUTH_FAILED" ? 400 : error.code === "PRICE_CHANGED" ? 409 : 502,
        error.code.toLowerCase(),
      );
    }
    throw error;
  }

  // A duplicate request never calls TBO again; it gets the stored intent back.
  if (execution.state !== "booked" || !execution.result) {
    return ok(res, {
      duplicate: true,
      state: execution.state,
      mock,
      intent: bookingIntentDto(execution.intent),
      booking: execution.intent.supplierBookingId
        ? {
            supplierBookingId: execution.intent.supplierBookingId,
            supplierPnr: execution.intent.supplierPnr || null,
            status: execution.intent.status,
          }
        : null,
    });
  }

  await recordAudit({
    organizationId,
    action: "Created",
    moduleId: "flights",
    recordId: body.recordId ?? intent.id,
    label: `${mock ? "Mock" : "TBO"} flight booking ${execution.result.supplierPnr ?? ""}`,
    meta: { clientReference: intent.clientReference, intentId: intent.id, mock },
    req,
  });

  return ok(res, {
    duplicate: false,
    mock,
    intent: bookingIntentDto(execution.intent),
    booking: {
      supplierBookingId: execution.result.supplierBookingId,
      supplierPnr: execution.result.supplierPnr ?? null,
      status: execution.result.status,
      confirmationNo: execution.result.confirmationNo ?? null,
    },
    priceBreakup: breakup,
  });
}

router.post(
  "/book",
  requireModulePermission("flights", "create"),
  asyncHandler(async (req, res) => {
    // Supplier bookings (TBO) carry `offerId`; the legacy Amadeus flow carries
    // a signed `flightOfferId`. Both are served on POST /book.
    if (req.body && typeof req.body === "object" && "offerId" in req.body) {
      return bookTboFlight(req, res);
    }

    const parsedBody = bookSchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new BadRequestError(
        parsedBody.error.errors
          .map((e) => `${e.path.join(".") || "body"}: ${e.message}`)
          .join("; "),
      );
    }

    const organizationId = req.auth!.organizationId;
    const account = await resolveAmadeusAccount(organizationId);
    const creds = account
      ? { apiKey: account.apiKey, apiSecret: account.apiSecret, host: account.host }
      : null;

    if (!amadeusConfigured(creds)) {
      throw new BadRequestError(
        "Amadeus is not configured. Connect it in Workspace → Integrations.",
      );
    }

    const body = parsedBody.data;
    const offer = readOffer(organizationId, body.flightOfferId);

    // Never attach a PNR to another tenant's booking record.
    if (body.recordId) {
      const target = await prisma.record.findFirst({
        where: { id: body.recordId, organizationId },
        select: { id: true },
      });
      if (!target) throw new BadRequestError("Booking record not found");
    }

    const result = await createFlightOrder(
      {
        flightOffer: offer,
        passengers: body.passengers,
        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone,
      },
      creds,
    );

    const itinerary = (offer["itineraries"] as Array<{ segments?: unknown[] }> | undefined)?.[0];
    const segment = (itinerary?.segments?.[0] ?? {}) as {
      carrierCode?: string;
      departure?: { iataCode?: string; at?: string };
      arrival?: { iataCode?: string; at?: string };
    };

    const pnr = await prisma.flightPNR.create({
      data: {
        organizationId,
        recordId: body.recordId ?? null,
        pnr: result.pnr,
        gds: "Amadeus",
        airline: segment.carrierCode ?? "",
        route: `${segment.departure?.iataCode ?? ""}-${segment.arrival?.iataCode ?? ""}`,
        departure: segment.departure?.at ?? "",
        passengers: JSON.stringify(body.passengers),
        fareType: "Economy",
        status: "Active",
        ticketNumbers: JSON.stringify([]),
        notes: `Amadeus Order ID: ${result.orderId}`,
        createdById: req.auth!.userId,
      },
    });

    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "pnr",
      recordId: body.recordId ?? pnr.id,
      label: `Flight booked on Amadeus — PNR ${result.pnr}`,
      meta: { orderId: result.orderId },
      req,
    });

    return ok(res, { ...result, pnrId: pnr.id });
  }),
);

export default router;
