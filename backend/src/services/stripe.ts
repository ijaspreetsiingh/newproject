/**
 * Stripe payment gateway service.
 *
 * Uses the Stripe REST API directly (no npm package) so the dependency
 * footprint stays small. Pattern mirrors the Razorpay service in payments.ts.
 *
 * Per-company: resolveStripeAccount() checks org channel settings first,
 * then falls back to STRIPE_SECRET_KEY env var.
 */

import crypto from "node:crypto";
import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { resolveStripeAccount } from "./channels";
import { syncRecordMoney } from "./payment-ledger";
import { env } from "../config/env";
import { parseJson, stringifyJson } from "../lib/utils";

const STRIPE_BASE = "https://api.stripe.com/v1";

function stripeAuth(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

export async function stripeConfigured(organizationId?: string): Promise<boolean> {
  if (organizationId) {
    const account = await resolveStripeAccount(organizationId);
    return Boolean(account?.secretKey);
  }
  return Boolean(env.STRIPE_SECRET_KEY);
}

/**
 * Creates a Stripe Checkout session for an invoice.
 * Falls back to recording a "created" payment row when Stripe is not
 * configured, so the finance screen can still track the collection.
 */
export async function createStripePaymentLink(input: {
  organizationId: string;
  organizationName: string;
  reference: string;
  amount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
}): Promise<{ id: string; status: string; checkoutUrl: string | null }> {
  if (input.amount <= 0) throw new BadRequestError("Invoice amount must be greater than zero");

  const record = await prisma.record.findFirst({
    where: { organizationId: input.organizationId, reference: input.reference, deletedAt: null },
  });
  if (!record) throw new NotFoundError("Invoice record");

  const account = await resolveStripeAccount(input.organizationId);
  const hasStripe = Boolean(account?.secretKey);

  // Create the ledger row first so the provider metadata can carry our payment
  // id. Webhooks then update exactly one row even when a tenant has several
  // payment links for the same invoice.
  const payment = await prisma.payment.create({
    data: {
      organizationId: input.organizationId,
      moduleId: "finance",
      recordReference: input.reference,
      amount: input.amount,
      currency: input.currency,
      method: hasStripe ? "Stripe" : "Recorded",
      status: "created",
      provider: "stripe",
      meta: stringifyJson({ source: "stripe_payment_link" }),
    },
  });

  if (!hasStripe || !account) {
    return { id: payment.id, status: payment.status, checkoutUrl: null };
  }

  const amountMinor = Math.round(input.amount * 100);
  const currency = input.currency.toLowerCase();
  const frontend = (env.FRONTEND_URL || env.APP_URL || "").replace(/\/+$/, "");
  const metadata: Record<string, string> = {
    org_id: input.organizationId,
    record_reference: input.reference,
    payment_id: payment.id,
  };
  const params = new URLSearchParams({
    "payment_method_types[]": "card",
    "line_items[0][price_data][currency]": currency,
    "line_items[0][price_data][product_data][name]": `Invoice ${input.reference} — ${input.organizationName}`,
    "line_items[0][price_data][unit_amount]": String(amountMinor),
    "line_items[0][quantity]": "1",
    mode: "payment",
    client_reference_id: payment.id,
    "success_url": `${frontend}/workspace/finance?ref=${encodeURIComponent(input.reference)}&status=processing`,
    "cancel_url": `${frontend}/workspace/finance?ref=${encodeURIComponent(input.reference)}&status=cancelled`,
    ...(input.customerEmail ? { customer_email: input.customerEmail } : {}),
  });
  for (const [key, value] of Object.entries(metadata)) {
    params.set(`metadata[${key}]`, value);
    params.set(`payment_intent_data[metadata][${key}]`, value);
  }

  const res = await fetch(`${STRIPE_BASE}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: stripeAuth(account.secretKey),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  const payload = (await res.json().catch(() => null)) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  } | null;

  if (!res.ok || !payload?.id) {
    await prisma.payment
      .update({ where: { id: payment.id }, data: { status: "failed" } })
      .catch(() => undefined);
    throw new BadRequestError(payload?.error?.message ?? `Stripe error (${res.status})`);
  }

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: payload.id,
      checkoutUrl: payload.url ?? null,
    },
  });

  return { id: updated.id, status: updated.status, checkoutUrl: updated.checkoutUrl ?? null };
}

/**
 * Verifies a Stripe-Signature header (`t=<unix>,v1=<hex>`) against the raw
 * body. Rejects stale timestamps (replay protection), supports Stripe's
 * multiple v1 signatures during secret rotation, and fails closed on any
 * malformed input.
 */
export function verifyStripeWebhook(
  rawBody: string,
  signature: string | undefined,
  secret: string,
  toleranceSeconds: number = env.WEBHOOK_TOLERANCE_SECONDS,
): boolean {
  if (!signature || !secret || !rawBody) return false;
  try {
    const timestampParts: string[] = [];
    const signatures: string[] = [];
    for (const part of signature.split(",")) {
      const eq = part.indexOf("=");
      if (eq <= 0) continue;
      const key = part.slice(0, eq).trim();
      const value = part.slice(eq + 1).trim();
      if (key === "t") timestampParts.push(value);
      else if (key === "v1" && value) signatures.push(value);
    }
    if (timestampParts.length !== 1 || signatures.length === 0) return false;
    const timestamp = Number(timestampParts[0]);
    if (!Number.isFinite(timestamp) || !Number.isInteger(timestamp)) return false;
    const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
    if (ageSeconds > toleranceSeconds) return false;

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${timestampParts[0]}.${rawBody}`)
      .digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");
    return signatures.some((candidate) => {
      const candidateBuf = Buffer.from(candidate, "utf8");
      return (
        candidateBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(candidateBuf, expectedBuf)
      );
    });
  } catch {
    return false;
  }
}

type StripeEventObject = {
  id?: string;
  object?: string;
  payment_status?: string;
  status?: string;
  metadata?: Record<string, string>;
  amount_total?: number;
  amount_received?: number;
  amount?: number;
  currency?: string;
  payment_intent?: string | { id?: string };
  client_reference_id?: string;
};

export type StripeWebhookPayload = {
  id?: string;
  type?: string;
  data?: { object?: StripeEventObject };
};

async function markStripePaymentPaid(input: {
  paymentId?: string;
  organizationId?: string;
  orderId?: string;
  paymentIntentId?: string;
  metadata?: Record<string, string>;
}): Promise<number> {
  let payment = null;
  if (input.paymentId) {
    payment = await prisma.payment.findFirst({
      where: {
        id: input.paymentId,
        provider: "stripe",
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      },
    });
  }
  if (!payment && input.orderId) {
    payment = await prisma.payment.findFirst({
      where: {
        provider: "stripe",
        providerOrderId: input.orderId,
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      },
    });
  }
  if (!payment && input.paymentIntentId) {
    payment = await prisma.payment.findFirst({
      where: {
        provider: "stripe",
        OR: [
          { providerPaymentId: input.paymentIntentId },
          { providerOrderId: input.paymentIntentId },
        ],
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      },
    });
  }
  if (!payment) {
    // Last resort: metadata names the invoice and there is exactly one open
    // Stripe payment row for it. Never touch an already-paid row.
    const orgId = input.organizationId ?? input.metadata?.org_id;
    const reference = input.metadata?.record_reference;
    if (orgId && reference) {
      payment = await prisma.payment.findFirst({
        where: {
          organizationId: orgId,
          provider: "stripe",
          recordReference: reference,
          status: { notIn: ["paid", "failed"] },
        },
        orderBy: { createdAt: "desc" },
      });
    }
  }
  if (!payment || payment.status === "paid") return 0;

  const result = await prisma.payment.updateMany({
    where: { id: payment.id, status: { not: "paid" } },
    data: {
      status: "paid",
      paidAt: new Date(),
      method: "Stripe",
      ...(input.paymentIntentId
        ? { providerPaymentId: input.paymentIntentId }
        : {}),
      meta: stringifyJson({
        ...parseJson<Record<string, unknown>>(payment.meta, {}),
        stripeEventOrderId: input.orderId ?? null,
      }),
    },
  });

  if (result.count > 0) {
    await syncRecordMoney({
      organizationId: payment.organizationId,
      moduleId: payment.moduleId,
      reference: payment.recordReference,
    }).catch(() => undefined);
  }
  return result.count;
}

/** Applies a verified Stripe event to invoice ledger rows. */
export async function applyStripeWebhookEvent(
  payload: StripeWebhookPayload,
): Promise<{ updated: number }> {
  const obj = payload.data?.object;
  if (!obj) return { updated: 0 };
  const type = payload.type ?? "";
  const metadata = obj.metadata ?? {};
  const organizationId = metadata.org_id || undefined;
  const paymentIntentId =
    typeof obj.payment_intent === "string"
      ? obj.payment_intent
      : obj.payment_intent?.id;
  const paymentId = metadata.payment_id || undefined;

  if (
    (type === "checkout.session.completed" ||
      type === "checkout.session.async_payment_succeeded") &&
    obj.payment_status === "paid"
  ) {
    const updated = await markStripePaymentPaid({
      paymentId,
      organizationId,
      orderId: obj.id,
      paymentIntentId,
      metadata,
    });
    return { updated };
  }

  if (type === "payment_intent.succeeded") {
    const updated = await markStripePaymentPaid({
      paymentId,
      organizationId,
      paymentIntentId: obj.id,
      metadata,
    });
    return { updated };
  }

  if (type === "checkout.session.expired" || type === "checkout.session.async_payment_failed") {
    if (!obj.id) return { updated: 0 };
    const result = await prisma.payment.updateMany({
      where: {
        provider: "stripe",
        providerOrderId: obj.id,
        status: "created",
        ...(organizationId ? { organizationId } : {}),
      },
      data: { status: "failed" },
    });
    return { updated: result.count };
  }

  return { updated: 0 };
}

/** Issues a refund via Stripe. */
export async function refundStripePayment(input: {
  organizationId: string;
  providerPaymentId: string;
  amount?: number;
  reason?: "duplicate" | "fraudulent" | "requested_by_customer";
}): Promise<{ refundId: string; status: string; amount: number }> {
  const account = await resolveStripeAccount(input.organizationId);
  if (!account?.secretKey) {
    throw new BadRequestError("Stripe is not configured for this workspace");
  }

  const params = new URLSearchParams({
    payment_intent: input.providerPaymentId,
    ...(input.amount ? { amount: String(Math.round(input.amount * 100)) } : {}),
    ...(input.reason ? { reason: input.reason } : {}),
  });

  const res = await fetch(`${STRIPE_BASE}/refunds`, {
    method: "POST",
    headers: {
      Authorization: stripeAuth(account.secretKey),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  const data = (await res.json().catch(() => null)) as {
    id?: string;
    status?: string;
    amount?: number;
    error?: { message?: string };
  } | null;

  if (!res.ok) {
    throw new BadRequestError(data?.error?.message ?? `Stripe refund error (${res.status})`);
  }

  return {
    refundId: data?.id ?? "",
    status: data?.status ?? "pending",
    amount: (data?.amount ?? 0) / 100,
  };
}

/** Quick connectivity test — fetches account balance. */
export async function testStripeConnection(secretKey: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${STRIPE_BASE}/balance`, {
      headers: { Authorization: stripeAuth(secretKey) },
      signal: AbortSignal.timeout(8_000),
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    return { ok: false, error: data?.error?.message ?? `HTTP ${res.status}` };
  } catch (err) {
    logger.warn({ err }, "Stripe test failed");
    return { ok: false, error: (err as Error).message };
  }
}
