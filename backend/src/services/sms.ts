/**
 * SMS delivery service.
 *
 * Supports MSG91 (India), Gupshup (India/APAC), and Twilio (global).
 * Provider is selected by the first fully-configured credentials that exist:
 *   org settings > server env > queue only
 *
 * Every send is recorded in the MessageLog. When no provider is configured
 * the message is written as "queued" so nothing is lost.
 */
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { parseJson, cuid } from "../lib/utils";

export type SmsProvider = "msg91" | "gupshup" | "twilio" | "none";

export type SmsCredentials = {
  provider: SmsProvider;
  apiKey: string;
  /** MSG91: not needed · Gupshup: userId · Twilio: accountSid */
  userId?: string;
  /** MSG91: sender ID (6-char) · Gupshup: source number · Twilio: from number */
  senderId: string;
};

export type SmsSendResult = {
  status: "sent" | "queued" | "failed";
  provider: SmsProvider | "none";
  externalId?: string;
  error?: string;
};

/** Load SMS credentials: org-level settings beat server env. */
export async function resolveSmsCredentials(
  organizationId?: string,
): Promise<SmsCredentials | null> {
  // 1 — org settings
  if (organizationId) {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { settings: true },
    });
    const parsed = parseJson<{ channels?: { sms?: Record<string, string> } }>(
      org?.settings ?? "{}",
      {},
    );
    const sms = parsed.channels?.sms;
    if (sms?.apiKey && sms?.provider && sms?.senderId) {
      return {
        provider: sms.provider as SmsProvider,
        apiKey: sms.apiKey,
        userId: sms.userId,
        senderId: sms.senderId,
      };
    }
  }

  // 2 — server env
  if (env.SMS_PROVIDER && env.SMS_API_KEY && env.SMS_SENDER_ID) {
    return {
      provider: env.SMS_PROVIDER as SmsProvider,
      apiKey: env.SMS_API_KEY,
      userId: env.SMS_USER_ID || undefined,
      senderId: env.SMS_SENDER_ID,
    };
  }

  return null;
}

/** Send a single SMS through the configured provider. */
export async function sendSms(params: {
  organizationId?: string;
  to: string; // E.164 or local format
  body: string;
  userId?: string;
  relatedModule?: string;
  relatedReference?: string;
}): Promise<SmsSendResult> {
  const creds = await resolveSmsCredentials(params.organizationId);

  // Always persist the outgoing message so nothing is silently lost.
  const logId = cuid();
  await prisma.messageLog.create({
    data: {
      id: logId,
      organizationId: params.organizationId ?? "system",
      channel: "SMS",
      direction: "out",
      toAddress: params.to,
      body: params.body,
      status: "queued",
      template: null,
      relatedModule: params.relatedModule ?? null,
      relatedReference: params.relatedReference ?? null,
      createdById: params.userId ?? null,
    },
  });

  if (!creds) {
    return { status: "queued", provider: "none" };
  }

  try {
    let result: SmsSendResult;
    if (creds.provider === "msg91") {
      result = await sendViaMSG91(creds, params.to, params.body);
    } else if (creds.provider === "gupshup") {
      result = await sendViaGupshup(creds, params.to, params.body);
    } else if (creds.provider === "twilio") {
      result = await sendViaTwilio(creds, params.to, params.body);
    } else {
      result = { status: "queued", provider: "none" };
    }

    await prisma.messageLog.update({
      where: { id: logId },
      data: {
        status: result.status,
        externalId: result.externalId ?? null,
        errorMessage: result.error ?? null,
      },
    });
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await prisma.messageLog.update({
      where: { id: logId },
      data: { status: "failed", errorMessage: msg },
    });
    return { status: "failed", provider: creds.provider, error: msg };
  }
}

// ── Provider adapters ─────────────────────────────────────────────────────

async function sendViaMSG91(
  creds: SmsCredentials,
  to: string,
  body: string,
): Promise<SmsSendResult> {
  // MSG91 HTTP API v5
  const mobile = to.replace(/[^0-9]/g, "");
  const url = "https://api.msg91.com/api/v5/flow/";
  const payload = {
    template_id: "", // For promotional/transactional we use the basic sms endpoint
    sender: creds.senderId,
    mobiles: mobile,
    VAR1: body,
  };

  // Use the simpler SMS send endpoint for non-template messages
  const smsUrl = `https://api.msg91.com/api/sendhttp.php?authkey=${creds.apiKey}&mobiles=${mobile}&message=${encodeURIComponent(body)}&sender=${creds.senderId}&route=4&country=91`;

  const resp = await fetch(smsUrl);
  const text = await resp.text();

  if (!resp.ok || text.startsWith("ERROR")) {
    return { status: "failed", provider: "msg91", error: text };
  }
  return { status: "sent", provider: "msg91", externalId: text.trim() };
}

async function sendViaGupshup(
  creds: SmsCredentials,
  to: string,
  body: string,
): Promise<SmsSendResult> {
  const mobile = to.replace(/[^0-9+]/g, "");
  const params = new URLSearchParams({
    userid: creds.userId ?? "",
    password: "", // Gupshup uses API key in header
    send_to: mobile,
    msg: body,
    v: "1.1",
    format: "text",
    auth_scheme: "plain",
    msg_type: "TEXT",
    method: "sendMessage",
  });

  const resp = await fetch(`https://api.gupshup.io/sm/api/v1/msg`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      apiKey: creds.apiKey,
    },
    body: params.toString(),
  });
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;

  if (!resp.ok || (data.response as Record<string, unknown>)?.status === "error") {
    return {
      status: "failed",
      provider: "gupshup",
      error: JSON.stringify(data),
    };
  }
  return {
    status: "sent",
    provider: "gupshup",
    externalId: String((data.response as Record<string, unknown>)?.id ?? ""),
  };
}

async function sendViaTwilio(
  creds: SmsCredentials,
  to: string,
  body: string,
): Promise<SmsSendResult> {
  const accountSid = creds.userId ?? "";
  const authToken = creds.apiKey;
  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const params = new URLSearchParams({
    To: to,
    From: creds.senderId,
    Body: body,
  });

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
    },
    body: params.toString(),
  });
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;

  if (!resp.ok) {
    return {
      status: "failed",
      provider: "twilio",
      error: String(data.message ?? resp.statusText),
    };
  }
  return {
    status: "sent",
    provider: "twilio",
    externalId: String(data.sid ?? ""),
  };
}

/** Send a bulk SMS to multiple numbers. Returns per-number results. */
export async function sendBulkSms(params: {
  organizationId?: string;
  numbers: string[];
  body: string;
  userId?: string;
  relatedModule?: string;
  relatedReference?: string;
}): Promise<{ sent: number; failed: number; queued: number }> {
  const results = await Promise.allSettled(
    params.numbers.map((to) =>
      sendSms({
        organizationId: params.organizationId,
        to,
        body: params.body,
        userId: params.userId,
        relatedModule: params.relatedModule,
        relatedReference: params.relatedReference,
      }),
    ),
  );

  let sent = 0;
  let failed = 0;
  let queued = 0;
  for (const r of results) {
    if (r.status === "rejected") {
      failed++;
    } else if (r.value.status === "sent") {
      sent++;
    } else if (r.value.status === "failed") {
      failed++;
    } else {
      queued++;
    }
  }
  return { sent, failed, queued };
}
