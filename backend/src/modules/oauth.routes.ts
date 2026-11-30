import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { env } from "../config/env";
import { maskValue } from "../lib/redact";
import { recordAudit } from "../services/audit";
import {
  buildAuthUrl,
  deleteOAuthCredentials,
  disconnect,
  getValidAccessToken,
  loadOAuthCredentials,
  loadTokens,
  oauthConfigured,
  storeOAuthCredentials,
  storeTokens,
  exchangeCode,
  type OAuthProvider,
} from "../services/oauth";

const router = Router();

const providerSchema = z.object({ provider: z.enum(["google", "microsoft"]) });

const credentialsSchema = z.object({
  clientId: z.string().min(10).max(500),
  clientSecret: z.string().min(6).max(500),
});

function redirectBase(): string {
  return (env.FRONTEND_URL || env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
}

function callbackUrl(provider: OAuthProvider): string {
  const base = (env.APP_URL || env.FRONTEND_URL || "http://localhost:4000").replace(/\/+$/, "");
  return `${base}/api/v1/oauth/${provider}/callback`;
}

/** Returns which providers are configured and connected for this org. */
router.get(
  "/status",
  requireAuth,
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const providers: OAuthProvider[] = ["google", "microsoft"];
    const result: Record<string, {
      configured: boolean;
      connected: boolean;
      hasCredentials: boolean;
      email?: string;
      expiresAt?: number;
    }> = {};
    for (const p of providers) {
      const [configured, tokens, creds] = await Promise.all([
        oauthConfigured(organizationId, p),
        loadTokens(organizationId, p),
        loadOAuthCredentials(organizationId, p),
      ]);
      // Only expose that a clientId exists, never the value itself.
      const hasOwnCredentials = Boolean(
        (creds?.clientId && !isEnvCredential(p, creds.clientId))
      );
      result[p] = {
        configured,
        connected: Boolean(tokens?.accessToken),
        hasCredentials: hasOwnCredentials,
        email: tokens?.email,
        expiresAt: tokens?.expiresAt,
      };
    }
    return ok(res, result);
  }),
);

/** Returns the masked Client ID so the form can show it without exposing the secret. */
router.get(
  "/:provider/credentials",
  requireAuth,
  requireRole("company_admin", "branch_manager"),
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    const creds = await loadOAuthCredentials(req.auth!.organizationId, provider);
    if (!creds || isEnvCredential(provider, creds.clientId)) {
      return ok(res, { saved: false, clientId: "" });
    }
    return ok(res, {
      saved: true,
      clientId: maskValue(creds.clientId),
    });
  }),
);

/** Save Client ID + Secret for this org. Triggers the OAuth flow immediately. */
router.put(
  "/:provider/credentials",
  requireAuth,
  requireRole("company_admin", "branch_manager"),
  validate(providerSchema, "params"),
  validate(credentialsSchema),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    const { clientId, clientSecret } = req.body as z.infer<typeof credentialsSchema>;

    // If the client sends a masked placeholder back, keep the existing value.
    const existing = await loadOAuthCredentials(req.auth!.organizationId, provider);
    const resolvedClientId =
      clientId.includes("••••") ? (existing?.clientId ?? clientId) : clientId;
    const resolvedSecret =
      clientSecret.includes("••••") ? (existing?.clientSecret ?? clientSecret) : clientSecret;

    await storeOAuthCredentials(req.auth!.organizationId, provider, {
      clientId: resolvedClientId,
      clientSecret: resolvedSecret,
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      actorId: req.auth!.userId,
      action: "Updated",
      moduleId: "settings",
      label: `${provider} OAuth credentials saved`,
      req,
    });

    // Build and return the authorization URL so the frontend can open it immediately.
    const state = jwt.sign(
      { sub: req.auth!.userId, org: req.auth!.organizationId, provider },
      env.JWT_ACCESS_SECRET,
      { audience: "oauth-state", expiresIn: "10m" },
    );
    const url = await buildAuthUrl(req.auth!.organizationId, provider, state, callbackUrl(provider));

    return ok(res, { saved: true, url });
  }),
);

/** Remove stored credentials (and any active tokens) for this org. */
router.delete(
  "/:provider/credentials",
  requireAuth,
  requireRole("company_admin"),
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    await deleteOAuthCredentials(req.auth!.organizationId, provider);
    await recordAudit({
      organizationId: req.auth!.organizationId,
      actorId: req.auth!.userId,
      action: "Deleted",
      moduleId: "settings",
      label: `${provider} OAuth credentials removed`,
      req,
    });
    return ok(res, { deleted: true });
  }),
);

/** Starts the OAuth flow: returns the authorization URL to open. */
router.get(
  "/:provider/start",
  requireAuth,
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    const configured = await oauthConfigured(req.auth!.organizationId, provider);
    if (!configured) {
      return ok(res, {
        url: null,
        configured: false,
        message: `Save your ${provider === "google" ? "Google" : "Microsoft"} OAuth app credentials first (Client ID + Secret), then connect.`,
      });
    }
    const state = jwt.sign(
      { sub: req.auth!.userId, org: req.auth!.organizationId, provider },
      env.JWT_ACCESS_SECRET,
      { audience: "oauth-state", expiresIn: "10m" },
    );
    const url = await buildAuthUrl(req.auth!.organizationId, provider, state, callbackUrl(provider));
    return ok(res, { url, configured: true });
  }),
);

/** OAuth callback: exchanges the code and stores tokens, then redirects to the tools page. */
router.get(
  "/:provider/callback",
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    const { code, state, error } = req.query as { code?: string; state?: string; error?: string };

    if (error) {
      return res.redirect(
        `${redirectBase()}/tools?oauth=error&provider=${provider}&reason=${encodeURIComponent(error)}`,
      );
    }
    if (!code || !state) {
      return res.redirect(
        `${redirectBase()}/tools?oauth=error&provider=${provider}&reason=missing_code`,
      );
    }

    let claims: { sub: string; org: string; provider: OAuthProvider };
    try {
      claims = jwt.verify(state, env.JWT_ACCESS_SECRET, {
        audience: "oauth-state",
      }) as typeof claims;
    } catch {
      return res.redirect(
        `${redirectBase()}/tools?oauth=error&provider=${provider}&reason=invalid_state`,
      );
    }
    if (claims.provider !== provider) {
      return res.redirect(
        `${redirectBase()}/tools?oauth=error&provider=${provider}&reason=provider_mismatch`,
      );
    }

    try {
      const tokens = await exchangeCode(claims.org, provider, code, callbackUrl(provider));
      await storeTokens(claims.org, provider, tokens);

      // Best-effort: fetch the account email for display.
      try {
        const token = tokens.accessToken;
        if (provider === "google") {
          const r = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (r.ok) {
            const j = (await r.json()) as { email?: string };
            if (j.email) await storeTokens(claims.org, provider, { ...tokens, email: j.email });
          }
        } else {
          const r = await fetch("https://graph.microsoft.com/v1.0/me", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (r.ok) {
            const j = (await r.json()) as { mail?: string; userPrincipalName?: string };
            const email = j.mail || j.userPrincipalName;
            if (email) await storeTokens(claims.org, provider, { ...tokens, email });
          }
        }
      } catch {
        // email lookup is cosmetic
      }

      await recordAudit({
        organizationId: claims.org,
        actorId: claims.sub,
        action: "Updated",
        moduleId: "settings",
        label: `${provider} OAuth connected`,
        req: {} as never,
      }).catch(() => undefined);

      return res.redirect(`${redirectBase()}/tools?oauth=success&provider=${provider}`);
    } catch (err) {
      return res.redirect(
        `${redirectBase()}/tools?oauth=error&provider=${provider}&reason=${encodeURIComponent((err as Error).message)}`,
      );
    }
  }),
);

/** Disconnects a provider (removes tokens, keeps credentials). */
router.delete(
  "/:provider",
  requireAuth,
  requireRole("company_admin"),
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    await disconnect(req.auth!.organizationId, provider);
    return ok(res, { disconnected: true });
  }),
);

/** Returns a valid access token (refreshing if needed) — used by mail/calendar integrations. */
router.get(
  "/:provider/token",
  requireAuth,
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    const token = await getValidAccessToken(req.auth!.organizationId, provider);
    if (!token) return ok(res, { accessToken: null, connected: false });
    return ok(res, { accessToken: token, connected: true });
  }),
);

/** Returns true if the given clientId came from env (not org-specific). */
function isEnvCredential(provider: OAuthProvider, clientId: string): boolean {
  const envKey = provider === "google" ? "GOOGLE_CLIENT_ID" : "MS_CLIENT_ID";
  return Boolean(process.env[envKey] && process.env[envKey] === clientId);
}

export default router;
