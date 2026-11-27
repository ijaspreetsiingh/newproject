/**
 * provider-integrations.routes.ts
 *
 * GET  /integrations/:provider/config   – fetch stored credentials (secrets masked)
 * PUT  /integrations/:provider/config   – save / update credentials
 * DELETE /integrations/:provider/config – disconnect (clear credentials, set status = Not connected)
 *
 * Supported providers (URL slug → canonical provider name):
 *   google-sheets, google-ads, justdial, makemytrip, booking-com, yatra, website-form
 */
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";
import { redactSecrets } from "../lib/redact";
import { recordAudit } from "../services/audit";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("integrations", "view"));

// ─── Provider slug → canonical name + validation schema ──────────────────────

const PROVIDER_MAP: Record<
  string,
  {
    name: string;
    category: string;
    description: string;
    schema: z.ZodTypeAny;
    requiredFields: string[];
  }
> = {
  "google-sheets": {
    name: "Google Sheets",
    category: "business",
    description: "Two-way sync of leads, follow-ups and call logs with a Google Sheet",
    requiredFields: ["spreadsheetId", "serviceAccountEmail", "privateKey"],
    schema: z.object({
      spreadsheetId: z.string().min(10).max(200),
      sheetName: z.string().min(1).max(100).default("Sheet1"),
      serviceAccountEmail: z.string().email().max(200),
      syncFrequency: z
        .enum(["Every 15 minutes", "Hourly", "Daily", "Manual"])
        .default("Hourly"),
      privateKey: z.string().min(50).max(10_000),
    }),
  },
  "google-ads": {
    name: "Google Ads",
    category: "business",
    description: "Import Google Ads lead form submissions with campaign metadata",
    requiredFields: ["customerId", "developerToken"],
    schema: z.object({
      customerId: z.string().min(6).max(40),
      developerToken: z.string().min(10).max(200),
      loginCustomerId: z.string().max(40).optional().default(""),
      refreshToken: z.string().max(500).optional().default(""),
    }),
  },
  justdial: {
    name: "Justdial",
    category: "business",
    description: "Pull Justdial enquiries automatically with category mapping",
    requiredFields: ["vendorId", "apiKey"],
    schema: z.object({
      vendorId: z.string().min(2).max(80),
      apiKey: z.string().min(6).max(500),
      city: z.string().max(80).optional().default(""),
      category: z.string().max(80).optional().default("Travel Agents"),
    }),
  },
  makemytrip: {
    name: "MakeMyTrip",
    category: "business",
    description: "Sync package enquiries and booking updates from MakeMyTrip",
    requiredFields: ["partnerId", "apiKey"],
    schema: z.object({
      partnerId: z.string().min(2).max(80),
      apiKey: z.string().min(6).max(500),
      apiSecret: z.string().max(500).optional().default(""),
      supplierCode: z.string().max(80).optional().default(""),
    }),
  },
  "booking-com": {
    name: "Booking.com",
    category: "business",
    description: "Import hotel booking enquiries and confirmations in real time",
    requiredFields: ["hotelId", "username", "password"],
    schema: z.object({
      hotelId: z.string().min(2).max(80),
      username: z.string().min(2).max(200),
      password: z.string().min(4).max(500),
      apiVersion: z.enum(["v2.0", "v1.5"]).default("v2.0"),
    }),
  },
  yatra: {
    name: "Yatra",
    category: "business",
    description: "Capture package and flight enquiries from the Yatra partner feed",
    requiredFields: ["partnerId", "apiKey"],
    schema: z.object({
      partnerId: z.string().min(2).max(80),
      apiKey: z.string().min(6).max(500),
      apiSecret: z.string().max(500).optional().default(""),
      endpoint: z.string().url().max(300).optional().default(""),
    }),
  },
  "website-form": {
    name: "Website Form",
    category: "business",
    description: "Embed a lead capture form and push website enquiries to the CRM",
    requiredFields: ["apiKey"],
    schema: z.object({
      formId: z.string().max(80).optional().default(""),
      leadSourceLabel: z
        .enum(["Website", "Website - Package", "Website - Contact"])
        .default("Website"),
      allowedDomains: z.string().max(500).optional().default(""),
      apiKey: z.string().min(16).max(500),
    }),
  },
};

function resolveProvider(slug: string) {
  const def = PROVIDER_MAP[slug];
  if (!def) throw new NotFoundError(`Integration provider "${slug}"`);
  return def;
}

// ─── GET /:provider/config ────────────────────────────────────────────────────

router.get(
  "/:provider/config",
  asyncHandler(async (req, res) => {
    const def = resolveProvider(req.params.provider);
    const conn = await prisma.integrationConnection.findFirst({
      where: { organizationId: req.auth!.organizationId, provider: def.name },
    });
    if (!conn) {
      return ok(res, { configured: false, provider: def.name, config: {} });
    }
    const raw = parseJson<Record<string, unknown>>(conn.config, {});
    return ok(res, {
      configured: conn.status === "Connected",
      provider: def.name,
      environment: conn.environment,
      connectedAt: conn.connectedAt?.toISOString() ?? null,
      // All credential-like keys are masked so the GET response is safe to cache.
      config: redactSecrets(raw),
    });
  }),
);

// ─── PUT /:provider/config ────────────────────────────────────────────────────

router.put(
  "/:provider/config",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const def = resolveProvider(req.params.provider);

    // Parse & validate body against the provider schema.
    const parsed = def.schema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(
        parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; "),
      );
    }
    const incoming = parsed.data as Record<string, unknown>;

    // Check required fields (non-empty strings).
    for (const field of def.requiredFields) {
      if (!incoming[field]) {
        throw new BadRequestError(`${field} is required to connect ${def.name}`);
      }
    }

    // If a masked placeholder "••••" is sent back, keep the previously stored value.
    const existing = await prisma.integrationConnection.findFirst({
      where: { organizationId: req.auth!.organizationId, provider: def.name },
    });
    const previous = existing ? parseJson<Record<string, unknown>>(existing.config, {}) : {};

    const config: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(incoming)) {
      const isPlaceholder =
        typeof value === "string" && (value === "" || value.includes("••••"));
      config[key] = isPlaceholder && previous[key] ? previous[key] : value;
    }

    // Upsert the IntegrationConnection row.
    const conn = existing
      ? await prisma.integrationConnection.update({
          where: { id: existing.id },
          data: {
            status: "Connected",
            environment: req.body.environment ?? "Production",
            config: stringifyJson(config),
            connectedAt: new Date(),
          },
        })
      : await prisma.integrationConnection.create({
          data: {
            organizationId: req.auth!.organizationId,
            provider: def.name,
            category: def.category,
            description: def.description,
            status: "Connected",
            environment: req.body.environment ?? "Production",
            config: stringifyJson(config),
            connectedAt: new Date(),
          },
        });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Connected",
      moduleId: "integrations",
      recordId: conn.id,
      label: `${def.name} connected`,
      req,
    });

    return ok(res, {
      configured: true,
      provider: def.name,
      environment: conn.environment,
      connectedAt: conn.connectedAt?.toISOString() ?? null,
      config: redactSecrets(config),
    });
  }),
);

// ─── DELETE /:provider/config ─────────────────────────────────────────────────

router.delete(
  "/:provider/config",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const def = resolveProvider(req.params.provider);
    const conn = await prisma.integrationConnection.findFirst({
      where: { organizationId: req.auth!.organizationId, provider: def.name },
    });
    if (!conn) {
      return ok(res, { disconnected: true, provider: def.name });
    }
    await prisma.integrationConnection.update({
      where: { id: conn.id },
      data: { status: "Not connected", config: "{}", connectedAt: null },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Disconnected",
      moduleId: "integrations",
      recordId: conn.id,
      label: `${def.name} disconnected`,
      req,
    });
    return ok(res, { disconnected: true, provider: def.name });
  }),
);

export default router;
