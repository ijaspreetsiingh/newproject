import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { parseJson } from "../lib/utils";

/**
 * Per-organisation delivery channels.
 *
 * A travel company sets up their OWN email (Gmail app password, Zoho, Outlook…)
 * and their own WhatsApp Cloud credentials — the same env fallback the platform
 * ships with stays as a last resort. Org settings win; env is the default.
 */
export type ChannelEmail = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

export type ChannelWhatsApp = {
  token: string;
  phoneNumberId: string;
};

export type ChannelHotelbeds = {
  apiKey: string;
  secret: string;
  env: "sandbox" | "production";
};

export type ChannelAmadeus = {
  apiKey: string;
  apiSecret: string;
  host: string;
};

export type ChannelRazorpay = {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
};

/** The Hotelbeds account for hotel search: org integration settings override env. */
export async function resolveHotelbedsAccount(
  organizationId?: string,
): Promise<ChannelHotelbeds | null> {
  if (organizationId) {
    const conn = await prisma.integrationConnection.findFirst({
      where: { organizationId, provider: { contains: "Hotelbeds" }, status: "Connected" },
    });
    if (conn) {
      const config = parseJson<Record<string, unknown>>(conn.config, {});
      if (config.apiKey && config.secret) {
        return {
          apiKey: String(config.apiKey),
          secret: String(config.secret),
          env: conn.environment === "Production" ? "production" : "sandbox",
        };
      }
    }
  }
  if (env.HOTELBEDS_API_KEY && env.HOTELBEDS_SECRET) {
    return {
      apiKey: env.HOTELBEDS_API_KEY,
      secret: env.HOTELBEDS_SECRET,
      env: env.HOTELBEDS_ENV === "production" ? "production" : "sandbox",
    };
  }
  return null;
}

/** The Amadeus account for flight search: org integration settings override env. */
export async function resolveAmadeusAccount(
  organizationId?: string,
): Promise<ChannelAmadeus | null> {
  if (organizationId) {
    const conn = await prisma.integrationConnection.findFirst({
      where: { organizationId, provider: { contains: "Amadeus" }, status: "Connected" },
    });
    if (conn) {
      const config = parseJson<Record<string, unknown>>(conn.config, {});
      if (config.apiKey && config.apiSecret) {
        return {
          apiKey: String(config.apiKey),
          apiSecret: String(config.apiSecret),
          host: env.AMADEUS_HOST,
        };
      }
    }
  }
  if (env.AMADEUS_CLIENT_ID && env.AMADEUS_CLIENT_SECRET) {
    return {
      apiKey: env.AMADEUS_CLIENT_ID,
      apiSecret: env.AMADEUS_CLIENT_SECRET,
      host: env.AMADEUS_HOST,
    };
  }
  return null;
}

type ChannelSettings = {
  email: Partial<ChannelEmail>;
  whatsapp: Partial<ChannelWhatsApp>;
  razorpay: Partial<ChannelRazorpay>;
};

export type LoadedChannels = Partial<ChannelSettings>;

export async function loadChannelSettings(organizationId?: string): Promise<LoadedChannels> {
  if (!organizationId) return {};
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  if (!organization) return {};
  const parsed = parseJson<{ channels?: LoadedChannels }>(organization.settings, {});
  return parsed.channels ?? {};
}

/** The SMTP account to send with: organisation settings override env. */
export async function resolveEmailAccount(organizationId?: string): Promise<ChannelEmail | null> {
  const channels = await loadChannelSettings(organizationId);
  const orgEmail = channels.email;
  if (orgEmail?.host && orgEmail?.user && orgEmail?.pass) {
    return {
      host: orgEmail.host,
      port: Number(orgEmail.port) || 587,
      secure: Boolean(orgEmail.secure),
      user: orgEmail.user,
      pass: orgEmail.pass,
      from: orgEmail.from || orgEmail.user,
    };
  }
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD) {
    return {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
      from: env.SMTP_FROM || env.SMTP_USER,
    };
  }
  return null;
}

/** The WhatsApp Cloud account to send with: organisation settings override env. */
export async function resolveWhatsAppAccount(
  organizationId?: string,
): Promise<ChannelWhatsApp | null> {
  const channels = await loadChannelSettings(organizationId);
  const orgWa = channels.whatsapp;
  if (orgWa?.token && orgWa?.phoneNumberId) {
    return { token: orgWa.token, phoneNumberId: orgWa.phoneNumberId };
  }
  if (env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID) {
    return { token: env.WHATSAPP_TOKEN, phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID };
  }
  return null;
}

export type ChannelStatus = {
  configured: boolean;
  /** Where the credentials come from: the org's own settings, or server env. */
  source: "settings" | "env" | "none";
  /** Masked description for the UI (host/user or phone number id). */
  detail: string;
};

export function describeEmailAccount(account: ChannelEmail | null): ChannelStatus {
  if (!account) return { configured: false, source: "none", detail: "" };
  const fromEnv = !env.SMTP_HOST || account.user !== env.SMTP_USER;
  return {
    configured: true,
    source: fromEnv ? "settings" : "env",
    detail: `${account.host}:${account.port} · ${account.user}`,
  };
}

/** The Razorpay account to collect payments with: organisation settings override env. */
export async function resolveRazorpayAccount(
  organizationId?: string,
): Promise<ChannelRazorpay | null> {
  const channels = await loadChannelSettings(organizationId);
  const orgRz = channels.razorpay;
  if (orgRz?.keyId && orgRz?.keySecret) {
    return {
      keyId: orgRz.keyId,
      keySecret: orgRz.keySecret,
      webhookSecret: orgRz.webhookSecret ?? "",
    };
  }
  if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
    return {
      keyId: env.RAZORPAY_KEY_ID,
      keySecret: env.RAZORPAY_KEY_SECRET,
      webhookSecret: env.RAZORPAY_WEBHOOK_SECRET ?? "",
    };
  }
  return null;
}

export function describeRazorpayAccount(account: ChannelRazorpay | null): {
  configured: boolean;
  source: "settings" | "env" | "none";
  detail: string;
} {
  if (!account) return { configured: false, source: "none", detail: "" };
  const fromEnv = account.keyId === env.RAZORPAY_KEY_ID;
  return {
    configured: true,
    source: fromEnv ? "env" : "settings",
    detail: `Key ID: ${account.keyId}`,
  };
}

export function describeWhatsAppAccount(
  account: ChannelWhatsApp | null,
  organizationId?: string,
): ChannelStatus {
  if (!account) return { configured: false, source: "none", detail: "" };
  const fromEnv = account.phoneNumberId === env.WHATSAPP_PHONE_NUMBER_ID;
  void organizationId;
  return {
    configured: true,
    source: fromEnv ? "env" : "settings",
    detail: `WhatsApp number ${account.phoneNumberId}`,
  };
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 6) return "••••";
  return `${value.slice(0, 3)}••••${value.slice(-3)}`;
}

export type ChannelStripe = {
  secretKey: string;
  webhookSecret: string;
  publicKey: string;
};

export type ChannelPayPal = {
  clientId: string;
  clientSecret: string;
  webhookId: string;
  env: "sandbox" | "production";
};

/** The Stripe account for card payments: org integration settings override env. */
export async function resolveStripeAccount(
  organizationId?: string,
): Promise<ChannelStripe | null> {
  const channels = await loadChannelSettings(organizationId);
  const orgStripe = (channels as Record<string, unknown>).stripe as Partial<ChannelStripe> | undefined;
  if (orgStripe?.secretKey) {
    return {
      secretKey: orgStripe.secretKey,
      webhookSecret: orgStripe.webhookSecret ?? "",
      publicKey: orgStripe.publicKey ?? "",
    };
  }
  if (env.STRIPE_SECRET_KEY) {
    return {
      secretKey: env.STRIPE_SECRET_KEY,
      webhookSecret: env.STRIPE_WEBHOOK_SECRET ?? "",
      publicKey: env.STRIPE_PUBLIC_KEY ?? "",
    };
  }
  return null;
}

/** The PayPal account for checkout: org integration settings override env. */
export async function resolvePayPalAccount(
  organizationId?: string,
): Promise<ChannelPayPal | null> {
  const channels = await loadChannelSettings(organizationId);
  const orgPP = (channels as Record<string, unknown>).paypal as Partial<ChannelPayPal> | undefined;
  if (orgPP?.clientId && orgPP?.clientSecret) {
    return {
      clientId: orgPP.clientId,
      clientSecret: orgPP.clientSecret,
      webhookId: orgPP.webhookId ?? "",
      env: orgPP.env ?? "sandbox",
    };
  }
  if (env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET) {
    return {
      clientId: env.PAYPAL_CLIENT_ID,
      clientSecret: env.PAYPAL_CLIENT_SECRET,
      webhookId: env.PAYPAL_WEBHOOK_ID ?? "",
      env: env.PAYPAL_ENV,
    };
  }
  return null;
}


// ─────────────────────────────────────────────────────────────────────────────
// 7 new provider credential resolvers — stored in IntegrationConnection.config
// ─────────────────────────────────────────────────────────────────────────────

export type ChannelGoogleSheets = {
  spreadsheetId: string;
  sheetName: string;
  serviceAccountEmail: string;
  privateKey: string;
  syncFrequency: string;
};

export type ChannelGoogleAds = {
  customerId: string;
  developerToken: string;
  loginCustomerId: string;
  refreshToken: string;
};

export type ChannelJustdial = {
  vendorId: string;
  apiKey: string;
  city: string;
  category: string;
};

export type ChannelMakeMyTrip = {
  partnerId: string;
  apiKey: string;
  apiSecret: string;
  supplierCode: string;
};

export type ChannelBookingCom = {
  hotelId: string;
  username: string;
  password: string;
  apiVersion: string;
};

export type ChannelYatra = {
  partnerId: string;
  apiKey: string;
  apiSecret: string;
  endpoint: string;
};

export type ChannelWebsiteForm = {
  formId: string;
  leadSourceLabel: string;
  allowedDomains: string;
  apiKey: string;
};

/** Helper: load a provider's config from IntegrationConnection by provider name. */
async function resolveIntegrationConfig<T extends Record<string, unknown>>(
  organizationId: string,
  providerName: string,
): Promise<T | null> {
  const conn = await prisma.integrationConnection.findFirst({
    where: { organizationId, provider: providerName, status: "Connected" },
  });
  if (!conn) return null;
  const config = parseJson<T>(conn.config, {} as T);
  return config;
}

export async function resolveGoogleSheetsAccount(
  organizationId: string,
): Promise<ChannelGoogleSheets | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "Google Sheets");
  if (!config?.spreadsheetId || !config?.serviceAccountEmail || !config?.privateKey) return null;
  return {
    spreadsheetId: String(config.spreadsheetId),
    sheetName: String(config.sheetName ?? "Sheet1"),
    serviceAccountEmail: String(config.serviceAccountEmail),
    privateKey: String(config.privateKey),
    syncFrequency: String(config.syncFrequency ?? "Hourly"),
  };
}

export async function resolveGoogleAdsAccount(
  organizationId: string,
): Promise<ChannelGoogleAds | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "Google Ads");
  if (!config?.customerId || !config?.developerToken) return null;
  return {
    customerId: String(config.customerId),
    developerToken: String(config.developerToken),
    loginCustomerId: String(config.loginCustomerId ?? ""),
    refreshToken: String(config.refreshToken ?? ""),
  };
}

export async function resolveJustdialAccount(
  organizationId: string,
): Promise<ChannelJustdial | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "Justdial");
  if (!config?.vendorId || !config?.apiKey) return null;
  return {
    vendorId: String(config.vendorId),
    apiKey: String(config.apiKey),
    city: String(config.city ?? ""),
    category: String(config.category ?? "Travel Agents"),
  };
}

export async function resolveMakeMyTripAccount(
  organizationId: string,
): Promise<ChannelMakeMyTrip | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "MakeMyTrip");
  if (!config?.partnerId || !config?.apiKey) return null;
  return {
    partnerId: String(config.partnerId),
    apiKey: String(config.apiKey),
    apiSecret: String(config.apiSecret ?? ""),
    supplierCode: String(config.supplierCode ?? ""),
  };
}

export async function resolveBookingComAccount(
  organizationId: string,
): Promise<ChannelBookingCom | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "Booking.com");
  if (!config?.hotelId || !config?.username || !config?.password) return null;
  return {
    hotelId: String(config.hotelId),
    username: String(config.username),
    password: String(config.password),
    apiVersion: String(config.apiVersion ?? "v2.0"),
  };
}

export async function resolveYatraAccount(
  organizationId: string,
): Promise<ChannelYatra | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "Yatra");
  if (!config?.partnerId || !config?.apiKey) return null;
  return {
    partnerId: String(config.partnerId),
    apiKey: String(config.apiKey),
    apiSecret: String(config.apiSecret ?? ""),
    endpoint: String(config.endpoint ?? ""),
  };
}

export async function resolveWebsiteFormAccount(
  organizationId: string,
): Promise<ChannelWebsiteForm | null> {
  const config = await resolveIntegrationConfig<Record<string, unknown>>(organizationId, "Website Form");
  if (!config?.apiKey) return null;
  return {
    formId: String(config.formId ?? ""),
    leadSourceLabel: String(config.leadSourceLabel ?? "Website"),
    allowedDomains: String(config.allowedDomains ?? ""),
    apiKey: String(config.apiKey),
  };
}
