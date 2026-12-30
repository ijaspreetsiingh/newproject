import { Router, type Response as ExpressResponse } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { NotFoundError } from "../lib/errors";
import { emitToOrg } from "../lib/socket";
import { deriveNotifications } from "../services/notifications";
import { inferNotificationEvent } from "../services/org-settings";

// SSE connections per organisation — keeps a live stream open so clients that
// cannot use Socket.IO still receive pushed notifications.
type SseStream = {
  res: ExpressResponse;
  lastPing: NodeJS.Timeout;
};

const sseConnections = new Map<string, Set<SseStream>>();

function getOrgConnections(organizationId: string): Set<SseStream> {
  let conns = sseConnections.get(organizationId);
  if (!conns) {
    conns = new Set();
    sseConnections.set(organizationId, conns);
  }
  return conns;
}

/** Broadcast a new notification to Socket.IO rooms and open SSE streams. */
export function broadcastNotification(
  organizationId: string,
  notification: {
    id: string;
    title: string;
    body: string;
    moduleId?: string;
    recordId?: string;
    level: string;
    event?: string;
    createdAt: string;
  },
) {
  // Live Socket.IO clients (the main web app listener).
  emitToOrg(organizationId, "notification:new", notification);

  // SSE fallback: write text frames on the Express response (never raw bytes
  // on the socket — that corrupts HTTP chunked encoding).
  const conns = getOrgConnections(organizationId);
  const payload = `data: ${JSON.stringify(notification)}\n\n`;
  for (const stream of conns) {
    try {
      if (stream.res.writableEnded || stream.res.destroyed) {
        clearInterval(stream.lastPing);
        conns.delete(stream);
        continue;
      }
      stream.res.write(payload);
    } catch {
      clearInterval(stream.lastPing);
      conns.delete(stream);
    }
  }
}

const router = Router();
router.use(requireAuth);

/** SSE stream: real-time notifications pushed to the frontend. */
router.get(
  "/stream",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write(": connected\n\n");

    const conns = getOrgConnections(organizationId);
    const stream: SseStream = {
      res,
      lastPing: setInterval(() => {
        try {
          if (res.writableEnded || res.destroyed) {
            clearInterval(stream.lastPing);
            conns.delete(stream);
            return;
          }
          res.write(": ping\n\n");
        } catch {
          clearInterval(stream.lastPing);
          conns.delete(stream);
        }
      }, 25_000),
    };
    conns.add(stream);

    req.on("close", () => {
      clearInterval(stream.lastPing);
      conns.delete(stream);
      if (conns.size === 0) sseConnections.delete(organizationId);
    });
  }),
);

/** Notification tray: persisted notifications plus live derived signals. */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const [persisted, derived] = await Promise.all([
      prisma.notification.findMany({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      deriveNotifications(organizationId),
    ]);

    return ok(res, {
      items: persisted.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        moduleId: n.moduleId,
        recordId: n.recordId,
        level: n.level,
        event: inferNotificationEvent(n.moduleId, n.title),
        read: Boolean(n.readAt),
        createdAt: n.createdAt.toISOString(),
      })),
      derived,
      unread: persisted.filter((n) => !n.readAt).length,
    });
  }),
);

router.get(
  "/unread-count",
  asyncHandler(async (req, res) => {
    const count = await prisma.notification.count({
      where: { organizationId: req.auth!.organizationId, readAt: null },
    });
    return ok(res, { unread: count });
  }),
);

router.post(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const notification = await prisma.notification.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!notification) throw new NotFoundError("Notification");

    await prisma.notification.update({
      where: { id: notification.id },
      data: { readAt: new Date() },
    });
    return ok(res, { read: true });
  }),
);

router.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    const result = await prisma.notification.updateMany({
      where: { organizationId: req.auth!.organizationId, readAt: null },
      data: { readAt: new Date() },
    });
    return ok(res, { read: result.count });
  }),
);

export default router;
