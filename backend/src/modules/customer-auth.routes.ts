import { Router } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { validate } from "../middlewares/validate";
import { TooManyRequestsError, UnauthorizedError } from "../lib/errors";
import { env, isProd } from "../config/env";
import { authLimiter } from "../middlewares/rateLimit";
import { logger } from "../lib/logger";

const router = Router();

export const CUSTOMER_COOKIE = "customer_token";
export const CUSTOMER_TOKEN_TTL_SECONDS = 4 * 60 * 60;

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(120),
  /** Optional agency code / slug when one email is registered with several agencies. */
  organization: z.string().trim().max(80).optional(),
  orgSlug: z.string().trim().max(80).optional(),
});

function digits(value: string): string {
  return (value || "").replace(/\D/g, "");
}

/**
 * Canonical phone for comparison: strip formatting and leading trunk zeros,
 * then keep only the national 10-digit part (drops +91 / 0091 / country code).
 */
function canonicalPhone(value: string): string {
  const raw = digits(value).replace(/^0+/, "");
  return raw.length > 10 ? raw.slice(-10) : raw;
}

function phoneDigest(value: string): Buffer {
  return createHash("sha256").update(canonicalPhone(value)).digest();
}

/**
 * Exact phone match: the customer types the number on their booking (usually
 * without a country code), the lead may store +91/0 prefix. Country-code/trunk
 * prefixes are the only tolerated difference — never a substring or "last 6
 * digits anywhere in the string" match, which let unrelated numbers unlock an
 * account. Comparison hashes both sides and uses a constant-time compare.
 */
export function phoneMatches(storedPhone: string | null | undefined, entered: string): boolean {
  const stored = canonicalPhone(storedPhone ?? "");
  const input = canonicalPhone(entered);
  if (stored.length < 8 || input.length < 8 || stored.length !== input.length) return false;
  return timingSafeEqual(phoneDigest(storedPhone ?? ""), phoneDigest(entered));
}

function throttleKey(email: string): string {
  return `customer:${createHash("sha256").update(email.trim().toLowerCase()).digest("hex")}`;
}

async function assertNotLocked(key: string): Promise<void> {
  const row = await prisma.portalLoginThrottle.findUnique({ where: { key } });
  if (row?.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.max(1, Math.ceil((row.lockedUntil.getTime() - Date.now()) / 60_000));
    throw new TooManyRequestsError(
      `Too many failed sign-in attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
    );
  }
}

async function recordFailure(key: string): Promise<void> {
  try {
    const row = await prisma.portalLoginThrottle.findUnique({ where: { key } });
    const attempts = (row?.attempts ?? 0) + 1;
    if (attempts >= MAX_FAILED_ATTEMPTS) {
      await prisma.portalLoginThrottle.upsert({
        where: { key },
        update: {
          attempts: 0,
          lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
        },
        create: {
          key,
          attempts: 0,
          lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
        },
      });
      logger.warn({ key: key.slice(0, 24) }, "Customer portal account temporarily locked");
    } else {
      await prisma.portalLoginThrottle.upsert({
        where: { key },
        update: { attempts, lockedUntil: null },
        create: { key, attempts, lockedUntil: null },
      });
    }
  } catch (error) {
    // Throttle persistence must never turn a bad password into a 500.
    logger.warn({ err: error }, "Could not persist customer login failure");
  }
}

async function failLogin(key: string): Promise<never> {
  await recordFailure(key);
  throw new UnauthorizedError(
    "Invalid email or access code. If your email is registered with multiple agencies, enter your agency code.",
  );
}

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof loginSchema>;
    const normalizedEmail = body.email.trim().toLowerCase();
    const key = throttleKey(normalizedEmail);

    await assertNotLocked(key);

    const requestedSlug = (body.organization || body.orgSlug || "").trim();
    let organizationId: string | undefined;
    if (requestedSlug) {
      const organization = await prisma.organization.findFirst({
        where: { slug: { equals: requestedSlug, mode: "insensitive" } },
        select: { id: true },
      });
      if (!organization) await failLogin(key);
      organizationId = organization!.id;
    }

    // Customers are Leads/Customers records carrying an exact email match.
    // No phone fragment fallback: the phone is only the access code once the
    // email (and agency, when supplied) identifies a single account.
    const candidates = await prisma.record.findMany({
      where: {
        moduleId: { in: ["leads", "customers"] },
        email: { equals: normalizedEmail, mode: "insensitive" },
        deletedAt: null,
        ...(organizationId ? { organizationId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        organizationId: true,
        moduleId: true,
        email: true,
        phone: true,
        name: true,
        createdAt: true,
      },
    });
    if (candidates.length === 0) await failLogin(key);

    const organizationIds = [...new Set(candidates.map((c) => c.organizationId))];
    if (organizationIds.length > 1) {
      // Same generic wording as a normal failure so this response cannot be
      // used to enumerate which emails exist across agencies.
      await failLogin(key);
    }

    const match = candidates.find(
      (candidate) =>
        candidate.phone &&
        digits(candidate.phone).length >= 8 &&
        phoneMatches(candidate.phone, body.password),
    );
    if (!match) await failLogin(key);

    // Prefer the dedicated customer master record for profile fields when both
    // a lead and a customer row exist for the same person.
    const record =
      candidates.find((c) => c.moduleId === "customers" && c.phone && phoneMatches(c.phone, body.password)) ??
      match!;

    await prisma.portalLoginThrottle.delete({ where: { key } }).catch(() => undefined);

    const token = jwt.sign(
      {
        sub: `customer:${record.id}`,
        leadId: record.id,
        org: record.organizationId,
        email: record.email,
        name: record.name,
        audience: "customer",
      },
      env.JWT_ACCESS_SECRET,
      { audience: "customer", expiresIn: CUSTOMER_TOKEN_TTL_SECONDS },
    );

    const sameSite = env.AUTH_COOKIE_SAME_SITE;
    res.cookie(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite,
      secure: isProd || sameSite === "none",
      maxAge: CUSTOMER_TOKEN_TTL_SECONDS * 1000,
      path: "/",
    });

    return ok(res, {
      token,
      customer: {
        id: record.id,
        name: record.name || record.email,
        email: record.email,
        organizationId: record.organizationId,
      },
    });
  }),
);

/** Clears the HttpOnly portal session cookie. */
router.post(
  "/logout",
  asyncHandler(async (_req, res) => {
    const sameSite = env.AUTH_COOKIE_SAME_SITE;
    res.clearCookie(CUSTOMER_COOKIE, {
      httpOnly: true,
      sameSite,
      secure: isProd || sameSite === "none",
      path: "/",
    });
    return ok(res, { loggedOut: true });
  }),
);

export default router;
