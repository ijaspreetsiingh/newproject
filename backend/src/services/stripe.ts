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

const STRIPE_BASE = "https://api.stripe.com/v1";

function stripeAuth(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

export async function stripeConfigured(organizationId?: string): Promise<boolean> {
  if (organizationId) {
    const account = await resolveStripeAccount(organizationId);
    return Boolean(account?.secretKey);
  }
  const { env } = await import("../config/env");
  return Boolean(env.STRIPE_SECRET_KEY);
}

/**
 * Creates a Stripe Payment Link for an invoice.
 * Falls back to recording a "pending" payment row when Stripe is not configured,
 * so the finance screen can still track the collection.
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

  let providerOrderId: string | null = null;
  let checkoutUrl: string | null = null;

  const account = await resolveStripeAccount(input.organizationId);
  if (account?.secretKey) {
    // 1. Create a price (amount in smallest currency unit)
    const amountCents = Math.round(input.amount * 100);
    const currency = input.currency.toLowerCase();

    // 2. Create a one-time payment link via Checkout Sessions
    const params = new URLSearchParams({
      "payment_method_types[]": "card",
      "line_items[0][price_data][currency]": currency,
      "line_items[0][price_data][product_data][name]": `Invoice ${input.reference} — ${input.organizationName}`,
      "line_items[0][price_data][unit_amount]": String(amountCents),
      "line_items[0][quantity]": "1",
      mode: "payment",
      "success_url": `${(await import("../config/env")).env.FRONTEND_URL}/workspace/finance?ref=${input.reference}&status=paid`,
      "cancel_url": `${(await import("../config/env")).env.FRONTEND_URL}/workspace/finance?ref=${input.reference}&status=cancelled`,
      "metadata[org_id]": input.organizationId,
      "metadata[record_reference]": input.reference,
      ...(input.customerEmail ? { "customer_email": input.customerEmail } : {}),
    });

    const res = await fetch(`${STRIPE_BASE}/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: stripeAuth(account.secretKey),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const payload = (await res.json().catch(() => null)) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    } | null;

    if (!res.ok) {
      throw new BadRequestError(payload?.error?.message ?? `Stripe error (${res.status})`);
    }

    providerOrderId = payload?.id ?? null;
    checkoutUrl = payload?.url ?? null;
  }

  const payment = await prisma.payment.create({
    data: {
      organizationId: input.organizationId,
      recordReference: input.reference,
      amount: input.amount,
      currency: input.currency,
      method: account?.secretKey ? "Stripe" : "Recorded",
      status: "created",
      provider: "stripe",
      providerOrderId,
      checkoutUrl,
    },
  });

  return { id: payment.id, status: payment.status, checkoutUrl };
}

/**
 * Verifies a Stripe webhook signature (Stripe-Signature header).
 * Uses HMAC SHA256 with the webhook secret.
 */
export function verifyStripeWebhook(
  rawBody: string,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  try {
    // Stripe-Signature: t=timestamp,v1=hash
    const parts: Record<string, string> = {};
    for (const part of signature.split(",")) {
      const eq = part.indexOf("=");
      if (eq > 0) parts[part.slice(0, eq)] = part.slice(eq + 1);
    }
    const timestamp = parts["t"];
    const expectedHash = parts["v1"];
    if (!timestamp || !expectedHash) return false;

    const payload = `${timestamp}.${rawBody}`;
    const computed = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    const computedBuf = Buffer.from(computed);
    const expectedBuf = Buffer.from(expectedHash);
    if (computedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(computedBuf, expectedBuf);
  } catch {
    return false;
  }
}

/** Marks a Stripe payment as paid from a verified webhook event. */
export async function applyStripeWebhookEvent(payload: {
  type: string;
  data?: {
    object?: {
      id?: string;
      payment_status?: string;
      metadata?: { org_id?: string; record_reference?: string };
      amount_total?: number;
      currency?: string;
    };
  };
}): Promise<{ updated: number }> {
  const obj = payload.data?.object;
  if (!obj?.id) return { updated: 0 };

  const isSuccess =
    payload.type === "checkout.session.completed" && obj.payment_status === "paid";

  if (!isSuccess) return { updated: 0 };

  const result = await prisma.payment.updateMany({
    where: { providerOrderId: obj.id, status: { notIn: ["paid"] } },
    data: { status: "paid", paidAt: new Date() },
  });

  if (result.count > 0 && obj.metadata?.record_reference && obj.metadata?.org_id) {
    await syncRecordMoney({
      organizationId: obj.metadata.org_id,
      moduleId: "finance",
      reference: obj.metadata.record_reference,
    }).catch(() => undefined);
  }

  return { updated: result.count };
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

/** Quick connectivity test — creates and immediately expires a price object. */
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
