import { Router, type Request } from "express";
import { asyncHandler, ok } from "../lib/http";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { incrementMetric } from "../lib/metrics";
import { resolvePayPalAccount, resolveStripeAccount } from "../services/channels";
import {
  applyStripeWebhookEvent,
  verifyStripeWebhook,
  type StripeWebhookPayload,
} from "../services/stripe";
import {
  applyPayPalWebhookEvent,
  capturePayPalOrder,
  markPayPalOrderPaid,
  verifyPayPalWebhook,
  type PayPalWebhookPayload,
} from "../services/paypal";
import { withWebhookEvent } from "../services/webhook-events";

/**
 * Public payment webhook endpoints.
 *
 * Mounted under /api/v1/webhooks (exempt from session auth and CSRF). Every
 * route verifies the provider signature over the raw request body before any
 * side effect, records the event id once in `WebhookEvent` for idempotency,
 * and returns non-2xx on failure so the provider retries. Failure alerting and
 * metrics happen in `withWebhookEvent`.
 */
const router = Router();

function rawBody(req: Request): string {
  const captured = (req as unknown as { rawBody?: string }).rawBody;
  if (typeof captured === "string") return captured;
  if (typeof req.body === "string") return req.body;
  return JSON.stringify(req.body ?? {});
}

function rejectWebhook(provider: string, reason: string): never {
  incrementMetric("webhook_rejected", { provider });
  logger.warn({ provider, reason }, "Rejected payment webhook");
  throw new BadRequestError("Invalid webhook signature or payload");
}

/* ------------------------------------------------------------------ *
 * Stripe — invoice payments (tenant accounts)
 * ------------------------------------------------------------------ */

router.post(
  "/stripe",
  asyncHandler(async (req, res) => {
    const raw = rawBody(req);
    const signature = req.header("stripe-signature");
    const event = req.body as StripeWebhookPayload;
    if (!event || typeof event !== "object" || !event.type) {
      return rejectWebhook("stripe_invoice", "missing event");
    }
    const obj = event.data?.object;
    const orgId = obj?.metadata?.org_id || obj?.metadata?.organizationId;
    // Select the tenant from the (unverified) payload only to choose which
    // signing secret to check — the signature check below is what grants trust.
    const account = orgId ? await resolveStripeAccount(orgId) : null;
    const secret = account?.webhookSecret || env.STRIPE_WEBHOOK_SECRET;
    if (!secret || !verifyStripeWebhook(raw, signature, secret)) {
      return rejectWebhook("stripe_invoice", "signature verification failed");
    }

    const eventId = event.id || "";
    if (!eventId) return rejectWebhook("stripe_invoice", "missing event id");
    const outcome = await withWebhookEvent(
      {
        provider: "stripe_invoice",
        eventId,
        type: event.type,
        organizationId: orgId ?? null,
      },
      () => applyStripeWebhookEvent(event),
    );
    if (!outcome.duplicate && outcome.result.updated > 0) {
      incrementMetric("invoice_payment", { provider: "stripe", action: "paid" });
    }
    return ok(res, { received: true, duplicate: outcome.duplicate });
  }),
);

/* ------------------------------------------------------------------ *
 * Stripe — platform subscription billing
 * ------------------------------------------------------------------ */

type StripeObject = {
  id?: string;
  object?: string;
  customer?: string | { id?: string };
  subscription?: string | { id?: string };
  status?: string;
  mode?: string;
  payment_status?: string;
  current_period_start?: number;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
  metadata?: Record<string, string>;
  parent?: { subscription_details?: { subscription?: string } };
};

function idOf(value: string | { id?: string } | undefined): string | undefined {
  if (!value) return undefined;
  return typeof value === "string" ? value : value.id;
}

function mapStripeSubscriptionStatus(status: string | undefined): string {
  switch ((status ?? "").toLowerCase()) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "cancelled";
    default:
      return "pending";
  }
}

async function applyPlatformStripeEvent(event: StripeWebhookPayload): Promise<{ updated: number }> {
  const obj = (event.data?.object ?? {}) as StripeObject;
  const metadata = obj.metadata ?? {};
  const type = event.type ?? "";

  const orgFromMeta = metadata.organizationId || metadata.organization_id || undefined;
  const subscriptionId =
    idOf(obj.subscription) ||
    (obj.object === "subscription" ? obj.id : undefined) ||
    obj.parent?.subscription_details?.subscription;
  const customerId = idOf(obj.customer);

  let subscription = subscriptionId
    ? await prisma.subscription.findUnique({ where: { stripeSubscriptionId: subscriptionId } })
    : null;
  if (!subscription && orgFromMeta) {
    subscription = await prisma.subscription.findUnique({
      where: { organizationId: orgFromMeta },
    });
  }
  const organizationId = orgFromMeta || subscription?.organizationId;

  if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
    if (!organizationId) return { updated: 0 };
    const planKey = metadata.planKey || metadata.plan_key || subscription?.planKey;
    if (!planKey) return { updated: 0 };
    const plan = await prisma.plan.findUnique({ where: { key: planKey } });
    if (!plan) {
      logger.warn({ planKey, organizationId }, "Stripe checkout references unknown plan");
      return { updated: 0 };
    }
    const billingCycle =
      metadata.billingCycle === "Yearly" || metadata.billing_cycle === "Yearly" ? "Yearly" : "Monthly";
    const periodDays = billingCycle === "Yearly" ? 365 : 30;
    const now = new Date();
    const currentPeriodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
    await prisma.subscription.upsert({
      where: { organizationId },
      update: {
        planKey,
        billingCycle,
        status: "active",
        provider: "stripe",
        ...(subscriptionId ? { stripeSubscriptionId: subscriptionId } : {}),
        ...(customerId ? { stripeCustomerId: customerId } : {}),
        cancelAtPeriodEnd: false,
        currentPeriodStart: now,
        currentPeriodEnd,
      },
      create: {
        organizationId,
        planKey,
        status: "active",
        billingCycle,
        seats: 5,
        provider: "stripe",
        stripeSubscriptionId: subscriptionId ?? null,
        stripeCustomerId: customerId ?? null,
        currentPeriodStart: now,
        currentPeriodEnd,
      },
    });
    await prisma.organization.update({
      where: { id: organizationId },
      data: { plan: planKey, planStatus: "active" },
    });
    return { updated: 1 };
  }

  if (
    type === "customer.subscription.updated" ||
    type === "customer.subscription.deleted" ||
    type === "customer.subscription.created"
  ) {
    if (!organizationId) return { updated: 0 };
    const status =
      type === "customer.subscription.deleted"
        ? "cancelled"
        : mapStripeSubscriptionStatus(obj.status);
    const planKey = metadata.planKey || metadata.plan_key || subscription?.planKey;
    const interval = billingCycleFromMetadata(metadata.billingCycle) ?? subscription?.billingCycle ?? "Monthly";
    const start = obj.current_period_start
      ? new Date(obj.current_period_start * 1000)
      : subscription?.currentPeriodStart ?? new Date();
    const end = obj.current_period_end
      ? new Date(obj.current_period_end * 1000)
      : subscription?.currentPeriodEnd ?? new Date(Date.now() + (interval === "Yearly" ? 365 : 30) * 86400000);

    if (planKey) {
      const plan = await prisma.plan.findUnique({ where: { key: planKey } });
      if (plan) {
        await prisma.subscription.upsert({
          where: { organizationId },
          update: {
            planKey,
            billingCycle: interval,
            status,
            provider: "stripe",
            ...(subscriptionId ? { stripeSubscriptionId: subscriptionId } : {}),
            ...(customerId ? { stripeCustomerId: customerId } : {}),
            cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end) || status === "cancelled",
            currentPeriodStart: start,
            currentPeriodEnd: end,
          },
          create: {
            organizationId,
            planKey,
            status,
            billingCycle: interval,
            seats: 5,
            provider: "stripe",
            stripeSubscriptionId: subscriptionId ?? null,
            stripeCustomerId: customerId ?? null,
            cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end) || status === "cancelled",
            currentPeriodStart: start,
            currentPeriodEnd: end,
          },
        });
      }
    } else if (subscription) {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status,
          provider: "stripe",
          ...(customerId ? { stripeCustomerId: customerId } : {}),
          cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end) || status === "cancelled",
          currentPeriodStart: start,
          currentPeriodEnd: end,
        },
      });
    }
    await prisma.organization.update({
      where: { id: organizationId },
      data: { plan: planKey ?? subscription?.planKey ?? "starter", planStatus: status },
    });
    return { updated: 1 };
  }

  if (type === "invoice.paid" || type === "invoice.payment_failed") {
    if (!organizationId) return { updated: 0 };
    const failed = type === "invoice.payment_failed";
    const paymentId = metadata.payment_id || metadata.platformInvoiceId;
    if (!failed && paymentId) {
      await prisma.payment.updateMany({
        where: { id: paymentId, organizationId, provider: "platform" },
        data: { status: "paid", paidAt: new Date() },
      });
    }
    if (subscription) {
      const status = failed ? "past_due" : "active";
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status },
      });
      await prisma.organization.update({
        where: { id: organizationId },
        data: { planStatus: status },
      });
    }
    return { updated: 1 };
  }

  return { updated: 0 };
}

function billingCycleFromMetadata(value: string | undefined): "Monthly" | "Yearly" | null {
  if (value === "Yearly" || value === "year") return "Yearly";
  if (value === "Monthly" || value === "month") return "Monthly";
  return null;
}

router.post(
  "/stripe/platform",
  asyncHandler(async (req, res) => {
    const raw = rawBody(req);
    const signature = req.header("stripe-signature");
    const secret = env.STRIPE_PLATFORM_WEBHOOK_SECRET || env.STRIPE_WEBHOOK_SECRET;
    if (!secret || !verifyStripeWebhook(raw, signature, secret)) {
      return rejectWebhook("stripe_platform", "signature verification failed");
    }
    const event = req.body as StripeWebhookPayload;
    if (!event?.id || !event.type) {
      return rejectWebhook("stripe_platform", "missing event id/type");
    }
    const obj = (event.data?.object ?? {}) as StripeObject;
    const organizationId =
      obj.metadata?.organizationId || obj.metadata?.organization_id || null;
    const outcome = await withWebhookEvent(
      {
        provider: "stripe_platform",
        eventId: event.id,
        type: event.type,
        organizationId,
      },
      () => applyPlatformStripeEvent(event),
    );
    return ok(res, { received: true, duplicate: outcome.duplicate });
  }),
);

/* ------------------------------------------------------------------ *
 * PayPal — invoice payments
 * ------------------------------------------------------------------ */

router.post(
  "/paypal",
  asyncHandler(async (req, res) => {
    const raw = rawBody(req);
    const event = req.body as PayPalWebhookPayload;
    if (!event || typeof event.event_type !== "string") {
      return rejectWebhook("paypal", "missing event_type");
    }
    const resource = event.resource ?? {};
    let customOrg = (resource.custom_id ?? "").split("|")[0] || undefined;
    if (!customOrg) {
      // Capture webhooks may omit custom_id; the order id still identifies the
      // tenant so we can verify against that tenant's PayPal account. The
      // payload is only used to select credentials — verification still gates
      // every side effect.
      const orderId = resource.supplementary_data?.related_ids?.order_id;
      if (orderId) {
        const payment = await prisma.payment.findFirst({
          where: { provider: "paypal", providerOrderId: orderId },
          select: { organizationId: true },
        });
        customOrg = payment?.organizationId;
      }
    }
    const account = await resolvePayPalAccount(customOrg);
    if (!account?.clientId || !account?.clientSecret) {
      return rejectWebhook("paypal", "paypal not configured");
    }
    const webhookId = account.webhookId || env.PAYPAL_WEBHOOK_ID;
    const headers = {
      authAlgo: req.header("paypal-auth-algo") ?? undefined,
      certUrl: req.header("paypal-cert-url") ?? undefined,
      transmissionId: req.header("paypal-transmission-id") ?? undefined,
      transmissionSig: req.header("paypal-transmission-sig") ?? undefined,
      transmissionTime: req.header("paypal-transmission-time") ?? undefined,
    };
    const valid = await verifyPayPalWebhook(raw, headers, {
      webhookId,
      clientId: account.clientId,
      clientSecret: account.clientSecret,
      environment: account.env ?? env.PAYPAL_ENV,
    });
    if (!valid) {
      return rejectWebhook("paypal", "verification failed");
    }
    const eventId = event.id || `${event.event_type}:${resource.id ?? resource.supplementary_data?.related_ids?.order_id ?? ""}`;
    if (!eventId) return rejectWebhook("paypal", "missing event id");
    const outcome = await withWebhookEvent(
      {
        provider: "paypal",
        eventId: `paypal:${eventId}`,
        type: event.event_type,
        organizationId: customOrg ?? null,
      },
      () => applyPayPalWebhookEvent(event),
    );
    if (!outcome.duplicate && outcome.result.updated > 0) {
      incrementMetric("invoice_payment", { provider: "paypal", action: "paid" });
    }
    return ok(res, { received: true, duplicate: outcome.duplicate });
  }),
);

/** Verifies PayPal return params if a tenant has no webhook configured. Not used directly. */
export async function captureApprovedPayPalOrder(input: {
  organizationId: string;
  reference: string;
  paymentId: string;
}): Promise<{ updated: number; status: string; captureId: string | null }> {
  const payment = await prisma.payment.findFirst({
    where: {
      id: input.paymentId,
      organizationId: input.organizationId,
      provider: "paypal",
      recordReference: input.reference,
    },
  });
  if (!payment) throw new NotFoundError("PayPal payment");
  if (!payment.providerOrderId) throw new BadRequestError("Payment has no PayPal order id");
  if (payment.status === "paid") {
    return { updated: 0, status: "paid", captureId: payment.providerPaymentId ?? null };
  }
  const capture = await capturePayPalOrder(payment.providerOrderId, input.organizationId);
  if (capture.status !== "COMPLETED") {
    return { updated: 0, status: capture.status, captureId: capture.captureId };
  }
  const updated = await markPayPalOrderPaid({
    orderId: payment.providerOrderId,
    paymentId: payment.id,
    organizationId: input.organizationId,
    captureId: capture.captureId ?? undefined,
  });
  if (updated > 0) incrementMetric("invoice_payment", { provider: "paypal", action: "captured" });
  return { updated, status: "paid", captureId: capture.captureId };
}

export default router;
