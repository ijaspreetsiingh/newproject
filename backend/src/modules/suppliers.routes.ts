/**
 * suppliers.routes.ts — Travel Suppliers admin API.
 *
 * GET    /suppliers                       – catalogue + connected state (secrets masked)
 * PUT    /suppliers/:supplierKey          – save / update encrypted credentials
 * POST   /suppliers/:supplierKey/test     – live health check with typed or stored values
 * DELETE /suppliers/:supplierKey          – disconnect (clears the encrypted blob)
 *
 * Travelling supply is kept out of `provider-integrations.routes.ts`: those
 * integrations store plaintext config, while supplier credentials are
 * envelope-encrypted and must never be returned to a browser.
 */
import crypto from "node:crypto";
import { Router, type Request } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";
import { validate } from "../middlewares/validate";
import { recordAudit } from "../services/audit";
import {
  createSupplier,
  deleteSupplier,
  resolveSupplierId,
  SUPPLIER_CATEGORIES,
  SUPPLIER_STATUSES,
  supplierSummary,
  updateSupplier,
} from "../services/supplier-directory";
import {
  decryptConnectionCredentials,
  encryptSupplierCredentials,
  isMaskedPlaceholder,
  isVaultConfigured,
  maskCredentials,
} from "../services/credential-vault";
import { getSupplierDefinition, listSupplierDefinitions } from "../services/suppliers/catalog";
import { getAdapter } from "../services/suppliers/registry";
import {
  toSupplierError,
  type SupplierCredentials,
  type SupplierDefinition,
  type SupplierEnvironment,
} from "../services/suppliers/types";
import type { SupplierConnection } from "@prisma/client";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("integrations", "view"));

const ADMIN_ROLES = ["company_admin", "branch_manager"] as const;

const credentialsSchema = z.record(z.string(), z.string().max(20_000));

const saveSchema = z.object({
  environment: z.enum(["sandbox", "production"]).default("production"),
  credentials: credentialsSchema.default({}),
  settings: z.record(z.string(), z.union([z.string().max(500), z.number(), z.boolean()])).optional(),
  isDefault: z.boolean().optional(),
  branchId: z.string().min(1).max(80).nullable().optional(),
  displayName: z.string().min(1).max(120).optional(),
  supplierId: z.string().max(80).nullable().optional(),
});

const directorySchema = z.object({
  name: z.string().min(1).max(160),
  code: z.string().max(40).optional(),
  category: z.enum(SUPPLIER_CATEGORIES).optional(),
  contactName: z.string().max(120).optional(),
  email: z.string().max(160).optional(),
  phone: z.string().max(40).optional(),
  gstin: z.string().max(20).optional(),
  city: z.string().max(120).optional(),
  country: z.string().max(120).optional(),
  currency: z.string().max(8).optional(),
  paymentTerms: z.string().max(120).optional(),
  status: z.enum(SUPPLIER_STATUSES).optional(),
  notes: z.string().max(2000).optional(),
  legacyRecordId: z.string().max(80).nullable().optional(),
});

const testSchema = z.object({
  environment: z.enum(["sandbox", "production"]).default("production"),
  credentials: credentialsSchema.default({}),
  branchId: z.string().min(1).max(80).nullable().optional(),
});

function parseBody<S extends z.ZodTypeAny>(schema: S, value: unknown): z.output<S> {
  const parsed = schema.safeParse(value ?? {});
  if (!parsed.success) {
    throw new BadRequestError(
      parsed.error.errors.map((e) => `${e.path.join(".") || "body"}: ${e.message}`).join("; "),
    );
  }
  return parsed.data as z.output<S>;
}

function requireDefinition(supplierKey: string): SupplierDefinition {
  const definition = getSupplierDefinition(supplierKey);
  if (!definition) throw new NotFoundError(`Supplier "${supplierKey}"`);
  return definition;
}

function secretKeys(definition: SupplierDefinition): string[] {
  return definition.credentialFields.filter((field) => field.secret).map((field) => field.key);
}

/** Branch managers may only write their own branch; admins choose org or branch. */
function scopeBranch(req: Request): string | null {
  const auth = req.auth!;
  if (auth.roleKey === "company_admin") {
    const requested = (req.body?.branchId ?? null) as string | null;
    return requested ?? null;
  }
  return auth.branchId ?? null;
}

function mergeCredentials(
  definition: SupplierDefinition,
  previous: SupplierCredentials,
  incoming: SupplierCredentials,
): { merged: SupplierCredentials; changed: boolean } {
  const merged: SupplierCredentials = { ...previous };
  let changed = false;

  // The definition is the allow-list: unknown keys are ignored.
  for (const field of definition.credentialFields) {
    const raw = incoming[field.key];
    if (isMaskedPlaceholder(raw)) continue;
    const value = String(raw).trim();
    if (value === previous[field.key]) continue;
    merged[field.key] = value;
    changed = true;
  }

  return { merged, changed };
}

function assertRequired(definition: SupplierDefinition, credentials: SupplierCredentials): void {
  const missing = definition.credentialFields.filter(
    (field) => field.required && !(credentials[field.key] ?? "").trim(),
  );
  if (missing.length > 0) {
    throw new BadRequestError(
      `Missing required fields for ${definition.name}: ${missing.map((f) => f.label).join(", ")}`,
    );
  }
}

function assertAdapterSchema(supplierKey: string, credentials: SupplierCredentials): void {
  const adapter = getAdapter(supplierKey);
  if (!adapter) return;
  const parsed = adapter.credentialSchema.safeParse(credentials);
  if (!parsed.success) {
    throw new BadRequestError(
      parsed.error.errors
        .map((e) => `${e.path.join(".") || "credentials"}: ${e.message}`)
        .join("; "),
    );
  }
}

function connectionDto(
  connection: SupplierConnection,
  definition: SupplierDefinition,
  credentials: SupplierCredentials,
) {
  return {
    id: connection.id,
    supplierKey: connection.supplierKey,
    supplierId: connection.supplierId ?? null,
    displayName: connection.displayName,
    category: connection.category,
    environment: connection.environment,
    status: connection.status,
    isDefault: connection.isDefault,
    priority: connection.priority,
    lastCheckedAt: connection.lastCheckedAt?.toISOString() ?? null,
    connectedAt: connection.connectedAt?.toISOString() ?? null,
    lastError: connection.lastError,
    settings: parseJson<Record<string, unknown>>(connection.settings, {}),
    credentials: maskCredentials(credentials, secretKeys(definition)),
  };
}

// ─── GET /suppliers ──────────────────────────────────────────────────────────

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const connections = await prisma.supplierConnection.findMany({
      where: { organizationId },
      orderBy: [{ updatedAt: "desc" }],
    });

    const grouped = new Map<string, SupplierConnection[]>();
    for (const connection of connections) {
      const rows = grouped.get(connection.supplierKey) ?? [];
      rows.push(connection);
      grouped.set(connection.supplierKey, rows);
    }

    const suppliers = await Promise.all(
      listSupplierDefinitions().map(async (definition) => {
        const rows = grouped.get(definition.key) ?? [];
        const views = await Promise.all(
          rows.map(async (row) => {
            try {
              const credentials = await decryptConnectionCredentials(row);
              return connectionDto(row, definition, credentials);
            } catch {
              // A key rotation interrupted mid-way should not break the whole
              // list; this connection is reported without values.
              return connectionDto(row, definition, {});
            }
          }),
        );
        return {
          ...definition,
          hasAdapter: Boolean(getAdapter(definition.key)),
          connections: views,
        };
      }),
    );

    return ok(res, { suppliers, vaultConfigured: isVaultConfigured() });
  }),
);

// ─── Supplier directory (canonical master) ───────────────────────────────────

router.get(
  "/directory",
  asyncHandler(async (req, res) => {
    const items = await supplierSummary(prisma, req.auth!.organizationId);
    const q = String(req.query.q ?? "").trim().toLowerCase();
    const filtered = q
      ? items.filter((item) =>
          [item.name, item.code, item.city, item.country, item.email]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : items;
    return ok(res, {
      items: filtered,
      categories: SUPPLIER_CATEGORIES,
      statuses: SUPPLIER_STATUSES,
    });
  }),
);

router.post(
  "/directory",
  requireRole(...ADMIN_ROLES),
  validate(directorySchema),
  asyncHandler(async (req, res) => {
    const supplier = await createSupplier({
      organizationId: req.auth!.organizationId,
      input: req.body,
      createdById: req.auth!.userId,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "suppliers",
      recordId: supplier.id as string,
      label: `Supplier added: ${supplier.name}`,
      req,
    });
    return created(res, { supplier });
  }),
);

router.patch(
  "/directory/:id",
  requireRole(...ADMIN_ROLES),
  validate(directorySchema.partial()),
  asyncHandler(async (req, res) => {
    const supplier = await updateSupplier({
      organizationId: req.auth!.organizationId,
      supplierId: req.params.id,
      patch: req.body,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "suppliers",
      recordId: supplier.id as string,
      label: `Supplier updated: ${supplier.name}`,
      req,
    });
    return ok(res, { supplier });
  }),
);

router.delete(
  "/directory/:id",
  requireRole(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const result = await deleteSupplier({
      organizationId: req.auth!.organizationId,
      supplierId: req.params.id,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Deleted",
      moduleId: "suppliers",
      recordId: result.id,
      label: "Supplier removed from directory",
      req,
    });
    return ok(res, result);
  }),
);

// ─── PUT /suppliers/:supplierKey ─────────────────────────────────────────────

router.put(
  "/:supplierKey",
  requireRole(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const definition = requireDefinition(req.params.supplierKey);
    if (!isVaultConfigured()) {
      throw new BadRequestError(
        "Supplier credentials cannot be saved until CREDENTIAL_MASTER_KEY is configured on the server.",
      );
    }

    const body = parseBody(saveSchema, req.body);
    const environment: SupplierEnvironment = body.environment;
    const branchId = scopeBranch(req);

    const existing = await prisma.supplierConnection.findFirst({
      where: {
        organizationId,
        supplierKey: definition.key,
        environment,
        branchId,
      },
    });

    const previous =
      existing && existing.credentialsEnc ? await decryptConnectionCredentials(existing) : {};
    const { merged, changed } = mergeCredentials(definition, previous, body.credentials);
    assertRequired(definition, merged);
    assertAdapterSchema(definition.key, merged);

    const { credentialsEnc, keyVersion } = await encryptSupplierCredentials(
      organizationId,
      definition.key,
      merged,
    );

    const linkedSupplierId =
      body.supplierId === undefined
        ? existing?.supplierId ?? null
        : await resolveSupplierId(prisma, organizationId, body.supplierId);

    const data = {
      displayName: body.displayName ?? existing?.displayName ?? definition.name,
      supplierId: linkedSupplierId,
      category: definition.category,
      environment,
      status: changed || !existing ? "pending" : existing.status,
      credentialsEnc,
      keyVersion,
      settings: stringifyJson(body.settings ?? parseJson<Record<string, unknown>>(existing?.settings, {})),
      isDefault: body.isDefault ?? existing?.isDefault ?? false,
      lastError: "",
    };

    const saved = existing
      ? await prisma.supplierConnection.update({ where: { id: existing.id }, data })
      : await prisma.supplierConnection.create({
          data: {
            ...data,
            organizationId,
            branchId,
            supplierKey: definition.key,
          },
        });

    await recordAudit({
      organizationId,
      action: "Connected",
      moduleId: "integrations",
      recordId: saved.id,
      label: `${definition.name} credentials saved (${environment})`,
      req,
    });

    return ok(res, connectionDto(saved, definition, merged));
  }),
);

// ─── POST /suppliers/:supplierKey/test ──────────────────────────────────────

router.post(
  "/:supplierKey/test",
  requireRole(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const definition = requireDefinition(req.params.supplierKey);
    const body = parseBody(testSchema, req.body);
    const environment: SupplierEnvironment = body.environment;
    const branchId = scopeBranch(req);

    const existing = await prisma.supplierConnection.findFirst({
      where: { organizationId, supplierKey: definition.key, environment, branchId },
    });

    const stored =
      existing && existing.credentialsEnc ? await decryptConnectionCredentials(existing) : {};
    const { merged } = mergeCredentials(definition, stored, body.credentials);
    assertRequired(definition, merged);
    assertAdapterSchema(definition.key, merged);

    const adapter = getAdapter(definition.key);
    if (!adapter) {
      return ok(res, {
        ok: false,
        code: "ADAPTER_NOT_IMPLEMENTED",
        message: `${definition.name} credentials are in place, but its live connector is not installed yet, so no request was sent.`,
        latencyMs: 0,
      });
    }

    const correlationId =
      (req as Request & { requestId?: string }).requestId ?? crypto.randomUUID();

    let result;
    try {
      result = await adapter.health(merged, {
        organizationId,
        supplierKey: definition.key,
        environment,
        credentials: merged,
        correlationId,
      });
    } catch (error) {
      const supplierError = toSupplierError(error);
      result = {
        ok: false,
        code: supplierError.code,
        message: supplierError.message,
        latencyMs: 0,
      };
    }

    if (existing) {
      await prisma.supplierConnection.update({
        where: { id: existing.id },
        data: {
          status: result.ok ? "connected" : "error",
          lastCheckedAt: new Date(),
          connectedAt: result.ok ? existing.connectedAt ?? new Date() : existing.connectedAt,
          lastError: result.ok ? "" : result.message,
        },
      });
    }

    return ok(res, result);
  }),
);

// ─── DELETE /suppliers/:supplierKey ──────────────────────────────────────────

router.delete(
  "/:supplierKey",
  requireRole(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const definition = requireDefinition(req.params.supplierKey);
    const environment =
      typeof req.query.environment === "string" ? req.query.environment : undefined;
    const branchId = scopeBranch(req);

    const result = await prisma.supplierConnection.updateMany({
      where: {
        organizationId,
        supplierKey: definition.key,
        branchId,
        ...(environment ? { environment } : {}),
      },
      data: {
        status: "not_connected",
        credentialsEnc: "",
        connectedAt: null,
        lastError: "",
      },
    });

    if (result.count > 0) {
      await recordAudit({
        organizationId,
        action: "Disconnected",
        moduleId: "integrations",
        label: `${definition.name} disconnected${environment ? ` (${environment})` : ""}`,
        req,
      });
    }

    return ok(res, {
      disconnected: true,
      supplierKey: definition.key,
      cleared: result.count,
    });
  }),
);

export default router;
