import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, asyncHandler } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import {
  maskSecret,
  resolveEmailAccount,
  resolveWhatsAppAccount,
  resolveRazorpayAccount,
  resolveStripeAccount,
  resolvePayPalAccount,
  describeWhatsAppAccount,
  describeRazorpayAccount,
} from "../services/channels";
import { sendEmail } from "../services/email";
import { sendWhatsApp } from "../services/whatsapp";
import {
  resolveSmsCredentials,
  sendSms,
  sendBulkSms,
} from "../services/sms";
import {
  connectWebSession,
  disconnectWebSession,
  webSessionStatus,
} from "../services/whatsapp-web";
import { env } from "../config/env";
import { string } from "zod/v4";

const router = Router();

router.use(requireAuth);
router.use(requireModulePermission("settings", "view"));

const readOrgSettings = async (organizationId: string): Promise<Record<string, unknown>> => {
  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { settings: true },
  });
  try {
    return organization.settings
      ? (JSON.parse(organization.settings) as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

const writeOrgSettings = async (
  organizationId: string,
  patch: (settings: Record<string, unknown>) => Record<string, unknown>,
) => {
  const current = await readOrgSettings(organizationId);
  const next = patch(current);
  await prisma.organization.update({
    where: { id: organizationId },
    data: { settings: JSON.stringify(next) },
  });
};

/** The channel status for the settings page (secrets masked). */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const email = await resolveEmailAccount(organizationId);
    const whatsapp = await resolveWhatsAppAccount(organizationId);
    const razorpay = await resolveRazorpayAccount(organizationId);
    const smsCreds = await resolveSmsCredentials(organizationId);
    const emailSource =
      email && env.SMTP_HOST && email.user === env.SMTP_USER ? "env" : email ? "settings" : "none";
    return ok(res, {
      email: {
        configured: Boolean(email),
        source: emailSource,
        host: email?.host ?? "",
        user: email?.user ?? "",
        from: email?.from ?? "",
        hasPassword: Boolean(email?.pass),
      },
      whatsapp: {
        ...describeWhatsAppAccount(whatsapp, organizationId),
        phoneNumberId: whatsapp?.phoneNumberId ?? "",
        hasToken: Boolean(whatsapp?.token),
        web: webSessionStatus(organizationId),
      },
      razorpay: {
        ...describeRazorpayAccount(razorpay),
        hasKey: Boolean(razorpay?.keyId),
      },
      sms: {
        configured: Boolean(smsCreds),
        provider: smsCreds?.provider ?? "none",
        senderId: smsCreds?.senderId ?? "",
        source: smsCreds ? "settings" : "none",
      },
      stripe: {
        configured: Boolean(await resolveStripeAccount(organizationId)),
      },
      paypal: {
        configured: Boolean(await resolvePayPalAccount(organizationId)),
      },
    });
  }),
);

const emailSchema = z.object({
  host: z.string().min(3).max(200),
  port: z.coerce.number().int().min(1).max(65535).default(587),
  secure: z.coerce.boolean().default(false),
  user: z.string().min(3).max(200),
  /** Empty keeps the stored password; a value replaces it. */
  pass: z.string().max(200).optional(),
  from: z.string().max(200).optional(),
});

/** Saves the organisation's own SMTP account (Gmail app password, Zoho…). */
router.put(
  "/email",
  requireRole("company_admin"),
  validate(emailSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof emailSchema>;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = (settings.channels ?? {}) as Record<string, unknown>;
      const previous = (channels.email ?? {}) as Record<string, unknown>;
      const pass = body.pass && body.pass !== "••••" ? body.pass : previous["pass"];
      if (!pass) throw new BadRequestError("A password/app-password is required");
      return {
        ...settings,
        channels: {
          ...channels,
          email: {
            host: body.host,
            port: body.port,
            secure: body.secure,
            user: body.user,
            pass,
            from: body.from || body.user,
          },
        },
      };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `Email channel updated (${body.user})`,
      req,
    });
    return ok(res, { saved: true });
  }),
);

/** Removes the organisation's SMTP account (falls back to server env / queue). */
router.delete(
  "/email",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
      delete channels.email;
      return { ...settings, channels };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: "Email channel removed",
      req,
    });
    return ok(res, { saved: true });
  }),
);

const whatsappSchema = z.object({
  phoneNumberId: z.string().min(4).max(40),
  /** Empty keeps the stored token. */
  token: z.string().max(500).optional(),
});

/** Saves the organisation's WhatsApp Cloud API credentials. */
router.put(
  "/whatsapp",
  requireRole("company_admin"),
  validate(whatsappSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof whatsappSchema>;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = (settings.channels ?? {}) as Record<string, unknown>;
      const previous = (channels.whatsapp ?? {}) as Record<string, unknown>;
      const token =
        body.token && body.token !== maskSecret((previous["token"] as string) ?? "")
          ? body.token
          : previous["token"];
      if (!token) throw new BadRequestError("A WhatsApp access token is required");
      return {
        ...settings,
        channels: {
          ...channels,
          whatsapp: { token, phoneNumberId: body.phoneNumberId },
        },
      };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `WhatsApp channel updated (${body.phoneNumberId})`,
      req,
    });
    return ok(res, { saved: true });
  }),
);

/** Removes the organisation's WhatsApp credentials. */
router.delete(
  "/whatsapp",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
      delete channels.whatsapp;
      return { ...settings, channels };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: "WhatsApp channel removed",
      req,
    });
    return ok(res, { saved: true });
  }),
);

const razorpaySchema = z.object({
  keyId: z.string().min(8).max(100),
  keySecret: z.string().min(8).max(200),
  webhookSecret: z.string().min(8).max(200).optional(),
});

/** Saves the organisation's Razorpay payment credentials. */
router.put(
  "/razorpay",
  requireRole("company_admin"),
  validate(razorpaySchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof razorpaySchema>;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = (settings.channels ?? {}) as Record<string, unknown>;
      return {
        ...settings,
        channels: {
          ...channels,
          razorpay: {
            keyId: body.keyId,
            keySecret: body.keySecret,
            webhookSecret: body.webhookSecret ?? "",
          },
        },
      };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `Razorpay credentials updated (${body.keyId})`,
      req,
    });
    return ok(res, { saved: true });
  }),
);

/** Removes the organisation's Razorpay credentials. */
router.delete(
  "/razorpay",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
      delete channels.razorpay;
      return { ...settings, channels };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: "Razorpay credentials removed",
      req,
    });
    return ok(res, { saved: true });
  }),
);

/** WhatsApp Web pairing — the QR the operator scans with their phone. */
router.get(
  "/whatsapp/web",
  asyncHandler(async (req, res) => {
    return ok(res, webSessionStatus(req.auth!.organizationId));
  }),
);

router.post(
  "/whatsapp/web/connect",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const session = await connectWebSession(organizationId);
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `WhatsApp pairing started (${session.state})`,
      req,
    });
    return ok(res, session);
  }),
);

router.post(
  "/whatsapp/web/disconnect",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await disconnectWebSession(organizationId);
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: "WhatsApp device unlinked",
      req,
    });
    return ok(res, webSessionStatus(organizationId));
  }),
);

router.post(
  "/whatsapp/web/test",
  requireRole("company_admin"),
  validate(z.object({ to: z.string().min(5).max(200) })),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const result = await sendWhatsApp({
      organizationId,
      to: (req.body as { to: string }).to,
      body: "Traveldesk test — this number is now linked to your workspace. 🧳",
      template: "channel_test",
      userId: req.auth!.userId,
      relatedReference: "whatsapp-web-test",
    });
    return ok(res, result);
  }),
);

const testSchema = z.object({ to: z.string().min(5).max(200) });

/** Sends a real test email (or queues it honestly when no account is set). */
router.post(
  "/email/test",
  requireRole("company_admin"),
  validate(testSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const result = await sendEmail({
      organizationId,
      to: (req.body as z.infer<typeof testSchema>).to,
      subject: "Traveldesk test email",
      body: "This is a test email from your Traveldesk workspace. If you can read this, your email channel works.",
      template: "channel_test",
      userId: req.auth!.userId,
      relatedModule: "settings",
      relatedReference: "email-test",
    });
    return ok(res, result);
  }),
);

/** Sends a real test WhatsApp message (or queues it honestly). */
router.post(
  "/whatsapp/test",
  requireRole("company_admin"),
  validate(testSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const result = await sendWhatsApp({
      organizationId,
      to: (req.body as z.infer<typeof testSchema>).to,
      body: "This is a test message from your Traveldesk workspace — your WhatsApp channel is live. 🧳",
      template: "channel_test",
      userId: req.auth!.userId,
      relatedReference: "whatsapp-test",
    });
    return ok(res, result);
  }),
);

// ── SMS channel ───────────────────────────────────────────────────────────

const smsSchema = z.object({
  provider: z.enum(["msg91", "gupshup", "twilio"]),
  apiKey: z.string().min(4).max(200),
  userId: z.string().max(100).optional(),
  senderId: z.string().min(2).max(40),
});

/** Save SMS provider credentials. */
router.put(
  "/sms",
  requireRole("company_admin"),
  validate(smsSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof smsSchema>;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = (settings.channels ?? {}) as Record<string, unknown>;
      return {
        ...settings,
        channels: {
          ...channels,
          sms: {
            provider: body.provider,
            apiKey: body.apiKey,
            userId: body.userId ?? "",
            senderId: body.senderId,
          },
        },
      };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `SMS channel configured (${body.provider} · ${body.senderId})`,
      req,
    });
    return ok(res, { saved: true });
  }),
);

/** Remove SMS credentials. */
router.delete(
  "/sms",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
      delete channels.sms;
      return { ...settings, channels };
    });
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "settings",
      label: "SMS channel removed",
      req,
    });
    return ok(res, { saved: true });
  }),
);

/** Send a test SMS. */
router.post(
  "/sms/test",
  requireRole("company_admin"),
  validate(testSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const result = await sendSms({
      organizationId,
      to: (req.body as z.infer<typeof testSchema>).to,
      body: "This is a test SMS from your Traveldesk workspace — your SMS channel is live.",
      userId: req.auth!.userId,
      relatedModule: "settings",
      relatedReference: "sms-test",
    });
    return ok(res, result);
  }),
);

/** Send a single SMS to any number. */
router.post(
  "/sms/send",
  requireModulePermission("inbox", "create"),
  validate(z.object({ to: z.string().min(5).max(20), body: z.string().min(1).max(1600) })),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { to, body } = req.body as { to: string; body: string };
    const result = await sendSms({
      organizationId,
      to,
      body,
      userId: req.auth!.userId,
      relatedModule: "inbox",
      relatedReference: "sms-send",
    });
    return ok(res, result);
  }),
);

/** Send bulk SMS to a list of numbers. */
router.post(
  "/sms/bulk",
  requireModulePermission("campaigns", "create"),
  validate(
    z.object({
      numbers: z.array(z.string().min(5).max(20)).min(1).max(500),
      body: z.string().min(1).max(1600),
    }),
  ),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { numbers, body } = req.body as { numbers: string[]; body: string };
    const result = await sendBulkSms({
      organizationId,
      numbers,
      body,
      userId: req.auth!.userId,
      relatedModule: "campaigns",
      relatedReference: "sms-bulk",
    });
    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "campaigns",
      label: `Bulk SMS sent to ${numbers.length} numbers (${result.sent} sent, ${result.failed} failed)`,
      req,
    });
    return ok(res, result);
  }),
);

// ── Stripe channel ────────────────────────────────────────────────────────

const stripeSchema = z.object({
  secretKey: z.string().min(10).max(200),
  webhookSecret: z.string().max(200).optional(),
  publicKey: z.string().max(200).optional(),
});

router.put(
  "/stripe",
  requireRole("company_admin"),
  validate(stripeSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof stripeSchema>;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = (settings.channels ?? {}) as Record<string, unknown>;
      return {
        ...settings,
        channels: {
          ...channels,
          stripe: {
            secretKey: body.secretKey,
            webhookSecret: body.webhookSecret ?? "",
            publicKey: body.publicKey ?? "",
          },
        },
      };
    });
    await recordAudit({ organizationId, action: "Updated", moduleId: "settings", label: "Stripe channel configured", req });
    return ok(res, { saved: true });
  }),
);

router.delete(
  "/stripe",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
      delete channels.stripe;
      return { ...settings, channels };
    });
    await recordAudit({ organizationId, action: "Updated", moduleId: "settings", label: "Stripe channel removed", req });
    return ok(res, { saved: true });
  }),
);

// ── PayPal channel ────────────────────────────────────────────────────────

const paypalSchema = z.object({
  clientId: z.string().min(5).max(200),
  clientSecret: z.string().min(5).max(200),
  webhookId: z.string().max(200).optional(),
  env: z.enum(["sandbox", "production"]).default("sandbox"),
});

router.put(
  "/paypal",
  requireRole("company_admin"),
  validate(paypalSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof paypalSchema>;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = (settings.channels ?? {}) as Record<string, unknown>;
      return {
        ...settings,
        channels: {
          ...channels,
          paypal: {
            clientId: body.clientId,
            clientSecret: body.clientSecret,
            webhookId: body.webhookId ?? "",
            env: body.env,
          },
        },
      };
    });
    await recordAudit({ organizationId, action: "Updated", moduleId: "settings", label: `PayPal channel configured (${body.env})`, req });
    return ok(res, { saved: true });
  }),
);

router.delete(
  "/paypal",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    await writeOrgSettings(organizationId, (settings) => {
      const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
      delete channels.paypal;
      return { ...settings, channels };
    });
    await recordAudit({ organizationId, action: "Updated", moduleId: "settings", label: "PayPal channel removed", req });
    return ok(res, { saved: true });
  }),
);

export default router;
