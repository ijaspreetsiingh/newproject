/**
 * PayPal payment gateway service.
 *
 * Uses PayPal Orders API v2 (REST, no npm package).
 * Pattern mirrors the Razorpay / Stripe services.
 *
 * Per-company: resolvePayPalAccount() checks org channel settings first,
 * then falls back to PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET env vars.
 */

import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { resolvePayPalAccount } from "./channels";
import { syncRecordMoney } from "./payment-ledger";
import { env } from "../config/env";
import { stringifyJson } from "../lib/utils";

function paypalBase(environment: "sandbox" | "production"): string {
  return environment === "production"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

/** Gets an OAuth2 access token from PayPal. */
async function getPayPalToken(
  clientId: string,
  clientSecret: string,
  environment: "sandbox" | "production",
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetchImpl(`${paypalBase(environment)}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(10_000),
  });

  const data = (await res.json().catch(() => null)) as { access_token?: string } | null;
  if (!res.ok || !data?.access_token) {
    throw new BadRequestError("PayPal authentication failed — check client ID and secret");
  }
  return data.access_token;
}

export async function paypalConfigured(organizationId?: string): Promise<boolean> {
  if (organizationId) {
    const account = await resolvePayPalAccount(organizationId);
    return Boolean(account?.clientId && account?.clientSecret);
  }
  return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
}

function customIdParts(customId: string | undefined): {
  organizationId?: string;
  paymentId?: string;
} {
  if (!customId) return {};
  const parts = customId.split("|");
  return {
    organizationId: parts[0] || undefined,
    paymentId: parts[2] || undefined,
  };
}

/**
 * Creates a PayPal order for an invoice and returns the approve URL
 * the customer clicks to pay.
 */
export async function createPayPalOrder(input: {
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

  const account = await resolvePayPalAccount(input.organizationId);
  const hasPayPal = Boolean(account?.clientId && account?.clientSecret);

  const payment = await prisma.payment.create({
    data: {
      organizationId: input.organizationId,
      moduleId: "finance",
      recordReference: input.reference,
      amount: input.amount,
      currency: input.currency,
      method: hasPayPal ? "PayPal" : "Recorded",
      status: "created",
      provider: "paypal",
      meta: stringifyJson({ source: "paypal_order" }),
    },
  });

  if (!hasPayPal || !account) {
    return { id: payment.id, status: payment.status, checkoutUrl: null };
  }

  const environment = account.env ?? "sandbox";
  const token = await getPayPalToken(account.clientId, account.clientSecret, environment);
  const frontend = (env.FRONTEND_URL || env.APP_URL || "").replace(/\/+$/, "");
  const returnUrl = `${frontend}/workspace/finance?ref=${encodeURIComponent(input.reference)}&status=processing`;
  const cancelUrl = `${frontend}/workspace/finance?ref=${encodeURIComponent(input.reference)}&status=cancelled`;

  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: input.reference,
        description: `Invoice ${input.reference} — ${input.organizationName}`,
        amount: {
          currency_code: input.currency.toUpperCase(),
          value: input.amount.toFixed(2),
        },
        custom_id: `${input.organizationId}|${input.reference}|${payment.id}`,
      },
    ],
    application_context: {
      return_url: returnUrl,
      cancel_url: cancelUrl,
      brand_name: input.organizationName,
      user_action: "PAY_NOW",
    },
  };

  const res = await fetch(`${paypalBase(environment)}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

  const data = (await res.json().catch(() => null)) as {
    id?: string;
    links?: Array<{ rel: string; href: string }>;
    message?: string;
  } | null;

  if (!res.ok || !data?.id) {
    await prisma.payment
      .update({ where: { id: payment.id }, data: { status: "failed" } })
      .catch(() => undefined);
    throw new BadRequestError(data?.message ?? `PayPal error (${res.status})`);
  }

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: data.id,
      checkoutUrl: data.links?.find((l) => l.rel === "approve")?.href ?? null,
    },
  });

  return { id: updated.id, status: updated.status, checkoutUrl: updated.checkoutUrl ?? null };
}

/**
 * Captures a PayPal order after the customer approves it.
 * Called by the webhook handler or the return URL handler.
 */
export async function capturePayPalOrder(
  orderId: string,
  organizationId: string,
): Promise<{
  id: string;
  status: string;
  amount: number;
  currency: string;
  captureId: string | null;
}> {
  const account = await resolvePayPalAccount(organizationId);
  if (!account?.clientId || !account?.clientSecret) {
    throw new BadRequestError("PayPal is not configured for this workspace");
  }

  const environment = account.env ?? "sandbox";
  const token = await getPayPalToken(account.clientId, account.clientSecret, environment);

  const res = await fetch(`${paypalBase(environment)}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(15_000),
  });

  const data = (await res.json().catch(() => null)) as {
    id?: string;
    status?: string;
    purchase_units?: Array<{
      payments?: {
        captures?: Array<{
          id?: string;
          amount?: { value?: string; currency_code?: string };
        }>;
      };
    }>;
    message?: string;
  } | null;

  if (!res.ok) {
    throw new BadRequestError(data?.message ?? `PayPal capture error (${res.status})`);
  }

  const capture = data?.purchase_units?.[0]?.payments?.captures?.[0];
  return {
    id: data?.id ?? orderId,
    status: data?.status ?? "COMPLETED",
    amount: parseFloat(capture?.amount?.value ?? "0"),
    currency: capture?.amount?.currency_code ?? "USD",
    captureId: capture?.id ?? null,
  };
}

/**
 * Refunds a captured PayPal payment.
 * Requires the capture id stored in Payment.providerPaymentId.
 */
export async function refundPayPalPayment(input: {
  organizationId: string;
  captureId: string;
  amount?: number;
  currency?: string;
  note?: string;
}): Promise<{ refundId: string; status: string; amount: number }> {
  const account = await resolvePayPalAccount(input.organizationId);
  if (!account?.clientId || !account?.clientSecret) {
    throw new BadRequestError("PayPal is not configured for this workspace");
  }
  const environment = account.env ?? "sandbox";
  const token = await getPayPalToken(account.clientId, account.clientSecret, environment);
  const body: Record<string, unknown> = {};
  if (input.amount !== undefined) {
    body.amount = {
      value: input.amount.toFixed(2),
      currency_code: (input.currency || "USD").toUpperCase(),
    };
  }
  if (input.note) body.note_to_payer = input.note.slice(0, 255);

  const res = await fetch(
    `${paypalBase(environment)}/v2/payments/captures/${encodeURIComponent(input.captureId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    },
  );
  const data = (await res.json().catch(() => null)) as {
    id?: string;
    status?: string;
    amount?: { value?: string; currency_code?: string };
    message?: string;
  } | null;
  if (!res.ok) {
    throw new BadRequestError(data?.message ?? `PayPal refund error (${res.status})`);
  }
  return {
    refundId: data?.id ?? "",
    status: data?.status ?? "PENDING",
    amount: parseFloat(data?.amount?.value ?? String(input.amount ?? 0)),
  };
}

/**
 * Verifies a PayPal webhook with PayPal's server-side verification API.
 *
 * PayPal signs webhook deliveries with a certificate + RSA signature; the
 * only safe way without shipping PayPal's root certs is to ask PayPal to
 * verify the exact transmitted event (`POST /v1/notifications/verify-webhook-signature`).
 * Fails closed when the webhook id/headers are missing or verification fails.
 */
export async function verifyPayPalWebhook(
  rawBody: string,
  headers: {
    authAlgo?: string;
    certUrl?: string;
    transmissionId?: string;
    transmissionSig?: string;
    transmissionTime?: string;
  },
  credentials: {
    webhookId: string;
    clientId: string;
    clientSecret: string;
    environment: "sandbox" | "production";
  },
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (
    !rawBody ||
    !credentials.webhookId ||
    !credentials.clientId ||
    !credentials.clientSecret
  ) {
    return false;
  }
  if (
    !headers.authAlgo ||
    !headers.certUrl ||
    !headers.transmissionId ||
    !headers.transmissionSig ||
    !headers.transmissionTime
  ) {
    return false;
  }
  // Only accept PayPal's own certificate hosts — prevents SSRF via cert_url.
  try {
    const certHost = new URL(headers.certUrl).hostname.toLowerCase();
    if (!/(^|\.)paypal\.com$/.test(certHost)) return false;
  } catch {
    return false;
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return false;
  }

  try {
    const token = await getPayPalToken(
      credentials.clientId,
      credentials.clientSecret,
      credentials.environment,
      fetchImpl,
    );
    const res = await fetchImpl(
      `${paypalBase(credentials.environment)}/v1/notifications/verify-webhook-signature`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          auth_algo: headers.authAlgo,
          cert_url: headers.certUrl,
          transmission_id: headers.transmissionId,
          transmission_sig: headers.transmissionSig,
          transmission_time: headers.transmissionTime,
          webhook_id: credentials.webhookId,
          webhook_event: event,
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    const data = (await res.json().catch(() => null)) as {
      verification_status?: string;
    } | null;
    return res.ok && data?.verification_status === "SUCCESS";
  } catch (error) {
    logger.warn({ err: error }, "PayPal webhook verification failed");
    return false;
  }
}

export type PayPalWebhookPayload = {
  id?: string;
  event_type: string;
  resource?: {
    id?: string;
    status?: string;
    custom_id?: string;
    invoice_id?: string;
    amount?: { value?: string; currency_code?: string };
    supplementary_data?: {
      related_ids?: { order_id?: string; capture_id?: string };
    };
  };
};

export async function markPayPalOrderPaid(input: {
  orderId?: string;
  paymentId?: string;
  organizationId?: string;
  captureId?: string;
}): Promise<number> {
  let payment = null;
  if (input.paymentId) {
    payment = await prisma.payment.findFirst({
      where: {
        id: input.paymentId,
        provider: "paypal",
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      },
    });
  }
  if (!payment && input.orderId) {
    payment = await prisma.payment.findFirst({
      where: {
        provider: "paypal",
        providerOrderId: input.orderId,
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      },
    });
  }
  if (!payment || payment.status === "paid") return 0;

  const result = await prisma.payment.updateMany({
    where: { id: payment.id, status: { not: "paid" } },
    data: {
      status: "paid",
      paidAt: new Date(),
      method: "PayPal",
      ...(input.captureId ? { providerPaymentId: input.captureId } : {}),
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

/**
 * Applies a verified PayPal webhook event.
 *
 * CHECKOUT.ORDER.APPROVED is not proof of payment — the order is captured
 * server-side first. PAYMENT.CAPTURE.COMPLETED (or the capture result) is what
 * marks the ledger row paid, with PayPal's capture id stored for refunds.
 */
export async function applyPayPalWebhookEvent(
  payload: PayPalWebhookPayload,
): Promise<{ updated: number }> {
  if (!payload || typeof payload.event_type !== "string") return { updated: 0 };
  const resource = payload.resource ?? {};
  const custom = customIdParts(resource.custom_id);

  if (payload.event_type === "CHECKOUT.ORDER.APPROVED") {
    const orderId = resource.id;
    if (!orderId) return { updated: 0 };
    const payment = await prisma.payment.findFirst({
      where: { provider: "paypal", providerOrderId: orderId },
    });
    if (!payment || payment.status === "paid") return { updated: 0 };
    const capture = await capturePayPalOrder(orderId, payment.organizationId);
    if (capture.status !== "COMPLETED") return { updated: 0 };
    const updated = await markPayPalOrderPaid({
      orderId,
      organizationId: payment.organizationId,
      captureId: capture.captureId ?? undefined,
    });
    return { updated };
  }

  if (payload.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const orderId = resource.supplementary_data?.related_ids?.order_id;
    const captureId = resource.id ?? resource.supplementary_data?.related_ids?.capture_id;
    const updated = await markPayPalOrderPaid({
      orderId,
      paymentId: custom.paymentId,
      organizationId: custom.organizationId,
      captureId,
    });
    return { updated };
  }

  return { updated: 0 };
}

/** Quick connectivity test — fetches PayPal API info. */
export async function testPayPalConnection(
  clientId: string,
  clientSecret: string,
  environment: "sandbox" | "production",
): Promise<{ ok: boolean; error?: string }> {
  try {
    await getPayPalToken(clientId, clientSecret, environment);
    return { ok: true };
  } catch (err) {
    logger.warn({ err }, "PayPal test failed");
    return { ok: false, error: (err as Error).message };
  }
}
