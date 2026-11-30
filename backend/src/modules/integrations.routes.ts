import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { parseJson, randomToken, stringifyJson } from "../lib/utils";
import { maskValue, redactSecrets } from "../lib/redact";
import { recordAudit } from "../services/audit";
import { assertSafeWebhookUrl, deliverWebhook } from "../services/webhooks";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("integrations", "view"));

const connectSchema = z.object({
  environment: z.enum(["Sandbox", "Production"]).default("Sandbox"),
  config: z.record(z.unknown()).default({}),
});

const webhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).default(["record.created", "record.updated", "booking.confirmed"]),
  active: z.boolean().default(true),
});

const metaAdsConfigSchema = z.object({
  adAccountId: z.string().min(3).max(80),
  accessToken: z.string().min(20).max(5000).optional(),
  /** Optional — needed only for Lead Ads ingestion, not for campaign sync. */
  appId: z.string().max(80).optional(),
  appSecret: z.string().max(500).optional(),
  pageId: z.string().max(80).optional(),
  verifyToken: z.string().max(200).optional(),
});

router.get("/meta-ads/config", asyncHandler(async (req, res) => {
  const connection = await prisma.integrationConnection.findFirst({ where: { organizationId: req.auth!.organizationId, provider: "Meta Ads" } });
  const config = connection ? parseJson<Record<string, unknown>>(connection.config, {}) : {};
  return ok(res, {
    configured: Boolean(connection?.status === "Connected" && config["accessToken"] && config["adAccountId"]),
    adAccountId: String(config["adAccountId"] ?? ""),
    pageId: String(config["pageId"] ?? ""),
    hasToken: Boolean(config["accessToken"]),
    hasVerifyToken: Boolean(config["verifyToken"]),
  });
}));

router.put("/meta-ads/config", requireRole("company_admin", "branch_manager"), validate(metaAdsConfigSchema), asyncHandler(async (req, res) => {
  const body = req.body as z.infer<typeof metaAdsConfigSchema>;
  const existing = await prisma.integrationConnection.findFirst({ where: { organizationId: req.auth!.organizationId, provider: "Meta Ads" } });
  const current = existing ? parseJson<Record<string, unknown>>(existing.config, {}) : {};
  /** Keep the stored value when the UI sends a masked placeholder or leaves the field blank. */
  const keep = (next: string | undefined, key: string) => {
    const value = next?.trim() ?? "";
    if (!value || value.includes("••••")) return String(current[key] ?? "");
    return value;
  };
  const config = {
    adAccountId: body.adAccountId.trim(),
    accessToken: keep(body.accessToken, "accessToken"),
    appId: keep(body.appId, "appId"),
    appSecret: keep(body.appSecret, "appSecret"),
    pageId: keep(body.pageId, "pageId"),
    verifyToken: keep(body.verifyToken, "verifyToken"),
  };
  if (!config.accessToken) throw new BadRequestError("Enter a Meta access token with ads_read permission");
  const connection = existing
    ? await prisma.integrationConnection.update({ where: { id: existing.id }, data: { category: "business", status: "Connected", environment: "Production", config: stringifyJson(config), connectedAt: new Date() } })
    : await prisma.integrationConnection.create({ data: { organizationId: req.auth!.organizationId, provider: "Meta Ads", category: "business", status: "Connected", environment: "Production", description: "Meta Marketing API campaign sync", config: stringifyJson(config), connectedAt: new Date() } });
  await recordAudit({ organizationId: req.auth!.organizationId, action: "Connected", moduleId: "integrations", recordId: connection.id, label: `Meta Ads connected for ${config.adAccountId}`, req });
  return ok(res, { configured: true, adAccountId: config.adAccountId, hasToken: true });
}));

/** Creates a real campaign + ad set on Meta (Facebook/Instagram). */
router.post("/meta-ads/campaigns/create", requireRole("company_admin", "branch_manager"), asyncHandler(async (req, res) => {
  const body = req.body as {
    name: string;
    objective: string;
    dailyBudget: number;
    startDate: string;
    endDate?: string;
    pageId?: string;
    linkUrl?: string;
    message?: string;
    targeting?: Record<string, unknown>;
    leadFormId?: string;
  };
  const connection = await prisma.integrationConnection.findFirst({ where: { organizationId: req.auth!.organizationId, provider: "Meta Ads", status: "Connected" } });
  if (!connection) throw new BadRequestError("Connect a Meta ad account before creating campaigns");
  const config = parseJson<{ adAccountId?: string; accessToken?: string; pageId?: string }>(connection.config, {});
  if (!config.adAccountId || !config.accessToken) throw new BadRequestError("Meta Ads account credentials are incomplete");
  const accountId = config.adAccountId.startsWith("act_") ? config.adAccountId : `act_${config.adAccountId}`;
  const token = config.accessToken;
  const pageId = body.pageId || config.pageId;
  const objective = body.objective || "LEAD_GENERATION";

  // 1. Create campaign
  const campRes = await fetch(`https://graph.facebook.com/v27.0/${encodeURIComponent(accountId)}/campaigns`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      name: body.name,
      objective,
      status: "PAUSED",
      special_ad_categories: [],
      daily_budget: Math.round((body.dailyBudget || 0) * 100),
    }),
  });
  const campJson = await campRes.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
  if (!campRes.ok || !campJson?.id) throw new BadRequestError(campJson?.error?.message ?? `Meta campaign creation failed (${campRes.status})`);
  const campaignId = campJson.id;

  // 2. Create ad set
  const targeting = body.targeting || { geo_locations: { countries: ["IN"] }, age_min: 18, age_max: 65 };
  const adSetRes = await fetch(`https://graph.facebook.com/v27.0/${encodeURIComponent(accountId)}/adsets`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      name: `${body.name} - Ad Set`,
      campaign_id: campaignId,
      daily_budget: Math.round((body.dailyBudget || 0) * 100),
      billing_event: "IMPRESSIONS",
      optimization_goal: objective === "LEAD_GENERATION" ? "LEAD_GENERATION" : "LINK_CLICKS",
      bid_amount: 100,
      targeting,
      status: "PAUSED",
      start_time: body.startDate ? new Date(body.startDate).toISOString() : undefined,
      end_time: body.endDate ? new Date(body.endDate).toISOString() : undefined,
    }),
  });
  const adSetJson = await adSetRes.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
  if (!adSetRes.ok || !adSetJson?.id) throw new BadRequestError(adSetJson?.error?.message ?? `Meta ad set creation failed (${adSetRes.status})`);
  const adSetId = adSetJson.id;

  // 3. Create ad creative (link + message)
  let creativeId: string | null = null;
  if (pageId && body.linkUrl) {
    const creativeRes = await fetch(`https://graph.facebook.com/v27.0/${encodeURIComponent(accountId)}/adcreatives`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        name: `${body.name} - Creative`,
        object_story_spec: {
          page_id: pageId,
          link_data: {
            message: body.message || body.name,
            link: body.linkUrl,
            call_to_action: { type: "LEARN_MORE" },
          },
        },
      }),
    });
    const creativeJson = await creativeRes.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
    if (creativeRes.ok && creativeJson?.id) creativeId = creativeJson.id;
  }

  // 4. Create ad (if creative exists)
  let adId: string | null = null;
  if (creativeId) {
    const adRes = await fetch(`https://graph.facebook.com/v27.0/${encodeURIComponent(accountId)}/ads`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        name: `${body.name} - Ad`,
        adset_id: adSetId,
        creative: { creative_id: creativeId },
        status: "PAUSED",
      }),
    });
    const adJson = await adRes.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
    if (adRes.ok && adJson?.id) adId = adJson.id;
  }

  // Save to CRM records
  const input = {
    name: body.name,
    status: "Draft",
    amount: body.dailyBudget || 0,
    source: "Meta Ads",
    detail: body.objective,
    date: body.startDate || new Date().toISOString().slice(0, 10),
    extra: {
      objective: body.objective,
      metaCampaignId: campaignId,
      metaAdSetId: adSetId,
      metaCreativeId: creativeId,
      metaAdId: adId,
      metaSyncedAt: new Date().toISOString(),
      spend: 0, impressions: 0, clicks: 0, leads: 0,
      startDate: body.startDate, endDate: body.endDate,
      pageId, linkUrl: body.linkUrl, message: body.message,
      targeting: body.targeting,
      leadFormId: body.leadFormId,
    },
  };
  const record = await prisma.record.create({
    data: {
      organizationId: req.auth!.organizationId,
      moduleId: "campaigns",
      reference: `META-${campaignId.slice(-6)}`,
      name: input.name,
      detail: input.detail,
      destination: "",
      ownerName: req.auth!.name ?? "",
      date: input.date,
      amount: input.amount,
      status: input.status,
      source: input.source,
      extra: JSON.stringify(input.extra),
    },
  });
  await recordAudit({ organizationId: req.auth!.organizationId, action: "Created", moduleId: "campaigns", recordId: record.id, label: `Meta campaign created: ${body.name}`, req });

  return ok(res, { campaignId, adSetId, creativeId, adId, recordId: record.id, message: "Campaign created on Meta (paused). Activate it in Meta Ads Manager." });
}));

/** Posts a message to a Facebook Page. */
router.post("/meta-ads/facebook-post", requireRole("company_admin", "branch_manager"), asyncHandler(async (req, res) => {
  const body = req.body as { pageId: string; message: string; linkUrl?: string };
  const connection = await prisma.integrationConnection.findFirst({ where: { organizationId: req.auth!.organizationId, provider: "Meta Ads", status: "Connected" } });
  if (!connection) throw new BadRequestError("Connect a Meta ad account first");
  const config = parseJson<{ accessToken?: string }>(connection.config, {});
  if (!config.accessToken) throw new BadRequestError("Meta access token is missing");
  const pageId = body.pageId || (parseJson<Record<string, unknown>>(connection.config, {}).pageId as string);
  if (!pageId) throw new BadRequestError("Facebook Page ID is required");
  const url = new URL(`https://graph.facebook.com/v27.0/${encodeURIComponent(pageId)}/feed`);
  const params: Record<string, string> = { message: body.message, access_token: config.accessToken };
  if (body.linkUrl) params["link"] = body.linkUrl;
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params) });
  const json = await response.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
  if (!response.ok || !json?.id) throw new BadRequestError(json?.error?.message ?? `Facebook post failed (${response.status})`);
  return ok(res, { postId: json.id, message: "Posted to Facebook Page successfully." });
}));

/** Posts a message to Instagram (creates media container then publishes). */
router.post("/meta-ads/instagram-post", requireRole("company_admin", "branch_manager"), asyncHandler(async (req, res) => {
  const body = req.body as { igUserId: string; caption: string; imageUrl?: string };
  const connection = await prisma.integrationConnection.findFirst({ where: { organizationId: req.auth!.organizationId, provider: "Meta Ads", status: "Connected" } });
  if (!connection) throw new BadRequestError("Connect a Meta ad account first");
  const config = parseJson<{ accessToken?: string }>(connection.config, {});
  if (!config.accessToken) throw new BadRequestError("Meta access token is missing");
  if (!body.igUserId) throw new BadRequestError("Instagram Business Account ID is required");
  if (!body.imageUrl) throw new BadRequestError("An image URL is required for Instagram posts");
  // 1. Create media container
  const containerUrl = new URL(`https://graph.facebook.com/v27.0/${encodeURIComponent(body.igUserId)}/media`);
  const containerParams: Record<string, string> = { image_url: body.imageUrl, caption: body.caption, access_token: config.accessToken };
  const containerRes = await fetch(containerUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(containerParams) });
  const containerJson = await containerRes.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
  if (!containerRes.ok || !containerJson?.id) throw new BadRequestError(containerJson?.error?.message ?? `Instagram media creation failed (${containerRes.status})`);
  // 2. Publish
  const publishUrl = new URL(`https://graph.facebook.com/v27.0/${encodeURIComponent(body.igUserId)}/media_publish`);
  const publishParams = { creation_id: containerJson.id, access_token: config.accessToken };
  const publishRes = await fetch(publishUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(publishParams) });
  const publishJson = await publishRes.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
  if (!publishRes.ok || !publishJson?.id) throw new BadRequestError(publishJson?.error?.message ?? `Instagram publish failed (${publishRes.status})`);
  return ok(res, { mediaId: publishJson.id, message: "Posted to Instagram successfully." });
}));

/** Pulls active and historical campaigns plus live Ads Insights metrics from Meta. */
router.post("/meta-ads/sync", requireModulePermission("campaigns", "view"), asyncHandler(async (req, res) => {
  const connection = await prisma.integrationConnection.findFirst({ where: { organizationId: req.auth!.organizationId, provider: "Meta Ads", status: "Connected" } });
  if (!connection) throw new BadRequestError("Connect a Meta ad account before syncing campaigns");
  const config = parseJson<{ adAccountId?: string; accessToken?: string }>(connection.config, {});
  if (!config.adAccountId || !config.accessToken) throw new BadRequestError("Meta Ads account credentials are incomplete");
  const accountId = config.adAccountId.startsWith("act_") ? config.adAccountId : `act_${config.adAccountId}`;
  const fields = "id,name,status,effective_status,objective,daily_budget,lifetime_budget,start_time,stop_time,insights.date_preset(lifetime){impressions,clicks,spend,actions}";
  const url = new URL(`https://graph.facebook.com/v27.0/${encodeURIComponent(accountId)}/campaigns`);
  url.searchParams.set("fields", fields); url.searchParams.set("limit", "500");
  const response = await fetch(url, { headers: { Authorization: `Bearer ${config.accessToken}` } });
  const payload = await response.json().catch(() => null) as { data?: Array<Record<string, unknown>>; error?: { message?: string; code?: number } } | null;
  if (!response.ok || !payload?.data) throw new BadRequestError(payload?.error?.message ?? `Meta Marketing API failed (${response.status})`);
  const campaigns = payload.data.map((row) => {
    const insights = (row["insights"] as { data?: Array<Record<string, unknown>> } | undefined)?.data?.[0] ?? {};
    const actions = Array.isArray(insights["actions"]) ? insights["actions"] as Array<{ action_type?: string; value?: string }> : [];
    const leads = actions.filter((a) => a.action_type === "lead" || a.action_type === "onsite_conversion.lead_grouped" || a.action_type === "offsite_conversion.fb_pixel_lead").reduce((sum, a) => sum + Number(a.value ?? 0), 0);
    const impressions = Number(insights["impressions"] ?? 0); const clicks = Number(insights["clicks"] ?? 0); const spend = Number(insights["spend"] ?? 0);
    const rawStatus = String(row["effective_status"] ?? row["status"] ?? "PAUSED").toUpperCase();
    const status = rawStatus === "ACTIVE" ? "Active" : rawStatus.includes("PAUSED") ? "Paused" : rawStatus.includes("ARCHIVED") || rawStatus.includes("DELETED") ? "Completed" : "Draft";
    const rawObjective = String(row["objective"] ?? "").toUpperCase();
    const objective = rawObjective.includes("LEAD") ? "Lead Generation" : rawObjective.includes("TRAFFIC") ? "Traffic" : rawObjective.includes("SALES") || rawObjective.includes("CONVERSION") ? "Conversions" : "Awareness";
    return { id: String(row["id"] ?? ""), name: String(row["name"] ?? "Meta campaign"), status, objective, budget: Number(row["daily_budget"] ?? row["lifetime_budget"] ?? 0) / 100, spend, impressions, clicks, leads, startDate: String(row["start_time"] ?? "").slice(0, 10), endDate: String(row["stop_time"] ?? "").slice(0, 10) };
  });
  return ok(res, { accountId, syncedAt: new Date().toISOString(), campaigns });
}));

/** Supplier + business connections (integrations workspace). */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const connections = await prisma.integrationConnection.findMany({
      where: { organizationId: req.auth!.organizationId },
      orderBy: [{ category: "asc" }, { provider: "asc" }],
    });
    return ok(
      res,
      connections.map((c) => ({
        ...c,
        /*
         * The connected provider's API key/secret is write-only. The UI only
         * needs to know whether a value is stored, so every credential-like
         * key is masked before it leaves the server.
         */
        config: redactSecrets(parseJson<Record<string, unknown>>(c.config, {})),
      })),
    );
  }),
);

const findConnection = async (organizationId: string, id: string) => {
  const connection = await prisma.integrationConnection.findFirst({
    where: { id, organizationId },
  });
  if (!connection) throw new NotFoundError("Integration");
  return connection;
};

router.post(
  "/:id/connect",
  requireRole("company_admin", "branch_manager"),
  validate(connectSchema),
  asyncHandler(async (req, res) => {
    const connection = await findConnection(req.auth!.organizationId, req.params.id);
    const body = req.body as z.infer<typeof connectSchema>;

    const updated = await prisma.integrationConnection.update({
      where: { id: connection.id },
      data: {
        status: "Connected",
        environment: body.environment,
        config: stringifyJson(body.config),
        connectedAt: new Date(),
      },
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Connected",
      moduleId: "integrations",
      recordId: connection.id,
      label: `${connection.provider} connected (${body.environment})`,
      req,
    });

    return ok(res, {
      ...updated,
      config: redactSecrets(parseJson<Record<string, unknown>>(updated.config, {})),
    });
  }),
);

router.post(
  "/:id/disconnect",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const connection = await findConnection(req.auth!.organizationId, req.params.id);
    const updated = await prisma.integrationConnection.update({
      where: { id: connection.id },
      data: { status: "Not connected", connectedAt: null },
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Disconnected",
      moduleId: "integrations",
      recordId: connection.id,
      label: `${connection.provider} disconnected`,
      req,
    });

    return ok(res, {
      ...updated,
      config: redactSecrets(parseJson<Record<string, unknown>>(updated.config, {})),
    });
  }),
);

router.patch(
  "/:id",
  requireRole("company_admin", "branch_manager"),
  validate(z.object({ environment: z.enum(["Sandbox", "Production"]).optional() })),
  asyncHandler(async (req, res) => {
    const connection = await findConnection(req.auth!.organizationId, req.params.id);
    const updated = await prisma.integrationConnection.update({
      where: { id: connection.id },
      data: req.body,
    });
    return ok(res, {
      ...updated,
      config: redactSecrets(parseJson<Record<string, unknown>>(updated.config, {})),
    });
  }),
);

/** Webhooks (API & webhooks tab). */
router.get(
  "/webhooks/list",
  asyncHandler(async (req, res) => {
    const webhooks = await prisma.webhook.findMany({
      where: { organizationId: req.auth!.organizationId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { deliveries: true } } },
    });
    // The signing secret is shown in full only to the role that can create and
    // revoke webhooks; everyone else sees that one exists.
    const canSeeSecret =
      req.auth!.roleKey === "company_admin" || req.auth!.roleKey === "platform_admin";
    return ok(
      res,
      webhooks.map((w) => ({
        id: w.id,
        url: w.url,
        events: parseJson<string[]>(w.events, []),
        active: w.active,
        secret: canSeeSecret ? w.secret : maskValue(w.secret),
        deliveries: w._count.deliveries,
        createdAt: w.createdAt.toISOString(),
      })),
    );
  }),
);

router.post(
  "/webhooks",
  requireRole("company_admin", "branch_manager"),
  validate(webhookSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof webhookSchema>;
    // Any workspace admin can type this URL, so it must never reach a private
    // network, a cloud metadata endpoint or a localhost service.
    const safeUrl = await assertSafeWebhookUrl(body.url);
    const webhook = await prisma.webhook.create({
      data: {
        organizationId: req.auth!.organizationId,
        url: safeUrl.toString(),
        events: stringifyJson(body.events),
        secret: `whsec_${randomToken(16)}`,
        active: body.active,
      },
    });
    return created(res, {
      ...webhook,
      events: body.events,
      createdAt: webhook.createdAt.toISOString(),
    });
  }),
);

router.delete(
  "/webhooks/:webhookId",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const webhook = await prisma.webhook.findFirst({
      where: { id: req.params.webhookId, organizationId: req.auth!.organizationId },
    });
    if (!webhook) throw new NotFoundError("Webhook");
    await prisma.webhook.delete({ where: { id: webhook.id } });
    return ok(res, { deleted: true });
  }),
);

router.get(
  "/webhooks/:webhookId/deliveries",
  asyncHandler(async (req, res) => {
    const webhook = await prisma.webhook.findFirst({
      where: { id: req.params.webhookId, organizationId: req.auth!.organizationId },
    });
    if (!webhook) throw new NotFoundError("Webhook");

    const deliveries = await prisma.webhookDelivery.findMany({
      where: { webhookId: webhook.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok(
      res,
      deliveries.map((d) => ({ ...d, createdAt: d.createdAt.toISOString() })),
    );
  }),
);

/**
 * Sends a test event so integrators can verify their endpoint. This is a
 * first-party developer utility (not a supplier or payment call).
 */
router.post(
  "/webhooks/:webhookId/test",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const webhook = await prisma.webhook.findFirst({
      where: { id: req.params.webhookId, organizationId: req.auth!.organizationId },
    });
    if (!webhook) throw new NotFoundError("Webhook");

    const payload = {
      event: "webhook.test",
      organizationId: req.auth!.organizationId,
      sentAt: new Date().toISOString(),
    };
    const body = stringifyJson(payload);
    const result = await deliverWebhook(webhook.url, webhook.secret, body);

    const delivery = await prisma.webhookDelivery.create({
      data: {
        webhookId: webhook.id,
        event: "webhook.test",
        status: result.ok ? "success" : "failed",
        responseCode: result.status,
        payload: body,
      },
    });

    return ok(res, { ...delivery, createdAt: delivery.createdAt.toISOString() });
  }),
);

/**
 * Every webhook delivery in the workspace, newest first — the log an
 * integrator actually needs when a partner says "we never got the event".
 */
router.get(
  "/deliveries",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const take = Math.min(Math.max(Number(req.query.take ?? 50) || 50, 1), 200);
    const webhooks = await prisma.webhook.findMany({
      where: { organizationId },
      select: { id: true, url: true, active: true },
    });
    const byId = new Map(webhooks.map((w) => [w.id, w]));

    const deliveries = await prisma.webhookDelivery.findMany({
      where: { webhookId: { in: webhooks.map((w) => w.id) } },
      orderBy: { createdAt: "desc" },
      take,
    });

    return ok(
      res,
      deliveries.map((delivery) => ({
        id: delivery.id,
        webhookId: delivery.webhookId,
        url: byId.get(delivery.webhookId)?.url ?? "",
        active: byId.get(delivery.webhookId)?.active ?? false,
        event: delivery.event,
        status: delivery.status,
        responseCode: delivery.responseCode,
        payload: delivery.payload,
        createdAt: delivery.createdAt.toISOString(),
      })),
    );
  }),
);

/** Re-sends a past delivery exactly as it was sent. */
router.post(
  "/deliveries/:id/retry",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    // Scope the read through the tenant's own webhooks — a delivery id from
    // another organisation must look exactly like a missing one.
    const delivery = await prisma.webhookDelivery.findFirst({
      where: {
        id: req.params.id,
        webhook: { organizationId },
      },
    });
    if (!delivery) throw new NotFoundError("Delivery");

    const webhook = await prisma.webhook.findFirst({
      where: { id: delivery.webhookId, organizationId },
    });
    if (!webhook) throw new NotFoundError("Webhook");

    const body = delivery.payload || "{}";
    const result = await deliverWebhook(webhook.url, webhook.secret, body, {
      "X-Traveldesk-Retry": "1",
    });

    const retried = await prisma.webhookDelivery.create({
      data: {
        webhookId: webhook.id,
        event: delivery.event,
        status: result.ok ? "success" : "failed",
        responseCode: result.status,
        payload: body,
      },
    });

    return ok(res, {
      id: retried.id,
      status: retried.status,
      responseCode: retried.responseCode,
      createdAt: retried.createdAt.toISOString(),
    });
  }),
);

export default router;
