import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { getPagination, paginated } from "../lib/pagination";
import { recordAudit } from "../services/audit";
import { createNotification } from "../services/notifications";
import { parseJson } from "../lib/utils";

const router = Router();
router.use(requireAuth);

/**
 * Auto dialer.
 *
 * The dialer is a *queue*, not a second CRM: every contact points at the lead /
 * cold-data record it came from, and the outcome of each call is written back to
 * both the queue row and the call log so the lead timeline tells the same story
 * the dialer screen does. Nothing here places the call — the agent's phone (or
 * a telephony provider) does that — but the campaign, the queue, the assignment
 * and the live monitoring counters all live on the server.
 */

const CAMPAIGN_STATUSES = ["Draft", "Running", "Paused", "Completed"] as const;
const CONTACT_STATUSES = [
  "pending",
  "calling",
  "connected",
  "no-answer",
  "busy",
  "callback",
  "not-interested",
  "done",
] as const;

const campaignSchema = z.object({
  name: z.string().min(2).max(120),
  /** Which workspace module the queue is filled from. */
  sourceModule: z.enum(["leads", "cold-data", "customers", "quotations"]).default("leads"),
  /** Narrow the queue: { status: "New", source: "Meta Ads", owner: "Rahul" }. */
  filter: z.record(z.unknown()).optional(),
  /** Comma separated staff names the campaign is assigned to. */
  assignedTo: z.string().max(500).optional(),
  /** How many numbers to pull into the queue (maximum 2000). */
  limit: z.coerce.number().int().min(1).max(2000).default(200),
});

const campaignPatchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  assignedTo: z.string().max(500).optional(),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
});

const outcomeSchema = z.object({
  status: z.enum(CONTACT_STATUSES),
  outcome: z.string().max(120).optional(),
  notes: z.string().max(2000).optional(),
  /** Talk time in minutes; logged against the lead's call history. */
  durationMinutes: z.coerce.number().min(0).max(1440).optional(),
});

const campaignDto = (campaign: {
  id: string;
  name: string;
  sourceModule: string;
  filter: string;
  status: string;
  total: number;
  done: number;
  connected: number;
  assignedTo: string;
  createdByName: string;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}) => ({
  id: campaign.id,
  name: campaign.name,
  sourceModule: campaign.sourceModule,
  filter: parseJson<Record<string, unknown>>(campaign.filter, {}),
  status: campaign.status,
  total: campaign.total,
  done: campaign.done,
  connected: campaign.connected,
  pending: Math.max(0, campaign.total - campaign.done),
  progressPercent: campaign.total > 0 ? Math.round((campaign.done / campaign.total) * 100) : 0,
  assignedTo: campaign.assignedTo,
  by: campaign.createdByName,
  startedAt: campaign.startedAt?.toISOString() ?? null,
  completedAt: campaign.completedAt?.toISOString() ?? null,
  createdAt: campaign.createdAt.toISOString(),
});

/** Campaign list with status / source filters. */
router.get(
  "/",
  requireModulePermission("leads", "view"),
  asyncHandler(async (req, res) => {
    const { status, sourceModule, search } = req.query as Record<string, string | undefined>;
    const where: Prisma.DialerCampaignWhereInput = { organizationId: req.auth!.organizationId };
    if (status) where.status = status;
    if (sourceModule) where.sourceModule = sourceModule;
    if (search) where.name = { contains: search };

    const p = getPagination(req.query as Record<string, unknown>, 25);
    const [rows, total] = await Promise.all([
      prisma.dialerCampaign.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: p.skip,
        take: p.take,
      }),
      prisma.dialerCampaign.count({ where }),
    ]);
    return ok(res, paginated(rows.map(campaignDto), total, p));
  }),
);

/**
 * Creates a campaign and fills its queue from the chosen module.
 *
 * Numbers without a phone are skipped rather than queued — a dialer row with no
 * number is a dead end the agent discovers by clicking it.
 */
router.post(
  "/",
  requireModulePermission("leads", "create"),
  validate(campaignSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof campaignSchema>;
    const organizationId = req.auth!.organizationId;
    const filter = (body.filter ?? {}) as Record<string, unknown>;

    const where: Prisma.RecordWhereInput = {
      organizationId,
      moduleId: body.sourceModule,
      deletedAt: null,
      phone: { not: "" },
    };
    if (typeof filter.status === "string" && filter.status) where.status = filter.status;
    if (typeof filter.source === "string" && filter.source) where.source = filter.source;
    if (typeof filter.owner === "string" && filter.owner) where.ownerName = filter.owner;

    const records = await prisma.record.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: body.limit,
      select: {
        id: true,
        name: true,
        phone: true,
        destination: true,
        ownerName: true,
      },
    });
    if (records.length === 0) {
      throw new BadRequestError("No records with a phone number match this filter");
    }

    const campaign = await prisma.dialerCampaign.create({
      data: {
        organizationId,
        name: body.name,
        sourceModule: body.sourceModule,
        filter: JSON.stringify(filter),
        assignedTo: body.assignedTo ?? "",
        total: records.length,
        status: "Draft",
        createdById: req.auth!.userId,
        createdByName: req.auth!.name,
        contacts: {
          createMany: {
            data: records.map((record, index) => ({
              organizationId,
              recordId: record.id,
              name: record.name,
              phone: record.phone,
              destination: record.destination,
              assignedTo: record.ownerName,
              order: index,
            })),
          },
        },
      },
    });

    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "leads",
      recordId: campaign.id,
      label: `Dialer campaign "${campaign.name}" created with ${records.length} numbers`,
      req,
    });

    return created(res, campaignDto(campaign));
  }),
);

/** One campaign with its queue counters and the next ten numbers. */
router.get(
  "/:id",
  requireModulePermission("leads", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const campaign = await prisma.dialerCampaign.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!campaign) throw new NotFoundError("Dialer campaign");

    const [counts, contacts] = await Promise.all([
      prisma.dialerContact.groupBy({
        by: ["status"],
        where: { organizationId, campaignId: campaign.id },
        _count: { _all: true },
      }),
      prisma.dialerContact.findMany({
        where: { organizationId, campaignId: campaign.id },
        orderBy: [{ status: "asc" }, { order: "asc" }],
        take: 25,
      }),
    ]);

    return ok(res, {
      ...campaignDto(campaign),
      counts: Object.fromEntries(counts.map((row) => [row.status, row._count._all])),
      contacts: contacts.map(contactDto),
    });
  }),
);

router.patch(
  "/:id",
  requireModulePermission("leads", "edit"),
  validate(campaignPatchSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const existing = await prisma.dialerCampaign.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!existing) throw new NotFoundError("Dialer campaign");

    const body = req.body as z.infer<typeof campaignPatchSchema>;
    const campaign = await prisma.dialerCampaign.update({
      where: { id: existing.id },
      data: {
        name: body.name,
        assignedTo: body.assignedTo,
        status: body.status,
        startedAt:
          body.status === "Running" && !existing.startedAt ? new Date() : existing.startedAt,
        completedAt: body.status === "Completed" ? new Date() : existing.completedAt,
      },
    });
    return ok(res, campaignDto(campaign));
  }),
);

router.delete(
  "/:id",
  requireModulePermission("leads", "delete"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.dialerCampaign.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Dialer campaign");
    await prisma.dialerCampaign.delete({ where: { id: existing.id } });
    return ok(res, { deleted: true });
  }),
);

/**
 * Next number to dial.
 *
 * Prefers the caller's own queue; an admin running the campaign hands out the
 * next pending row to whoever asks first, which is the behaviour a floor of
 * agents expects.
 */
router.get(
  "/:id/next",
  requireModulePermission("leads", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const campaign = await prisma.dialerCampaign.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!campaign) throw new NotFoundError("Dialer campaign");
    if (campaign.status === "Paused" || campaign.status === "Completed") {
      throw new BadRequestError(`This campaign is ${campaign.status.toLowerCase()}`);
    }

    const contact =
      (await prisma.dialerContact.findFirst({
        where: {
          organizationId,
          campaignId: campaign.id,
          status: { in: ["pending", "callback"] },
          assignedTo: req.auth!.name,
        },
        orderBy: [{ status: "asc" }, { order: "asc" }],
      })) ??
      (await prisma.dialerContact.findFirst({
        where: {
          organizationId,
          campaignId: campaign.id,
          status: { in: ["pending", "callback"] },
        },
        orderBy: [{ order: "asc" }],
      }));

    if (!contact) return ok(res, { contact: null, remaining: 0 });

    const claimed = await prisma.dialerContact.update({
      where: { id: contact.id },
      data: {
        status: "calling",
        attempts: { increment: 1 },
        lastCalledAt: new Date(),
        assignedTo: contact.assignedTo || req.auth!.name,
      },
    });

    return ok(res, { contact: contactDto(claimed), remaining: Math.max(0, campaign.total - campaign.done) });
  }),
);

/**
 * Records the result of a call.
 *
 * The queue row, the campaign counters and the lead's call history move
 * together: a supervisor watching "connected" cannot be looking at a number the
 * agent already reported as "no answer".
 */
router.post(
  "/:id/contacts/:contactId/outcome",
  requireModulePermission("leads", "edit"),
  validate(outcomeSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof outcomeSchema>;

    const contact = await prisma.dialerContact.findFirst({
      where: { id: req.params.contactId, campaignId: req.params.id, organizationId },
    });
    if (!contact) throw new NotFoundError("Dialer contact");

    const isFinal = body.status !== "calling";
    const updated = await prisma.dialerContact.update({
      where: { id: contact.id },
      data: {
        status: body.status,
        lastOutcome: body.outcome ?? body.status,
        notes: body.notes ?? contact.notes,
        lastCalledAt: new Date(),
      },
    });

    if (isFinal) {
      const wasDone = ["connected", "done", "not-interested"].includes(contact.status);
      await prisma.dialerCampaign.update({
        where: { id: contact.campaignId },
        data: {
          ...(wasDone ? {} : { done: { increment: 1 } }),
          ...(body.status === "connected" ? { connected: { increment: 1 } } : {}),
        },
      });

      // The lead timeline and the call report both read this table.
      await prisma.callLog.create({
        data: {
          organizationId,
          contactName: contact.name,
          contactPhone: contact.phone,
          direction: "Outbound",
          outcome: mapCallOutcome(body.status),
          durationMinutes: body.durationMinutes ?? 0,
          notes: body.notes ?? `Dialer campaign · ${body.outcome ?? body.status}`,
          recordId: contact.recordId ?? undefined,
          ownerName: req.auth!.name,
          calledById: req.auth!.userId,
        },
      });
    }

    if (body.status === "callback") {
      await createNotification({
        organizationId,
        userId: req.auth!.userId,
        title: "Callback queued",
        body: `${contact.name} will be called back in the ${body.outcome ?? "next"} round.`,
        level: "info",
        moduleId: "leads",
        recordId: contact.recordId ?? undefined,
      }).catch(() => undefined);
    }

    return ok(res, { contact: contactDto(updated) });
  }),
);

/** Live monitoring: per-status totals and who is producing them. */
router.get(
  "/:id/live",
  requireModulePermission("leads", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const campaign = await prisma.dialerCampaign.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!campaign) throw new NotFoundError("Dialer campaign");

    const [byStatus, byAgent, recent] = await Promise.all([
      prisma.dialerContact.groupBy({
        by: ["status"],
        where: { organizationId, campaignId: campaign.id },
        _count: { _all: true },
      }),
      prisma.dialerContact.groupBy({
        by: ["assignedTo", "status"],
        where: { organizationId, campaignId: campaign.id },
        _count: { _all: true },
      }),
      prisma.dialerContact.findMany({
        where: { organizationId, campaignId: campaign.id, lastCalledAt: { not: null } },
        orderBy: { lastCalledAt: "desc" },
        take: 20,
      }),
    ]);

    const agents = new Map<string, { agent: string; total: number; done: number; connected: number }>();
    for (const row of byAgent) {
      const key = row.assignedTo || "Unassigned";
      const entry = agents.get(key) ?? { agent: key, total: 0, done: 0, connected: 0 };
      entry.total += row._count._all;
      if (!["pending", "calling", "callback"].includes(row.status)) entry.done += row._count._all;
      if (row.status === "connected") entry.connected += row._count._all;
      agents.set(key, entry);
    }

    return ok(res, {
      campaign: campaignDto(campaign),
      counts: Object.fromEntries(byStatus.map((row) => [row.status, row._count._all])),
      agents: [...agents.values()].sort((a, b) => b.connected - a.connected),
      recent: recent.map(contactDto),
    });
  }),
);

function contactDto(contact: {
  id: string;
  recordId: string | null;
  name: string;
  phone: string;
  destination: string;
  status: string;
  attempts: number;
  lastOutcome: string;
  notes: string;
  assignedTo: string;
  order: number;
  lastCalledAt: Date | null;
}) {
  return {
    id: contact.id,
    recordId: contact.recordId,
    name: contact.name,
    phone: contact.phone,
    destination: contact.destination,
    status: contact.status,
    attempts: contact.attempts,
    outcome: contact.lastOutcome,
    notes: contact.notes,
    assignedTo: contact.assignedTo,
    order: contact.order,
    lastCalledAt: contact.lastCalledAt?.toISOString() ?? null,
  };
}

/** Dialer outcomes are richer than the call log's; normalise for reporting. */
function mapCallOutcome(status: string): string {
  switch (status) {
    case "connected":
      return "Connected";
    case "no-answer":
      return "No answer";
    case "busy":
      return "Busy";
    case "callback":
      return "Callback requested";
    case "not-interested":
      return "Not interested";
    default:
      return "Connected";
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Telephony provider integration
 *
 * Real-world dialer flow:
 *   1. Agent clicks "Call" on a contact — browser asks the server to place the call
 *   2. Server calls the telephony provider (Exotel / Twilio / Knowlarity)
 *   3. Provider bridges the agent's phone with the customer's phone
 *   4. Agent sees the call in progress on the dialer screen
 *
 * Configuration (set in .env):
 *   TELEPHONY_PROVIDER = "exotel" | "twilio" | "knowlarity" | "" (manual)
 *   EXOTEL_SID, EXOTEL_TOKEN, EXOTEL_APPLET_ID, EXOTEL_CALLER_ID
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
 *   KNOWLARITY_API_KEY, KNOWLARITY_ACCOUNT_SID, KNOWLARITY_CALLER_ID
 *
 * Without any provider set the endpoint returns { mode: "manual" } which tells
 * the frontend to open the native phone dialer. The queue tracking still works.
 * ───────────────────────────────────────────────────────────────────────────── */

type TelephonyResult =
  | { mode: "manual"; callUrl: string }
  | { mode: "exotel"; callSid: string; status: string }
  | { mode: "twilio"; callSid: string; status: string }
  | { mode: "knowlarity"; callId: string; status: string };

async function placeCall(agentPhone: string, customerPhone: string): Promise<TelephonyResult> {
  const provider = (process.env.TELEPHONY_PROVIDER || "").toLowerCase();

  // ── Exotel ────────────────────────────────────────────────────────────────
  if (provider === "exotel") {
    const sid = process.env.EXOTEL_SID!;
    const token = process.env.EXOTEL_TOKEN!;
    const appletId = process.env.EXOTEL_APPLET_ID!;
    const callerId = process.env.EXOTEL_CALLER_ID!;

    const params = new URLSearchParams({
      From: agentPhone,
      To: customerPhone,
      CallerId: callerId,
    });
    // Exotel Connect call API — connects agent first, then dials customer.
    const url = `https://${sid}:${token}@api.exotel.com/v1/Accounts/${sid}/Calls/connect.json`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const payload = (await response.json().catch(() => null)) as
      | { Call?: { Sid?: string; Status?: string } }
      | null;
    if (!response.ok) {
      throw new Error(`Exotel call failed: ${response.status}`);
    }
    return {
      mode: "exotel",
      callSid: payload?.Call?.Sid ?? "",
      status: payload?.Call?.Status ?? "queued",
    };
  }

  // ── Twilio ────────────────────────────────────────────────────────────────
  if (provider === "twilio") {
    const accountSid = process.env.TWILIO_ACCOUNT_SID!;
    const authToken = process.env.TWILIO_AUTH_TOKEN!;
    const from = process.env.TWILIO_FROM_NUMBER!;

    // Twilio's TwiML: call the agent first, then connect to customer using <Dial>.
    const twiml = `<Response><Dial callerId="${from}"><Number>${customerPhone}</Number></Dial></Response>`;
    const params = new URLSearchParams({
      To: agentPhone,
      From: from,
      Twiml: twiml,
    });
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${credentials}`,
        },
        body: params.toString(),
      },
    );
    const payload = (await response.json().catch(() => null)) as
      | { sid?: string; status?: string; message?: string }
      | null;
    if (!response.ok) {
      throw new Error(`Twilio call failed: ${payload?.message ?? response.status}`);
    }
    return { mode: "twilio", callSid: payload?.sid ?? "", status: payload?.status ?? "queued" };
  }

  // ── Knowlarity ────────────────────────────────────────────────────────────
  if (provider === "knowlarity") {
    const apiKey = process.env.KNOWLARITY_API_KEY!;
    const accountSid = process.env.KNOWLARITY_ACCOUNT_SID!;
    const callerId = process.env.KNOWLARITY_CALLER_ID!;

    const response = await fetch("https://kpi.knowlarity.com/Basic/v1/account/call/makecall", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        Authorization: accountSid,
      },
      body: JSON.stringify({
        k_number: callerId,
        agent_number: `+91${agentPhone.replace(/^0|\+91/, "")}`,
        customer_number: `+91${customerPhone.replace(/^0|\+91/, "")}`,
        caller_id: callerId,
      }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { success?: { call_id?: string }; message?: string }
      | null;
    if (!response.ok || !payload?.success) {
      throw new Error(`Knowlarity call failed: ${payload?.message ?? response.status}`);
    }
    return {
      mode: "knowlarity",
      callId: payload.success.call_id ?? "",
      status: "initiated",
    };
  }

  // ── Manual fallback (no provider configured) ──────────────────────────────
  // Return a tel: URL the browser can open. The dialer queue still tracks the
  // attempt, so reporting works even without a provider.
  const cleaned = customerPhone.replace(/[^\d+]/g, "");
  return { mode: "manual", callUrl: `tel:${cleaned}` };
}

/**
 * Place a call to a dialer contact.
 *
 * The agent's phone number comes from the JWT (member profile). If the
 * telephony provider is not configured the endpoint returns a manual call URL
 * and the frontend opens the native dialer — the queue record is still updated.
 */
router.post(
  "/:id/contacts/:contactId/call",
  requireModulePermission("leads", "edit"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;

    const contact = await prisma.dialerContact.findFirst({
      where: { id: req.params.contactId, campaignId: req.params.id, organizationId },
    });
    if (!contact) throw new NotFoundError("Dialer contact");

    // Resolve the agent's own phone from their user profile.
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.userId },
      select: { phone: true },
    });
    const agentPhone = (user?.phone ?? "").trim();

    if (!agentPhone && (process.env.TELEPHONY_PROVIDER || "") !== "") {
      throw new BadRequestError(
        "Add your phone number to your profile before placing calls through the telephony provider.",
      );
    }

    let result: TelephonyResult;
    try {
      result = await placeCall(agentPhone, contact.phone);
    } catch (error) {
      // Log but don't crash — fall back to manual so the agent can still call.
      result = { mode: "manual", callUrl: `tel:${contact.phone.replace(/[^\d+]/g, "")}` };
    }

    // Mark the contact as "calling" and increment attempt counter.
    await prisma.dialerContact.update({
      where: { id: contact.id },
      data: {
        status: "calling",
        attempts: { increment: 1 },
        lastCalledAt: new Date(),
        assignedTo: contact.assignedTo || req.auth!.name,
      },
    });

    return ok(res, { ...result, contactId: contact.id, phone: contact.phone });
  }),
);

/**
 * Returns which telephony provider is currently configured.
 * The dialer frontend uses this to show "Connected to Exotel" or "Manual mode".
 */
router.get(
  "/telephony/status",
  requireModulePermission("leads", "view"),
  asyncHandler(async (_req, res) => {
    const provider = (process.env.TELEPHONY_PROVIDER || "").toLowerCase();
    const configured = ["exotel", "twilio", "knowlarity"].includes(provider);
    return ok(res, {
      provider: provider || "none",
      configured,
      mode: configured ? "auto" : "manual",
      label: configured
        ? { exotel: "Exotel", twilio: "Twilio", knowlarity: "Knowlarity" }[provider] ?? provider
        : "Manual (native phone dialer)",
    });
  }),
);

export default router;
