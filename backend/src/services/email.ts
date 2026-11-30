import nodemailer, { type Transporter } from "nodemailer";
import { prisma } from "../lib/prisma";
import { stringifyJson } from "../lib/utils";
import { resolveEmailAccount } from "./channels";
import { getValidAccessToken } from "./oauth";
import { eventEmailSent } from "./timeline";

/**
 * Real email delivery with a safe fallback.
 *
 * When SMTP is configured (the organisation's own app-password account, or the
 * server env), mail goes out through nodemailer. When it is not, every message
 * is still written to the outbox table as "queued", so the UI always tells the
 * truth about what happened to an email.
 */
export async function smtpConfigured(organizationId?: string): Promise<boolean> {
  return Boolean(await resolveEmailAccount(organizationId));
}

/** Cache transporters per SMTP account so Gmail etc. stay alive between sends. */
const transporters = new Map<string, Transporter>();

function getTransporter(account: {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}): Transporter {
  const key = `${account.host}:${account.port}:${account.user}`;
  let transport = transporters.get(key);
  if (!transport) {
    transport = nodemailer.createTransport({
      host: account.host,
      port: account.port,
      secure: account.secure,
      auth: { user: account.user, pass: account.pass },
    });
    transporters.set(key, transport);
  }
  return transport;
}

export type OutboxEmail = {
  organizationId: string;
  to: string;
  subject: string;
  body: string;
  template?: string;
  userId?: string | null;
  relatedModule?: string | null;
  relatedReference?: string;
  /** Documents that travel with the mail (voucher, PO, invoice PDF). */
  attachments?: Array<{ filename: string; content: Buffer; contentType?: string }>;
};

/** Sends (or queues) an email and always records the outcome in the outbox. */
export async function sendEmail(input: OutboxEmail): Promise<{ status: string; id: string }> {
  const row = await prisma.emailOutbox.create({
    data: {
      organizationId: input.organizationId,
      channel: "email",
      to: input.to,
      subject: input.subject,
      body: input.body,
      template: input.template ?? null,
      userId: input.userId ?? null,
      relatedModule: input.relatedModule ?? null,
      relatedReference: input.relatedReference ?? "",
      status: "queued",
    },
  });

  const account = await resolveEmailAccount(input.organizationId);
  if (!account) {
    // No SMTP configured — try Gmail API (Google OAuth) then Microsoft Graph.
    const sent = await trySendViaOAuth(input, row.id);
    if (sent) return { status: "sent", id: row.id };
    return { status: "queued", id: row.id };
  }

  try {
    const info = await getTransporter(account).sendMail({
      from: account.from || account.user,
      to: input.to,
      subject: input.subject,
      text: input.body,
      ...(input.attachments?.length
        ? {
            attachments: input.attachments.map((file) => ({
              filename: file.filename,
              content: file.content,
              ...(file.contentType ? { contentType: file.contentType } : {}),
            })),
          }
        : {}),
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#17191a">\n${input.body
        .split("\n")
        .map((line) => `<p style="margin:0 0 8px">${escapeHtml(line) || "&nbsp;"}</p>`)
        .join("\n")}\n</div>`,
    });
    await prisma.emailOutbox.update({
      where: { id: row.id },
      data: { status: "sent", sentAt: new Date(), providerRef: info.messageId },
    });
    // Timeline: write an email event on the linked record when a module-linked
    // email is sent (invoice emails, quotation emails, campaign emails).
    if (input.relatedModule && input.relatedReference) {
      const record = await prisma.record.findFirst({
        where: {
          organizationId: input.organizationId,
          moduleId: input.relatedModule,
          reference: input.relatedReference,
          deletedAt: null,
        },
        select: { id: true },
      }).catch(() => null);
      if (record) {
        void eventEmailSent(
          input.organizationId,
          record.id,
          input.to,
          input.subject,
          "sent",
          input.userId ?? null,
          "System",
        );
      }
    }
    return { status: "sent", id: row.id };
  } catch (error) {
    await prisma.emailOutbox.update({
      where: { id: row.id },
      data: {
        status: "failed",
        error: error instanceof Error ? error.message : stringifyJson(error),
      },
    });
    return { status: "failed", id: row.id };
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Attempts to send via Gmail REST API (OAuth) or Microsoft Graph (OAuth),
 * in that order. Returns true if the message was delivered.
 *
 * Both APIs accept a base64url-encoded RFC 2822 message (Gmail) or a simple
 * JSON body (Graph). We use the simpler JSON format for Graph and the raw
 * message format for Gmail, keeping the implementation dependency-free.
 */
async function trySendViaOAuth(input: OutboxEmail, outboxId: string): Promise<boolean> {
  // --- Gmail API ---
  const googleToken = await getValidAccessToken(input.organizationId, "google").catch(() => null);
  if (googleToken) {
    try {
      const htmlBody = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#17191a">\n${input.body
        .split("\n")
        .map((line) => `<p style="margin:0 0 8px">${escapeHtml(line) || "&nbsp;"}</p>`)
        .join("\n")}\n</div>`;

      // Build a minimal RFC 2822 message.
      const rfc2822 = [
        `To: ${input.to}`,
        `Subject: ${input.subject}`,
        "MIME-Version: 1.0",
        'Content-Type: text/html; charset="UTF-8"',
        "",
        htmlBody,
      ].join("\r\n");

      const encoded = Buffer.from(rfc2822).toString("base64url");
      const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${googleToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw: encoded }),
        signal: AbortSignal.timeout(15_000),
      });

      if (response.ok) {
        const json = (await response.json()) as { id?: string };
        await prisma.emailOutbox.update({
          where: { id: outboxId },
          data: { status: "sent", sentAt: new Date(), providerRef: json.id ?? "gmail-oauth" },
        });
        return true;
      }
      const errText = await response.text().catch(() => "");
      throw new Error(`Gmail API ${response.status}: ${errText.slice(0, 200)}`);
    } catch (err) {
      await prisma.emailOutbox.update({
        where: { id: outboxId },
        data: { status: "failed", error: (err as Error).message },
      });
      return false;
    }
  }

  // --- Microsoft Graph API ---
  const msToken = await getValidAccessToken(input.organizationId, "microsoft").catch(() => null);
  if (msToken) {
    try {
      const payload = {
        message: {
          subject: input.subject,
          body: {
            contentType: "HTML",
            content: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#17191a">\n${input.body
              .split("\n")
              .map((line) => `<p style="margin:0 0 8px">${escapeHtml(line) || "&nbsp;"}</p>`)
              .join("\n")}\n</div>`,
          },
          toRecipients: [{ emailAddress: { address: input.to } }],
        },
        saveToSentItems: true,
      };

      const response = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${msToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15_000),
      });

      if (response.ok || response.status === 202) {
        await prisma.emailOutbox.update({
          where: { id: outboxId },
          data: { status: "sent", sentAt: new Date(), providerRef: "ms-graph-oauth" },
        });
        return true;
      }
      const errJson = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new Error(`Microsoft Graph ${response.status}: ${errJson?.error?.message ?? "send failed"}`);
    } catch (err) {
      await prisma.emailOutbox.update({
        where: { id: outboxId },
        data: { status: "failed", error: (err as Error).message },
      });
      return false;
    }
  }

  return false;
}
