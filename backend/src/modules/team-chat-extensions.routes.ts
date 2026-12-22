/**
 * Team Chat Extensions — @mention notifications, file sharing, message search.
 */
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, ForbiddenError, NotFoundError } from "../lib/errors";
import { createNotification } from "../services/notifications";
import { emitToOrg } from "../lib/socket";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("inbox", "view"));

/** Channels the signed-in member can see: public org channels + their own private/DM threads. */
const visibleChannelWhere = (organizationId: string, userId: string) => ({
  organizationId,
  OR: [
    { isPrivate: false, isDirect: false },
    { members: { some: { userId } } },
  ],
});

async function canAccessChannel(
  channel: { id: string; isPrivate: boolean; isDirect: boolean },
  userId: string,
): Promise<boolean> {
  if (!channel.isPrivate && !channel.isDirect) return true;
  const member = await prisma.chatMember.findUnique({
    where: { channelId_userId: { channelId: channel.id, userId } },
    select: { userId: true },
  });
  return Boolean(member);
}

/**
 * Message search across all channels.
 * Searches body text, returns channel + sender + timestamp for context.
 */
router.get("/search", asyncHandler(async (req, res) => {
  const { organizationId, userId } = req.auth!;
  const q = String(req.query.q ?? "").trim();
  const requestedTake = Number(req.query.take ?? 50);
  const take = Number.isFinite(requestedTake) ? Math.min(Math.max(Math.trunc(requestedTake), 1), 200) : 50;
  if (q.length < 2) return ok(res, { results: [] });

  const messages = await prisma.chatMessage.findMany({
    where: {
      deletedAt: null,
      channel: visibleChannelWhere(organizationId, userId),
      body: { contains: q, mode: "insensitive" },
    },
    orderBy: { createdAt: "desc" }, take,
    include: { channel: { select: { name: true, isDirect: true } } },
  });

  return ok(res, {
    results: messages.map((m) => ({
      id: m.id, channelId: m.channelId, body: m.body, senderName: m.senderName,
      channelName: m.channel.name, channelType: m.channel.isDirect ? "dm" : "channel",
      createdAt: m.createdAt.toISOString(),
    })),
  });
}));

/**
 * File sharing — upload a file reference (not the file itself, which goes
 * through /uploads) and attach it to a chat message.
 */
const fileShareSchema = z.object({
  channelId: z.string().min(1),
  messageId: z.string().optional(),
  fileName: z.string().min(1).max(200),
  fileSize: z.number().int().min(0).default(0),
  mimeType: z.string().max(100).default("application/octet-stream"),
  attachmentId: z.string().optional(), // links to the uploads table
});

router.get("/files", asyncHandler(async (req, res) => {
  const { organizationId, userId } = req.auth!;
  const channelId = req.query.channelId as string | undefined;

  // Files are stored as chat messages with a special prefix
  const messages = await prisma.chatMessage.findMany({
    where: {
      deletedAt: null,
      channel: visibleChannelWhere(organizationId, userId),
      body: { startsWith: "[file]" },
      ...(channelId ? { channelId } : {}),
    },
    orderBy: { createdAt: "desc" }, take: 100,
    include: { channel: { select: { name: true } } },
  });

  const files = messages.map((m) => {
    // body format: "[file] filename | size | mimeType | attachmentId"
    const parts = m.body.replace("[file]", "").split("|").map((p) => p.trim());
    return {
      messageId: m.id, fileName: parts[0] ?? "Unknown", size: Number(parts[1] ?? 0),
      mimeType: parts[2] ?? "application/octet-stream", attachmentId: parts[3] ?? null,
      senderName: m.senderName, channelName: m.channel.name,
      createdAt: m.createdAt.toISOString(),
    };
  });

  return ok(res, { files });
}));

router.post("/files", requireModulePermission("inbox", "create"), validate(fileShareSchema), asyncHandler(async (req, res) => {
  const body = req.body as z.infer<typeof fileShareSchema>;
  // Verify channel belongs to org and the member can access it.
  const channel = await prisma.chatChannel.findFirst({ where: { id: body.channelId, organizationId: req.auth!.organizationId } });
  if (!channel) throw new NotFoundError("Channel");
  if (!(await canAccessChannel(channel, req.auth!.userId))) {
    throw new ForbiddenError("Not a member of this private channel");
  }
  if (body.attachmentId) {
    const attachment = await prisma.attachment.findFirst({
      where: { id: body.attachmentId, organizationId: req.auth!.organizationId },
      select: { id: true },
    });
    if (!attachment) throw new BadRequestError("Attachment was not found in this workspace");
  }

  const clean = (value: string) => value.replace(/\|/g, "/").replace(/\s+/g, " ").trim();
  const fileBody = `[file] ${clean(body.fileName)} | ${body.fileSize} | ${clean(body.mimeType)} | ${body.attachmentId ?? ""}`;
  const message = await prisma.chatMessage.create({ data: {
    channelId: body.channelId, senderId: req.auth!.userId, senderName: req.auth!.name,
    body: fileBody,
  }});
  await prisma.chatChannel.update({
    where: { id: body.channelId },
    data: { updatedAt: new Date() },
  });
  emitToOrg(req.auth!.organizationId, "team_message:new", {
    id: message.id,
    channelId: body.channelId,
  });

  return created(res, { id: message.id, fileName: body.fileName });
}));

/**
 * @mention processing — when a message contains @username, send a notification
 * to that user. Called after a message is sent.
 */
const mentionSchema = z.object({
  messageId: z.string().min(1),
  mentionedUserIds: z.array(z.string().min(1)).max(20),
  messagePreview: z.string().max(200),
  channelName: z.string().max(100),
});

router.post("/mentions", requireModulePermission("inbox", "create"), validate(mentionSchema), asyncHandler(async (req, res) => {
  const { organizationId, userId: myId } = req.auth!;
  const { messageId, mentionedUserIds, messagePreview, channelName } = req.body as z.infer<typeof mentionSchema>;

  const message = await prisma.chatMessage.findFirst({
    where: { id: messageId, deletedAt: null, channel: visibleChannelWhere(organizationId, myId) },
    select: { id: true },
  });
  if (!message) throw new NotFoundError("Message");

  // Only notify active members of this same workspace.
  const members = await prisma.membership.findMany({
    where: { organizationId, active: true, userId: { in: mentionedUserIds } },
    select: { userId: true },
  });
  for (const member of members) {
    if (member.userId === myId) continue;
    void createNotification({
      organizationId,
      userId: member.userId,
      title: `Mentioned in #${channelName}`,
      body: `${req.auth!.name}: ${messagePreview.slice(0, 100)}`,
      moduleId: "team-chat",
      level: "info",
    });
  }

  return created(res, { notified: members.length });
}));

export default router;
