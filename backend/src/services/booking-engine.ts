/**
 * Booking engine — idempotent booking intents.
 *
 * A booking must survive three awkward realities:
 *   1. the traveller (or a flaky network) sends the same Book request twice;
 *   2. two API instances handle those requests at the same time;
 *   3. the supplier times out after it has already created the booking.
 *
 * The protection has two layers:
 *   • a unique `(organizationId, clientReference)` row, so a retried request
 *     resolves to the same intent;
 *   • an atomic status claim (`created → supplier_pending`), so only one
 *     request can reach the supplier. The loser gets the existing intent back
 *     instead of creating a second ticket.
 *
 * Once a supplier call succeeds, the PNR/booking id is stored on the intent and
 * every later request returns that stored response.
 */
import { Prisma, type BookingIntent } from "@prisma/client";
import crypto from "node:crypto";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../lib/errors";
import { parseJson } from "../lib/utils";
import {
  toSupplierError,
  type BookResult,
  type PriceBreakup,
} from "./suppliers/types";

export type BookingIntentStatus =
  | "created"
  | "supplier_pending"
  | "confirmed"
  | "failed"
  | "cancelled";

export type CreateBookingIntentInput = {
  organizationId: string;
  userId?: string | null;
  product: string;
  supplierKey: string;
  /** Stable per booking attempt. Reuse it to get the same intent back. */
  clientReference: string;
  /** Defaults to clientReference. */
  idempotencyKey?: string;
  amount: number;
  currency: string;
  priceBreakup: PriceBreakup | Record<string, unknown>;
  requestPayload?: Record<string, unknown>;
  recordId?: string | null;
  offerSnapshotId?: string | null;
};

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** A collision-resistant reference a human can quote to support. */
export function newClientReference(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TD-${stamp}-${random}`;
}

async function findExistingIntent(
  organizationId: string,
  clientReference: string,
  idempotencyKey: string,
): Promise<BookingIntent | null> {
  return prisma.bookingIntent.findFirst({
    where: {
      organizationId,
      OR: [{ clientReference }, { idempotencyKey }],
    },
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Returns the existing intent for this clientReference/idempotencyKey, or
 * creates one. Safe under concurrent identical requests.
 */
export async function getOrCreateBookingIntent(
  input: CreateBookingIntentInput,
): Promise<{ intent: BookingIntent; created: boolean }> {
  const idempotencyKey = input.idempotencyKey ?? input.clientReference;

  const existing = await findExistingIntent(
    input.organizationId,
    input.clientReference,
    idempotencyKey,
  );
  if (existing) return { intent: existing, created: false };

  try {
    const intent = await prisma.bookingIntent.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId ?? null,
        product: input.product,
        supplierKey: input.supplierKey,
        clientReference: input.clientReference,
        idempotencyKey,
        status: "created",
        amount: new Prisma.Decimal(input.amount.toFixed(2)),
        currency: input.currency,
        priceBreakup: JSON.stringify(input.priceBreakup),
        requestPayload: JSON.stringify(input.requestPayload ?? {}),
        recordId: input.recordId ?? null,
        offerSnapshotId: input.offerSnapshotId ?? null,
      },
    });
    return { intent, created: true };
  } catch (error) {
    // Another request created the same intent between the read and the write.
    if (isUniqueViolation(error)) {
      const raced = await findExistingIntent(
        input.organizationId,
        input.clientReference,
        idempotencyKey,
      );
      if (raced) return { intent: raced, created: false };
    }
    throw error;
  }
}

/**
 * Atomically claims the right to call the supplier. Only one caller can move
 * a `created` intent to `supplier_pending`; everyone else must reuse it.
 */
export async function claimBookingIntent(intentId: string): Promise<boolean> {
  const result = await prisma.bookingIntent.updateMany({
    where: { id: intentId, status: "created" },
    data: { status: "supplier_pending", errorCode: "", errorMessage: "" },
  });
  return result.count === 1;
}

export async function completeBookingIntent(
  intentId: string,
  result: BookResult,
): Promise<BookingIntent> {
  const status: BookingIntentStatus =
    result.status === "CONFIRMED"
      ? "confirmed"
      : result.status === "PENDING"
        ? "supplier_pending"
        : "failed";

  return prisma.bookingIntent.update({
    where: { id: intentId },
    data: {
      status,
      supplierBookingId: result.supplierBookingId,
      supplierPnr: result.supplierPnr ?? "",
      errorCode: result.status === "FAILED" ? "SUPPLIER_FAILED" : "",
      errorMessage: "",
    },
  });
}

export async function failBookingIntent(
  intentId: string,
  code: string,
  message: string,
): Promise<void> {
  await prisma.bookingIntent.updateMany({
    // Never overwrite a booking that succeeded in the meantime.
    where: { id: intentId, status: { in: ["created", "supplier_pending"] } },
    data: { status: "failed", errorCode: code, errorMessage: message.slice(0, 1000) },
  });
}

export type BookingExecutionState =
  | "booked"
  | "in_progress"
  | "already_completed"
  | "failed"
  | "cancelled";

/**
 * Runs the supplier call exactly once for this intent.
 *
 * `book` is only invoked by the caller that wins the atomic claim. A duplicate
 * request returns `in_progress` / `already_completed` with the stored intent,
 * and the route answers with the same body as the first request.
 */
export async function executeBookingIntent(input: {
  intentId: string;
  book: () => Promise<BookResult>;
}): Promise<{
  intent: BookingIntent;
  result: BookResult | null;
  state: BookingExecutionState;
}> {
  const intent = await prisma.bookingIntent.findUnique({ where: { id: input.intentId } });
  if (!intent) throw new NotFoundError("Booking intent");

  if (intent.status === "confirmed") {
    return { intent, result: null, state: "already_completed" };
  }
  if (intent.status === "supplier_pending") {
    return { intent, result: null, state: "in_progress" };
  }
  if (intent.status === "failed" || intent.status === "cancelled") {
    return {
      intent,
      result: null,
      state: intent.status === "failed" ? "failed" : "cancelled",
    };
  }

  const claimed = await claimBookingIntent(intent.id);
  if (!claimed) {
    const current = await prisma.bookingIntent.findUnique({ where: { id: intent.id } });
    return {
      intent: current ?? intent,
      result: null,
      state: current?.status === "supplier_pending" ? "in_progress" : "already_completed",
    };
  }

  try {
    const result = await input.book();
    const updated = await completeBookingIntent(intent.id, result);
    return { intent: updated, result, state: "booked" };
  } catch (error) {
    const supplierError = toSupplierError(error);
    await failBookingIntent(intent.id, supplierError.code, supplierError.message);
    throw error;
  }
}

/**
 * Releases intents stuck in `supplier_pending` (a process died mid-call).
 * They are marked failed with a clear code so an operator can reconcile with
 * the supplier before retrying — never blindly re-book.
 */
export async function releaseStaleBookingIntents(olderThanMinutes = 15): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);
  const result = await prisma.bookingIntent.updateMany({
    where: { status: "supplier_pending", updatedAt: { lt: cutoff } },
    data: {
      status: "failed",
      errorCode: "STALE_INTENT",
      errorMessage:
        "The server stopped while this booking was in progress. Check the supplier before retrying.",
    },
  });
  return result.count;
}

/** Safe representation for API responses (no internal ids beyond the intent). */
export function bookingIntentDto(intent: BookingIntent) {
  return {
    id: intent.id,
    clientReference: intent.clientReference,
    idempotencyKey: intent.idempotencyKey,
    product: intent.product,
    supplierKey: intent.supplierKey,
    status: intent.status,
    amount: Number(intent.amount),
    currency: intent.currency,
    priceBreakup: parseJson<Record<string, unknown>>(intent.priceBreakup, {}),
    supplierBookingId: intent.supplierBookingId || null,
    supplierPnr: intent.supplierPnr || null,
    errorCode: intent.errorCode || null,
    errorMessage: intent.errorMessage || null,
    recordId: intent.recordId,
    createdAt: intent.createdAt.toISOString(),
    updatedAt: intent.updatedAt.toISOString(),
  };
}
