import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePlatformAdmin } from "../middlewares/platform";
import { validate } from "../middlewares/validate";
import { ConflictError, NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson, uniqueSlug } from "../lib/utils";
import { hashPassword } from "../lib/password";
import { signAccessToken } from "../lib/jwt";
import { ROLE_DEFS } from "../domain/rbac";
import { INTERNAL_ORG_SLUG } from "../domain/tenancy";

const router = Router();
router.use(requireAuth);
router.use(requirePlatformAdmin);

router.get(
  "/organizations",
  asyncHandler(async (_req, res) => {
    const organizations = await prisma.organization.findMany({
      // Our own workspace is not a customer tenant.
      where: { slug: { not: INTERNAL_ORG_SLUG } },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { memberships: true } } },
    });
    const subscriptions = await prisma.subscription.findMany();
    const subMap = new Map(subscriptions.map((s) => [s.organizationId, s]));
    return ok(
      res,
      organizations.map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        supportEmail: org.supportEmail,
        createdAt: org.createdAt.toISOString(),
        members: org._count.memberships,
        planKey: subMap.get(org.id)?.planKey ?? org.plan ?? null,
        status: subMap.get(org.id)?.status ?? "Active",
      })),
    );
  }),
);

/** Assign (or move) a tenant onto a plan. */
router.patch(
  "/organizations/:id/plan",
  validate(
    z.object({
      planKey: z.string().min(1),
      status: z.enum(["active", "trialing", "past_due", "canceled"]).default("active"),
    }),
  ),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({ where: { id: req.params.id } });
    if (!organization) throw new NotFoundError("Organization");
    const { planKey, status } = req.body as { planKey: string; status: string };
    const plan = await prisma.plan.findUnique({ where: { key: planKey } });
    if (!plan) throw new NotFoundError("Plan");

    await prisma.subscription.upsert({
      where: { organizationId: organization.id },
      update: { planKey, status },
      create: {
        organizationId: organization.id,
        planKey,
        status,
        billingCycle: "Monthly",
        seats: 0,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
    });
    await prisma.organization.update({
      where: { id: organization.id },
      data: { plan: planKey, planStatus: status },
    });
    return ok(res, { organizationId: organization.id, planKey, status });
  }),
);

const planSchema = z.object({
  key: z.string().min(2).max(40),
  name: z.string().min(2).max(80),
  priceMonthly: z.coerce.number().min(0).default(0),
  priceYearly: z.coerce.number().min(0).default(0),
  currency: z.string().max(6).default("INR"),
  features: z.array(z.string()).default([]),
  limits: z.record(z.number()).default({}),
  popular: z.boolean().default(false),
  position: z.coerce.number().int().default(0),
});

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
        position: plan.position,
      })),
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
        currency: body.currency,
        features: stringifyJson(body.features),
        limits: stringifyJson(body.limits),
        popular: body.popular,
        position: body.position,
      },
    });
    return created(res, plan);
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
        name: body.name,
        priceMonthly: body.priceMonthly,
        priceYearly: body.priceYearly,
        currency: body.currency,
        features: body.features ? stringifyJson(body.features) : undefined,
        limits: body.limits ? stringifyJson(body.limits) : undefined,
        popular: body.popular,
        position: body.position,
      },
    });
    return ok(res, plan);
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

/** Create a new tenant organisation with an owner account. */
const createOrgSchema = z.object({
  name: z.string().min(2).max(80),
  adminName: z.string().min(2).max(80),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(8),
  planKey: z.string().optional(),
});

router.post(
  "/organizations",
  validate(createOrgSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof createOrgSchema>;
    const existing = await prisma.user.findUnique({ where: { email: body.adminEmail } });
    if (existing) throw new ConflictError("A user with this email already exists");

    const organization = await prisma.organization.create({
      data: {
        name: body.name,
        slug: uniqueSlug(body.name),
        supportEmail: body.adminEmail,
        settings: stringifyJson({ defaultTaxRate: 18 }),
      },
    });

    await prisma.role.createMany({
      data: ROLE_DEFS.map((role) => ({
        organizationId: organization.id,
        key: role.key,
        name: role.name,
        description: role.description,
        permissions: stringifyJson(role.permissions),
        isSystem: role.isSystem,
      })),
    });

    const branch = await prisma.branch.create({
      data: { organizationId: organization.id, name: "Head office", code: "HQ" },
    });

    const user = await prisma.user.create({
      data: { email: body.adminEmail, name: body.adminName, passwordHash: await hashPassword(body.adminPassword) },
    });

    await prisma.membership.create({
      data: { userId: user.id, organizationId: organization.id, roleKey: "company_admin", branchId: branch.id },
    });

    const requestedKey = body.planKey ?? "starter";
    let plan = await prisma.plan.findUnique({ where: { key: requestedKey } });
    if (!plan) {
      plan = await prisma.plan.findUnique({ where: { key: "starter" } });
    }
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
    await prisma.subscription.create({
      data: {
        organizationId: organization.id,
        planKey: plan.key,
        status: "trialing",
        billingCycle: "Yearly",
        seats: 5,
        currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    });
    await prisma.organization.update({ where: { id: organization.id }, data: { plan: plan.key, planStatus: "trialing" } });

    return created(res, { organizationId: organization.id, slug: organization.slug, adminEmail: body.adminEmail });
  }),
);

/** Suspend or reactivate a tenant. */
router.patch(
  "/organizations/:id/status",
  validate(z.object({ status: z.enum(["active", "suspended", "trialing", "past_due", "canceled"]) })),
  asyncHandler(async (req, res) => {
    const org = await prisma.organization.findUnique({ where: { id: req.params.id } });
    if (!org) throw new NotFoundError("Organization");
    const { status } = req.body as { status: string };
    await prisma.organization.update({ where: { id: org.id }, data: { planStatus: status } });
    await prisma.subscription.updateMany({ where: { organizationId: org.id }, data: { status } });
    return ok(res, { organizationId: org.id, status });
  }),
);

/** Issue a short-lived session for the tenant's admin (platform support use). */
router.post(
  "/organizations/:id/impersonate",
  asyncHandler(async (req, res) => {
    const org = await prisma.organization.findUnique({ where: { id: req.params.id } });
    if (!org) throw new NotFoundError("Organization");
    const membership = await prisma.membership.findFirst({
      where: { organizationId: org.id, roleKey: "company_admin", active: true },
    });
    if (!membership) throw new NotFoundError("No active admin in this organisation");
    const user = await prisma.user.findUnique({ where: { id: membership.userId } });
    if (!user || !user.active) throw new NotFoundError("Admin user");
    const accessToken = signAccessToken({
      sub: user.id,
      org: org.id,
      role: membership.roleKey,
      branch: membership.branchId,
      email: user.email,
      name: user.name,
      tv: user.tokenVersion,
    });
    return ok(res, { accessToken, organizationId: org.id, userId: user.id, email: user.email });
  }),
);

export default router;
