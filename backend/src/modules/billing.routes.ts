import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, ForbiddenError, NotFoundError, ServiceUnavailableError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";
import { env } from "../config/env";
import { recordAudit } from "../services/audit";
import {
  PLATFORM_BILLING_MODULE,
  PLATFORM_BILLING_PROVIDER,
  mapPlatformInvoice,
} from "../services/platform-billing";

const router = Router();
router.use((req, res, next) => {
  if (req.method === "GET" && req.path === "/plans") return next();
  return requireAuth(req, res, next);
});

/** Ensures every organisation has a subscription row so billing screens never 404. */
async function ensureSubscription(organizationId: string) {
  let subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });
  if (subscription) return subscription;

  let plan = await prisma.plan.findUnique({ where: { key: "starter" } });
  if (!plan) plan = await prisma.plan.findFirst({ orderBy: { position: "asc" } });
  if (!plan) {
    plan = await prisma.plan.create({
      data: {
        key: "starter",
        name: "Starter",
        priceMonthly: 0,
        priceYearly: 0,
        currency: "INR",
        features: stringifyJson(["Up to 5 team members", "14-day trial"]),
        limits: stringifyJson({ seats: 5, branches: 1, bookings: 1000 }),
        popular: false,
        position: 0,
      },
    });
  }

  subscription = await prisma.subscription.create({
    data: {
      organizationId,
      planKey: plan.key,
      status: "trialing",
      billingCycle: "Yearly",
      seats: 5,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
    },
    include: { plan: true },
  });
  return subscription;
}

const changeSchema = z.object({
  planKey: z.string().min(2).optional(),
  billingCycle: z.enum(["Monthly", "Yearly"]).optional(),
  seats: z.coerce.number().int().min(1).max(1000).optional(),
  cancelAtPeriodEnd: z.boolean().optional(),
});

/** Available SaaS plans. */
router.get(
  "/plans",
  asyncHandler(async (_req, res) => {
    const plans = await prisma.plan.findMany({ orderBy: { position: "asc" } });
    return ok(
      res,
      plans.map((plan) => ({
        key: plan.key,
        name: plan.name,
        priceMonthly: plan.priceMonthly,
        priceYearly: plan.priceYearly,
        currency: plan.currency,
        features: parseJson<string[]>(plan.features, []),
        limits: parseJson<Record<string, number>>(plan.limits, {}),
        popular: plan.popular,
      })),
    );
  }),
);

/** Current subscription, plan limits and live usage. */
router.get(
  "/subscription",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const subscription = await ensureSubscription(organizationId);

    const [seats, branches, bookings] = await Promise.all([
      prisma.membership.count({ where: { organizationId, active: true } }),
      prisma.branch.count({ where: { organizationId, active: true } }),
      prisma.record.count({ where: { organizationId, moduleId: "bookings", deletedAt: null } }),
    ]);

    const limits = parseJson<Record<string, number>>(subscription.plan.limits, {});

    return ok(res, {
      subscription: {
        planKey: subscription.planKey,
        planName: subscription.plan.name,
        status: subscription.status,
        billingCycle: subscription.billingCycle,
        seats: subscription.seats,
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      },
      plan: {
        key: subscription.plan.key,
        name: subscription.plan.name,
        priceMonthly: subscription.plan.priceMonthly,
        priceYearly: subscription.plan.priceYearly,
        currency: subscription.plan.currency,
        features: parseJson<string[]>(subscription.plan.features, []),
        limits,
      },
      usage: [
        { metric: "seats", used: seats, limit: limits.seats ?? null },
        { metric: "branches", used: branches, limit: limits.branches ?? null },
        { metric: "bookings", used: bookings, limit: limits.bookings ?? null },
      ],
    });
  }),
);

/** Cancel or resume the current subscription. Plan/seat changes are billable. */
router.patch(
  "/subscription",
  requireRole("company_admin"),
  validate(changeSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof changeSchema>;

    // A tenant must never be able to grant itself a paid plan or extra seats.
    // Those changes come from the payment provider webhook or the platform
    // admin console, where money actually changes hands.
    if (body.planKey || body.billingCycle || body.seats !== undefined) {
      throw new ForbiddenError(
        "Plan and seat changes are handled by your Traveldesk account manager. You can cancel or resume the current plan here.",
      );
    }

    const existing = await ensureSubscription(organizationId);

    const subscription = await prisma.subscription.update({
      where: { organizationId },
      data: {
        cancelAtPeriodEnd: body.cancelAtPeriodEnd,
        status:
          body.cancelAtPeriodEnd === false && existing.status === "cancelled"
            ? "active"
            : undefined,
      },
      include: { plan: true },
    });

    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: body.cancelAtPeriodEnd ? "Subscription set to cancel at period end" : "Subscription resumed",
      req,
    });

    return ok(res, subscription);
  }),
);

/** Current-period usage meters. */
router.get(
  "/usage",
  asyncHandler(async (req, res) => {
    const records = await prisma.usageRecord.findMany({
      where: { organizationId: req.auth!.organizationId },
      orderBy: { period: "desc" },
      take: 50,
    });
    return ok(res, records);
  }),
);

/**
 * Billing history.
 *
 * Platform invoices are created by our own team in the super-admin console and
 * stored as `Payment` rows in the "platform"/"billing" namespace, so a tenant
 * sees exactly the invoices that were issued to them — no parallel invoice
 * state, and no invented paid rows.
 */
router.get(
  "/invoices",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const subscription = await ensureSubscription(organizationId);

    const [invoices, paid, pending] = await Promise.all([
      prisma.payment.findMany({
        where: {
          organizationId,
          provider: PLATFORM_BILLING_PROVIDER,
          moduleId: PLATFORM_BILLING_MODULE,
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.payment.aggregate({
        where: {
          organizationId,
          provider: PLATFORM_BILLING_PROVIDER,
          moduleId: PLATFORM_BILLING_MODULE,
          status: "paid",
        },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        where: {
          organizationId,
          provider: PLATFORM_BILLING_PROVIDER,
          moduleId: PLATFORM_BILLING_MODULE,
          status: "pending",
        },
        _sum: { amount: true },
      }),
    ]);

    const currency = subscription.plan.currency || "INR";
    const rows = invoices
      .filter((invoice) => invoice.status !== "void")
      .map((invoice) => mapPlatformInvoice(invoice));

    return ok(res, {
      invoices: rows,
      totals: {
        billed: Math.round(Number(paid._sum.amount ?? 0) * 100) / 100,
        outstanding: Math.round(Number(pending._sum.amount ?? 0) * 100) / 100,
        currency,
      },
      note: rows.length
        ? ""
        : "No platform invoices have been issued yet. Your account manager will add them here.",
    });
  }),
);

/** Creates a Stripe Checkout session for upgrading the plan (platform billing). */
const checkoutSchema = z.object({
  planKey: z.string().min(1),
  billingCycle: z.enum(["Monthly", "Yearly"]).default("Monthly"),
});

router.post(
  "/checkout",
  requireRole("company_admin"),
  validate(checkoutSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof checkoutSchema>;
    const plan = await prisma.plan.findUnique({ where: { key: body.planKey } });
    if (!plan) throw new NotFoundError("Plan");

    const price = Number(body.billingCycle === "Yearly" ? plan.priceYearly : plan.priceMonthly);
    const organizationId = req.auth!.organizationId;
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { name: true },
    });
    const frontendBase = (env.FRONTEND_URL || env.APP_URL || "").replace(/\/+$/, "");

    // A free plan changes hands without a payment provider. Paid plans require
    // a signed Stripe webhook to ever flip the subscription to active — the
    // success URL alone is not proof of payment.
    if (price <= 0) {
      const now = new Date();
      await prisma.subscription.upsert({
        where: { organizationId },
        update: {
          planKey: body.planKey,
          billingCycle: body.billingCycle,
          status: "active",
          provider: "manual",
          cancelAtPeriodEnd: false,
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + (body.billingCycle === "Yearly" ? 365 : 30) * 86400000),
        },
        create: {
          organizationId,
          planKey: body.planKey,
          billingCycle: body.billingCycle,
          status: "active",
          provider: "manual",
          seats: 5,
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + (body.billingCycle === "Yearly" ? 365 : 30) * 86400000),
        },
      });
      await prisma.organization.update({
        where: { id: organizationId },
        data: { plan: body.planKey, planStatus: "active" },
      });
      await recordAudit({
        organizationId,
        action: "Updated",
        moduleId: "settings",
        label: `Switched to free plan ${plan.name}`,
        req,
      });
      return ok(res, { url: `${frontendBase}/billing?checkout=success`, sessionId: null, activated: true });
    }

    const secret = env.STRIPE_SECRET_KEY;
    if (!secret) throw new ServiceUnavailableError("Stripe is not configured for platform billing");

    const params = new URLSearchParams();
    params.set("mode", "subscription");
    params.set("success_url", frontendBase + "/billing?checkout=success");
    params.set("cancel_url", frontendBase + "/billing?checkout=cancel");
    params.set("client_reference_id", organizationId);
    params.set("line_items[0][price_data][currency]", (plan.currency || "INR").toLowerCase());
    params.set("line_items[0][price_data][product_data][name]", `${plan.name} — ${organization.name}`);
    params.set("line_items[0][price_data][unit_amount]", String(Math.round(price * 100)));
    params.set("line_items[0][price_data][recurring][interval]", body.billingCycle === "Yearly" ? "year" : "month");
    params.set("line_items[0][quantity]", "1");
    const metadata: Record<string, string> = {
      organizationId,
      planKey: body.planKey,
      billingCycle: body.billingCycle,
    };
    for (const [key, value] of Object.entries(metadata)) {
      // Both the checkout session and the created subscription carry the
      // tenant/plan metadata so renewal (invoice.paid) and cancellation
      // webhooks can still resolve the subscription without a lookup table.
      params.set(`metadata[${key}]`, value);
      params.set(`subscription_data[metadata][${key}]`, value);
    }

    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) {
      const payload = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new BadRequestError(payload?.error?.message ?? `Stripe checkout failed (${r.status})`);
    }
    const session = (await r.json()) as { url?: string; id?: string };
    if (!session.url) throw new BadRequestError("Stripe did not return a checkout URL");
    return ok(res, { url: session.url, sessionId: session.id ?? null });
  }),
);

export default router;
