/**
 * TBO Air adapter — Authenticate, one-way Search and Book.
 *
 * TBO's Universal Air API works as a session protocol:
 *   1. POST Authenticate { ClientId, UserName, Password, EndUserIp }
 *      → { IsSuccess, TokenId, TrackingId, Errors[] }
 *   2. send TokenId in every later call (Search, FareQuote, Book, Ticket)
 *   3. the token is valid until midnight, so it is cached instead of minted
 *      on every search; the tracking id from a search is valid ~15 minutes.
 *
 * Endpoints (universal API):
 *   Auth   POST https://api.tektravels.com/SharedServices/SharedData.svc/rest/Authenticate
 *   Search POST https://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Search
 *   Book   POST https://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Book
 *
 * Both can be overridden per workspace (`authUrl`, `baseUrl`) because TBO
 * issues different hosts to different partners.
 *
 * Raw TBO payloads never leave the server: offers carry them in `raw`, which
 * the API layer strips before responding.
 */
import crypto from "node:crypto";
import { z } from "zod";
import {
  SupplierError,
  toSupplierError,
  type BookInput,
  type BookResult,
  type CabinClass,
  type FareComponent,
  type FlightSearchInput,
  type FlightSegment,
  type HealthResult,
  type Offer,
  type PaxType,
  type PriceBreakup,
  type SupplierAdapter,
  type SupplierContext,
  type SupplierCredentials,
} from "./types";

const AUTH_URL =
  "https://api.tektravels.com/SharedServices/SharedData.svc/rest/Authenticate";
const FLIGHT_BASE =
  "https://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest";

/** TBO tokens are valid until midnight; a short cache avoids re-auth storms. */
const TOKEN_TTL_MS = 45 * 60 * 1000;
/** A search's TrackingId/ResultIndex is only valid for about 15 minutes. */
const SEARCH_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 25_000;

type TboRecord = Record<string, unknown>;
type TboAuth = { tokenId: string; trackingId: string; currency: string };

const tokenCache = new Map<string, { value: TboAuth; expiresAt: number }>();

/** Test helper: clears the in-memory token cache. */
export function resetTboTokenCache(): void {
  tokenCache.clear();
}

// ─── Small safe coercions ────────────────────────────────────────────────────

const asRecord = (value: unknown): TboRecord =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as TboRecord) : {};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const str = (value: unknown, fallback = ""): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
};

const num = (value: unknown, fallback = 0): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const bool = (value: unknown): boolean =>
  value === true || value === "true" || value === 1 || value === "1";

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

// ─── Endpoint helpers ────────────────────────────────────────────────────────

function baseUrl(credentials: SupplierCredentials): string {
  return (credentials.baseUrl || FLIGHT_BASE).replace(/\/$/, "");
}

function authUrl(credentials: SupplierCredentials): string {
  return credentials.authUrl || AUTH_URL;
}

function endUserIp(credentials: SupplierCredentials): string {
  return (credentials.endUserIp || "127.0.0.1").trim();
}

function cacheKey(credentials: SupplierCredentials): string {
  return `${credentials.clientId ?? ""}|${credentials.username ?? ""}|${baseUrl(credentials)}`;
}

function cabinToTbo(cabin: CabinClass | undefined): number {
  switch (cabin) {
    case "ECONOMY":
      return 2;
    case "PREMIUM_ECONOMY":
      return 3;
    case "BUSINESS":
      return 4;
    case "FIRST":
      return 6;
    default:
      return 1; // all cabins
  }
}

function cabinFromTbo(value: number): CabinClass | undefined {
  switch (value) {
    case 2:
      return "ECONOMY";
    case 3:
      return "PREMIUM_ECONOMY";
    case 4:
      return "BUSINESS";
    case 6:
      return "FIRST";
    default:
      return undefined;
  }
}

function paxTypeFromTbo(value: number): PaxType {
  if (value === 2) return "CHD";
  if (value === 3) return "INF";
  return "ADT";
}

// ─── HTTP ────────────────────────────────────────────────────────────────────

async function tboPost(
  url: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    const timedOut = name === "TimeoutError" || name === "AbortError";
    throw new SupplierError(
      timedOut ? "SUPPLIER_TIMEOUT" : "SUPPLIER_DOWN",
      timedOut
        ? "TBO did not respond in time. Try the search again."
        : "Could not reach TBO. Check the API host and the server's network access.",
      { cause: error },
    );
  }

  const text = await response.text();
  if (!response.ok) {
    throw new SupplierError(
      response.status === 401 || response.status === 403 ? "AUTH_FAILED" : "SUPPLIER_DOWN",
      response.status === 401 || response.status === 403
        ? "TBO rejected the session. Reconnect TBO in Integrations → Travel Suppliers."
        : `TBO returned HTTP ${response.status}.`,
      { httpStatus: response.status, supplierMessage: text.slice(0, 500) },
    );
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new SupplierError(
      "VALIDATION",
      "TBO returned a response that is not valid JSON.",
      { supplierMessage: text.slice(0, 500) },
    );
  }
}

function containerOf(payload: unknown): TboRecord {
  const root = asRecord(payload);
  return root.Response ? asRecord(root.Response) : root;
}

/** Maps a TBO error object to the closed supplier taxonomy. */
function mapTboError(errorCode: number, message: string): SupplierError {
  const lower = message.toLowerCase();
  const authLike =
    errorCode === 1 ||
    errorCode === 4 ||
    lower.includes("token") ||
    lower.includes("session") ||
    lower.includes("unauthor") ||
    lower.includes("authentic");

  if (authLike) {
    return new SupplierError(
      "AUTH_FAILED",
      "TBO session expired or the credentials were rejected. Reconnect TBO in Integrations → Travel Suppliers.",
      { supplierMessage: message },
    );
  }
  if (lower.includes("no flight") || lower.includes("no result") || lower.includes("not available")) {
    return new SupplierError("NO_AVAILABILITY", "No flights are available for this search.", {
      supplierMessage: message,
    });
  }
  return new SupplierError("VALIDATION", "TBO rejected the request.", {
    supplierMessage: message,
  });
}

function throwIfTboError(container: TboRecord): void {
  const error = asRecord(container.Error);
  const errorCode = num(error.ErrorCode);
  const errorMessage = str(error.ErrorMessage);
  const firstError = asRecord(asArray(container.Errors)[0]);
  const message = errorMessage || str(firstError.ErrorMessage);

  if (errorCode > 0 && message) throw mapTboError(errorCode, message);
  if (message && firstError.ErrorCode !== undefined) {
    throw mapTboError(num(firstError.ErrorCode), message);
  }
}

// ─── Authenticate ────────────────────────────────────────────────────────────

/**
 * Mints (or reuses) a TBO token. One token is generated per session and
 * echoed in every Search/Book call.
 */
export async function authenticateTbo(
  credentials: SupplierCredentials,
  signal?: AbortSignal,
): Promise<TboAuth> {
  const clientId = (credentials.clientId ?? "").trim();
  const username = (credentials.username ?? "").trim();
  const password = credentials.password ?? "";

  if (!clientId || !username || !password) {
    throw new SupplierError(
      "AUTH_FAILED",
      "TBO Client ID, username and API password are required.",
    );
  }

  const key = cacheKey(credentials);
  const cached = tokenCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const payload = await tboPost(
    authUrl(credentials),
    {
      ClientId: clientId,
      UserName: username,
      Password: password,
      EndUserIp: endUserIp(credentials),
    },
    signal,
  );

  const container = containerOf(payload);
  const tokenId = str(container.TokenId) || str(asRecord(payload).TokenId);
  const isSuccess =
    container.IsSuccess === undefined ? Boolean(tokenId) : bool(container.IsSuccess);

  if (!isSuccess || !tokenId) {
    const firstError = asRecord(asArray(container.Errors)[0]);
    throw new SupplierError(
      "AUTH_FAILED",
      "TBO rejected these credentials. Check the Client ID, username and API password.",
      {
        supplierMessage:
          str(firstError.ErrorMessage) || str(container.ErrorMessage) || "Authentication failed",
      },
    );
  }

  const value: TboAuth = {
    tokenId,
    trackingId: str(container.TrackingId),
    currency: str(asRecord(container.Agency).Currency),
  };
  tokenCache.set(key, { value, expiresAt: Date.now() + TOKEN_TTL_MS });
  return value;
}

// ─── Search request ──────────────────────────────────────────────────────────

function buildSearchRequest(
  input: FlightSearchInput,
  tokenId: string,
  ip: string,
): TboRecord {
  const first = input.segments[0]!;
  const departure = `${first.departDate}T00:00:00`;

  return {
    EndUserIp: ip,
    TokenId: tokenId,
    AdultCount: Math.max(1, input.adults),
    ChildCount: Math.max(0, input.children ?? 0),
    InfantCount: Math.max(0, input.infants ?? 0),
    DirectFlight: Boolean(input.directOnly),
    OneStopFlight: true,
    JourneyType: 1, // 1 = one-way
    PreferredAirlines: null,
    Segments: [
      {
        Origin: first.origin.toUpperCase(),
        Destination: first.destination.toUpperCase(),
        FlightCabinClass: cabinToTbo(input.cabin),
        PreferredDepartureTime: departure,
        PreferredArrivalTime: departure,
      },
    ],
    Sources: null,
  };
}

// ─── Search response normalisation ───────────────────────────────────────────

function flattenSegments(raw: unknown): TboRecord[] {
  const out: TboRecord[] = [];
  for (const entry of asArray(raw)) {
    if (Array.isArray(entry)) {
      for (const nested of entry) out.push(asRecord(nested));
    } else if (entry && typeof entry === "object") {
      out.push(asRecord(entry));
    }
  }
  return out;
}

function normalizeSegments(raw: unknown): FlightSegment[] {
  const segments: FlightSegment[] = [];
  for (const segment of flattenSegments(raw)) {
    const origin = str(segment.Origin).toUpperCase();
    const destination = str(segment.Destination).toUpperCase();
    const departureAt = str(segment.DepartureTime);
    if (!origin || !destination || !departureAt) continue;

    const cabin = cabinFromTbo(num(segment.CabinClass));
    segments.push({
      airline:
        str(segment.AirlineName) ||
        str(segment.AirlineCode) ||
        str(segment.MarketingCarrier),
      flightNumber: str(segment.FlightNumber),
      origin,
      destination,
      departureAt,
      arrivalAt: str(segment.ArrivalTime),
      durationMinutes: Math.max(0, Math.round(num(segment.Duration))),
      ...(cabin ? { cabin } : {}),
      ...(str(segment.Craft) ? { aircraft: str(segment.Craft) } : {}),
    });
  }
  return segments;
}

function buildPrice(result: TboRecord, currency: string): PriceBreakup {
  const fare = asRecord(result.Fare);
  const breakdown = asArray(result.FareBreakdown).map(asRecord);

  const baseFare =
    num(fare.BaseFare) || breakdown.reduce((sum, entry) => sum + num(entry.BaseFare), 0);
  const tax = num(fare.Tax) || breakdown.reduce((sum, entry) => sum + num(entry.Tax), 0);
  const totalFare =
    num(fare.OfferedFare) ||
    num(fare.TotalFare) ||
    num(fare.PublishedFare) ||
    breakdown.reduce((sum, entry) => sum + num(entry.TotalFare), 0);

  const components: FareComponent[] = [];
  if (baseFare > 0) {
    components.push({ type: "BASE_FARE", amount: { amount: round2(baseFare), currency } });
  }
  if (tax > 0) {
    components.push({ type: "TAX", amount: { amount: round2(tax), currency } });
  }
  if (components.length === 0) {
    components.push({ type: "BASE_FARE", amount: { amount: round2(totalFare), currency } });
  }

  const perPax: PriceBreakup["perPax"] =
    breakdown.length > 0
      ? breakdown
          .filter((entry) => num(entry.TotalFare) > 0 || num(entry.PassengerCount) > 0)
          .map((entry) => ({
            type: paxTypeFromTbo(num(entry.PassengerType, 1)),
            total: {
              amount: round2(num(entry.TotalFare, totalFare)),
              currency,
            },
          }))
      : [{ type: "ADT", total: { amount: round2(totalFare), currency } }];

  return {
    supplierNet: { amount: round2(totalFare), currency },
    components,
    markup: { amount: 0, currency },
    serviceFee: { amount: 0, currency },
    discount: { amount: 0, currency },
    tax: { amount: 0, currency },
    tcs: { amount: 0, currency },
    total: { amount: round2(totalFare), currency },
    perPax: perPax.length > 0 ? perPax : [{ type: "ADT", total: { amount: round2(totalFare), currency } }],
  };
}

/**
 * Normalises one TBO `Results[]` entry into a canonical offer.
 * Returns null for entries that cannot be priced or have no segments.
 */
export function normalizeTboResult(
  raw: unknown,
  options: { traceId?: string; receivedAt?: Date } = {},
): Offer | null {
  const result = asRecord(raw);
  const resultIndex = str(result.ResultIndex) || str(result.Resultindex);
  if (!resultIndex) return null;

  const fare = asRecord(result.Fare);
  const breakdown = asArray(result.FareBreakdown).map(asRecord);
  const currency =
    str(fare.Currency) || str(breakdown[0]?.Currency) || "INR";

  const segments = normalizeSegments(result.Segments);
  if (segments.length === 0) return null;

  const price = buildPrice(result, currency);
  const totalFare = price.supplierNet.amount;
  if (totalFare <= 0) return null;

  const baggage = [
    ...new Set(
      flattenSegments(result.Segments)
        .map((segment) => str(segment.Baggage))
        .filter(Boolean),
    ),
  ].join(", ");

  const receivedAt = options.receivedAt ?? new Date();
  const itineraryKey = crypto
    .createHash("sha256")
    .update(
      [
        "tbo-flight",
        resultIndex,
        segments
          .map((segment) => `${segment.airline}${segment.flightNumber}${segment.origin}${segment.departureAt}`)
          .join("|"),
        totalFare.toFixed(2),
        currency,
      ].join(":"),
    )
    .digest("hex")
    .slice(0, 24);

  return {
    supplier: "tbo-flight",
    supplierOfferId: resultIndex,
    product: "FLIGHT",
    itineraryKey,
    segments,
    price,
    refundable: bool(result.IsRefundable),
    expiresAt: new Date(receivedAt.getTime() + SEARCH_TTL_MS).toISOString(),
    ...(baggage ? { baggageSummary: baggage } : {}),
    raw: { ...result, traceId: options.traceId ?? "" },
  };
}

/**
 * Normalises a TBO Search response. Exported so fixtures can be tested without
 * network access.
 */
export function normalizeTboSearchResponse(
  payload: unknown,
  options: { receivedAt?: Date } = {},
): { offers: Offer[]; traceId: string; currency: string } {
  const container = containerOf(payload);
  throwIfTboError(container);

  const traceId = str(container.TraceId) || str(container.TrackingId);
  const receivedAt = options.receivedAt ?? new Date();
  const results = asArray(container.Results ?? container.Result ?? container.results);

  const offers: Offer[] = [];
  for (const result of results) {
    const offer = normalizeTboResult(result, { traceId, receivedAt });
    if (offer) offers.push(offer);
  }

  return {
    offers,
    traceId,
    currency: offers[0]?.price.supplierNet.currency ?? "INR",
  };
}

// ─── Mock booking ────────────────────────────────────────────────────────────

/**
 * Deterministic stand-in used when the workspace has not connected TBO yet
 * (and by tests). The same clientReference + idempotencyKey always produce the
 * same PNR, so a retried request cannot look like a second booking.
 */
export function mockTboBooking(input: BookInput): BookResult {
  const seed = crypto
    .createHash("sha256")
    .update(`${input.clientReference}:${input.idempotencyKey}`)
    .digest("hex")
    .toUpperCase();
  const pnr = `MOCK${seed.slice(0, 4)}`;

  return {
    supplierBookingId: `MOCK-${seed.slice(0, 10)}`,
    supplierPnr: pnr,
    status: "CONFIRMED",
    confirmationNo: pnr,
    ticketNumbers: [],
    raw: {
      mock: true,
      clientReference: input.clientReference,
      supplierOfferId: input.offer.supplierOfferId,
    },
  };
}

// ─── Adapter ─────────────────────────────────────────────────────────────────

export const tboFlightAdapter: SupplierAdapter = {
  key: "tbo-flight",
  name: "TBO Flights",
  category: "flight",
  credentialSchema: z.object({
    clientId: z.string().min(1).max(200),
    username: z.string().min(1).max(200),
    password: z.string().min(1).max(500),
    endUserIp: z.string().max(64).optional(),
    baseUrl: z.string().url().max(300).optional(),
    authUrl: z.string().url().max(300).optional(),
  }),
  capabilities: [{ product: "FLIGHT", scope: "BOTH", multiCity: false }],

  async health(credentials: SupplierCredentials, ctx: SupplierContext): Promise<HealthResult> {
    const started = Date.now();
    if (credentials.mock === "true") {
      return {
        ok: true,
        message: "TBO mock mode is active — searches and bookings never leave the server.",
        latencyMs: 0,
      };
    }

    try {
      const auth = await authenticateTbo(credentials, ctx.signal);
      const latencyMs = Date.now() - started;
      return {
        ok: true,
        message: `TBO issued a session token in ${latencyMs} ms.`,
        latencyMs,
        details: auth.trackingId ? { trackingId: auth.trackingId } : undefined,
      };
    } catch (error) {
      const supplierError = toSupplierError(error);
      return {
        ok: false,
        code: supplierError.code,
        message: supplierError.message,
        latencyMs: Date.now() - started,
      };
    }
  },

  async searchFlight(input: FlightSearchInput, ctx: SupplierContext): Promise<Offer[]> {
    if (input.tripType !== "ONE_WAY" || input.segments.length !== 1) {
      throw new SupplierError(
        "VALIDATION",
        "The TBO adapter currently supports one-way searches only.",
      );
    }

    const auth = await authenticateTbo(ctx.credentials, ctx.signal);
    const payload = await tboPost(
      `${baseUrl(ctx.credentials)}/Search`,
      buildSearchRequest(input, auth.tokenId, endUserIp(ctx.credentials)),
      ctx.signal,
    );

    return normalizeTboSearchResponse(payload).offers;
  },

  async book(input: BookInput, ctx: SupplierContext): Promise<BookResult> {
    if (ctx.credentials.mock === "true") return mockTboBooking(input);

    const auth = await authenticateTbo(ctx.credentials, ctx.signal);
    const rawOffer = asRecord(input.offer.raw);
    const traceId = str(rawOffer.traceId);

    const payload = {
      EndUserIp: endUserIp(ctx.credentials),
      TokenId: auth.tokenId,
      TraceId: traceId,
      ResultIndex: input.offer.supplierOfferId,
      Passengers: input.passengers.map((passenger, index) => ({
        Title: passenger.title ?? (passenger.gender === "FEMALE" ? "Ms" : "Mr"),
        FirstName: passenger.firstName,
        LastName: passenger.lastName,
        PaxType: passenger.type === "ADT" ? 1 : passenger.type === "CHD" ? 2 : 3,
        DateOfBirth: `${passenger.dateOfBirth ?? "1990-01-01"}T00:00:00`,
        Gender: passenger.gender === "FEMALE" ? 2 : 1,
        PassportNo: passenger.passportNumber ?? "",
        PassportExpiry: passenger.passportExpiry
          ? `${passenger.passportExpiry}T00:00:00`
          : "",
        AddressLine1: "",
        AddressLine2: "",
        City: input.contact.city ?? "",
        CountryCode: input.contact.country ?? "IN",
        CountryName: "India",
        CellCountryCode: input.contact.countryCallingCode ?? "91",
        ContactNo: input.contact.phone,
        Email: input.contact.email,
        IsPrimaryPAX: index === 0,
        Nationality: passenger.nationality ?? "IN",
      })),
      Remarks: input.remarks ?? "",
      ClientReference: input.clientReference,
    };

    const response = await tboPost(`${baseUrl(ctx.credentials)}/Book`, payload, ctx.signal);
    const container = containerOf(response);
    throwIfTboError(container);

    const bookingId = str(container.BookingId) || str(container.BookingID);
    const pnr = str(container.PNR) || str(container.Pnr);
    if (!bookingId && !pnr) {
      throw new SupplierError(
        "UNKNOWN",
        "TBO accepted the booking request but did not return a booking id. Contact TBO support with the client reference.",
      );
    }

    return {
      supplierBookingId: bookingId || pnr,
      supplierPnr: pnr,
      status: "CONFIRMED",
      confirmationNo: pnr,
      ticketNumbers: [],
      raw: container,
    };
  },
};
