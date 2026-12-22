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
  // Inbound messages arrive through verified provider webhooks, never through
  // this authenticated staff endpoint — allowing "in" let a viewer spoof a
  // customer reply and resurrect a blocked thread.
  direction: z.literal("out").default("out"),
  templateId: z.string().max(60).optional(),
}).refine((value) => Boolean(value.body?.trim() || value.attachmentId), { message: "Write a message or attach a file" });

const CONVERSATION_STATUSES = ["Open", "In progress", "Unread", "Resolved", "Closed", "Blocked", "Archived"] as const;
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
        { contactName: { contains: search, mode: "insensitive" } },
        { contactEmail: { contains: search, mode: "insensitive" } },
        { contactPhone: { contains: search } },
        { subject: { contains: search, mode: "insensitive" } },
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

router.post("/:id/notes", requireModulePermission("inbox", "create"), validate(noteSchema), asyncHandler(async (req, res) => {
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
      preview: conversation.messages[conversation.messages.length - 1]?.body ?? "",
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
  requireModulePermission("inbox", "create"),
  validate(conversationSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof conversationSchema>;
    if (body.recordId) {
      const record = await prisma.record.findFirst({
        where: { id: body.recordId, organizationId: req.auth!.organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!record) throw new BadRequestError("Linked record was not found in this workspace");
    }
    const conversation = await prisma.conversation.create({
      data: {
        organizationId: req.auth!.organizationId,
        ...body,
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
  requireModulePermission("inbox", "create"),
  validate(messageSchema),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!conversation) throw new NotFoundError("Conversation");
    if (conversation.status === "Blocked") {
      throw new BadRequestError("This contact is blocked; outbound messages are disabled.");
    }

    const body = req.body as z.infer<typeof messageSchema>;
    if (body.channel && body.channel !== conversation.channel) {
      throw new BadRequestError("Message channel must match the conversation channel");
    }
    const channel = conversation.channel;
    const attachment = body.attachmentId ? await prisma.attachment.findFirst({ where: { id: body.attachmentId, organizationId: req.auth!.organizationId, moduleId: "inbox" } }) : null;
    if (body.attachmentId && !attachment) throw new NotFoundError("Conversation attachment");
    if (attachment && channel !== "WhatsApp") throw new BadRequestError("Attachments are currently supported for WhatsApp conversations only");
    if (body.templateId) {
      const template = await prisma.messageTemplate.findFirst({
        where: { id: body.templateId, organizationId: req.auth!.organizationId },
        select: { id: true },
      });
      if (!template) throw new BadRequestError("Template was not found in this workspace");
    }
    const messageBody = body.body?.trim() || (attachment ? `📎 ${attachment.filename}` : "");

    // Deliver outbound email / WhatsApp traffic through the real providers.
    let delivery: { status: string; id?: string; providerRef?: string } | null = null;
    let mediaResult: { status: string; providerRef?: string; error?: string } | null = null;
    if (attachment) {
      mediaResult = await sendWhatsAppMedia({ organizationId: req.auth!.organizationId, to: conversation.contactPhone, attachmentId: attachment.id, caption: body.body });
      delivery = { status: mediaResult.status, ...(mediaResult.providerRef ? { providerRef: mediaResult.providerRef } : {}) };
    } else {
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

    const messageMeta = {
      ...(attachment
        ? { attachmentId: attachment.id, filename: attachment.filename, mimeType: attachment.mimeType }
        : {}),
      ...(delivery ? { delivery: delivery.status } : {}),
      ...(delivery?.providerRef || mediaResult?.providerRef
        ? { providerRef: delivery?.providerRef ?? mediaResult?.providerRef }
        : {}),
      ...(mediaResult?.error ? { error: mediaResult.error } : {}),
    };
    const nextStatus = conversation.status === "Archived" ? "Archived" : "In progress";
    const [message] = await Promise.all([
      prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: body.direction,
          channel,
          body: messageBody,
          ...(Object.keys(messageMeta).length ? { meta: JSON.stringify(messageMeta) } : {}),
          templateId: body.templateId,
          sentById: req.auth!.userId,
          sentByName: req.auth!.name,
        },
      }),
      prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date(), status: nextStatus },
      }),
    ]);

    // An agent took over this WhatsApp chat: stop any running chatbot flow so
    // the customer's next reply is read by a person, not consumed as a bot answer.
    if (channel === "WhatsApp" && body.direction === "out") {
      await prisma.botFlowSession
        .updateMany({
          where: {
            conversationId: conversation.id,
            organizationId: req.auth!.organizationId,
            status: { in: ["Active", "Running"] },
          },
          data: { status: "Stopped" },
        })
        .catch(() => undefined);
    }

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
        body: `Message sent · ${conversation.channel}`,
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
      meta: messageMeta,
      sentBy: message.sentByName,
      createdAt: message.createdAt.toISOString(),
      delivery: delivery?.status ?? null,
    };

    // Push the new message + updated conversation preview to all org members.
    emitToOrg(req.auth!.organizationId, "message:new", messageDto);
    emitToOrg(req.auth!.organizationId, "conversation:updated", {
      id: conversation.id,
      status: nextStatus,
      lastMessageAt: new Date().toISOString(),
      preview: messageBody.slice(0, 120),
    });

    return created(res, messageDto);
  }),
);

router.patch(
  "/:id",
  requireModulePermission("inbox", "edit"),
  validate(
    z.object({
      status: z.enum(CONVERSATION_STATUSES).optional(),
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
      status?: (typeof CONVERSATION_STATUSES)[number];
      assignedTo?: string | null;
      recordId?: string | null;
    };
    if (body.recordId) {
      const record = await prisma.record.findFirst({
        where: { id: body.recordId, organizationId: req.auth!.organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!record) throw new BadRequestError("Linked record was not found in this workspace");
    }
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

/**
 * Marks a thread read. Only an explicit "Unread" thread changes state — merely
 * opening an email must never close, archive or otherwise mutate it.
 */
router.post(
  "/:id/read",
  requireModulePermission("inbox", "edit"),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!conversation) throw new NotFoundError("Conversation");
    if (conversation.status !== "Unread") {
      return ok(res, conversationDto(conversation));
    }
    const updated = await prisma.conversation.update({
      where: { id: conversation.id },
      data: { status: "Open" },
    });
    const dto = conversationDto(updated);
    emitToOrg(req.auth!.organizationId, "conversation:updated", dto);
    return ok(res, dto);
  }),
);

/** Deletes a conversation and its messages. Used by Mailbox delete. */
router.delete(
  "/:id",
  requireModulePermission("inbox", "delete"),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!conversation) throw new NotFoundError("Conversation");
    await prisma.$transaction([
      prisma.message.deleteMany({ where: { conversationId: conversation.id } }),
      prisma.conversation.delete({ where: { id: conversation.id } }),
    ]);
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Deleted",
      moduleId: "inbox",
      recordId: conversation.id,
      label: `Conversation with ${conversation.contactName} deleted`,
      req,
    });
    emitToOrg(req.auth!.organizationId, "conversation:updated", { id: conversation.id, deleted: true });
    return ok(res, { deleted: true });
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
  requireModulePermission("inbox", "create"),
  validate(templateSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof templateSchema>;
    const whatsapp = body.channel.trim().toLowerCase() === "whatsapp";
    const requestedStatus = body.status ?? "draft";
    if (whatsapp && (requestedStatus === "approved" || requestedStatus === "rejected")) {
      throw new BadRequestError(
        "New WhatsApp templates start as draft or pending — approval comes from Meta's review",
      );
    }
    const template = await prisma.messageTemplate.create({
      data: {
        organizationId: req.auth!.organizationId,
        channel: body.channel,
        name: body.name.trim(),
        body: body.body,
        status: requestedStatus,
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
  requireModulePermission("inbox", "edit"),
  validate(templateSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.messageTemplate.findFirst({
      where: { id: req.params.templateId, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Template");

    const body = req.body as Partial<z.infer<typeof templateSchema>>;
    const nextChannel = body.channel ?? existing.channel;
    const whatsapp = nextChannel.trim().toLowerCase() === "whatsapp";
    const contentChanged =
      (body.name !== undefined && body.name.trim() !== existing.name) ||
      (body.body !== undefined && body.body !== existing.body) ||
      (body.headerText !== undefined && body.headerText !== existing.headerText) ||
      (body.footerText !== undefined && body.footerText !== existing.footerText) ||
      (body.category !== undefined && body.category !== existing.category) ||
      (body.language !== undefined && body.language !== existing.language) ||
      (body.buttons !== undefined && JSON.stringify(body.buttons) !== existing.buttons) ||
      (body.variables !== undefined && JSON.stringify(body.variables) !== existing.variables);

    let nextStatus = body.status;
    if (whatsapp) {
      if (nextStatus === "approved" || nextStatus === "rejected") {
        if (existing.status !== "pending") {
          throw new BadRequestError(
            "Submit the WhatsApp template for review before recording an approval or rejection",
          );
        }
        if (contentChanged) {
          throw new BadRequestError("Edited WhatsApp templates must be reviewed again before approval");
        }
      }
      // Meta approval is tied to the exact content; editing it sends the
      // template back for review instead of silently keeping "approved".
      if (
        contentChanged &&
        nextStatus === undefined &&
        (existing.status === "approved" || existing.status === "rejected")
      ) {
        nextStatus = "pending";
      }
    }

    const template = await prisma.messageTemplate.update({
      where: { id: existing.id },
      data: {
        channel: body.channel,
        name: body.name?.trim(),
        body: body.body,
        status: nextStatus,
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
  requireModulePermission("inbox", "delete"),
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
