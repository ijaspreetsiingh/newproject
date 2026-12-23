import { prisma } from "../lib/prisma";
import { resolveWhatsAppAccount } from "./channels";
import { sendViaWebSession, sendViaWebSessionMedia, webSessionStatus } from "./whatsapp-web";
import { getUploadStorage } from "./upload-storage";

/** Interactive WhatsApp message payload (Meta Cloud API buttons or list). */
export type WhatsAppInteractive =
  | {
      type: "buttons";
      body: string;
      buttons: Array<{ id: string; title: string }>;
    }
  | {
      type: "list";
      body: string;
      buttonText?: string;
      options: Array<{ id: string; title: string; description?: string }>;
    };

export async function whatsappConfigured(organizationId?: string): Promise<boolean> {
  return Boolean(await resolveWhatsAppAccount(organizationId));
}

const trimTo = (value: string, max: number) => value.trim().slice(0, max);

/** Text version shown in the inbox, on WhatsApp Web and as Cloud API fallback. */
export function interactiveFallbackBody(interactive: WhatsAppInteractive): string {
  if (interactive.type === "buttons") {
    const choices = interactive.buttons
      .map((button, index) => `${index + 1}. ${button.title}`)
      .join("\n");
    return `${interactive.body}${choices ? `\n\n${choices}` : ""}`;
  }
  const rows = interactive.options
    .map((option, index) => `${index + 1}. ${option.title}`)
    .join("\n");
  return `${interactive.body}${rows ? `\n\n${rows}` : ""}`;
}

function interactivePayload(
  interactive: WhatsAppInteractive,
  msisdn: string,
): Record<string, unknown> {
  if (interactive.type === "buttons") {
    return {
      messaging_product: "whatsapp",
      to: msisdn,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: trimTo(interactive.body, 1024) },
        action: {
          buttons: interactive.buttons.slice(0, 3).map((button, index) => ({
            type: "reply",
            reply: {
              id: trimTo(button.id || `btn-${index}`, 256),
              title: trimTo(button.title, 20) || `Option ${index + 1}`,
            },
          })),
        },
      },
    };
  }
  return {
    messaging_product: "whatsapp",
    to: msisdn,
    type: "interactive",
    interactive: {
      type: "list",
      body: { text: trimTo(interactive.body, 1024) },
      action: {
        button: trimTo(interactive.buttonText || "Select one", 20) || "Select one",
        sections: [
          {
            title: "Options",
            rows: interactive.options.slice(0, 10).map((option, index) => ({
              id: trimTo(option.id || `row-${index}`, 200),
              title: trimTo(option.title, 24) || `Option ${index + 1}`,
              ...(option.description?.trim()
                ? { description: trimTo(option.description, 72) }
                : {}),
            })),
          },
        ],
      },
    },
  };
}

/**
 * WhatsApp Business Cloud API (Meta Graph) with the same honesty model as
 * email: when credentials exist (the organisation's own token, or server env)
 * the message is delivered for real, otherwise it is recorded as "queued" so
 * the UI never lies about a send.
 */
export async function sendWhatsApp(input: {
  organizationId: string;
  to: string;
  body: string;
  /** Interactive buttons/list for chat flows. Falls back to numbered text. */
  interactive?: WhatsAppInteractive;
  template?: string;
  /** Approved Meta template name — required for messages sent outside the 24-hour session window. */
  templateName?: string;
  templateLanguage?: string;
  /** Values for {{1}}, {{2}}… body placeholders in the template. */
  templateParameters?: string[];
  userId?: string | null;
  relatedReference?: string;
}): Promise<{ status: string; id: string; providerRef?: string }> {
  const outboundBody =
    input.body.trim() || (input.interactive ? interactiveFallbackBody(input.interactive) : "");
  const row = await prisma.emailOutbox.create({
    data: {
      organizationId: input.organizationId,
      channel: "whatsapp",
      to: input.to,
      subject: "",
      body: outboundBody,
      template: input.template ?? null,
      userId: input.userId ?? null,
      relatedReference: input.relatedReference ?? "",
      status: "queued",
    },
  });

  // A scanned WhatsApp Web session is the number the agency actually answers
  // customers on, so it wins over Cloud API credentials when both exist.
  if (webSessionStatus(input.organizationId).linked) {
    try {
      // WhatsApp Web sends the numbered text version; Cloud API sends native buttons/list.
      const sent = await sendViaWebSession(input.organizationId, input.to, outboundBody);
      await prisma.emailOutbox.update({
        where: { id: row.id },
        data: { status: "sent", sentAt: new Date(), providerRef: sent.id },
      });
      return { status: "sent", id: row.id, providerRef: sent.id ?? undefined };
    } catch (error) {
      await prisma.emailOutbox.update({
        where: { id: row.id },
        data: { status: "failed", error: error instanceof Error ? error.message : String(error) },
      });
      return { status: "failed", id: row.id };
    }
  }

  const account = await resolveWhatsAppAccount(input.organizationId);
  if (!account) return { status: "queued", id: row.id };

  try {
    // Meta stores numbers without "+".
    const msisdn = input.to.replace(/[^\d]/g, "");
    const templateName = input.templateName?.trim();
    /* Business-initiated messages outside Meta's 24-hour customer service
       window must use an approved template. When the caller names one, send it
       as a template; otherwise send the free-form body (or interactive message). */
    const textPayload = {
      messaging_product: "whatsapp",
      to: msisdn,
      type: "text",
      text: { body: outboundBody },
    };
    const templatePayload = templateName
      ? {
          messaging_product: "whatsapp",
          to: msisdn,
          type: "template",
          template: {
            name: templateName,
            language: { code: input.templateLanguage?.trim() || "en" },
            ...(input.templateParameters?.length
              ? {
                  components: [
                    {
                      type: "body",
                      parameters: input.templateParameters.map((value) => ({
                        type: "text",
                        text: value || "—",
                      })),
                    },
                  ],
                }
              : {}),
          },
        }
      : null;
    const firstPayload =
      templatePayload ??
      (input.interactive ? interactivePayload(input.interactive, msisdn) : textPayload);

    const callApi = (payload: Record<string, unknown>) =>
      fetch(`https://graph.facebook.com/v20.0/${account.phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${account.token}`,
        },
        body: JSON.stringify(payload),
      });

    let response = await callApi(firstPayload);
    type MetaResponse = {
      messages?: Array<{ id: string }>;
      error?: { code?: number; message?: string };
    } | null;
    let payload = (await response.json().catch(() => null)) as MetaResponse;

    // If Meta rejects an interactive message (for example a number that cannot
    // receive them), retry once as plain numbered text so the customer still
    // gets the question and the bot can continue.
    if (!response.ok && input.interactive && !templatePayload) {
      response = await callApi(textPayload);
      payload = (await response.json().catch(() => null)) as MetaResponse;
    }

    if (!response.ok) {
      let detail = payload?.error?.message ?? `WhatsApp API returned ${response.status}`;
      const code = payload?.error?.code;
      if (code === 131047 || /24[ -]?hour|re-engagement|outside.*window/i.test(detail)) {
        detail += " — the 24-hour customer service window is closed. Use an approved WhatsApp template to start the conversation.";
      }
      await prisma.emailOutbox.update({
        where: { id: row.id },
        data: { status: "failed", error: detail },
      });
      return { status: "failed", id: row.id };
    }

    await prisma.emailOutbox.update({
      where: { id: row.id },
      data: { status: "sent", sentAt: new Date(), providerRef: payload?.messages?.[0]?.id },
    });
    return { status: "sent", id: row.id, providerRef: payload?.messages?.[0]?.id };
  } catch (error) {
    await prisma.emailOutbox.update({
      where: { id: row.id },
      data: { status: "failed", error: error instanceof Error ? error.message : String(error) },
    });
    return { status: "failed", id: row.id };
  }
}

/** Sends a CRM attachment through the linked WhatsApp Web session or Cloud API. */
export async function sendWhatsAppMedia(input: {
  organizationId: string;
  to: string;
  attachmentId: string;
  caption?: string;
}): Promise<{ status: string; providerRef?: string; error?: string }> {
  const attachment = await prisma.attachment.findFirst({ where: { id: input.attachmentId, organizationId: input.organizationId, moduleId: "inbox" } });
  if (!attachment) throw new Error("Conversation attachment not found");
  let bytes: Buffer;
  try {
    const file = await getUploadStorage().get(attachment.storedName);
    bytes = file.body;
  } catch (error) {
    return { status: "failed", error: error instanceof Error ? error.message : "Attachment file could not be read from storage" };
  }
  // The scanned WhatsApp Web session is the number the agency actually uses,
  // so media goes through it first when linked.
  if (webSessionStatus(input.organizationId).linked) {
    try {
      const sent = await sendViaWebSessionMedia(input.organizationId, input.to, {
        data: bytes,
        mimetype: attachment.mimeType,
        fileName: attachment.filename,
        caption: input.caption,
      });
      return { status: "sent", providerRef: sent.id ?? undefined };
    } catch (error) {
      return { status: "failed", error: error instanceof Error ? error.message : String(error) };
    }
  }
  const account = await resolveWhatsAppAccount(input.organizationId);
  if (!account) return { status: "queued", error: "WhatsApp Cloud API is not configured; attachment is stored in this conversation." };
  const uploadForm = new FormData();
  uploadForm.set("messaging_product", "whatsapp");
  uploadForm.set("type", attachment.mimeType);
  uploadForm.set("file", new Blob([bytes], { type: attachment.mimeType }), attachment.filename);
  const base = `https://graph.facebook.com/v20.0/${account.phoneNumberId}`;
  const uploadedResponse = await fetch(`${base}/media`, { method: "POST", headers: { Authorization: `Bearer ${account.token}` }, body: uploadForm });
  const uploaded = await uploadedResponse.json().catch(() => null) as { id?: string; error?: { message?: string } } | null;
  if (!uploadedResponse.ok || !uploaded?.id) return { status: "failed", error: uploaded?.error?.message ?? `WhatsApp media upload failed (${uploadedResponse.status})` };
  const kind = attachment.mimeType.startsWith("image/") ? "image" : attachment.mimeType.startsWith("audio/") ? "audio" : attachment.mimeType.startsWith("video/") ? "video" : "document";
  const media: Record<string, unknown> = { id: uploaded.id };
  if (input.caption && kind !== "audio") media.caption = input.caption;
  if (kind === "document") media.filename = attachment.filename;
  const sentResponse = await fetch(`${base}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${account.token}` },
    body: JSON.stringify({ messaging_product: "whatsapp", to: input.to.replace(/[^\d]/g, ""), type: kind, [kind]: media }),
  });
  const sent = await sentResponse.json().catch(() => null) as { messages?: Array<{ id: string }>; error?: { message?: string } } | null;
  if (!sentResponse.ok) return { status: "failed", error: sent?.error?.message ?? `WhatsApp send failed (${sentResponse.status})` };
  return { status: "sent", providerRef: sent?.messages?.[0]?.id };
}
