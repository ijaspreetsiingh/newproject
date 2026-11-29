/**
 * OAuth 2.0 helpers for Google (Gmail/Calendar/Drive) and Microsoft
 * (Outlook/Teams/Calendar).
 *
 * The flow is the standard authorization-code grant. Tokens are stored in the
 * organisation's settings (channels.google / channels.microsoft) so they are
 * per-tenant and survive restarts. Production deployments should encrypt the
 * stored refresh tokens at rest; this module keeps them readable for now so
 * the integration is easy to debug.
 */

import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { env } from "../config/env";
import { logger } from "../lib/logger";

export type OAuthProvider = "google" | "microsoft";

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // unix seconds
  scope: string;
  tokenType: string;
  email?: string;
}

const PROVIDER_CONFIG: Record<OAuthProvider, {
  authUrl: string;
  tokenUrl: string;
  scopes: string;
  clientIdEnv: string;
  clientSecretEnv: string;
}> = {
  google: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/drive.file openid email",
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
  },
  microsoft: {
    authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopes: "https://graph.microsoft.com/Mail.Send https://graph.microsoft.com/Calendars.ReadWrite https://graph.microsoft.com/Files.ReadWrite openid email offline_access",
    clientIdEnv: "MS_CLIENT_ID",
    clientSecretEnv: "MS_CLIENT_SECRET",
  },
};

export function oauthConfigured(provider: OAuthProvider): boolean {
  const cfg = PROVIDER_CONFIG[provider];
  return Boolean(process.env[cfg.clientIdEnv] && process.env[cfg.clientSecretEnv]);
}

export function buildAuthUrl(provider: OAuthProvider, state: string, redirectUri: string): string {
  const cfg = PROVIDER_CONFIG[provider];
  const clientId = process.env[cfg.clientIdEnv] ?? "";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: cfg.scopes,
    state,
    access_type: "offline",
    prompt: "consent",
  });
  return `${cfg.authUrl}?${params.toString()}`;
}

export async function exchangeCode(
  provider: OAuthProvider,
  code: string,
  redirectUri: string,
): Promise<OAuthTokens> {
  const cfg = PROVIDER_CONFIG[provider];
  const clientId = process.env[cfg.clientIdEnv] ?? "";
  const clientSecret = process.env[cfg.clientSecretEnv] ?? "";

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const res = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${provider} token exchange failed: ${res.status} ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope: string;
    token_type: string;
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    scope: data.scope ?? cfg.scopes,
    tokenType: data.token_type ?? "Bearer",
  };
}

export async function refreshAccessToken(provider: OAuthProvider, refreshToken: string): Promise<OAuthTokens> {
  const cfg = PROVIDER_CONFIG[provider];
  const clientId = process.env[cfg.clientIdEnv] ?? "";
  const clientSecret = process.env[cfg.clientSecretEnv] ?? "";

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${provider} token refresh failed: ${res.status} ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope?: string;
    token_type?: string;
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    scope: data.scope ?? "",
    tokenType: data.token_type ?? "Bearer",
  };
}

export async function storeTokens(organizationId: string, provider: OAuthProvider, tokens: OAuthTokens): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      settings: stringifyJson(await (async () => {
        const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
        const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
        const channels = (settings.channels ?? {}) as Record<string, unknown>;
        return { ...settings, channels: { ...channels, [provider]: tokens } };
      })()),
    },
  });
}

export async function loadTokens(organizationId: string, provider: OAuthProvider): Promise<OAuthTokens | null> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = (settings.channels ?? {}) as Record<string, unknown>;
  const raw = channels[provider];
  if (!raw || typeof raw !== "object") return null;
  return raw as OAuthTokens;
}

export async function disconnect(organizationId: string, provider: OAuthProvider): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      settings: stringifyJson(await (async () => {
        const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
        const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
        const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
        delete channels[provider];
        return { ...settings, channels };
      })()),
    },
  });
}

export async function getValidAccessToken(organizationId: string, provider: OAuthProvider): Promise<string | null> {
  const tokens = await loadTokens(organizationId, provider);
  if (!tokens) return null;
  const now = Math.floor(Date.now() / 1000);
  if (tokens.expiresAt - 60 > now) return tokens.accessToken;
  if (!tokens.refreshToken) return tokens.accessToken;
  try {
    const refreshed = await refreshAccessToken(provider, tokens.refreshToken);
    await storeTokens(organizationId, provider, { ...tokens, ...refreshed });
    return refreshed.accessToken;
  } catch (error) {
    logger.warn({ err: error, provider }, "OAuth token refresh failed");
    return null;
  }
}
