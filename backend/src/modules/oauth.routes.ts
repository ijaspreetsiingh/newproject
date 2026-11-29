import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { env } from "../config/env";
import {
  buildAuthUrl,
  disconnect,
  getValidAccessToken,
  loadTokens,
  oauthConfigured,
  storeTokens,
  exchangeCode,
  type OAuthProvider,
} from "../services/oauth";

const router = Router();

const providerSchema = z.object({ provider: z.enum(["google", "microsoft"]) });

function redirectBase(): string {
  return (env.FRONTEND_URL || env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
}

function callbackUrl(provider: OAuthProvider): string {
  const base = (env.APP_URL || env.FRONTEND_URL || "http://localhost:4000").replace(/\/+$/, "");
  return `${base}/api/v1/oauth/${provider}/callback`;
}

/** Returns which providers are configured and connected. */
router.get(
  "/status",
  requireAuth,
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const providers: OAuthProvider[] = ["google", "microsoft"];
    const result: Record<string, { configured: boolean; connected: boolean; email?: string; expiresAt?: number }> = {};
    for (const p of providers) {
      const tokens = await loadTokens(organizationId, p);
      result[p] = {
        configured: oauthConfigured(p),
        connected: Boolean(tokens?.accessToken),
        email: tokens?.email,
        expiresAt: tokens?.expiresAt,
      };
    }
    return ok(res, result);
  }),
);

/** Starts the OAuth flow: returns the authorization URL to open. */
router.get(
  "/:provider/start",
  requireAuth,
  validate(providerSchema, "params"),
  asyncHandler(async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    if (!oauthConfigured(provider)) {
      return ok(res, { url: null, configured: false, message: `${provider} OAuth is not configured. Set ${provider === "google" ? "GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET" : "MS_CLIENT_ID/MS_CLIENT_SECRET"} in the environment.` });
    }
    const state = jwt.sign(
      { sub: req.auth!.userId, org: req.auth!.organizationId, provider },
      env.JWT_ACCESS_SECRET,
      { audience: "oauth-state", expiresIn: "10m" },
    );
    const url = buildAuthUrl(provider, state, callbackUrl(provider));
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
      return res.redirect(`${redirectBase()}/tools?oauth=error&provider=${provider}&reason=${encodeURIComponent(error)}`);
    }
    if (!code || !state) {
      return res.redirect(`${redirectBase()}/tools?oauth=error&provider=${provider}&reason=missing_code`);
    }

    let claims: { sub: string; org: string; provider: OAuthProvider };
    try {
      claims = jwt.verify(state, env.JWT_ACCESS_SECRET, { audience: "oauth-state" }) as typeof claims;
    } catch {
      return res.redirect(`${redirectBase()}/tools?oauth=error&provider=${provider}&reason=invalid_state`);
    }
    if (claims.provider !== provider) {
      return res.redirect(`${redirectBase()}/tools?oauth=error&provider=${provider}&reason=provider_mismatch`);
    }

    try {
      const tokens = await exchangeCode(provider, code, callbackUrl(provider));
      await storeTokens(claims.org, provider, tokens);
      // Best-effort: fetch the account email for display.
      try {
        const token = tokens.accessToken;
        if (provider === "google") {
          const r = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${token}` } });
          if (r.ok) {
            const j = (await r.json()) as { email?: string };
            if (j.email) await storeTokens(claims.org, provider, { ...tokens, email: j.email });
          }
        } else {
          const r = await fetch("https://graph.microsoft.com/v1.0/me", { headers: { Authorization: `Bearer ${token}` } });
          if (r.ok) {
            const j = (await r.json()) as { mail?: string; userPrincipalName?: string };
            const email = j.mail || j.userPrincipalName;
            if (email) await storeTokens(claims.org, provider, { ...tokens, email });
          }
        }
      } catch {
        // email lookup is cosmetic
      }
      await (async () => {
        const { recordAudit } = await import("../services/audit");
        await recordAudit({ organizationId: claims.org, actorId: claims.sub, action: "Updated", moduleId: "settings", label: `${provider} OAuth connected`, req: {} as never });
      })().catch(() => undefined);
      return res.redirect(`${redirectBase()}/tools?oauth=success&provider=${provider}`);
    } catch (err) {
      return res.redirect(`${redirectBase()}/tools?oauth=error&provider=${provider}&reason=${encodeURIComponent((err as Error).message)}`);
    }
  }),
);

/** Disconnects a provider. */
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

export default router;
