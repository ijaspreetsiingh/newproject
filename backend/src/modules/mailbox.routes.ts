import { asyncHandler, ok } from "../lib/http";
import { BadRequestError } from "../lib/errors";
import { requirePermission } from "../middlewares/rbac";
import { sendEmail } from "../services/email";
import { createDatasetRouter } from "./dataset.routes";

const mailboxRouter = createDatasetRouter({
  settingsKey: "crmMailbox",
  setup: (router) => {
    /**
     * Sends a real email through the organisation's SMTP account (or queues it
     * in the outbox when SMTP is not configured), then lets the client add the
     * message to its Sent collection.
     */
    router.post(
      "/send",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const to = typeof body.to === "string" ? body.to.trim() : "";
        const subject = typeof body.subject === "string" ? body.subject.trim() : "";
        const text = typeof body.body === "string" ? body.body : "";
        if (!to || !subject) throw new BadRequestError("To and subject are required");
        const result = await sendEmail({
          organizationId: req.auth!.organizationId,
          to,
          subject,
          body: text,
          userId: req.auth!.userId,
          relatedModule: "inbox",
        });
        return ok(res, { ...result, to, subject });
      }),
    );

    /** Sends a test message to the signed-in user so SMTP can be verified. */
    router.post(
      "/test",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const to = req.auth!.email;
        if (!to) throw new BadRequestError("Your account has no email address");
        const result = await sendEmail({
          organizationId: req.auth!.organizationId,
          to,
          subject: "Traveldesk SMTP test",
          body: "Your mailbox SMTP configuration is working. This is a test message from Traveldesk.",
          userId: req.auth!.userId,
          relatedModule: "inbox",
        });
        return ok(res, result);
      }),
    );
  },
});

export default mailboxRouter;
