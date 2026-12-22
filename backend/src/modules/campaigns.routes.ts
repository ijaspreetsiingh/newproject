import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { sendCampaign, resolveAudience } from "../services/campaigns";
import { sendEmail } from "../services/email";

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
}) => ({
  id: row.id,
  name: row.name,
  channel: row.channel,
  subject: row.subject,
  body: row.body,
  audienceModule: row.audienceModule,
  statuses: (JSON.parse(row.audience || "{}") as { statuses?: string[] }).statuses ?? [],
  recordIds: (JSON.parse(row.audience || "{}") as { recordIds?: string[] }).recordIds ?? [],
  fallbackSms: (JSON.parse(row.audience || "{}") as { fallbackSms?: boolean }).fallbackSms ?? false,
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
});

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
    const [usedToday, campaigns, receipts] = await Promise.all([
      prisma.emailOutbox.count({ where: { organizationId, channel: "whatsapp", createdAt: { gte: start } } }),
      prisma.campaign.findMany({ where: { organizationId, channel: "whatsapp" }, select: { id: true, audienceModule: true, audience: true, lastSentAt: true } }),
      prisma.emailOutbox.groupBy({ by: ["relatedReference", "status"], where: { organizationId, channel: "whatsapp", relatedModule: "campaigns" }, _count: { _all: true } }),
    ]);
    const metrics: Record<string, { delivered: number; read: number; replied: number; failed: number }> = Object.fromEntries(campaigns.map((c) => [c.id, { delivered: 0, read: 0, replied: 0, failed: 0 }]));
    for (const item of receipts) {
      const target = metrics[item.relatedReference]; if (!target) continue;
      if (item.status === "delivered") target.delivered += item._count._all;
      if (item.status === "read") target.read += item._count._all;
      if (item.status === "failed") target.failed += item._count._all;
    }
    await Promise.all(campaigns.map(async (campaign) => {
      if (!campaign.lastSentAt) return;
      const audience = JSON.parse(campaign.audience || "{}") as { statuses?: string[]; recordIds?: string[] };
      const resolved = await resolveAudience(organizationId, campaign.audienceModule, "whatsapp", audience);
      const phones = resolved.eligible.map((member) => member.phone).filter(Boolean);
      if (!phones.length) return;
      const replies = await prisma.conversation.count({
        where: { organizationId, channel: "WhatsApp", contactPhone: { in: phones }, messages: { some: { direction: "in", createdAt: { gte: campaign.lastSentAt } } } },
      });
      metrics[campaign.id]!.replied = replies;
    }));
    return ok(res, { usedToday, limit: null, remaining: null, campaigns: metrics });
  }),
);

router.post(
  "/",
  requirePermission("edit"),
  validate(campaignSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof campaignSchema>;
    const campaign = await prisma.campaign.create({
      data: {
        organizationId: req.auth!.organizationId,
        name: body.name.trim(),
        channel: body.channel,
        subject: body.subject?.trim() ?? "",
        body: body.body,
        audienceModule: body.audienceModule,
        audience: JSON.stringify({ statuses: body.statuses, recordIds: body.recordIds, fallbackSms: body.fallbackSms, ...(body.templateName ? { templateName: body.templateName } : {}) }),
        createdById: req.auth!.userId,
        ...(body.scheduledFor ? { scheduledFor: new Date(body.scheduledFor), status: "scheduled" } : {}),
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

    const { statuses, recordIds, fallbackSms, templateName, ...rest } = body;
    const audience = JSON.parse(existing.audience || "{}") as { statuses?: string[]; recordIds?: string[]; fallbackSms?: boolean; templateName?: string };
    const campaign = await prisma.campaign.update({
      where: { id: existing.id },
      data: {
        ...rest,
        ...(statuses !== undefined || recordIds !== undefined || fallbackSms !== undefined || templateName !== undefined
          ? { audience: JSON.stringify({
              statuses: statuses ?? audience.statuses ?? [],
              recordIds: recordIds ?? audience.recordIds ?? [],
              fallbackSms: fallbackSms ?? audience.fallbackSms ?? false,
              ...(templateName ?? audience.templateName ? { templateName: templateName ?? audience.templateName } : {}),
            }) }
          : {}),
        ...(rest.name ? { name: rest.name.trim() } : {}),
        ...(body.scheduledFor !== undefined
          ? { scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null }
          : {}),
      },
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

    const filters = JSON.parse(campaign.audience || "{}") as { statuses?: string[]; recordIds?: string[] };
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
    if (!campaign.body.trim()) throw new BadRequestError("Write the message before sending it");

    const filters = JSON.parse(campaign.audience || "{}") as { statuses?: string[]; recordIds?: string[] };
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
      where: { id: campaign.id, organizationId: req.auth!.organizationId, status: { not: "sending" } },
      data: { status: "sending", total: preview.eligible.length, sent: 0, failed: 0 },
    });
    if (claimed.count === 0) throw new BadRequestError("This campaign is already sending");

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
