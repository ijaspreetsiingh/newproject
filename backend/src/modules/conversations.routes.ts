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
import { recordEvent } from "../services/timeline";
import { sendEmail } from "../services/email";
import { sendWhatsApp, sendWhatsAppMedia } from "../services/whatsapp";
import { sendSms } from "../services/sms";
import { emitToOrg } from "../lib/socket";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("inbox", "view"));

const conversationSchema = z.object({
  channel: z.string().max(40).default("Shared inbox"),
  contactName: z.string().min(1).max(120),
  contactEmail: z.string().max(160).optional(),
  contactPhone: z.string().max(40).optional(),
  subject: z.string().max(200).optional(),
  recordId: z.string().max(60).optional(),
  assignedTo: z.string().max(120).optional(),
});

const messageSchema = z.object({
  body: z.string().max(4000).optional(),
  attachmentId: z.string().max(80).optional(),
  channel: z.string().max(40).optional(),
  direction: z.enum(["in", "out"]).default("out"),
  templateId: z.string().max(60).optional(),
}).refine((value) => Boolean(value.body?.trim() || value.attachmentId), { message: "Write a message or attach a file" });
const noteSchema = z.object({ body: z.string().trim().min(1).max(4000) });

const templateSchema = z.object({
  channel: z.string().max(40).default("Shared inbox"),
  name: z.string().min(1).max(120),
  body: z.string().min(1).max(4000),
  /** WhatsApp template review state shown beside the template. */
  status: z.enum(["draft", "pending", "approved", "rejected", "archived"]).optional(),
  category: z.enum(["marketing", "utility", "authentication", "follow-up", "reminder", "payment"]).optional(),
  language: z.string().max(10).optional(),
  headerText: z.string().max(200).optional(),
  footerText: z.string().max(200).optional(),
  /** Up to three quick-reply / URL buttons. */
  buttons: z
    .array(
      z.object({
        type: z.enum(["QUICK_REPLY", "URL", "PHONE_NUMBER"]),
        text: z.string().min(1).max(60),
        value: z.string().max(300).optional(),
      }),
    )
    .max(3)
    .optional(),
  /** Example values for {{1}}, {{2}} placeholders. */
  variables: z.array(z.string().max(120)).max(20).optional(),
});

const conversationDto = (c: {
  id: string;
  channel: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  subject: string;
  status: string;
  assignedTo: string | null;
  recordId?: string | null;
  lastMessageAt: Date;
  messages?: Array<{ body: string; direction: string }>;
  _count?: { messages: number };
}) => ({
  id: c.id,
  channel: c.channel,
  contactName: c.contactName,
  contactEmail: c.contactEmail,
  contactPhone: c.contactPhone,
  subject: c.subject,
  status: c.status,
  assignedTo: c.assignedTo,
  recordId: c.recordId ?? null,
  lastMessageAt: c.lastMessageAt.toISOString(),
  preview: c.messages?.[0]?.body ?? "",
  /** Direction of the newest message — "in" means the customer is waiting on a reply. */
  lastDirection: c.messages?.[0]?.direction ?? null,
  messageCount: c._count?.messages ?? c.messages?.length ?? 0,
});

/** Shared inbox conversation list. */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { channel, status, search, assignedTo } = req.query as Record<string, string | undefined>;
    const where: Prisma.ConversationWhereInput = { organizationId: req.auth!.organizationId };
    if (channel) where.channel = channel;
    if (status) where.status = status;
    if (assignedTo) where.assignedTo = assignedTo;
    if (search) {
      where.OR = [
        { contactName: { contains: search } },
        { contactEmail: { contains: search } },
        { subject: { contains: search } },
      ];
    }

    const p = getPagination(req.query as Record<string, unknown>, 30);
    const [items, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        orderBy: { lastMessageAt: "desc" },
        skip: p.skip,
        take: p.take,
        include: {
          messages: { where: { direction: { not: "internal" } }, orderBy: { createdAt: "desc" }, take: 1 },
          _count: { select: { messages: true } },
        },
      }),
      prisma.conversation.count({ where }),
    ]);

    return ok(res, paginated(items.map(conversationDto), total, p));
  }),
);

/** Channel counters for the inbox sidebar. */
router.get(
  "/channels",
  asyncHandler(async (req, res) => {
    const rows = await prisma.conversation.groupBy({
      by: ["channel"],
      where: { organizationId: req.auth!.organizationId },
      _count: { _all: true },
    });
    return ok(
      res,
      rows.map((r) => ({ channel: r.channel, count: r._count._all })),
    );
  }),
);

router.get("/:id/notes", asyncHandler(async (req, res) => {
  const conversation = await prisma.conversation.findFirst({ where: { id: req.params.id, organizationId: req.auth!.organizationId }, select: { id: true } });
  if (!conversation) throw new NotFoundError("Conversation");
  const notes = await prisma.message.findMany({ where: { conversationId: conversation.id, direction: "internal" }, orderBy: { createdAt: "desc" } });
  return ok(res, notes.map((note) => ({ id: note.id, body: note.body, sentBy: note.sentByName, createdAt: note.createdAt.toISOString() })));
}));

router.post("/:id/notes", validate(noteSchema), asyncHandler(async (req, res) => {
  const conversation = await prisma.conversation.findFirst({ where: { id: req.params.id, organizationId: req.auth!.organizationId } });
  if (!conversation) throw new NotFoundError("Conversation");
  const { body } = req.body as z.infer<typeof noteSchema>;
  const note = await prisma.message.create({ data: { conversationId: conversation.id, direction: "internal", channel: "Internal", body, sentById: req.auth!.userId, sentByName: req.auth!.name } });
  if (conversation.recordId) {
    void recordEvent({
      organizationId: req.auth!.organizationId,
      recordId: conversation.recordId,
      type: "note",
      body: `Internal note · ${conversation.channel}`,
      meta: { conversationId: conversation.id, note: body.slice(0, 500) },
      actorId: req.auth!.userId,
      actorName: req.auth!.name,
    });
  }
  return created(res, { id: note.id, body: note.body, sentBy: note.sentByName, createdAt: note.createdAt.toISOString() });
}));

/** Full thread with messages. */
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
      include: { messages: { where: { direction: { not: "internal" } }, orderBy: { createdAt: "asc" } } },
    });
    if (!conversation) throw new NotFoundError("Conversation");
    return ok(res, {
      ...conversationDto(conversation),
      // Thread messages are oldest-first here, so the newest is the last element.
      lastDirection: conversation.messages[conversation.messages.length - 1]?.direction ?? null,
      messages: conversation.messages.map((m) => ({
        id: m.id,
        direction: m.direction,
        channel: m.channel,
        body: m.body,
        meta: (() => { try { return JSON.parse(m.meta) as Record<string, unknown>; } catch { return {}; } })(),
        sentBy: m.sentByName,
        createdAt: m.createdAt.toISOString(),
        delivery: (() => { try { return (JSON.parse(m.meta) as { delivery?: string }).delivery ?? null; } catch { return null; } })(),
      })),
    });
  }),
);

router.post(
  "/",
  validate(conversationSchema),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.create({
      data: {
        organizationId: req.auth!.organizationId,
        ...(req.body as z.infer<typeof conversationSchema>),
      },
    });
    const dto = conversationDto(conversation);
    // Notify every member of this org so their sidebar updates live.
    emitToOrg(req.auth!.organizationId, "conversation:new", dto);
    return created(res, dto);
  }),
);

/**
 * Appends a message to a thread. Outbound email/WhatsApp messages are
 * delivered for real (SMTP / WhatsApp Cloud API) and every delivery attempt
 * is recorded in the outbox so the timeline always shows the truth.
 * The new message is also broadcast over socket.io so every open inbox tab
 * receives it instantly without polling.
 */
router.post(
  "/:id/messages",
  validate(messageSchema),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!conversation) throw new NotFoundError("Conversation");
    if (conversation.status === "Blocked" && (req.body as { direction?: string }).direction !== "in") {
      throw new BadRequestError("This contact is blocked; outbound messages are disabled.");
    }

    const body = req.body as z.infer<typeof messageSchema>;
    const channel = body.channel ?? conversation.channel;
    const attachment = body.attachmentId ? await prisma.attachment.findFirst({ where: { id: body.attachmentId, organizationId: req.auth!.organizationId, moduleId: "inbox" } }) : null;
    if (body.attachmentId && !attachment) throw new NotFoundError("Conversation attachment");
    if (attachment && channel !== "WhatsApp") throw new BadRequestError("Attachments are currently supported for WhatsApp conversations only");
    const messageBody = body.body?.trim() || (attachment ? `📎 ${attachment.filename}` : "");

    // Deliver outbound email / WhatsApp traffic through the real providers.
    let delivery: { status: string } | null = null;
    let mediaResult: { status: string; providerRef?: string; error?: string } | null = null;
    if (body.direction === "out" && attachment) {
      mediaResult = await sendWhatsAppMedia({ organizationId: req.auth!.organizationId, to: conversation.contactPhone, attachmentId: attachment.id, caption: body.body });
      delivery = { status: mediaResult.status };
    } else if (body.direction === "out" && !body.templateId) {
      const to =
        channel === "WhatsApp" || channel === "SMS"
          ? conversation.contactPhone
          : conversation.contactEmail;
      const toAddress = to ?? "";
      if (toAddress) {
        if (channel === "Email") {
          delivery = await sendEmail({
            organizationId: req.auth!.organizationId,
            to: toAddress,
            subject: conversation.subject,
            body: messageBody,
            template: body.templateId ?? undefined,
            userId: req.auth!.userId,
            relatedModule: "inbox",
            relatedReference: conversation.id,
          });
        } else if (channel === "WhatsApp") {
          delivery = await sendWhatsApp({
            organizationId: req.auth!.organizationId,
            to: toAddress,
            body: messageBody,
            userId: req.auth!.userId,
            relatedReference: conversation.id,
          });
        } else if (channel === "SMS") {
          delivery = await sendSms({
            organizationId: req.auth!.organizationId,
            to: toAddress,
            body: messageBody,
            userId: req.auth!.userId,
            relatedModule: "inbox",
            relatedReference: conversation.id,
          });
        }
      }
    }

    const [message] = await Promise.all([
      prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: body.direction,
          channel,
          body: messageBody,
          ...(attachment ? { meta: JSON.stringify({ attachmentId: attachment.id, filename: attachment.filename, mimeType: attachment.mimeType, providerRef: mediaResult?.providerRef, delivery: mediaResult?.status, error: mediaResult?.error }) } : {}),
          templateId: body.templateId,
          sentById: req.auth!.userId,
          sentByName: req.auth!.name,
        },
      }),
      prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date(), status: "In progress" },
      }),
    ]);

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "MessageSent",
      moduleId: "inbox",
      recordId: conversation.id,
      label: attachment ? `Attachment sent to ${conversation.contactName}` : `Message sent to ${conversation.contactName}`,
      meta: delivery ? { delivery: delivery.status, channel, ...(mediaResult?.error ? { deliveryError: mediaResult.error } : {}) } : undefined,
      req,
    });

    // When the thread is linked to a CRM record, mirror the exchange onto that
    // record's timeline so the customer history stays in one place.
    if (conversation.recordId) {
      void recordEvent({
        organizationId: req.auth!.organizationId,
        recordId: conversation.recordId,
        type: channel === "Email" ? "email" : channel === "WhatsApp" ? "whatsapp" : "note",
        body: `${body.direction === "in" ? "Message received" : "Message sent"} · ${conversation.channel}`,
        meta: { conversationId: conversation.id, channel, direction: body.direction },
        actorId: req.auth!.userId,
        actorName: req.auth!.name,
      });
    }

    const messageDto = {
      id: message.id,
      conversationId: conversation.id,
      direction: message.direction,
      channel: message.channel,
      body: message.body,
      meta: attachment ? { attachmentId: attachment.id, filename: attachment.filename, mimeType: attachment.mimeType, delivery: mediaResult?.status, error: mediaResult?.error } : {},
      sentBy: message.sentByName,
      createdAt: message.createdAt.toISOString(),
      delivery: delivery?.status ?? null,
    };

    // Push the new message + updated conversation preview to all org members.
    emitToOrg(req.auth!.organizationId, "message:new", messageDto);
    emitToOrg(req.auth!.organizationId, "conversation:updated", {
      id: conversation.id,
      status: "In progress",
      lastMessageAt: new Date().toISOString(),
      preview: messageBody.slice(0, 120),
    });

    return created(res, messageDto);
  }),
);

router.patch(
  "/:id",
  validate(
    z.object({
      status: z.string().max(40).optional(),
      assignedTo: z.string().max(120).nullable().optional(),
      recordId: z.string().max(60).nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!conversation) throw new NotFoundError("Conversation");
    const body = req.body as {
      status?: string;
      assignedTo?: string | null;
      recordId?: string | null;
    };
    const updated = await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.assignedTo !== undefined ? { assignedTo: body.assignedTo } : {}),
        ...(body.recordId !== undefined ? { recordId: body.recordId } : {}),
      },
    });
    const dto = conversationDto(updated);
    emitToOrg(req.auth!.organizationId, "conversation:updated", dto);
    return ok(res, dto);
  }),
);

/** Message templates. */
router.get(
  "/templates/list",
  asyncHandler(async (req, res) => {
    const channel = req.query.channel as string | undefined;
    const templates = await prisma.messageTemplate.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        ...(channel ? { channel } : {}),
      },
      orderBy: { createdAt: "asc" },
    });
    return ok(res, templates);
  }),
);

router.post(
  "/templates",
  validate(templateSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof templateSchema>;
    const template = await prisma.messageTemplate.create({
      data: {
        organizationId: req.auth!.organizationId,
        channel: body.channel,
        name: body.name,
        body: body.body,
        status: body.status ?? "draft",
        category: body.category ?? "marketing",
        language: body.language ?? "en",
        headerText: body.headerText ?? "",
        footerText: body.footerText ?? "",
        buttons: JSON.stringify(body.buttons ?? []),
        variables: JSON.stringify(body.variables ?? []),
      },
    });
    return created(res, template);
  }),
);

/** Edits a template, including its approval state after a provider review. */
router.patch(
  "/templates/:templateId",
  validate(templateSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.messageTemplate.findFirst({
      where: { id: req.params.templateId, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Template");

    const body = req.body as Partial<z.infer<typeof templateSchema>>;
    const template = await prisma.messageTemplate.update({
      where: { id: existing.id },
      data: {
        channel: body.channel,
        name: body.name,
        body: body.body,
        status: body.status,
        category: body.category,
        language: body.language,
        headerText: body.headerText,
        footerText: body.footerText,
        buttons: body.buttons === undefined ? undefined : JSON.stringify(body.buttons),
        variables: body.variables === undefined ? undefined : JSON.stringify(body.variables),
      },
    });
    return ok(res, template);
  }),
);

router.delete(
  "/templates/:templateId",
  asyncHandler(async (req, res) => {
    const template = await prisma.messageTemplate.findFirst({
      where: { id: req.params.templateId, organizationId: req.auth!.organizationId },
    });
    if (!template) throw new NotFoundError("Template");
    await prisma.messageTemplate.delete({ where: { id: template.id } });
    return ok(res, { deleted: true });
  }),
);

export default router;
