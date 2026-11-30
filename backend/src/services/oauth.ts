/**
 * OAuth 2.0 helpers for Google (Gmail/Calendar/Drive) and Microsoft
 * (Outlook/Teams/Calendar).
 *
 * Credentials (Client ID + Secret) are stored per-organisation in
 * Organisation.settings → channels.googleCredentials / channels.microsoftCredentials
 * — exactly like SMTP. No platform-level env vars are needed.
 * The env fallback (GOOGLE_CLIENT_ID etc.) is still honoured so a
 * self-hosted operator can pre-configure a shared app, but every company can
 * override it with their own OAuth app.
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

export interface OAuthCredentials {
  clientId: string;
  clientSecret: string;
}

const PROVIDER_CONFIG: Record<OAuthProvider, {
  authUrl: string;
  tokenUrl: string;
  scopes: string;
  envClientId: string;
  envClientSecret: string;
}> = {
  google: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/drive.file openid email",
    envClientId: "GOOGLE_CLIENT_ID",
    envClientSecret: "GOOGLE_CLIENT_SECRET",
  },
  microsoft: {
    authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopes: "https://graph.microsoft.com/Mail.Send https://graph.microsoft.com/Calendars.ReadWrite https://graph.microsoft.com/Files.ReadWrite openid email offline_access",
    envClientId: "MS_CLIENT_ID",
    envClientSecret: "MS_CLIENT_SECRET",
  },
};

/** Key names inside Organisation.settings.channels for stored credentials. */
const CRED_KEY: Record<OAuthProvider, string> = {
  google: "googleCredentials",
  microsoft: "microsoftCredentials",
};

/** Key names for stored tokens. */
const TOKEN_KEY: Record<OAuthProvider, string> = {
  google: "google",
  microsoft: "microsoft",
};

// ─── Credential helpers (per-org, stored in DB) ───────────────────────────────

/** Save Client ID + Secret for a provider into this org's settings. */
export async function storeOAuthCredentials(
  organizationId: string,
  provider: OAuthProvider,
  creds: OAuthCredentials,
): Promise<void> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = (settings.channels ?? {}) as Record<string, unknown>;
  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      settings: stringifyJson({
        ...settings,
        channels: { ...channels, [CRED_KEY[provider]]: creds },
      }),
    },
  });
}

/** Load stored Client ID + Secret for a provider, falling back to env. */
export async function loadOAuthCredentials(
  organizationId: string,
  provider: OAuthProvider,
): Promise<OAuthCredentials | null> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = (settings.channels ?? {}) as Record<string, unknown>;
  const stored = channels[CRED_KEY[provider]] as Partial<OAuthCredentials> | undefined;
  if (stored?.clientId && stored?.clientSecret) {
    return { clientId: stored.clientId, clientSecret: stored.clientSecret };
  }
  // Env fallback for self-hosted operators.
  const cfg = PROVIDER_CONFIG[provider];
  const envId = process.env[cfg.envClientId];
  const envSecret = process.env[cfg.envClientSecret];
  if (envId && envSecret) return { clientId: envId, clientSecret: envSecret };
  return null;
}

/** Remove stored credentials (and tokens) for a provider from this org. */
export async function deleteOAuthCredentials(
  organizationId: string,
  provider: OAuthProvider,
): Promise<void> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
  delete channels[CRED_KEY[provider]];
  delete channels[TOKEN_KEY[provider]];
  await prisma.organization.update({
    where: { id: organizationId },
    data: { settings: stringifyJson({ ...settings, channels }) },
  });
}

/** Returns true if this org has credentials (DB or env fallback). */
export async function oauthConfigured(
  organizationId: string,
  provider: OAuthProvider,
): Promise<boolean> {
  const creds = await loadOAuthCredentials(organizationId, provider);
  return Boolean(creds?.clientId && creds?.clientSecret);
}

// ─── Auth URL + token exchange ────────────────────────────────────────────────

export async function buildAuthUrl(
  organizationId: string,
  provider: OAuthProvider,
  state: string,
  redirectUri: string,
): Promise<string> {
  const creds = await loadOAuthCredentials(organizationId, provider);
  if (!creds) throw new Error(`${provider} OAuth credentials not configured for this workspace`);
  const cfg = PROVIDER_CONFIG[provider];
  const params = new URLSearchParams({
    client_id: creds.clientId,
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
  organizationId: string,
  provider: OAuthProvider,
  code: string,
  redirectUri: string,
): Promise<OAuthTokens> {
  const creds = await loadOAuthCredentials(organizationId, provider);
  if (!creds) throw new Error(`${provider} OAuth credentials not configured`);
  const cfg = PROVIDER_CONFIG[provider];

  const body = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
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

export async function refreshAccessToken(
  organizationId: string,
  provider: OAuthProvider,
  refreshToken: string,
): Promise<OAuthTokens> {
  const creds = await loadOAuthCredentials(organizationId, provider);
  if (!creds) throw new Error(`${provider} OAuth credentials not configured`);
  const cfg = PROVIDER_CONFIG[provider];

  const body = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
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

// ─── Token storage (per-org, stored in DB) ────────────────────────────────────

export async function storeTokens(
  organizationId: string,
  provider: OAuthProvider,
  tokens: OAuthTokens,
): Promise<void> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = (settings.channels ?? {}) as Record<string, unknown>;
  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      settings: stringifyJson({
        ...settings,
        channels: { ...channels, [TOKEN_KEY[provider]]: tokens },
      }),
    },
  });
}

export async function loadTokens(
  organizationId: string,
  provider: OAuthProvider,
): Promise<OAuthTokens | null> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = (settings.channels ?? {}) as Record<string, unknown>;
  const raw = channels[TOKEN_KEY[provider]];
  if (!raw || typeof raw !== "object") return null;
  return raw as OAuthTokens;
}

export async function disconnect(
  organizationId: string,
  provider: OAuthProvider,
): Promise<void> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  const settings = parseJson<Record<string, unknown>>(org?.settings ?? "{}", {});
  const channels = { ...((settings.channels ?? {}) as Record<string, unknown>) };
  delete channels[TOKEN_KEY[provider]];
  await prisma.organization.update({
    where: { id: organizationId },
    data: { settings: stringifyJson({ ...settings, channels }) },
  });
}

export async function getValidAccessToken(
  organizationId: string,
  provider: OAuthProvider,
): Promise<string | null> {
  const tokens = await loadTokens(organizationId, provider);
  if (!tokens) return null;
  const now = Math.floor(Date.now() / 1000);
  if (tokens.expiresAt - 60 > now) return tokens.accessToken;
  if (!tokens.refreshToken) return tokens.accessToken;
  try {
    const refreshed = await refreshAccessToken(organizationId, provider, tokens.refreshToken);
    await storeTokens(organizationId, provider, { ...tokens, ...refreshed });
    return refreshed.accessToken;
  } catch (error) {
    logger.warn({ err: error, provider }, "OAuth token refresh failed");
    return null;
  }
}
