import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { parseJson, randomToken, stringifyJson } from "../lib/utils";
import { publicOrganizationSettings } from "../lib/redact";
import { recordAudit } from "../services/audit";
import { readDigestSettings, sendDigestTo, writeDigestSettings } from "../services/digest";
import { readSodRules } from "../services/sod";
import { readPurgeSettings } from "../services/trash-purge";
import { MODULES, moduleGroups } from "../domain/modules";
import {
  moduleCatalogueWithStatuses,
  saveStatusConfiguration,
  type StatusRenames,
} from "../services/module-statuses";
import { assertWithinPlanLimit } from "../services/plan-limits";

const router = Router();
router.use(requireAuth);
// Any signed-in member may read their own organisation profile and branch list;
// those are needed to render the shell (name, currency, timezone, branches).
// Everything else under this router is an administration action.
router.use((req, res, next) => {
  // Reading the workspace-level status vocabulary is not sensitive: every
  // leads screen needs it to draw its pipeline, not just administrators.
  if (
    req.method === "GET" &&
    (req.path === "/current" ||
      req.path === "/current/branches" ||
      req.path === "/current/module-statuses")
  ) {
    return next();
  }
  return requireModulePermission("settings", "view")(req, res, next);
});

const orgUpdateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  legalName: z.string().max(160).optional(),
  gstin: z.string().max(30).optional(),
  supportEmail: z.string().email().optional(),
  phone: z.string().max(30).optional(),
  address: z.string().max(400).optional(),
  currency: z.string().max(6).optional(),
  financialYear: z.string().max(40).optional(),
  timezone: z.string().max(60).optional(),
  /** Company branding shown on quotes, vouchers and the portal. */
  logoUrl: z.string().max(500).optional(),
  brandColor: z.string().max(20).optional(),
  settings: z.record(z.unknown()).optional(),
});

const branchSchema = z.object({
  name: z.string().min(2).max(80),
  code: z.string().max(12).optional(),
  address: z.string().max(300).optional(),
  active: z.boolean().optional(),
});

/** Current organisation profile (settings → organisation tab). */
router.get(
  "/current",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
    });
    return ok(res, {
      ...organization,
      // Credentials never travel on the profile endpoint. Use /channels for
      // masked status and the company_admin-only write endpoints to change them.
      settings: publicOrganizationSettings(parseJson<Record<string, unknown>>(organization.settings, {})),
    });
  }),
);

/** Update organisation / tax / currency / security settings. */
router.patch(
  "/current",
  requireRole("company_admin"),
  validate(orgUpdateSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof orgUpdateSchema>;

    /*
     * Settings are merged, not replaced: saving the tax rate must not wipe the
     * digest schedule or the channel credentials that live beside it. The
     * `channels` key is stripped because those secrets have their own
     * endpoints (and their own audit trail).
     */
    let mergedSettings: string | undefined;
    if (body.settings) {
      const current = await prisma.organization.findUniqueOrThrow({
        where: { id: req.auth!.organizationId },
        select: { settings: true },
      });
      const existing = parseJson<Record<string, unknown>>(current.settings, {});
      const { channels: _ignoredChannels, bankAccounts: _ignoredBankAccounts, ...safePatch } = body.settings as Record<string, unknown>;
      mergedSettings = stringifyJson({ ...existing, ...safePatch });
    }

    const organization = await prisma.organization.update({
      where: { id: req.auth!.organizationId },
      data: {
        ...body,
        settings: mergedSettings,
      },
    });

    await recordAudit({
      organizationId: organization.id,
      action: "Updated",
      moduleId: "settings",
      label: "Organisation settings updated",
      meta: { fields: Object.keys(body) },
      req,
    });

    return ok(res, {
      ...organization,
      settings: publicOrganizationSettings(parseJson<Record<string, unknown>>(organization.settings, {})),
    });
  }),
);

/** Module catalogue + navigation groups used by the workspace shell. */
router.get(
  "/current/modules",
  asyncHandler(async (_req, res) => {
    return ok(res, { modules: MODULES, groups: moduleGroups() });
  }),
);

const bankAccountSchema = z.object({
  name: z.string().min(2).max(100),
  accountNumber: z.string().min(6).max(34).regex(/^[A-Za-z0-9 -]+$/),
  ifsc: z.string().max(20).regex(/^[A-Za-z0-9]*$/),
  branch: z.string().max(120).optional(),
});

/** Bank details are admin-only and account numbers are masked on reads. */
router.get("/current/bank-accounts", requireRole("company_admin"), asyncHandler(async (req, res) => {
  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: req.auth!.organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(organization.settings, {});
  const accounts = Array.isArray(settings["bankAccounts"]) ? settings["bankAccounts"] as Array<Record<string, unknown>> : [];
  return ok(res, accounts.map((account) => {
    const number = String(account["accountNumber"] ?? "");
    return { id: String(account["id"] ?? ""), name: String(account["name"] ?? ""), accountNumber: number ? `•••• ${number.slice(-4)}` : "", ifsc: String(account["ifsc"] ?? ""), branch: String(account["branch"] ?? "") };
  }));
}));

router.post("/current/bank-accounts", requireRole("company_admin"), validate(bankAccountSchema), asyncHandler(async (req, res) => {
  const organizationId = req.auth!.organizationId;
  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(organization.settings, {});
  const accounts = Array.isArray(settings["bankAccounts"]) ? settings["bankAccounts"] as Array<Record<string, unknown>> : [];
  const body = req.body as z.infer<typeof bankAccountSchema>;
  const createdAccount = { id: randomToken(12), ...body, accountNumber: body.accountNumber.replace(/[ -]/g, "") };
  await prisma.organization.update({ where: { id: organizationId }, data: { settings: stringifyJson({ ...settings, bankAccounts: [...accounts, createdAccount] }) } });
  await recordAudit({ organizationId, action: "Created", moduleId: "settings", label: `Bank account added (${body.name})`, req });
  return created(res, { id: createdAccount.id, name: createdAccount.name, accountNumber: `•••• ${createdAccount.accountNumber.slice(-4)}`, ifsc: createdAccount.ifsc, branch: createdAccount.branch ?? "" });
}));

router.delete("/current/bank-accounts/:id", requireRole("company_admin"), asyncHandler(async (req, res) => {
  const organizationId = req.auth!.organizationId;
  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(organization.settings, {});
  const accounts = Array.isArray(settings["bankAccounts"]) ? settings["bankAccounts"] as Array<Record<string, unknown>> : [];
  const next = accounts.filter((account) => String(account["id"] ?? "") !== req.params.id);
  if (next.length === accounts.length) throw new NotFoundError("Bank account");
  await prisma.organization.update({ where: { id: organizationId }, data: { settings: stringifyJson({ ...settings, bankAccounts: next }) } });
  await recordAudit({ organizationId, action: "Deleted", moduleId: "settings", label: "Bank account removed", req });
  return ok(res, { deleted: true });
}));

/** Branch directory. */
router.get(
  "/current/branches",
  asyncHandler(async (req, res) => {
    const branches = await prisma.branch.findMany({
      where: { organizationId: req.auth!.organizationId },
      orderBy: { name: "asc" },
      include: { _count: { select: { memberships: true } } },
    });
    const data = branches.map((b) => ({ ...b, members: b._count.memberships }));
    return ok(res, data);
  }),
);

router.post(
  "/current/branches",
  requireRole("company_admin"),
  validate(branchSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    // Branch caps are sold on the plan, so they have to be checked where a
    // branch is actually created — not only displayed on the billing screen.
    const activeBranches = await prisma.branch.count({
      where: { organizationId, active: true },
    });
    await assertWithinPlanLimit(organizationId, "branches", activeBranches);

    const branch = await prisma.branch.create({
      data: {
        organizationId,
        ...(req.body as z.infer<typeof branchSchema>),
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "settings",
      label: `Branch "${branch.name}" created`,
      req,
    });
    return created(res, branch);
  }),
);

router.patch(
  "/current/branches/:id",
  requireRole("company_admin"),
  validate(branchSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.branch.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Branch");

    const branch = await prisma.branch.update({
      where: { id: existing.id },
      data: req.body,
    });
    return ok(res, branch);
  }),
);

router.delete(
  "/current/branches/:id",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.branch.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Branch");

    // Soft-deactivate to preserve historical record ownership.
    await prisma.branch.update({ where: { id: existing.id }, data: { active: false } });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Deleted",
      moduleId: "settings",
      label: `Branch "${existing.name}" deactivated`,
      req,
    });
    return ok(res, { deactivated: true });
  }),
);

/* ------------------------------------------------------------------ *
 * The daily email digest
 * ------------------------------------------------------------------ */

const digestSchema = z.object({
  enabled: z.boolean().optional(),
  hour: z.coerce.number().int().min(0).max(23).optional(),
  scope: z.enum(["mine", "team"]).optional(),
  recipients: z.array(z.string().email()).max(20).optional(),
});

/** The digest settings, plus when it last went out. */
router.get(
  "/current/digest",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { name: true, settings: true, timezone: true },
    });
    return ok(res, {
      settings: readDigestSettings(organization.settings),
      timezone: organization.timezone,
    });
  }),
);

router.patch(
  "/current/digest",
  requireRole("company_admin"),
  validate(digestSchema),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const settings = await writeDigestSettings(
      req.auth!.organizationId,
      organization.settings,
      req.body as z.infer<typeof digestSchema>,
    );
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "settings",
      label: settings.enabled
        ? `Daily email digest on at ${String(settings.hour).padStart(2, "0")}:00`
        : "Daily email digest off",
      req,
    });
    return ok(res, { settings });
  }),
);

/**
 * Sends today's digest to the caller immediately.
 *
 * Waiting until 8am to find out whether email works is not a test. This uses
 * the real delivery path and reports what actually happened — "sent" or
 * "queued" because no SMTP account is connected yet.
 */
router.post(
  "/current/digest/send",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { id: true, name: true, settings: true },
    });
    const settings = readDigestSettings(organization.settings);

    const result = await sendDigestTo({
      organizationId: organization.id,
      organizationName: organization.name,
      recipient: {
        name: req.auth!.name,
        email: req.auth!.email,
        roleKey: req.auth!.roleKey,
        branchId: req.auth!.branchId,
      },
      scope: settings.scope,
    });

    return ok(res, { ...result, to: req.auth!.email });
  }),
);

/**
 * Segregation of duties rules — which actions on which modules require a
 * different person than the one who created the record.
 *
 * GET returns the current rules; PATCH lets a company admin set them.
 * Stored in the organization's settings JSON under `sodRules`.
 */
const sodRuleSchema = z.object({
  moduleId: z.string().min(1),
  actions: z.array(z.enum(["approve", "delete", "export"])).min(1),
  overrideRoles: z.array(z.string()).optional(),
});

router.get(
  "/current/sod-rules",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const rules = readSodRules(organization?.settings ?? null);
    return ok(res, { rules });
  }),
);

router.patch(
  "/current/sod-rules",
  requireRole("company_admin"),
  validate(z.object({ rules: z.array(sodRuleSchema) })),
  asyncHandler(async (req, res) => {
    const body = req.body as { rules: { moduleId: string; actions: string[]; overrideRoles?: string[] }[] };
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const settings = parseJson<Record<string, unknown>>(organization.settings, {});
    settings.sodRules = body.rules;
    await prisma.organization.update({
      where: { id: req.auth!.organizationId },
      data: { settings: stringifyJson(settings) },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `Segregation of duties rules updated (${body.rules.length} rules)`,
      req,
    });
    return ok(res, { rules: body.rules });
  }),
);

/**
 * Recycle-bin auto-purge settings — how many days a soft-deleted record stays
 * in the bin before being permanently removed. 0 means never.
 */
const purgeSettingsSchema = z.object({
  purgeAfterDays: z.coerce.number().int().min(0).max(36500),
});

router.get(
  "/current/purge-settings",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const settings = readPurgeSettings(organization?.settings ?? null);
    return ok(res, settings);
  }),
);

router.patch(
  "/current/purge-settings",
  requireRole("company_admin"),
  validate(purgeSettingsSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { purgeAfterDays: number };
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const settings = parseJson<Record<string, unknown>>(organization.settings, {});
    settings.purgeAfterDays = body.purgeAfterDays;
    await prisma.organization.update({
      where: { id: req.auth!.organizationId },
      data: { settings: stringifyJson(settings) },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `Recycle-bin auto-purge set to ${body.purgeAfterDays} days`,
      req,
    });
    return ok(res, { purgeAfterDays: body.purgeAfterDays });
  }),
);

/* ------------------------------------------------------------------ *
 * Status configuration (Settings → Lead / module status configuration)
 * ------------------------------------------------------------------ */

/** Every module with its effective statuses — defaults plus overrides. */
router.get(
  "/current/module-statuses",
  asyncHandler(async (req, res) => {
    return ok(res, { modules: await moduleCatalogueWithStatuses(req.auth!.organizationId) });
  }),
);

/**
 * Replaces the status list of the modules named in the body.
 *
 * Sending an empty array for a module restores its shipped defaults, which is
 * how "reset" works on the settings screen.
 */
router.put(
  "/current/module-statuses",
  requireRole("company_admin"),
  validate(
    z.object({
      statuses: z.record(z.array(z.string().min(1).max(60)).max(40)),
      /** Old name -> new name, per module, so records move with a rename. */
      renames: z.record(z.record(z.string().min(1).max(60))).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const { statuses, renames: renameBody = {} } = req.body as {
      statuses: Record<string, string[]>;
      renames?: Record<string, Record<string, string>>;
    };
    const known = new Set(MODULES.map((module) => module.id));
    const clean: Record<string, string[]> = {};
    for (const [moduleId, values] of Object.entries(statuses)) {
      if (!known.has(moduleId as never)) {
        throw new NotFoundError(`Module ${moduleId}`);
      }
      const unique = [...new Set(values.map((value) => value.trim()).filter(Boolean))];
      if (unique.length === 0) continue;
      clean[moduleId] = unique;
    }
    if (Object.keys(clean).length === 0) {
      throw new BadRequestError("Provide at least one status list to save.");
    }

    const renames: StatusRenames = {};
    for (const [moduleId, mapping] of Object.entries(renameBody)) {
      if (!known.has(moduleId as never)) {
        throw new NotFoundError(`Module ${moduleId}`);
      }
      const target = clean[moduleId];
      if (!target) continue;
      const out: Record<string, string> = {};
      for (const [fromRaw, toRaw] of Object.entries(mapping)) {
        const from = fromRaw.trim();
        const to = toRaw.trim();
        if (!from || !to || from === to) continue;
        if (!target.includes(to)) {
          throw new BadRequestError(
            `Cannot rename “${from}” to “${to}”: the new name is not in the saved status list.`,
          );
        }
        out[from] = to;
      }
      if (Object.keys(out).length > 0) renames[moduleId] = out;
    }

    const merged = await saveStatusConfiguration(req.auth!.organizationId, clean, renames);
    const renamed = Object.values(renames).reduce(
      (sum, mapping) => sum + Object.keys(mapping).length,
      0,
    );
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `Status configuration updated for ${Object.keys(clean).join(", ")}${renamed > 0 ? ` (${renamed} renamed)` : ""}`,
      req,
    });
    return ok(res, { statuses: merged });
  }),
);

/* ------------------------------------------------------------------ *
 * Attendance configuration (Settings → Attendance)
 * ------------------------------------------------------------------ */

const attendanceSettingsSchema = z.object({
  workingDays: z.array(z.string().max(4)).max(7).optional(),
  shiftStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  shiftEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  graceMinutes: z.coerce.number().int().min(0).max(120).optional(),
  halfDayAfterMinutes: z.coerce.number().int().min(0).max(720).optional(),
  leaveAllowance: z.record(z.coerce.number().min(0).max(365)).optional(),
  autoAbsentAfterMinutes: z.coerce.number().int().min(0).max(1440).optional(),
});

const DEFAULT_ATTENDANCE_SETTINGS = {
  workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  shiftStart: "09:30",
  shiftEnd: "18:30",
  graceMinutes: 15,
  halfDayAfterMinutes: 240,
  autoAbsentAfterMinutes: 0,
  leaveAllowance: { Casual: 12, Sick: 8, Earned: 15, Unpaid: 0 },
};

router.get(
  "/current/attendance-settings",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const settings = parseJson<Record<string, unknown>>(organization.settings, {});
    const stored = (settings.attendance ?? {}) as Record<string, unknown>;
    return ok(res, { ...DEFAULT_ATTENDANCE_SETTINGS, ...stored });
  }),
);

router.patch(
  "/current/attendance-settings",
  requireRole("company_admin"),
  validate(attendanceSettingsSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof attendanceSettingsSchema>;
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
      select: { settings: true },
    });
    const settings = parseJson<Record<string, unknown>>(organization.settings, {});
    const stored = (settings.attendance ?? {}) as Record<string, unknown>;
    const attendance = { ...DEFAULT_ATTENDANCE_SETTINGS, ...stored, ...body };

    await prisma.organization.update({
      where: { id: req.auth!.organizationId },
      data: { settings: stringifyJson({ ...settings, attendance }) },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "settings",
      label: "Attendance configuration updated",
      req,
    });
    return ok(res, attendance);
  }),
);

export default router;
