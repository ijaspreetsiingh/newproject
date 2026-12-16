import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePlatformAdmin } from "../middlewares/platform";
import { validate } from "../middlewares/validate";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson, uniqueSlug } from "../lib/utils";
import { hashPassword } from "../lib/password";
import { signAccessToken } from "../lib/jwt";
import { ROLE_DEFS } from "../domain/rbac";
import { INTERNAL_ORG_SLUG } from "../domain/tenancy";
import { recordAudit } from "../services/audit";
import {
  PLATFORM_BILLING_MODULE,
  PLATFORM_BILLING_PROVIDER,
  createPlatformInvoice,
  mapPlatformInvoice,
  type PlatformInvoiceStatus,
} from "../services/platform-billing";

const router = Router();
router.use(requireAuth);
router.use(requirePlatformAdmin);

/** Our own workspace is not a customer tenant. */
const tenantWhere: Prisma.OrganizationWhereInput = {
  slug: { not: INTERNAL_ORG_SLUG },
};

const invoiceWhere: Prisma.PaymentWhereInput = {
  provider: PLATFORM_BILLING_PROVIDER,
  moduleId: PLATFORM_BILLING_MODULE,
};

const statusEnum = z.enum(["active", "trialing", "past_due", "canceled", "suspended"]);
const cycleEnum = z.enum(["Monthly", "Yearly"]);

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function normalizedStatus(value: string | null | undefined): string {
  return (value ?? "active").toLowerCase();
}

function planMrr(
  plan: { priceMonthly: unknown; priceYearly: unknown },
  billingCycle: string | null | undefined,
): number {
  const monthly = Number(plan.priceMonthly) || 0;
  const yearly = Number(plan.priceYearly) || 0;
  return roundMoney(billingCycle === "Yearly" ? yearly / 12 : monthly);
}

/** The plan fields the API serialises (money already normalised to numbers). */
type PlanRow = {
  key: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  features: string;
  limits: string;
  popular: boolean;
  position: number;
};

function planToDto(
  plan: PlanRow,
  counts?: { subscribers: number; active: number; mrr: number },
) {
  return {
    key: plan.key,
    name: plan.name,
    priceMonthly: Number(plan.priceMonthly),
    priceYearly: Number(plan.priceYearly),
    currency: plan.currency,
    features: parseJson<string[]>(plan.features, []),
    limits: parseJson<Record<string, number>>(plan.limits, {}),
    popular: plan.popular,
    position: plan.position,
    subscribers: counts?.subscribers ?? 0,
    activeSubscribers: counts?.active ?? 0,
    mrr: counts?.mrr ?? 0,
  };
}

function subscriptionToDto(subscription: {
  planKey: string;
  plan: PlanRow;
  status: string;
  billingCycle: string;
  seats: number;
  currentPeriodStart: Date;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}) {
  return {
    planKey: subscription.planKey,
    planName: subscription.plan.name,
    status: subscription.status,
    billingCycle: subscription.billingCycle,
    seats: subscription.seats,
    currentPeriodStart: subscription.currentPeriodStart.toISOString(),
    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
  };
}

/** Guarantees a subscription row exists for a tenant. */
async function ensureSubscription(organizationId: string) {
  const existing = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });
  if (existing) return existing;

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
        features: stringifyJson(["Core CRM", "14-day trial"]),
        limits: stringifyJson({ seats: 5, branches: 1, bookings: 250 }),
        popular: false,
        position: 0,
      },
    });
  }

  return prisma.subscription.create({
    data: {
      organizationId,
      planKey: plan.key,
      status: "trialing",
      billingCycle: "Monthly",
      seats: parseJson<Record<string, number>>(plan.limits, {}).seats ?? 5,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
    include: { plan: true },
  });
}

/**
 * Suspending or cancelling a workspace must take effect immediately, not after
 * the current 15-minute access token happens to expire. Bumping tokenVersion
 * invalidates every access token and revoking refresh tokens stops the client
 * from minting a new one.
 */
async function revokeTenantSessions(organizationId: string): Promise<void> {
  await prisma.user.updateMany({
    where: { memberships: { some: { organizationId } } },
    data: { tokenVersion: { increment: 1 } },
  });
  await prisma.refreshToken.updateMany({
    where: {
      user: { memberships: { some: { organizationId } } },
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
}

/* ------------------------------------------------------------------ *
 * Overview
 * ------------------------------------------------------------------ */

router.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [organizationCount, subscriptions, plans, memberCount, newCompanies, bookingCount, recentOrganizations] =
      await Promise.all([
        prisma.organization.count({ where: tenantWhere }),
        prisma.subscription.findMany({
          where: { organization: { is: tenantWhere } },
          include: {
            plan: true,
            organization: { select: { id: true, name: true, slug: true, planStatus: true } },
          },
        }),
        prisma.plan.findMany({ orderBy: { position: "asc" } }),
        prisma.membership.count({ where: { active: true, organization: { is: tenantWhere } } }),
        prisma.organization.count({
          where: { ...tenantWhere, createdAt: { gte: thirtyDaysAgo } },
        }),
        prisma.record.count({
          where: { moduleId: "bookings", deletedAt: null, organization: { is: tenantWhere } },
        }),
        prisma.organization.findMany({
          where: tenantWhere,
          orderBy: { createdAt: "desc" },
          take: 6,
          include: {
            subscription: { include: { plan: true } },
            _count: { select: { memberships: true } },
          },
        }),
      ]);

    const activeSubscriptions = subscriptions.filter(
      (subscription) => normalizedStatus(subscription.status) === "active",
    );
    const mrr = roundMoney(
      activeSubscriptions.reduce(
        (sum, subscription) =>
          sum + planMrr(subscription.plan, subscription.billingCycle),
        0,
      ),
    );

    const byStatus: Record<string, number> = {};
    for (const subscription of subscriptions) {
      const status = normalizedStatus(subscription.status);
      byStatus[status] = (byStatus[status] ?? 0) + 1;
    }

    const planDistribution = plans
      .map((plan) => {
        const planSubs = subscriptions.filter((subscription) => subscription.planKey === plan.key);
        const active = planSubs.filter(
          (subscription) => normalizedStatus(subscription.status) === "active",
        );
        return {
          key: plan.key,
          name: plan.name,
          currency: plan.currency,
          subscribers: planSubs.length,
          active: active.length,
          mrr: roundMoney(
            active.reduce(
              (sum, subscription) =>
                sum + planMrr(plan, subscription.billingCycle),
              0,
            ),
          ),
        };
      })
      .sort((a, b) => b.subscribers - a.subscribers);

    type Attention = {
      organizationId: string;
      name: string;
      slug: string;
      planKey: string;
      status: string;
      currentPeriodEnd: string | null;
      daysLeft: number | null;
      reason: string;
      severity: "danger" | "warning" | "info";
    };

    const attention: Attention[] = [];
    for (const subscription of subscriptions) {
      const status = normalizedStatus(subscription.status);
      const end = subscription.currentPeriodEnd;
      const daysLeft = end
        ? Math.ceil((end.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
        : null;

      if (["past_due", "canceled", "cancelled", "suspended"].includes(status)) {
        attention.push({
          organizationId: subscription.organization.id,
          name: subscription.organization.name,
          slug: subscription.organization.slug,
          planKey: subscription.planKey,
          status,
          currentPeriodEnd: end?.toISOString() ?? null,
          daysLeft,
          reason:
            status === "suspended"
              ? "Workspace suspended"
              : status === "past_due"
                ? "Payment overdue"
                : "Subscription cancelled",
          severity: "danger",
        });
        continue;
      }

      if (status === "trialing" && end && end <= in7Days) {
        attention.push({
          organizationId: subscription.organization.id,
          name: subscription.organization.name,
          slug: subscription.organization.slug,
          planKey: subscription.planKey,
          status,
          currentPeriodEnd: end.toISOString(),
          daysLeft,
          reason: daysLeft !== null && daysLeft >= 0 ? `Trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` : "Trial has ended",
          severity: "warning",
        });
        continue;
      }

      if (status === "active" && end && end <= in30Days) {
        attention.push({
          organizationId: subscription.organization.id,
          name: subscription.organization.name,
          slug: subscription.organization.slug,
          planKey: subscription.planKey,
          status,
          currentPeriodEnd: end.toISOString(),
          daysLeft,
          reason: daysLeft !== null && daysLeft >= 0 ? `Renews in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` : "Renewal overdue",
          severity: "info",
        });
      }
    }
    attention.sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));

    return ok(res, {
      generatedAt: now.toISOString(),
      totals: {
        organizations: organizationCount,
        members: memberCount,
        bookings: bookingCount,
        newCompanies30d: newCompanies,
        activeSubscriptions: activeSubscriptions.length,
        trials: subscriptions.filter((subscription) => normalizedStatus(subscription.status) === "trialing").length,
        trialsEnding7d: subscriptions.filter(
          (subscription) =>
            normalizedStatus(subscription.status) === "trialing" &&
            subscription.currentPeriodEnd !== null &&
            subscription.currentPeriodEnd <= in7Days,
        ).length,
        mrr,
        arr: roundMoney(mrr * 12),
      },
      byStatus,
      planDistribution,
      attention: attention.slice(0, 8),
      recentCompanies: recentOrganizations.map((organization) => {
        const subscription = organization.subscription;
        const status = normalizedStatus(subscription?.status ?? organization.planStatus);
        return {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          createdAt: organization.createdAt.toISOString(),
          members: organization._count.memberships,
          planKey: subscription?.planKey ?? organization.plan,
          planName: subscription?.plan.name ?? null,
          status,
          mrr:
            subscription && status === "active"
              ? planMrr(subscription.plan, subscription.billingCycle)
              : 0,
        };
      }),
      plans: plans.map((plan) => {
        const planSubs = subscriptions.filter((subscription) => subscription.planKey === plan.key);
        const active = planSubs.filter(
          (subscription) => normalizedStatus(subscription.status) === "active",
        );
        return planToDto(plan, {
          subscribers: planSubs.length,
          active: active.length,
          mrr: roundMoney(
            active.reduce(
              (sum, subscription) =>
                sum + planMrr(plan, subscription.billingCycle),
              0,
            ),
          ),
        });
      }),
    });
  }),
);

/* ------------------------------------------------------------------ *
 * Companies
 * ------------------------------------------------------------------ */

const listQuery = z.object({
  q: z.string().trim().max(120).default(""),
  status: z.string().trim().max(30).default(""),
  plan: z.string().trim().max(40).default(""),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20),
});

router.get(
  "/organizations",
  validate(listQuery, "query"),
  asyncHandler(async (req, res) => {
    const { q, status, plan, page, pageSize } = req.query as unknown as z.infer<
      typeof listQuery
    >;
    const where: Prisma.OrganizationWhereInput = { ...tenantWhere };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { legalName: { contains: q, mode: "insensitive" } },
        { supportEmail: { contains: q, mode: "insensitive" } },
      ];
    }

    const subscriptionWhere: Prisma.SubscriptionWhereInput = {};
    if (status) subscriptionWhere.status = status;
    if (plan) subscriptionWhere.planKey = plan;
    if (Object.keys(subscriptionWhere).length > 0) {
      where.subscription = { is: subscriptionWhere };
    }

    const [total, organizations] = await Promise.all([
      prisma.organization.count({ where }),
      prisma.organization.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          subscription: { include: { plan: true } },
          _count: { select: { memberships: true, branches: true } },
        },
      }),
    ]);

    const ids = organizations.map((organization) => organization.id);
    const [memberships, branches, bookingRows, activityRows, billingRows] =
      await Promise.all([
        prisma.membership.findMany({
          where: { organizationId: { in: ids }, active: true },
          select: { organizationId: true },
        }),
        prisma.branch.findMany({
          where: { organizationId: { in: ids }, active: true },
          select: { organizationId: true },
        }),
        prisma.record.groupBy({
          by: ["organizationId"],
          where: { organizationId: { in: ids }, moduleId: "bookings", deletedAt: null },
          _count: { _all: true },
        }),
        prisma.auditLog.groupBy({
          by: ["organizationId"],
          where: { organizationId: { in: ids } },
          _max: { createdAt: true },
        }),
        prisma.payment.groupBy({
          by: ["organizationId"],
          where: {
            organizationId: { in: ids },
            ...invoiceWhere,
            status: "paid",
          },
          _sum: { amount: true },
        }),
      ]);

    const countMap = (rows: Array<{ organizationId: string }>) => {
      const map = new Map<string, number>();
      for (const row of rows) map.set(row.organizationId, (map.get(row.organizationId) ?? 0) + 1);
      return map;
    };
    const memberMap = countMap(memberships);
    const branchMap = countMap(branches);
    const bookingMap = new Map(
      bookingRows.map((row) => [row.organizationId, row._count._all]),
    );
    const activityMap = new Map(
      activityRows.map((row) => [row.organizationId, row._max.createdAt]),
    );
    const billedMap = new Map(
      billingRows.map((row) => [row.organizationId, Number(row._sum.amount ?? 0)]),
    );

    return ok(res, {
      rows: organizations.map((organization) => {
        const subscription = organization.subscription;
        const statusValue = normalizedStatus(subscription?.status ?? organization.planStatus);
        const mrr =
          subscription && statusValue === "active"
            ? planMrr(subscription.plan, subscription.billingCycle)
            : 0;
        return {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          supportEmail: organization.supportEmail,
          createdAt: organization.createdAt.toISOString(),
          members: memberMap.get(organization.id) ?? organization._count.memberships,
          branches: branchMap.get(organization.id) ?? organization._count.branches,
          bookings: bookingMap.get(organization.id) ?? 0,
          planKey: subscription?.planKey ?? organization.plan,
          planName: subscription?.plan.name ?? null,
          status: statusValue,
          billingCycle: subscription?.billingCycle ?? null,
          seats: subscription?.seats ?? 0,
          currentPeriodEnd: subscription?.currentPeriodEnd?.toISOString() ?? null,
          cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
          mrr,
          lifetimeBilled: roundMoney(billedMap.get(organization.id) ?? 0),
          lastActivityAt:
            activityMap.get(organization.id)?.toISOString() ??
            organization.updatedAt.toISOString(),
        };
      }),
      total,
      page,
      pageSize,
    });
  }),
);

router.get(
  "/organizations/:id",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
      include: {
        subscription: { include: { plan: true } },
        _count: { select: { memberships: true, branches: true } },
      },
    });
    if (!organization) throw new NotFoundError("Organization");

    const [
      members,
      branches,
      bookingCount,
      totalRecords,
      invoices,
      activity,
      moduleRows,
      billed,
    ] = await Promise.all([
      prisma.membership.findMany({
        where: { organizationId: organization.id },
        orderBy: { createdAt: "asc" },
        take: 25,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              active: true,
              lastLoginAt: true,
              twoFactorEnabledAt: true,
            },
          },
          branch: { select: { id: true, name: true } },
        },
      }),
      prisma.branch.findMany({
        where: { organizationId: organization.id },
        orderBy: { name: "asc" },
        select: { id: true, name: true, code: true, active: true },
      }),
      prisma.record.count({
        where: { organizationId: organization.id, moduleId: "bookings", deletedAt: null },
      }),
      prisma.record.count({
        where: { organizationId: organization.id, deletedAt: null },
      }),
      prisma.payment.findMany({
        where: { organizationId: organization.id, ...invoiceWhere },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.auditLog.findMany({
        where: { organizationId: organization.id },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          action: true,
          moduleId: true,
          label: true,
          actorName: true,
          createdAt: true,
        },
      }),
      prisma.record.groupBy({
        by: ["moduleId"],
        where: { organizationId: organization.id, deletedAt: null },
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { organizationId: organization.id, ...invoiceWhere, status: "paid" },
        _sum: { amount: true },
      }),
    ]);

    const activeSeats = await prisma.membership.count({
      where: { organizationId: organization.id, active: true },
    });
    const activeBranches = branches.filter((branch) => branch.active).length;
    const subscription = organization.subscription;

    return ok(res, {
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        legalName: organization.legalName,
        supportEmail: organization.supportEmail,
        phone: organization.phone,
        address: organization.address,
        gstin: organization.gstin,
        currency: organization.currency,
        timezone: organization.timezone,
        createdAt: organization.createdAt.toISOString(),
        planStatus: organization.planStatus,
      },
      subscription: subscription ? subscriptionToDto(subscription) : null,
      plan: subscription
        ? {
            key: subscription.plan.key,
            name: subscription.plan.name,
            priceMonthly: Number(subscription.plan.priceMonthly),
            priceYearly: Number(subscription.plan.priceYearly),
            currency: subscription.plan.currency,
            features: parseJson<string[]>(subscription.plan.features, []),
            limits: parseJson<Record<string, number>>(subscription.plan.limits, {}),
          }
        : null,
      usage: [
        {
          metric: "seats",
          used: activeSeats,
          limit:
            parseJson<Record<string, number>>(subscription?.plan.limits ?? "{}", {}).seats ??
            null,
        },
        {
          metric: "branches",
          used: activeBranches,
          limit:
            parseJson<Record<string, number>>(subscription?.plan.limits ?? "{}", {}).branches ??
            null,
        },
        {
          metric: "bookings",
          used: bookingCount,
          limit:
            parseJson<Record<string, number>>(subscription?.plan.limits ?? "{}", {}).bookings ??
            null,
        },
      ],
      counts: {
        members: organization._count.memberships,
        activeSeats,
        branches: activeBranches,
        bookings: bookingCount,
        records: totalRecords,
        lifetimeBilled: roundMoney(Number(billed._sum.amount ?? 0)),
      },
      members: members.map((membership) => ({
        id: membership.id,
        userId: membership.user.id,
        name: membership.user.name,
        email: membership.user.email,
        roleKey: membership.roleKey,
        branchId: membership.branch?.id ?? null,
        branchName: membership.branch?.name ?? "",
        active: membership.active && membership.user.active,
        lastLoginAt: membership.user.lastLoginAt?.toISOString() ?? null,
        twoFactor: Boolean(membership.user.twoFactorEnabledAt),
      })),
      branches,
      invoices: invoices.map((invoice) => mapPlatformInvoice(invoice, organization)),
      activity: activity.map((row) => ({
        id: row.id,
        action: row.action,
        moduleId: row.moduleId,
        label: row.label,
        actorName: row.actorName,
        createdAt: row.createdAt.toISOString(),
      })),
      modules: moduleRows
        .map((row) => ({ moduleId: row.moduleId, count: row._count._all }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    });
  }),
);

/* ------------------------------------------------------------------ *
 * Subscription management
 * ------------------------------------------------------------------ */

const subscriptionSchema = z.object({
  planKey: z.string().min(2).max(40).optional(),
  status: statusEnum.optional(),
  billingCycle: cycleEnum.optional(),
  seats: z.coerce.number().int().min(1).max(10000).optional(),
  currentPeriodStart: z.coerce.date().optional(),
  currentPeriodEnd: z.coerce.date().optional(),
  cancelAtPeriodEnd: z.boolean().optional(),
});

router.patch(
  "/organizations/:id/subscription",
  validate(subscriptionSchema),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");

    const body = req.body as z.infer<typeof subscriptionSchema>;
    const existing = await ensureSubscription(organization.id);

    if (body.planKey) {
      const plan = await prisma.plan.findUnique({ where: { key: body.planKey } });
      if (!plan) throw new NotFoundError("Plan");
    }

    const data: Prisma.SubscriptionUncheckedUpdateInput = {
      ...(body.planKey ? { planKey: body.planKey } : {}),
      ...(body.status ? { status: body.status } : {}),
      ...(body.billingCycle ? { billingCycle: body.billingCycle } : {}),
      ...(body.seats !== undefined ? { seats: body.seats } : {}),
      ...(body.currentPeriodStart ? { currentPeriodStart: body.currentPeriodStart } : {}),
      ...(body.currentPeriodEnd ? { currentPeriodEnd: body.currentPeriodEnd } : {}),
      ...(body.cancelAtPeriodEnd !== undefined
        ? { cancelAtPeriodEnd: body.cancelAtPeriodEnd }
        : {}),
    };

    const subscription = await prisma.subscription.update({
      where: { organizationId: organization.id },
      data,
      include: { plan: true },
    });

    await prisma.organization.update({
      where: { id: organization.id },
      data: {
        ...(body.planKey ? { plan: body.planKey } : {}),
        ...(body.status ? { planStatus: body.status } : {}),
      },
    });

    if (body.status && ["suspended", "canceled"].includes(body.status)) {
      await revokeTenantSessions(organization.id);
    }

    await recordAudit({
      organizationId: organization.id,
      action: "Updated",
      moduleId: "billing",
      label: `Subscription updated by platform admin${
        body.planKey && body.planKey !== existing.planKey
          ? `: ${existing.planKey} → ${body.planKey}`
          : ""
      }${body.status ? ` (${body.status})` : ""}`,
      meta: {
        before: {
          planKey: existing.planKey,
          status: existing.status,
          billingCycle: existing.billingCycle,
          seats: existing.seats,
        },
        after: {
          planKey: subscription.planKey,
          status: subscription.status,
          billingCycle: subscription.billingCycle,
          seats: subscription.seats,
        },
      },
      req,
    });

    return ok(res, subscriptionToDto(subscription));
  }),
);

/** Backwards-compatible plan assignment used by older clients. */
router.patch(
  "/organizations/:id/plan",
  validate(
    z.object({
      planKey: z.string().min(1),
      status: statusEnum.default("active"),
    }),
  ),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");
    const { planKey, status } = req.body as { planKey: string; status: string };
    const plan = await prisma.plan.findUnique({ where: { key: planKey } });
    if (!plan) throw new NotFoundError("Plan");

    await ensureSubscription(organization.id);
    await prisma.subscription.update({
      where: { organizationId: organization.id },
      data: { planKey, status },
    });
    await prisma.organization.update({
      where: { id: organization.id },
      data: { plan: planKey, planStatus: status },
    });
    await recordAudit({
      organizationId: organization.id,
      action: "Updated",
      moduleId: "billing",
      label: `Plan set to ${plan.name} (${status}) by platform admin`,
      req,
    });
    return ok(res, { organizationId: organization.id, planKey, status });
  }),
);

/* ------------------------------------------------------------------ *
 * Plans
 * ------------------------------------------------------------------ */

const planSchema = z.object({
  key: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9][a-z0-9_-]*$/, "Use lowercase letters, numbers, hyphens or underscores"),
  name: z.string().min(2).max(80),
  priceMonthly: z.coerce.number().min(0).default(0),
  priceYearly: z.coerce.number().min(0).default(0),
  currency: z.string().min(2).max(6).default("INR"),
  features: z.array(z.string().max(160)).default([]),
  limits: z.record(z.number().int().min(0)).default({}),
  popular: z.boolean().default(false),
  position: z.coerce.number().int().default(0),
});

router.get(
  "/plans",
  asyncHandler(async (_req, res) => {
    const [plans, subscriptions] = await Promise.all([
      prisma.plan.findMany({ orderBy: { position: "asc" } }),
      prisma.subscription.findMany({ select: { planKey: true, status: true, billingCycle: true } }),
    ]);

    return ok(
      res,
      plans.map((plan) => {
        const planSubs = subscriptions.filter((subscription) => subscription.planKey === plan.key);
        const active = planSubs.filter(
          (subscription) => normalizedStatus(subscription.status) === "active",
        );
        return planToDto(plan, {
          subscribers: planSubs.length,
          active: active.length,
          mrr: roundMoney(
            active.reduce(
              (sum, subscription) =>
                sum + planMrr(plan, subscription.billingCycle),
              0,
            ),
          ),
        });
      }),
    );
  }),
);

router.post(
  "/plans",
  validate(planSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof planSchema>;
    const existingKey = await prisma.plan.findUnique({ where: { key: body.key } });
    if (existingKey) throw new ConflictError("A plan with this key already exists");
    const plan = await prisma.plan.create({
      data: {
        key: body.key,
        name: body.name,
        priceMonthly: body.priceMonthly,
        priceYearly: body.priceYearly,
        currency: body.currency.toUpperCase(),
        features: stringifyJson(body.features),
        limits: stringifyJson(body.limits),
        popular: body.popular,
        position: body.position,
      },
    });
    return created(res, planToDto(plan));
  }),
);

router.patch(
  "/plans/:key",
  validate(planSchema.partial()),
  asyncHandler(async (req, res) => {
    const body = req.body as Partial<z.infer<typeof planSchema>>;
    const existing = await prisma.plan.findUnique({ where: { key: req.params.key } });
    if (!existing) throw new NotFoundError("Plan");
    const plan = await prisma.plan.update({
      where: { key: existing.key },
      data: {
        ...(body.name ? { name: body.name } : {}),
        ...(body.priceMonthly !== undefined ? { priceMonthly: body.priceMonthly } : {}),
        ...(body.priceYearly !== undefined ? { priceYearly: body.priceYearly } : {}),
        ...(body.currency ? { currency: body.currency.toUpperCase() } : {}),
        ...(body.features ? { features: stringifyJson(body.features) } : {}),
        ...(body.limits ? { limits: stringifyJson(body.limits) } : {}),
        ...(body.popular !== undefined ? { popular: body.popular } : {}),
        ...(body.position !== undefined ? { position: body.position } : {}),
      },
    });
    return ok(res, planToDto(plan));
  }),
);

router.delete(
  "/plans/:key",
  asyncHandler(async (req, res) => {
    const plan = await prisma.plan.findUnique({ where: { key: req.params.key } });
    if (!plan) throw new NotFoundError("Plan");
    const inUse = await prisma.subscription.count({ where: { planKey: plan.key } });
    if (inUse > 0) {
      throw new ConflictError(
        "This plan still has active subscriptions — move those companies to another plan first.",
      );
    }
    await prisma.plan.delete({ where: { key: plan.key } });
    return ok(res, { deleted: true });
  }),
);

/* ------------------------------------------------------------------ *
 * Invoices
 * ------------------------------------------------------------------ */

const invoiceListQuery = z.object({
  q: z.string().trim().max(120).default(""),
  status: z.string().trim().max(20).default(""),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20),
});

router.get(
  "/invoices",
  validate(invoiceListQuery, "query"),
  asyncHandler(async (req, res) => {
    const { q, status, page, pageSize } = req.query as unknown as z.infer<
      typeof invoiceListQuery
    >;
    const where: Prisma.PaymentWhereInput = { ...invoiceWhere };
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { reference: { contains: q, mode: "insensitive" } },
        { receiptNo: { contains: q, mode: "insensitive" } },
        { note: { contains: q, mode: "insensitive" } },
        { organization: { is: { name: { contains: q, mode: "insensitive" } } } },
        { organization: { is: { slug: { contains: q, mode: "insensitive" } } } },
      ];
    }

    const [total, invoices, paidAgg, pendingAgg] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { organization: { select: { name: true, slug: true } } },
      }),
      prisma.payment.aggregate({
        where: { ...invoiceWhere, status: "paid" },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        where: { ...invoiceWhere, status: "pending" },
        _sum: { amount: true },
      }),
    ]);

    return ok(res, {
      rows: invoices.map((invoice) =>
        mapPlatformInvoice(invoice, invoice.organization ?? undefined),
      ),
      total,
      page,
      pageSize,
      summary: {
        collected: roundMoney(Number(paidAgg._sum.amount ?? 0)),
        outstanding: roundMoney(Number(pendingAgg._sum.amount ?? 0)),
        currency: "INR",
      },
    });
  }),
);

const createInvoiceSchema = z.object({
  amount: z.coerce.number().positive().max(100_000_000),
  currency: z.string().min(2).max(6).optional(),
  status: z.enum(["paid", "pending"]).default("paid"),
  paidOn: z.coerce.date().optional(),
  method: z.string().max(40).optional(),
  planKey: z.string().max(40).optional(),
  billingCycle: cycleEnum.optional(),
  periodStart: z.coerce.date().optional(),
  periodEnd: z.coerce.date().optional(),
  notes: z.string().max(500).optional(),
});

router.post(
  "/organizations/:id/invoices",
  validate(createInvoiceSchema),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");
    const body = req.body as z.infer<typeof createInvoiceSchema>;
    const plan = body.planKey
      ? await prisma.plan.findUnique({ where: { key: body.planKey } })
      : null;

    const invoice = await createPlatformInvoice({
      organizationId: organization.id,
      amount: body.amount,
      currency: (body.currency ?? plan?.currency ?? organization.currency ?? "INR").toUpperCase(),
      status: body.status,
      paidOn: body.paidOn ?? null,
      method: body.method,
      planKey: body.planKey ?? null,
      planName: plan?.name ?? null,
      billingCycle: body.billingCycle ?? null,
      periodStart: body.periodStart ?? null,
      periodEnd: body.periodEnd ?? null,
      notes: body.notes,
      createdById: req.auth!.userId,
      source: "manual",
      recordedBy: req.auth!.email,
    });

    await recordAudit({
      organizationId: organization.id,
      action: "Created",
      moduleId: "billing",
      recordId: invoice.id,
      label: `Platform invoice ${invoice.reference} issued (${invoice.currency} ${Number(invoice.amount).toLocaleString("en-IN")})`,
      req,
    });

    return created(res, mapPlatformInvoice(invoice, organization));
  }),
);

const updateInvoiceSchema = z.object({
  status: z.enum(["paid", "pending", "void"]).optional(),
  amount: z.coerce.number().positive().max(100_000_000).optional(),
  paidOn: z.coerce.date().optional(),
  method: z.string().max(40).optional(),
  notes: z.string().max(500).optional(),
});

router.patch(
  "/invoices/:id",
  validate(updateInvoiceSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof updateInvoiceSchema>;
    const invoice = await prisma.payment.findFirst({
      where: { id: req.params.id, ...invoiceWhere },
      include: { organization: { select: { name: true, slug: true } } },
    });
    if (!invoice) throw new NotFoundError("Invoice");

    const meta = parseJson<Record<string, unknown>>(invoice.meta, {});
    if (body.notes !== undefined) meta.notes = body.notes;

    const nextStatus = (body.status ?? invoice.status) as PlatformInvoiceStatus;
    const updated = await prisma.payment.update({
      where: { id: invoice.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.amount !== undefined ? { amount: body.amount } : {}),
        ...(body.method ? { method: body.method } : {}),
        ...(body.notes !== undefined ? { note: body.notes } : {}),
        meta: stringifyJson(meta),
        ...(body.status === "paid"
          ? { paidOn: body.paidOn ?? new Date(), paidAt: body.paidOn ?? new Date() }
          : {}),
        ...(body.status === "pending" ? { paidOn: null, paidAt: null } : {}),
        ...(body.status === "void" ? { paidOn: null, paidAt: null } : {}),
      },
    });

    await recordAudit({
      organizationId: invoice.organizationId,
      action: "Updated",
      moduleId: "billing",
      recordId: invoice.id,
      label: `Platform invoice ${invoice.reference} marked ${nextStatus}`,
      req,
    });

    return ok(res, mapPlatformInvoice(updated, invoice.organization));
  }),
);

/* ------------------------------------------------------------------ *
 * Create company
 * ------------------------------------------------------------------ */

const createOrgSchema = z.object({
  name: z.string().min(2).max(80),
  adminName: z.string().min(2).max(80),
  adminEmail: z.string().email().toLowerCase(),
  adminPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/\d/, "Password must contain a digit"),
  planKey: z.string().optional(),
});

router.post(
  "/organizations",
  validate(createOrgSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof createOrgSchema>;
    const existing = await prisma.user.findUnique({ where: { email: body.adminEmail } });
    if (existing) throw new ConflictError("A user with this email already exists");

    const requestedKey = body.planKey ?? "starter";
    let plan = await prisma.plan.findUnique({ where: { key: requestedKey } });
    if (!plan) plan = await prisma.plan.findUnique({ where: { key: "starter" } });
    if (!plan) {
      plan = await prisma.plan.create({
        data: {
          key: "starter",
          name: "Starter",
          priceMonthly: 0,
          priceYearly: 0,
          currency: "INR",
          features: stringifyJson(["Core CRM", "14-day trial"]),
          limits: stringifyJson({ seats: 5, branches: 1, bookings: 250 }),
          popular: false,
          position: 0,
        },
      });
    }

    const passwordHash = await hashPassword(body.adminPassword);
    const slug = uniqueSlug(body.name);
    const seats = parseJson<Record<string, number>>(plan.limits, {}).seats ?? 5;
    const now = new Date();
    const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: body.name,
          slug,
          supportEmail: body.adminEmail,
          plan: plan.key,
          planStatus: "trialing",
          settings: stringifyJson({ defaultTaxRate: 18 }),
        },
      });

      await tx.role.createMany({
        data: ROLE_DEFS.map((role) => ({
          organizationId: organization.id,
          key: role.key,
          name: role.name,
          description: role.description,
          permissions: stringifyJson(role.permissions),
          isSystem: role.isSystem,
        })),
      });

      const branch = await tx.branch.create({
        data: { organizationId: organization.id, name: "Head office", code: "HQ" },
      });

      const user = await tx.user.create({
        data: {
          email: body.adminEmail,
          name: body.adminName,
          passwordHash,
        },
      });

      await tx.membership.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          roleKey: "company_admin",
          branchId: branch.id,
        },
      });

      await tx.subscription.create({
        data: {
          organizationId: organization.id,
          planKey: plan.key,
          status: "trialing",
          billingCycle: "Monthly",
          seats,
          currentPeriodStart: now,
          currentPeriodEnd: trialEnd,
        },
      });

      return organization;
    });

    await recordAudit({
      organizationId: result.id,
      action: "Created",
      moduleId: "billing",
      label: `Company created by platform admin on ${plan.name} (14-day trial)`,
      req,
    });

    return created(res, {
      organizationId: result.id,
      slug: result.slug,
      adminEmail: body.adminEmail,
      planKey: plan.key,
      trialEndsAt: trialEnd.toISOString(),
    });
  }),
);

/* ------------------------------------------------------------------ *
 * Suspension + support access
 * ------------------------------------------------------------------ */

router.patch(
  "/organizations/:id/status",
  validate(z.object({ status: statusEnum })),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");
    const { status } = req.body as { status: z.infer<typeof statusEnum> };

    await prisma.organization.update({
      where: { id: organization.id },
      data: { planStatus: status },
    });
    await prisma.subscription.updateMany({
      where: { organizationId: organization.id },
      data: { status },
    });

    if (["suspended", "canceled"].includes(status)) {
      await revokeTenantSessions(organization.id);
    }

    await recordAudit({
      organizationId: organization.id,
      action: "Updated",
      moduleId: "billing",
      label: `Workspace ${status} by platform admin`,
      req,
    });

    return ok(res, { organizationId: organization.id, status });
  }),
);

/** Issue a short-lived session token for support access (never logged). */
router.post(
  "/organizations/:id/impersonate",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");
    const membership = await prisma.membership.findFirst({
      where: { organizationId: organization.id, roleKey: "company_admin", active: true },
    });
    if (!membership) throw new NotFoundError("No active admin in this organisation");
    const user = await prisma.user.findUnique({ where: { id: membership.userId } });
    if (!user || !user.active) throw new NotFoundError("Admin user");

    const accessToken = signAccessToken({
      sub: user.id,
      org: organization.id,
      role: membership.roleKey,
      branch: membership.branchId,
      email: user.email,
      name: user.name,
      tv: user.tokenVersion,
    });

    await recordAudit({
      organizationId: organization.id,
      action: "Login",
      moduleId: "billing",
      label: `Support access token issued for ${user.email} by platform admin`,
      req,
    });

    return ok(res, {
      accessToken,
      expiresInMinutes: 15,
      organizationId: organization.id,
      organizationName: organization.name,
      userId: user.id,
      email: user.email,
    });
  }),
);

/* ------------------------------------------------------------------ *
 * Per-company paginated audit log
 * ------------------------------------------------------------------ */

const auditQuery = z.object({
  q: z.string().trim().max(120).default(""),
  module: z.string().trim().max(40).default(""),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
});

router.get(
  "/organizations/:id/audit",
  validate(auditQuery, "query"),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");

    const { q, module, page, pageSize } = req.query as unknown as z.infer<typeof auditQuery>;

    const where: Prisma.AuditLogWhereInput = { organizationId: organization.id };
    if (module) where.moduleId = module;
    if (q) {
      where.OR = [
        { label: { contains: q, mode: "insensitive" } },
        { actorName: { contains: q, mode: "insensitive" } },
        { action: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, rows, modules] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          action: true,
          moduleId: true,
          recordId: true,
          label: true,
          actorName: true,
          actorId: true,
          ip: true,
          createdAt: true,
        },
      }),
      prisma.auditLog.groupBy({
        by: ["moduleId"],
        where: { organizationId: organization.id },
        _count: { _all: true },
        orderBy: { _count: { moduleId: "desc" } },
      }),
    ]);

    return ok(res, {
      rows: rows.map((row) => ({
        id: row.id,
        action: row.action,
        moduleId: row.moduleId,
        recordId: row.recordId,
        label: row.label,
        actorName: row.actorName || "System",
        actorId: row.actorId,
        ip: row.ip,
        createdAt: row.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize,
      modules: modules.map((m) => ({ moduleId: m.moduleId ?? "—", count: m._count._all })),
    });
  }),
);

/* ------------------------------------------------------------------ *
 * Per-company storage stats
 * ------------------------------------------------------------------ */

router.get(
  "/organizations/:id/storage",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findFirst({
      where: { id: req.params.id, ...tenantWhere },
    });
    if (!organization) throw new NotFoundError("Organization");

    const [agg, byModule] = await Promise.all([
      prisma.attachment.aggregate({
        where: { organizationId: organization.id },
        _count: { _all: true },
        _sum: { size: true },
      }),
      prisma.attachment.groupBy({
        by: ["moduleId"],
        where: { organizationId: organization.id },
        _count: { _all: true },
        _sum: { size: true },
        orderBy: { _sum: { size: "desc" } },
        take: 10,
      }),
    ]);

    const totalBytes = Number(agg._sum.size ?? 0);
    const totalFiles = agg._count._all;

    return ok(res, {
      totalBytes,
      totalFiles,
      totalMb: Math.round((totalBytes / (1024 * 1024)) * 100) / 100,
      byModule: byModule.map((m) => ({
        moduleId: m.moduleId ?? "unknown",
        files: m._count._all,
        bytes: Number(m._sum.size ?? 0),
        mb: Math.round((Number(m._sum.size ?? 0) / (1024 * 1024)) * 100) / 100,
      })),
    });
  }),
);

export default router;
