import { asyncHandler, ok } from "../lib/http";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { requirePermission, requireRole } from "../middlewares/rbac";
import { sendEmail } from "../services/email";
import { recordAudit } from "../services/audit";
import { createDatasetRouter } from "./dataset.routes";
import { z } from "zod";
import { validate } from "../middlewares/validate";

const mailboxRouter = createDatasetRouter({
  settingsKey: "crmMailbox",
  setup: (router) => {
    /**
     * Sends a real email through the organisation's SMTP account (or queues it
     * in the outbox when SMTP is not configured), then lets the client add the
     * message to its Sent collection.
     */
    router.post(
      "/send",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const to = typeof body.to === "string" ? body.to.trim() : "";
        const subject = typeof body.subject === "string" ? body.subject.trim() : "";
        const text = typeof body.body === "string" ? body.body : "";
        const template = typeof body.template === "string" ? body.template : undefined;
        if (!to || !subject) throw new BadRequestError("To and subject are required");
        const result = await sendEmail({
          organizationId: req.auth!.organizationId,
          to,
          subject,
          body: text,
          userId: req.auth!.userId,
          relatedModule: "inbox",
          template,
        });
        return ok(res, { ...result, to, subject });
      }),
    );

    /** Sends a test message to the signed-in user so SMTP can be verified. */
    router.post(
      "/test",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const to = req.auth!.email;
        if (!to) throw new BadRequestError("Your account has no email address");
        const result = await sendEmail({
          organizationId: req.auth!.organizationId,
          to,
          subject: "Traveldesk SMTP test",
          body: "Your mailbox SMTP configuration is working. This is a test message from Traveldesk.",
          userId: req.auth!.userId,
          relatedModule: "inbox",
        });
        return ok(res, result);
      }),
    );

    /* ------------------------------------------------------------------ */
    /*  Outbox management                                                 */
    /* ------------------------------------------------------------------ */

    type OutboxFilters = {
      status?: string;
      page?: number;
      pageSize?: number;
      search?: string;
    };

    /** List outbox emails with pagination and optional status/search filter. */
    router.get(
      "/outbox",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organizationId = req.auth!.organizationId;
        const query = req.query as unknown as OutboxFilters;
        const status = query.status;
        const search = query.search;
        const rawPage = Number(query.page ?? 1);
        const page = Number.isFinite(rawPage) ? Math.max(Math.trunc(rawPage), 1) : 1;
        const rawSize = Number(query.pageSize ?? 50);
        const pageSize = Number.isFinite(rawSize) ? Math.min(Math.max(Math.trunc(rawSize), 1), 200) : 50;

        const where: Record<string, unknown> = {
          organizationId,
          channel: "email",
        };
        if (status) where.status = status;
        if (search) {
          where.OR = [
            { to: { contains: search, mode: "insensitive" as const } },
            { subject: { contains: search, mode: "insensitive" as const } },
            { body: { contains: search, mode: "insensitive" as const } },
          ];
        }

        const [items, total] = await Promise.all([
          prisma.emailOutbox.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            select: {
              id: true,
              to: true,
              subject: true,
              body: true,
              template: true,
              status: true,
              error: true,
              providerRef: true,
              userId: true,
              relatedModule: true,
              relatedReference: true,
              createdAt: true,
              sentAt: true,
            },
          }),
          prisma.emailOutbox.count({ where }),
        ]);

        return ok(res, {
          items,
          total,
          page,
          pageSize,
          pages: Math.ceil(total / pageSize),
        });
      }),
    );

    /** Retry a failed or queued outbox email. */
    router.post(
      "/outbox/:id/retry",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organizationId = req.auth!.organizationId;
        const { id } = req.params;

        const existing = await prisma.emailOutbox.findFirst({
          where: { id, organizationId, channel: "email" },
        });
        if (!existing) throw new NotFoundError("Outbox email");

        if (existing.status === "sent") {
          throw new BadRequestError("This email was already sent");
        }
        // Reuse the same row so the retry result is reflected where the user
        // clicked, rather than leaving the failed row behind and adding a copy.
        const result = await sendEmail({
          organizationId,
          to: existing.to,
          subject: existing.subject,
          body: existing.body,
          userId: existing.userId ?? req.auth!.userId,
          relatedModule: existing.relatedModule ?? undefined,
          relatedReference: existing.relatedReference || undefined,
          template: existing.template ?? undefined,
          outboxId: existing.id,
        });

        return ok(res, { ...result, id: existing.id });
      }),
    );

    /** Delete an outbox email (only queued or failed can be removed). */
    router.delete(
      "/outbox/:id",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organizationId = req.auth!.organizationId;
        const { id } = req.params;

        const existing = await prisma.emailOutbox.findFirst({
          where: { id, organizationId, channel: "email" },
        });
        if (!existing) throw new NotFoundError("Outbox email");
        if (existing.status === "sent") {
          throw new BadRequestError("Cannot delete a sent email");
        }

        await prisma.emailOutbox.delete({ where: { id } });
        return ok(res, { deleted: true });
      }),
    );

    /** Outbox summary counts by status. */
    router.get(
      "/outbox/stats",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organizationId = req.auth!.organizationId;

        const [queued, sent, failed] = await Promise.all([
          prisma.emailOutbox.count({
            where: { organizationId, channel: "email", status: "queued" },
          }),
          prisma.emailOutbox.count({
            where: { organizationId, channel: "email", status: "sent" },
          }),
          prisma.emailOutbox.count({
            where: { organizationId, channel: "email", status: "failed" },
          }),
        ]);

        return ok(res, { queued, sent, failed, total: queued + sent + failed });
      }),
    );

    /* ------------------------------------------------------------------ */
    /*  Email templates                                                   */
    /* ------------------------------------------------------------------ */

    const templateSchema = z.object({
      name: z.string().min(2).max(100),
      subject: z.string().min(1).max(200),
      body: z.string().min(1),
      category: z
        .enum(["quotation", "invoice", "itinerary", "followup", "general"])
        .default("general"),
    });

    type Template = {
      name: string;
      subject: string;
      body: string;
      category: string;
    };

    function readTemplates(settings: string | null | undefined): Template[] {
      try {
        const parsed = JSON.parse(settings ?? "{}");
        const raw = parsed.emailTemplates ?? [];
        if (!Array.isArray(raw)) return [];
        return raw.filter(
          (t: unknown): t is Template =>
            typeof t === "object" &&
            t !== null &&
            typeof (t as Record<string, unknown>).name === "string" &&
            typeof (t as Record<string, unknown>).subject === "string" &&
            typeof (t as Record<string, unknown>).body === "string",
        );
      } catch {
        return [];
      }
    }

    /** List saved email templates for the organisation. */
    router.get(
      "/templates",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organization = await prisma.organization.findUnique({
          where: { id: req.auth!.organizationId },
          select: { settings: true },
        });
        const templates = readTemplates(organization?.settings ?? null);
        return ok(res, { templates });
      }),
    );

    /** Save (upsert) an email template. */
    router.post(
      "/templates",
      requireRole("company_admin"),
      validate(templateSchema),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organizationId = req.auth!.organizationId;
        const { name, subject, body, category } = req.body as Template;

        const organization = await prisma.organization.findUniqueOrThrow({
          where: { id: organizationId },
          select: { settings: true },
        });

        const settings = (() => {
          try {
            const parsed = JSON.parse(organization.settings ?? "{}");
            return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
          } catch {
            return {};
          }
        })();
        const templates = readTemplates(organization.settings ?? null);

        const existingIndex = templates.findIndex((t) => t.name === name);
        const next: Template = { name, subject, body, category };

        const updated =
          existingIndex >= 0
            ? templates.map((t, i) => (i === existingIndex ? next : t))
            : [...templates, next];

        await prisma.organization.update({
          where: { id: organizationId },
          data: { settings: JSON.stringify({ ...settings, emailTemplates: updated }) },
        });

        await recordAudit({
          organizationId,
          action: existingIndex >= 0 ? "Updated" : "Created",
          moduleId: "settings",
          label: `Email template "${name}"`,
          req,
        });

        return ok(res, { template: next });
      }),
    );

    /** Delete an email template. */
    router.delete(
      "/templates/:name",
      requireRole("company_admin"),
      asyncHandler(async (req, res) => {
        const { prisma } = await import("../lib/prisma");
        const organizationId = req.auth!.organizationId;
        const { name } = req.params;

        const organization = await prisma.organization.findUniqueOrThrow({
          where: { id: organizationId },
          select: { settings: true },
        });

        const settings = (() => {
          try {
            const parsed = JSON.parse(organization.settings ?? "{}");
            return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
          } catch {
            return {};
          }
        })();
        const templates = readTemplates(organization.settings ?? null);
        const filtered = templates.filter((t) => t.name !== name);

        if (filtered.length === templates.length) {
          throw new NotFoundError("Template");
        }

        await prisma.organization.update({
          where: { id: organizationId },
          data: { settings: JSON.stringify({ ...settings, emailTemplates: filtered }) },
        });

        await recordAudit({
          organizationId,
          action: "Deleted",
          moduleId: "settings",
          label: `Email template "${name}"`,
          req,
        });

        return ok(res, { deleted: true });
      }),
    );
  },
});

export default mailboxRouter;
