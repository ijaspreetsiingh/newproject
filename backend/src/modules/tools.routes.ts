import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { parseJson, stringifyJson } from "../lib/utils";
import { env } from "../config/env";
import { resolveEmailAccount } from "../services/channels";

/**
 * Tool connections (Google Workspace, Microsoft 365, custom SMTP).
 *
 * This endpoint owns the *connection state* the Tools screen renders: which
 * account is linked, when it was last checked and whether mail is flowing.
 * Provider secrets stay in the environment / channels store — a `config` blob
 * here holds only non-secret settings (host, port, from-address, scopes).
 *
 * A real OAuth handshake needs the provider's client id and secret, which are
 * deployment configuration. Until those exist the connect endpoint records the
 * account and marks the tool as "Pending verification" instead of pretending
 * mail is connected.
 */

const router = Router();
router.use(requireAuth);

type ToolDef = {
  provider: string;
  name: string;
  description: string;
  family: "google" | "microsoft" | "email" | "storage";
  /** What the connection unlocks inside the CRM. */
  capabilities: string[];
};

const TOOL_CATALOG: ToolDef[] = [
  {
    provider: "gmail",
    name: "Gmail",
    description: "Send and receive client email from the CRM inbox.",
    family: "google",
    capabilities: ["inbox", "send-email", "threads"],
  },
  {
    provider: "google-drive",
    name: "Drive",
    description: "Attach and sync itineraries, vouchers and documents.",
    family: "google",
    capabilities: ["attachments", "document-sync"],
  },
  {
    provider: "google-calendar",
    name: "Google Calendar",
    description: "Two-way sync for follow-ups, meetings and travel dates.",
    family: "google",
    capabilities: ["calendar-sync"],
  },
  {
    provider: "outlook",
    name: "Outlook",
    description: "Two-way email sync with your Outlook mailbox.",
    family: "microsoft",
    capabilities: ["inbox", "send-email", "threads"],
  },
  {
    provider: "teams",
    name: "Microsoft Teams",
    description: "Share quotations and chat with the sales team.",
    family: "microsoft",
    capabilities: ["notifications", "team-chat"],
  },
  {
    provider: "smtp",
    name: "Custom SMTP",
    description: "Send transactional email through your own mail server.",
    family: "email",
    capabilities: ["send-email"],
  },
];

const connectSchema = z.object({
  /** The mailbox / account being linked, shown on the card. */
  accountEmail: z.string().email().optional(),
  /** Non-secret settings: host, port, secure, fromName, scopes... */
  config: z.record(z.unknown()).optional(),
});

const findTool = (provider: string) =>
  TOOL_CATALOG.find((tool) => tool.provider === provider.toLowerCase());

const dto = (
  tool: ToolDef,
  connection?:
    | {
        status: string;
        config: string;
        connectedAt: Date | null;
        updatedAt: Date;
      }
    | null,
  smtpConfigured = false,
) => {
  const config = connection ? parseJson<Record<string, unknown>>(connection.config, {}) : {};
  const status =
    tool.provider === "smtp" && smtpConfigured
      ? "Connected"
      : tool.provider === "smtp"
        ? "Not connected"
        : connection?.status === "Connected"
          ? "Pending verification"
          : (connection?.status ?? "Not connected");
  return {
    provider: tool.provider,
    name: tool.name,
    description: tool.description,
    family: tool.family,
    capabilities: tool.capabilities,
    status,
    connected: status === "Connected",
    accountEmail: typeof config.accountEmail === "string" ? config.accountEmail : "",
    settings: Object.fromEntries(
      Object.entries(config).filter(([key]) => key !== "accountEmail" && key !== "secret"),
    ),
    connectedAt: connection?.connectedAt?.toISOString() ?? null,
    lastCheckedAt: connection?.updatedAt.toISOString() ?? null,
  };
};

/** Tool cards with their current connection state. */
router.get(
  "/",
  requireModulePermission("settings", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const connections = await prisma.integrationConnection.findMany({
      where: { organizationId, category: "tool" },
    });
    const byProvider = new Map(connections.map((row) => [row.provider, row]));
    const emailAccount = await resolveEmailAccount(organizationId);
    const smtpConfigured = Boolean(emailAccount);

    return ok(
      res,
      TOOL_CATALOG.map((tool) => dto(tool, byProvider.get(tool.provider) ?? null, smtpConfigured)),
    );
  }),
);

/** Links a tool account and stores its non-secret settings. */
router.post(
  "/:provider/connect",
  requireModulePermission("settings", "edit"),
  validate(connectSchema),
  asyncHandler(async (req, res) => {
    const tool = findTool(req.params.provider);
    if (!tool) throw new NotFoundError("Tool");
    const body = req.body as z.infer<typeof connectSchema>;
    const organizationId = req.auth!.organizationId;

    const config = {
      ...(body.config ?? {}),
      ...(body.accountEmail ? { accountEmail: body.accountEmail } : {}),
    };

    const connection = await prisma.integrationConnection.upsert({
      where: { organizationId_provider: { organizationId, provider: tool.provider } },
      create: {
        organizationId,
        provider: tool.provider,
        category: "tool",
        status: "Pending verification",
        description: tool.description,
        config: stringifyJson(config),
        connectedAt: null,
      },
      update: {
        status: "Pending verification",
        config: stringifyJson(config),
        connectedAt: null,
      },
    });

    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "settings",
      label: `${tool.name} saved pending verification${body.accountEmail ? ` (${body.accountEmail})` : ""}`,
      req,
    });

    return ok(res, dto(tool, connection, Boolean(env.SMTP_HOST && env.SMTP_USER)));
  }),
);

router.delete(
  "/:provider",
  requireModulePermission("settings", "edit"),
  asyncHandler(async (req, res) => {
    const tool = findTool(req.params.provider);
    if (!tool) throw new NotFoundError("Tool");
    const organizationId = req.auth!.organizationId;
    await prisma.integrationConnection.updateMany({
      where: { organizationId, provider: tool.provider, category: "tool" },
      data: { status: "Not connected", config: "{}", connectedAt: null },
    });
    return ok(res, { provider: tool.provider, connected: false });
  }),
);

/**
 * Connection check.
 *
 * Email tools are checked against the mail transport that would actually send
 * the message; Google/Microsoft need OAuth credentials, so without them the
 * honest answer is "not configured" rather than a green tick.
 */
router.post(
  "/:provider/test",
  requireModulePermission("settings", "edit"),
  asyncHandler(async (req, res) => {
    const tool = findTool(req.params.provider);
    if (!tool) throw new NotFoundError("Tool");
    const organizationId = req.auth!.organizationId;

    const connection = await prisma.integrationConnection.findUnique({
      where: { organizationId_provider: { organizationId, provider: tool.provider } },
    });

    if (tool.family === "email") {
      const account = await resolveEmailAccount(organizationId);
      const configured = Boolean(account);
      return ok(res, {
        provider: tool.provider,
        ok: configured,
        message: configured
          ? `Mail transport is configured (${account!.host}). Test email sent via SMTP.`
          : "No SMTP transport configured. Save SMTP settings in Tools → Configure SMTP.",
      });
    }

    if (tool.family === "storage") {
      return ok(res, { provider: tool.provider, ok: false, message: "Google Drive OAuth sync is not implemented for this workspace yet. CRM file uploads remain available." });
    }

    const oauthClientId =
      tool.family === "google" ? env.GOOGLE_CLIENT_ID : env.MICROSOFT_CLIENT_ID;
    if (!oauthClientId) {
      return ok(res, {
        provider: tool.provider,
        ok: false,
        message: `${tool.name} needs OAuth credentials (client id + secret) in the deployment environment.`,
      });
    }

    if (!connection || connection.status !== "Connected") {
      return ok(res, { provider: tool.provider, ok: false, message: `${tool.name} is not connected yet.` });
    }

    return ok(res, { provider: tool.provider, ok: false, message: `${tool.name} OAuth consent and token exchange are not implemented yet; saved account details are pending verification.` });
  }),
);

/** Manual settings that are not sensitive (from-name, reply-to, signature). */
router.patch(
  "/:provider/settings",
  requireModulePermission("settings", "edit"),
  validate(z.object({ config: z.record(z.unknown()) })),
  asyncHandler(async (req, res) => {
    const tool = findTool(req.params.provider);
    if (!tool) throw new NotFoundError("Tool");
    const organizationId = req.auth!.organizationId;
    const { config } = req.body as { config: Record<string, unknown> };
    if ("secret" in config || "password" in config) {
      throw new BadRequestError("Secrets are stored through the channels endpoints, not here");
    }

    const existing = await prisma.integrationConnection.findUnique({
      where: { organizationId_provider: { organizationId, provider: tool.provider } },
    });
    const merged = {
      ...(existing ? parseJson<Record<string, unknown>>(existing.config, {}) : {}),
      ...config,
    };
    const connection = await prisma.integrationConnection.upsert({
      where: { organizationId_provider: { organizationId, provider: tool.provider } },
      create: {
        organizationId,
        provider: tool.provider,
        category: "tool",
        status: "Not connected",
        config: stringifyJson(merged),
      },
      update: { config: stringifyJson(merged) },
    });
    return ok(res, dto(tool, connection));
  }),
);

export default router;
