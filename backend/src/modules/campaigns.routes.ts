import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { sendCampaign, resolveAudience, type AudienceFilters } from "../services/campaigns";
import { sendEmail } from "../services/email";
import { parseJson } from "../lib/utils";

type StoredAudience = AudienceFilters;

/** Reads the audience JSON safely so one malformed row cannot 500 a list. */
function readAudience(raw: string | null | undefined): StoredAudience {
  const parsed = parseJson<StoredAudience>(raw ?? "{}", {});
  return parsed && typeof parsed === "object" ? parsed : {};
}

/** A WhatsApp campaign may only reference an approved template in this workspace. */
async function approvedWhatsAppTemplate(organizationId: string, templateName: string) {
  const name = templateName.trim();
  if (!name) {
    throw new BadRequestError("Choose an approved WhatsApp template before sending this campaign");
  }
  const templates = await prisma.messageTemplate.findMany({
    where: { organizationId, channel: "WhatsApp", name },
    select: { id: true, name: true, status: true, language: true },
  });
  const approved = templates.find((template) => template.status === "approved");
  if (approved) return approved;
  if (templates.length === 0) {
    throw new BadRequestError(`WhatsApp template "${name}" was not found in this workspace`);
  }
  throw new BadRequestError(
    `WhatsApp template "${name}" is ${templates[0]!.status || "draft"} — mark it approved only after Meta approves it`,
  );
}

function futureSchedule(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new BadRequestError("Scheduled date is invalid");
  if (date.getTime() <= Date.now()) {
    throw new BadRequestError("Choose a future date and time for the scheduled campaign");
  }
  return date;
}

/**
 * Campaigns — a message, an audience rule, and the delivery record.
 *
 * The audience is stored as a rule (which module, which statuses) rather than
 * a frozen list of ids, so the count you see while writing is the list that
 * gets sent.
 */
const router = Router();
router.use(requireAuth);

const mapCampaign = (row: {
  id: string;
  name: string;
  channel: string;
  subject: string;
  body: string;
  audienceModule: string;
  audience: string;
  status: string;
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  opens: number;
  clicks: number;
  lastSentAt: Date | null;
  scheduledFor?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}) => {
  const audience = readAudience(row.audience);
  return {
  id: row.id,
  name: row.name,
  channel: row.channel,
  subject: row.subject,
  body: row.body,
  audienceModule: row.audienceModule,
  statuses: audience.statuses ?? [],
  recordIds: audience.recordIds ?? [],
  fallbackSms: audience.fallbackSms ?? false,
  templateName: audience.templateName ?? "",
  status: row.status,
  total: row.total,
  sent: row.sent,
  failed: row.failed,
  skipped: row.skipped,
  opens: row.opens,
  clicks: row.clicks,
  lastSentAt: row.lastSentAt?.toISOString() ?? null,
  scheduledFor: row.scheduledFor?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  };
};

const campaignSchema = z.object({
  name: z.string().min(2).max(120),
  channel: z.enum(["email", "whatsapp", "sms"]).default("email"),
  subject: z.string().max(160).optional(),
  body: z.string().max(4000).default(""),
  audienceModule: z.string().min(1).max(40).default("leads"),
  statuses: z.array(z.string().max(60)).max(12).default([]),
  recordIds: z.array(z.string().min(1)).max(2000).default([]),
  /** ISO datetime string — when set, the campaign is queued until this time */
  scheduledFor: z.string().datetime().optional().nullable(),
  fallbackSms: z.boolean().optional().default(false),
  /** Approved Meta WhatsApp template name for business-initiated sends. */
  templateName: z.string().max(120).optional(),
});

/** Sends the current draft to the signed-in user's own email address. */
router.post(
  "/test-email",
  requirePermission("edit"),
  validate(z.object({ subject: z.string().min(1).max(160), body: z.string().min(1).max(4000) })),
  asyncHandler(async (req, res) => {
    const input = req.body as { subject: string; body: string };
    const result = await sendEmail({
      organizationId: req.auth!.organizationId,
      to: req.auth!.email,
      subject: `[TEST] ${input.subject}`,
      body: input.body,
      userId: req.auth!.userId,
      relatedModule: "campaigns",
      relatedReference: `test-${req.auth!.userId}`,
    });
    return ok(res, { ...result, to: req.auth!.email });
  }),
);

router.get(
  "/",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const rows = await prisma.campaign.findMany({
      where: { organizationId: req.auth!.organizationId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return ok(res, rows.map(mapCampaign));
  }),
);

/** Real WhatsApp volume for today plus provider receipt totals by campaign. */
router.get(
  "/whatsapp/analytics",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { settings: true },
    });
    const settings = parseJson<{ whatsappDailyCap?: number | string }>(organization?.settings ?? "{}", {});
    const rawCap = Number(settings.whatsappDailyCap);
    const dailyCap = Number.isFinite(rawCap) && rawCap > 0 ? Math.trunc(rawCap) : null;
    const [usedToday, campaigns, receipts] = await Promise.all([
      // Count messages that actually went out today, not every queued/failed row.
      prisma.emailOutbox.count({
        where: {
          organizationId,
          channel: "whatsapp",
          createdAt: { gte: start },
          status: { in: ["sent", "delivered", "read"] },
        },
      }),
      prisma.campaign.findMany({
        where: { organizationId, channel: "whatsapp" },
        select: { id: true, audienceModule: true, audience: true, lastSentAt: true },
      }),
      prisma.emailOutbox.groupBy({
        by: ["relatedReference", "status"],
        where: { organizationId, channel: "whatsapp", relatedModule: "campaigns" },
        _count: { _all: true },
      }),
    ]);
    const metrics: Record<string, { delivered: number; read: number; replied: number; failed: number }> = Object.fromEntries(campaigns.map((c) => [c.id, { delivered: 0, read: 0, replied: 0, failed: 0 }]));
    for (const item of receipts) {
      const target = metrics[item.relatedReference]; if (!target) continue;
      // A read message was also delivered, so count it in both totals.
      if (item.status === "delivered" || item.status === "read") target.delivered += item._count._all;
      if (item.status === "read") target.read += item._count._all;
      if (item.status === "failed") target.failed += item._count._all;
    }
    const phoneKey = (value: string) => value.replace(/[^0-9]/g, "").slice(-10);
    await Promise.all(campaigns.map(async (campaign) => {
      if (!campaign.lastSentAt) return;
      const audience = readAudience(campaign.audience);
      const resolved = await resolveAudience(organizationId, campaign.audienceModule, "whatsapp", audience);
      const phones = new Set(
        resolved.eligible
          .map((member) => phoneKey(member.phone))
          .filter((key) => key.length >= 7),
      );
      if (phones.size === 0) return;
      const conversations = await prisma.conversation.findMany({
        where: {
          organizationId,
          channel: "WhatsApp",
          lastMessageAt: { gte: campaign.lastSentAt },
          messages: { some: { direction: "in", createdAt: { gte: campaign.lastSentAt } } },
        },
        select: { contactPhone: true },
      });
      // Compare last 10 digits so +91 / spaces / dashes still match.
      const replies = conversations.filter((row) => phones.has(phoneKey(row.contactPhone))).length;
      metrics[campaign.id]!.replied = replies;
    }));
    return ok(res, {
      usedToday,
      limit: dailyCap,
      remaining: dailyCap === null ? null : Math.max(dailyCap - usedToday, 0),
      campaigns: metrics,
    });
  }),
);

/** Live audience preview for the campaign wizard before anything is saved. */
const audiencePreviewSchema = z.object({
  channel: z.enum(["email", "whatsapp", "sms"]).default("email"),
  audienceModule: z.string().min(1).max(40).default("leads"),
  statuses: z.array(z.string().max(60)).max(12).default([]),
  recordIds: z.array(z.string().min(1)).max(2000).default([]),
});

router.post(
  "/audience/preview",
  requirePermission("view"),
  validate(audiencePreviewSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof audiencePreviewSchema>;
    const preview = await resolveAudience(
      req.auth!.organizationId,
      body.audienceModule,
      body.channel,
      { statuses: body.statuses, recordIds: body.recordIds },
    );
    return ok(res, {
      eligible: preview.eligible.length,
      skippedNoAddress: preview.skippedNoAddress,
      skippedOptedOut: preview.skippedOptedOut,
      total: preview.total,
      sample: preview.eligible.slice(0, 8).map((member) => ({
        name: member.name,
        reference: member.reference,
        address: body.channel === "email" ? member.email : member.phone,
      })),
    });
  }),
);

router.post(
  "/",
  requirePermission("edit"),
  validate(campaignSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof campaignSchema>;
    const scheduledFor = futureSchedule(body.scheduledFor) ?? null;
    const templateName = body.templateName?.trim() ?? "";
    if (body.channel === "whatsapp") {
      await approvedWhatsAppTemplate(req.auth!.organizationId, templateName);
    }
    const campaign = await prisma.campaign.create({
      data: {
        organizationId: req.auth!.organizationId,
        name: body.name.trim(),
        channel: body.channel,
        subject: body.subject?.trim() ?? "",
        body: body.body,
        audienceModule: body.audienceModule,
        audience: JSON.stringify({ statuses: body.statuses, recordIds: body.recordIds, fallbackSms: body.fallbackSms, ...(templateName ? { templateName } : {}) }),
        createdById: req.auth!.userId,
        ...(scheduledFor ? { scheduledFor, status: "scheduled" } : {}),
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "campaigns",
      label: `Campaign drafted: ${campaign.name}`,
      meta: { campaignId: campaign.id },
      req,
    });
    return created(res, mapCampaign(campaign));
  }),
);

router.patch(
  "/:id",
  requirePermission("edit"),
  validate(campaignSchema.partial()),
  asyncHandler(async (req, res) => {
    const body = req.body as Partial<z.infer<typeof campaignSchema>>;
    const existing = await prisma.campaign.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Campaign");
    if (existing.status === "sending") {
      throw new BadRequestError("This campaign is sending — wait for it to finish");
    }

    const { statuses, recordIds, fallbackSms, templateName, scheduledFor: scheduledInput, ...rest } = body;
    const audience = readAudience(existing.audience);
    const effectiveTemplate = (templateName ?? audience.templateName ?? "").trim();
    const effectiveChannel = rest.channel ?? existing.channel;
    if (effectiveChannel === "whatsapp") {
      await approvedWhatsAppTemplate(req.auth!.organizationId, effectiveTemplate);
    }
    const scheduledFor = futureSchedule(scheduledInput);
    const campaign = await prisma.campaign.update({
      where: { id: existing.id },
      data: {
        ...rest,
        ...(statuses !== undefined || recordIds !== undefined || fallbackSms !== undefined || templateName !== undefined
          ? { audience: JSON.stringify({
              statuses: statuses ?? audience.statuses ?? [],
              recordIds: recordIds ?? audience.recordIds ?? [],
              fallbackSms: fallbackSms ?? audience.fallbackSms ?? false,
              ...(effectiveTemplate ? { templateName: effectiveTemplate } : {}),
            }) }
          : {}),
        ...(rest.name ? { name: rest.name.trim() } : {}),
        // Editing the schedule must also move the campaign into/out of the
        // scheduler's "scheduled" queue, otherwise it silently never fires.
        ...(scheduledFor !== undefined
          ? {
              scheduledFor,
              status: scheduledFor
                ? "scheduled"
                : existing.status === "scheduled"
                  ? "draft"
                  : existing.status,
            }
          : {}),
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "campaigns",
      label: `Campaign updated: ${campaign.name}`,
      meta: { campaignId: campaign.id },
      req,
    });
    return ok(res, mapCampaign(campaign));
  }),
);

router.delete(
  "/:id",
  requirePermission("delete"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.campaign.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Campaign");
    await prisma.campaign.delete({ where: { id: existing.id } });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Deleted",
      moduleId: "campaigns",
      label: `Campaign deleted: ${existing.name}`,
      meta: { campaignId: existing.id },
      req,
    });
    return ok(res, { deleted: true });
  }),
);

/** Who would receive this campaign, right now, and who is left out. */
router.get(
  "/:id/audience",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!campaign) throw new NotFoundError("Campaign");

    const filters = readAudience(campaign.audience);
    const preview = await resolveAudience(
      req.auth!.organizationId,
      campaign.audienceModule,
      campaign.channel,
      filters,
    );

    return ok(res, {
      eligible: preview.eligible.length,
      skippedNoAddress: preview.skippedNoAddress,
      skippedOptedOut: preview.skippedOptedOut,
      total: preview.total,
      sample: preview.eligible.slice(0, 8).map((member) => ({
        name: member.name,
        reference: member.reference,
        address: campaign.channel === "email" ? member.email : member.phone,
      })),
    });
  }),
);

/**
 * Kicks off a send. The work happens in the background so a 300-person list
 * does not hold an HTTP request open; the client polls the campaign row for
 * progress, which is also what survives a page reload mid-send.
 */
router.post(
  "/:id/send",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!campaign) throw new NotFoundError("Campaign");
    const filters = readAudience(campaign.audience);
    if (campaign.channel === "whatsapp") {
      await approvedWhatsAppTemplate(req.auth!.organizationId, filters.templateName ?? "");
    }
    if (!campaign.body.trim() && !(campaign.channel === "whatsapp" && filters.templateName)) {
      throw new BadRequestError("Write the message before sending it");
    }

    const preview = await resolveAudience(
      req.auth!.organizationId,
      campaign.audienceModule,
      campaign.channel,
      filters,
    );
    if (preview.eligible.length === 0) {
      throw new BadRequestError(
        preview.skippedNoAddress + preview.skippedOptedOut > 0
          ? "Nobody in this audience has an address left after opt-outs — check the audience"
          : "This audience is empty — add contacts or widen the filter",
      );
    }

    /*
     * Claim the campaign before doing any work. Two people pressing "Send" at
     * the same moment — or one person double-clicking — would otherwise both
     * read "draft", both start the background send, and mail the same list
     * twice. This single UPDATE is atomic in Postgres: the second caller sees
     * zero rows and is told to wait.
     */
    const claimed = await prisma.campaign.updateMany({
      where: {
        id: campaign.id,
        organizationId: req.auth!.organizationId,
        status: { notIn: ["sending", "sent"] },
      },
      data: { status: "sending", total: preview.eligible.length, sent: 0, failed: 0 },
    });
    if (claimed.count === 0) {
      throw new BadRequestError(
        campaign.status === "sent"
          ? "This campaign has already been sent — create a follow-up campaign instead"
          : "This campaign is already sending",
      );
    }

    void sendCampaign({
      organizationId: req.auth!.organizationId,
      campaignId: campaign.id,
      userId: req.auth!.userId,
    }).catch(async (error: unknown) => {
      await prisma.campaign.update({
        where: { id: campaign.id },
        data: { status: "failed" },
      });
      void error;
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "campaigns",
      label: `Campaign sent: ${campaign.name} (${preview.eligible.length} recipients)`,
      meta: { campaignId: campaign.id, channel: campaign.channel },
      req,
    });

    return ok(res, { status: "sending", queued: preview.eligible.length });
  }),
);

/** Everything this campaign produced, straight from the outbox. */
router.get(
  "/:id/deliveries",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!campaign) throw new NotFoundError("Campaign");

    // Email and WhatsApp write to the outbox; SMS writes to MessageLog. Read
    // both so a campaign on any channel shows one honest delivery log.
    const [outboxRows, smsRows] = await Promise.all([
      prisma.emailOutbox.findMany({
        where: {
          organizationId: req.auth!.organizationId,
          relatedModule: "campaigns",
          relatedReference: campaign.id,
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.messageLog.findMany({
        where: {
          organizationId: req.auth!.organizationId,
          channel: "SMS",
          relatedReference: campaign.id,
          OR: [{ relatedModule: "campaigns" }, { relatedModule: { startsWith: "wa-fallback:" } }],
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    ]);

    const deliveries = [
      ...outboxRows.map((row) => ({
        id: row.id,
        to: row.to,
        channel: row.channel,
        status: row.status,
        error: row.error,
        createdAt: row.createdAt.toISOString(),
        sentAt: row.sentAt?.toISOString() ?? null,
      })),
      ...smsRows.map((row) => ({
        id: row.id,
        to: row.toAddress,
        channel: "sms",
        status: row.status,
        error: row.errorMessage,
        createdAt: row.createdAt.toISOString(),
        sentAt: null,
      })),
    ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return ok(res, deliveries);
  }),
);

export default router;
