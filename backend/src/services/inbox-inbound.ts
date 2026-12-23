import { prisma } from "../lib/prisma";
import { stringifyJson } from "../lib/utils";
import { createNotification } from "./notifications";
import { emitToOrg } from "../lib/socket";
import { fireWhatsAppReply, fireWorkflows } from "./automation";
import { nextReference } from "./records";
import { MODULES } from "../domain/modules";

/**
 * Inbound messages reach the shared inbox.
 *
 * Until now the inbox only recorded what the team sent — a customer's reply
 * went to whatever mailbox the SMTP account used and never came back. This
 * service takes an inbound email or WhatsApp message, finds the thread it
 * belongs to (by address, else by phone), and writes it as a real `in` message
 * so the next person who opens the customer sees the whole conversation.
 */

export type InboundChannel = "Email" | "WhatsApp";

export type InboundMessage = {
  organizationId: string;
  channel: InboundChannel;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  subject?: string;
  body: string;
  /** Provider-side id, used to ignore a webhook retry. */
  externalId?: string;
};

export type InboundResult = {
  conversationId: string;
  created: boolean;
  duplicate: boolean;
  recordId: string | null;
  firstInbound: boolean;
  messageId: string;
};

const clean = (value: unknown, max: number) =>
  String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);

/** Strips HTML so a rich email body reads like a message, not tags. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const normalisePhone = (value: string) => value.replace(/[^0-9]/g, "");

/**
 * Every WhatsApp conversation must show up in the leads module even when no
 * bot flow matched it. Finds the lead by phone/email (or the thread's existing
 * lead link) and creates a New lead for a first-time customer.
 */
async function ensureWhatsAppLead(input: {
  organizationId: string;
  conversationId?: string;
  existingRecordId?: string | null;
  name: string;
  email: string;
  phone: string;
  rawPhone: string;
  body: string;
}): Promise<{ lead: { id: string; name: string }; created: boolean } | null> {
  const leadModule = MODULES.find((module) => module.id === "leads");
  if (!leadModule) return null;

  if (input.existingRecordId) {
    const linked = await prisma.record.findFirst({
      where: {
        id: input.existingRecordId,
        organizationId: input.organizationId,
        moduleId: "leads",
        deletedAt: null,
      },
      select: { id: true, name: true },
    });
    if (linked) return { lead: linked, created: false };
  }

  const digits = input.phone.slice(-10);
  const matches: Array<Record<string, unknown>> = [];
  if (digits.length >= 7) matches.push({ phone: { contains: digits } });
  if (input.email) matches.push({ email: input.email });
  const existing = matches.length
    ? await prisma.record.findFirst({
        where: {
          organizationId: input.organizationId,
          moduleId: "leads",
          deletedAt: null,
          OR: matches,
        },
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true },
      })
    : null;
  if (existing) return { lead: existing, created: false };

  const reference = await nextReference(input.organizationId, leadModule);
  const created = await prisma.record.create({
    data: {
      organizationId: input.organizationId,
      moduleId: "leads",
      tab: "All leads",
      reference,
      name: input.name || "WhatsApp lead",
      detail: "WhatsApp conversation",
      destination: "",
      date: new Date().toISOString().slice(0, 10),
      amount: 0,
      status: "New",
      stage: "Warm",
      email: input.email,
      phone: input.rawPhone || input.phone,
      source: "WhatsApp",
      notes: `First message on WhatsApp:\n${input.body.slice(0, 1000)}`,
      extra: stringifyJson({
        autoCreated: true,
        ...(input.conversationId ? { whatsappConversationId: input.conversationId } : {}),
      }),
      meta: stringifyJson({ source: "whatsapp-inbox" }),
    },
    select: { id: true, name: true },
  });
  return { lead: created, created: true };
}

export async function recordInboundMessage(input: InboundMessage): Promise<InboundResult> {
  const body = clean(input.body, 8000);
  const email = clean(input.contactEmail, 160).toLowerCase();
  const phone = normalisePhone(clean(input.contactPhone, 40));
  const name = clean(input.contactName, 120) || email || phone || "Unknown contact";

  if (!body) throw new Error("Message body is empty");

  // A webhook retry must not create a second copy of the same message.
  if (input.externalId) {
    const existing = await prisma.message.findFirst({
      where: {
        conversation: { organizationId: input.organizationId },
        meta: { contains: `"externalId":${JSON.stringify(input.externalId)}` },
      },
      select: { conversationId: true, id: true, conversation: { select: { recordId: true } } },
    });
    if (existing) {
      return {
        conversationId: existing.conversationId,
        created: false,
        duplicate: true,
        recordId: existing.conversation.recordId,
        firstInbound: false,
        messageId: existing.id,
      };
    }
  }

  // Find the thread this message belongs to: same channel, same person.
  let conversation =
    phone || email
      ? await prisma.conversation.findFirst({
          where: {
            organizationId: input.organizationId,
            channel: input.channel,
            OR: [
              ...(email ? [{ contactEmail: email }] : []),
              ...(phone ? [{ contactPhone: { contains: phone.slice(-10) } }] : []),
            ],
          },
          orderBy: { lastMessageAt: "desc" },
        })
      : null;

  // Also link the thread to the record it is about, if the customer is on file.
  let linkedRecord =
    email || phone
      ? await prisma.record.findFirst({
          where: {
            organizationId: input.organizationId,
            deletedAt: null,
            ...(email ? { email } : { phone: { contains: phone.slice(-10) } }),
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true },
        })
      : null;

  // WhatsApp conversations always become (or link to) a lead, even without a
  // matching bot flow, so the sales team sees the enquiry immediately.
  let whatsappLead: { lead: { id: string; name: string }; created: boolean } | null = null;
  if (input.channel === "WhatsApp") {
    whatsappLead = await ensureWhatsAppLead({
      organizationId: input.organizationId,
      conversationId: conversation?.id,
      existingRecordId: conversation?.recordId,
      name,
      email,
      phone,
      rawPhone: clean(input.contactPhone, 40),
      body,
    }).catch((error) => {
      console.error("WhatsApp auto lead creation failed", error);
      return null;
    });
    if (whatsappLead) linkedRecord = { id: whatsappLead.lead.id, name: whatsappLead.lead.name };
  }

  let created = false;
  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        organizationId: input.organizationId,
        channel: input.channel,
        contactName: name,
        contactEmail: email,
        contactPhone: clean(input.contactPhone, 40),
        subject:
          clean(input.subject, 200) || (linkedRecord ? `Enquiry — ${linkedRecord.name}` : ""),
        status: "Open",
        recordId: linkedRecord?.id ?? null,
      },
    });
    created = true;
  }

  // Whether this is the customer's first reply, for the is_first_inbound condition.
  const priorInbound = await prisma.message.count({
    where: { conversationId: conversation.id, direction: "in" },
  });
  // A customer replying reopens a resolved thread, but must never unblock a
  // blocked contact or pull a thread out of the archive.
  const nextStatus =
    conversation.status === "Blocked" || conversation.status === "Archived"
      ? conversation.status
      : "Open";

  await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: "in",
        channel: input.channel,
        body,
        sentByName: name,
        meta: JSON.stringify({
          externalId: input.externalId ?? null,
          subject: clean(input.subject, 200),
        }),
      },
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        status: nextStatus,
        contactName:
          conversation.contactName === "Unknown contact" ? name : conversation.contactName,
        ...(conversation.recordId
          ? whatsappLead && conversation.recordId !== whatsappLead.lead.id
            ? { recordId: whatsappLead.lead.id }
            : {}
          : linkedRecord
            ? { recordId: linkedRecord.id }
            : {}),
      },
    }),
  ]);

  // Fetch the saved message to build a complete DTO for socket broadcast.
  const savedMessage = await prisma.message.findFirst({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
  });

  await createNotification({
    organizationId: input.organizationId,
    title: `New ${input.channel.toLowerCase()} message from ${name}`,
    body: body.slice(0, 160),
    moduleId: "inbox",
    recordId: conversation.id,
    level: "info",
  }).catch(() => undefined);

  if (whatsappLead?.created) {
    await createNotification({
      organizationId: input.organizationId,
      title: `New WhatsApp lead: ${whatsappLead.lead.name}`,
      body: `${[email, phone ? `+${phone}` : ""].filter(Boolean).join(" · ")} — ${body.slice(0, 120)}`.replace(/^ — /, ""),
      moduleId: "leads",
      recordId: whatsappLead.lead.id,
      level: "success",
    }).catch(() => undefined);
    void fireWorkflows({
      organizationId: input.organizationId,
      moduleId: "leads",
      recordId: whatsappLead.lead.id,
      event: "record.created",
      eventKey: `whatsapp-lead:${whatsappLead.lead.id}`,
    }).catch(() => undefined);
  }

  // Push live updates so every open inbox tab sees the new message immediately.
  if (savedMessage) {
    const messageDto = {
      id: savedMessage.id,
      conversationId: conversation.id,
      direction: "in",
      channel: input.channel,
      body,
      sentBy: name,
      createdAt: savedMessage.createdAt.toISOString(),
      delivery: null,
    };
    emitToOrg(input.organizationId, "message:new", messageDto);
  }

  if (created) {
    emitToOrg(input.organizationId, "conversation:new", {
      id: conversation.id,
      channel: input.channel,
      contactName: name,
      contactEmail: email,
      contactPhone: input.contactPhone ?? "",
      subject: conversation.subject,
      status: "Open",
      assignedTo: null,
      lastMessageAt: conversation.lastMessageAt.toISOString(),
      preview: body.slice(0, 120),
      messageCount: 1,
    });
  } else {
    emitToOrg(input.organizationId, "conversation:updated", {
      id: conversation.id,
      status: nextStatus,
      lastMessageAt: new Date().toISOString(),
      preview: body.slice(0, 120),
      ...(whatsappLead ? { recordId: whatsappLead.lead.id } : {}),
    });
  }

  if (input.channel === "WhatsApp" && savedMessage) {
    void fireWhatsAppReply({
      organizationId: input.organizationId,
      conversationId: conversation.id,
      recordId: conversation.recordId ?? linkedRecord?.id ?? null,
      contactName: name,
      phone: phone || input.contactPhone || "",
      text: body,
      messageId: input.externalId ?? savedMessage.id,
      firstInbound: priorInbound === 0,
    }).catch(() => undefined);
  }

  return {
    conversationId: conversation.id,
    created,
    duplicate: false,
    recordId: whatsappLead?.lead.id ?? conversation.recordId ?? linkedRecord?.id ?? null,
    firstInbound: priorInbound === 0,
    messageId: savedMessage?.id ?? "",
  };
}
