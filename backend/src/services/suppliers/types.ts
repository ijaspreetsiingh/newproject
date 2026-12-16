/**
 * Canonical travel-supply contract.
 *
 * Every supplier adapter speaks these types, so search, pricing, booking and
 * servicing never contain supplier-specific branches. Supplier payloads stay in
 * `raw` and are never returned to a browser.
 *
 * Design rules:
 *  - money is a number + currency, never a formatted string;
 *  - every offer carries an expiry, because a fare is only a price until the
 *    supplier revalidates it;
 *  - errors are a closed taxonomy, so the UI can decide what to show and the
 *    orchestrator can decide whether to retry or fall back.
 */
import type { ZodTypeAny } from "zod";

export type SupplierProduct = "FLIGHT" | "HOTEL" | "TRANSFER" | "ACTIVITY" | "RAIL" | "BUS";
export type SupplierScope = "DOMESTIC" | "INTERNATIONAL" | "BOTH";
export type SupplierEnvironment = "sandbox" | "production";
export type PaxType = "ADT" | "CHD" | "INF";
export type CabinClass = "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
export type TripType = "ONE_WAY" | "ROUND_TRIP" | "MULTI_CITY";

export type Money = { amount: number; currency: string };

export type FareComponent = {
  type:
    | "BASE_FARE"
    | "TAX"
    | "FEE"
    | "SURCHARGE"
    | "DISCOUNT"
    | "MARKUP"
    | "SERVICE_FEE"
    | "GST"
    | "TCS";
  amount: Money;
  label?: string;
};

export type PriceBreakup = {
  supplierNet: Money;
  components: FareComponent[];
  markup: Money;
  serviceFee: Money;
  discount: Money;
  /** GST and any other consumption tax. */
  tax: Money;
  /** Tax collected at source (overseas packages). */
  tcs: Money;
  total: Money;
  perPax: Array<{ type: PaxType; total: Money }>;
};

export type CancellationPolicy = {
  refundable: boolean;
  rules: Array<{ fromHoursBefore: number; penalty: Money; note?: string }>;
  noShowPenalty?: Money;
};

export type SupplierCapability = {
  product: SupplierProduct;
  scope: SupplierScope;
  multiCity?: boolean;
  ancillaries?: boolean;
  hold?: boolean;
  webhooks?: boolean;
  asyncSearch?: boolean;
};

/** Credentials exactly as the organisation entered them, decrypted in memory only. */
export type SupplierCredentials = Record<string, string>;

export type SupplierLogger = {
  info: (message: string, meta?: Record<string, unknown>) => void;
  warn: (message: string, meta?: Record<string, unknown>) => void;
  error: (message: string, meta?: Record<string, unknown>) => void;
};

export type SupplierContext = {
  organizationId: string;
  supplierKey: string;
  environment: SupplierEnvironment;
  credentials: SupplierCredentials;
  correlationId: string;
  signal?: AbortSignal;
  logger?: SupplierLogger;
};

export type HealthResult = {
  ok: boolean;
  message: string;
  latencyMs: number;
  code?: SupplierErrorCode;
  details?: Record<string, unknown>;
};

export type FlightSegmentInput = {
  origin: string;
  destination: string;
  /** ISO date (YYYY-MM-DD). */
  departDate: string;
};

export type FlightSearchInput = {
  tripType: TripType;
  segments: FlightSegmentInput[];
  adults: number;
  children?: number;
  infants?: number;
  cabin?: CabinClass;
  currency?: string;
  directOnly?: boolean;
};

export type FlightSegment = {
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  durationMinutes: number;
  cabin?: CabinClass;
  aircraft?: string;
};

export type HotelRoomRequest = {
  adults: number;
  children: number;
  childAges?: number[];
};

export type HotelSearchInput = {
  destinationCode: string;
  /** ISO date (YYYY-MM-DD). */
  checkIn: string;
  checkOut: string;
  rooms: HotelRoomRequest[];
  nationality?: string;
  currency?: string;
  hotelCodes?: string[];
};

export type HotelOfferDetails = {
  hotelCode: string;
  hotelName: string;
  cityCode?: string;
  address?: string;
  starRating?: number;
  roomCode?: string;
  roomName?: string;
  boardType?: string;
  cancellationPolicy?: CancellationPolicy;
};

export type Offer = {
  supplier: string;
  supplierOfferId: string;
  product: SupplierProduct;
  /** Stable key used to compare the same itinerary across suppliers. */
  itineraryKey: string;
  segments?: FlightSegment[];
  hotel?: HotelOfferDetails;
  price: PriceBreakup;
  refundable: boolean;
  fareRules?: string[];
  cancellationPolicy?: CancellationPolicy;
  baggageSummary?: string;
  seatsLeft?: number;
  /** ISO timestamp — a supplier must revalidate after this. */
  expiresAt: string;
  /** Server-only supplier payload. Never send to the browser. */
  raw?: unknown;
};

export type Passenger = {
  type: PaxType;
  title?: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string;
  passportNumber?: string;
  passportExpiry?: string;
  nationality?: string;
  email?: string;
  phone?: string;
};

export type ContactDetails = {
  email: string;
  phone: string;
  countryCallingCode?: string;
  address?: string;
  city?: string;
  country?: string;
};

export type BookInput = {
  offer: Offer;
  passengers: Passenger[];
  contact: ContactDetails;
  /** Stable per booking attempt; shown to the supplier and to support. */
  clientReference: string;
  /** Deduplicates a retried request into the same supplier booking. */
  idempotencyKey: string;
  remarks?: string;
};

export type BookResult = {
  supplierBookingId: string;
  supplierPnr?: string;
  status: "CONFIRMED" | "PENDING" | "FAILED";
  confirmationNo?: string;
  ticketNumbers?: string[];
  ticketingDeadline?: string;
  raw?: unknown;
};

export type TicketResult = {
  ticketNumbers: string[];
  status: "TICKETED" | "PENDING" | "FAILED";
  raw?: unknown;
};

export type CancelInput = {
  supplierBookingId: string;
  reason?: string;
  /** True when the caller already knows the cancellation is chargeable. */
  confirmPenalty?: boolean;
};

export type CancelResult = {
  status: "CANCELLED" | "PENDING" | "FAILED";
  penalty?: Money;
  refundAmount?: Money;
  raw?: unknown;
};

export type RefundInput = {
  supplierBookingId: string;
  reason?: string;
  amount?: Money;
};

export type RefundResult = {
  status: "REFUNDED" | "PENDING" | "FAILED";
  refundAmount?: Money;
  raw?: unknown;
};

export type ReissueInput = {
  supplierBookingId: string;
  segments: FlightSegmentInput[];
  reason?: string;
};

export type ReissueResult = {
  status: "REISSUED" | "PENDING" | "FAILED";
  additionalAmount?: Money;
  raw?: unknown;
};

/** Supplier-side mirror of a booking; the customer-facing shell is `Record`. */
export type SupplierBookingMirror = {
  supplierKey: string;
  supplierBookingId: string;
  supplierPnr?: string;
  status: string;
  confirmationNo?: string;
  ticketNumbers?: string[];
  ticketingDeadline?: string;
  raw?: unknown;
};

export type SyncResult = {
  synced: number;
  skipped: number;
  message: string;
};

/**
 * Closed error taxonomy. A supplier adapter must never throw a bare Error:
 * the orchestrator and the UI both switch on `code`.
 */
export type SupplierErrorCode =
  | "AUTH_FAILED"
  | "SUPPLIER_TIMEOUT"
  | "RATE_LIMITED"
  | "NO_AVAILABILITY"
  | "PRICE_CHANGED"
  | "INVALID_PAX"
  | "DUPLICATE_BOOKING"
  | "PAYMENT_REQUIRED"
  | "SUPPLIER_DOWN"
  | "VALIDATION"
  | "ADAPTER_NOT_IMPLEMENTED"
  | "UNKNOWN";

const RETRYABLE: ReadonlySet<SupplierErrorCode> = new Set<SupplierErrorCode>([
  "SUPPLIER_TIMEOUT",
  "RATE_LIMITED",
  "SUPPLIER_DOWN",
  "UNKNOWN",
]);

export class SupplierError extends Error {
  readonly code: SupplierErrorCode;
  readonly retryable: boolean;
  readonly httpStatus?: number;
  /** Supplier's own wording. Logged only, never shown to the customer. */
  readonly supplierMessage?: string;
  readonly details?: Record<string, unknown>;

  constructor(
    code: SupplierErrorCode,
    message: string,
    options: {
      retryable?: boolean;
      httpStatus?: number;
      supplierMessage?: string;
      details?: Record<string, unknown>;
      cause?: unknown;
    } = {},
  ) {
    super(message);
    this.name = "SupplierError";
    this.code = code;
    this.retryable = options.retryable ?? RETRYABLE.has(code);
    this.httpStatus = options.httpStatus;
    this.supplierMessage = options.supplierMessage;
    this.details = options.details;
    if (options.cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export function isSupplierError(error: unknown): error is SupplierError {
  return error instanceof SupplierError;
}

/** Normalises anything an adapter throws into the taxonomy above. */
export function toSupplierError(error: unknown, fallbackMessage = "Supplier request failed"): SupplierError {
  if (isSupplierError(error)) return error;
  if (error instanceof Error && error.name === "AbortError") {
    return new SupplierError("SUPPLIER_TIMEOUT", "The supplier did not respond in time", {
      cause: error,
    });
  }
  const message = error instanceof Error && error.message ? error.message : fallbackMessage;
  return new SupplierError("UNKNOWN", message, { cause: error });
}

export type CredentialField = {
  key: string;
  label: string;
  secret?: boolean;
  required?: boolean;
  placeholder?: string;
  help?: string;
  type?: "text" | "password" | "url" | "select";
  options?: string[];
};

/** What the workspace UI needs to render a supplier card and its connect form. */
export type SupplierDefinition = {
  key: string;
  name: string;
  category: string;
  description: string;
  products: SupplierProduct[];
  credentialFields: CredentialField[];
  environments: SupplierEnvironment[];
  docsUrl?: string;
};

/**
 * The one interface every travel supplier implements.
 *
 * Only `health` is mandatory in Phase 1, so a supplier can be connected and
 * verified before its search/booking methods are written.
 */
export interface SupplierAdapter {
  /** Stable key, e.g. "tbo-flight". Matches `SupplierConnection.supplierKey`. */
  key: string;
  name: string;
  category: string;
  /** Validated on save and again before every health check. */
  credentialSchema: ZodTypeAny;
  capabilities: SupplierCapability[];

  health(credentials: SupplierCredentials, ctx: SupplierContext): Promise<HealthResult>;

  searchFlight?(input: FlightSearchInput, ctx: SupplierContext): Promise<Offer[]>;
  searchHotel?(input: HotelSearchInput, ctx: SupplierContext): Promise<Offer[]>;

  revalidate?(offer: Offer, ctx: SupplierContext): Promise<Offer>;
  book?(input: BookInput, ctx: SupplierContext): Promise<BookResult>;
  ticket?(booking: SupplierBookingMirror, ctx: SupplierContext): Promise<TicketResult>;
  cancel?(input: CancelInput, ctx: SupplierContext): Promise<CancelResult>;
  refund?(input: RefundInput, ctx: SupplierContext): Promise<RefundResult>;
  reissue?(input: ReissueInput, ctx: SupplierContext): Promise<ReissueResult>;
  getBooking?(supplierBookingId: string, ctx: SupplierContext): Promise<SupplierBookingMirror>;
  verifyWebhook?(headers: Record<string, string>, rawBody: string): boolean;
  syncStaticContent?(ctx: SupplierContext): Promise<SyncResult>;
}
