import "dotenv/config";
import { z } from "zod";

const bool = (def: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined ? def : v.toLowerCase() === "true" || v === "1"));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().default("http://localhost:4000"),
  FRONTEND_URL: z.string().default("http://localhost:5173"),
  PLATFORM_ADMIN_EMAILS: z
    .string()
    .default("")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),

  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://localhost:8080")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),

  /**
   * Connection string for Prisma. Development defaults to a local SQLite file
   * so a fresh clone runs with nothing to install; production must set a
   * PostgreSQL URL, because the schema stores money as DECIMAL(14,2) which
   * SQLite cannot represent. Without this guard a forgotten DATABASE_URL in
   * production silently resolved to a SQLite path and crashed on the first
   * query with a confusing error.
   */
  DATABASE_URL: z
    .string()
    .default(() => (process.env.NODE_ENV === "production" ? "" : "file:./data/traveldesk.db"))
    .refine(
      (v) => process.env.NODE_ENV !== "production" || (v && !v.startsWith("file:")),
      "DATABASE_URL must be a PostgreSQL connection string in production (SQLite cannot store DECIMAL money columns)",
    ),

  JWT_ACCESS_SECRET: z
    .string()
    .min(16, "JWT_ACCESS_SECRET must be at least 16 chars")
    .refine(
      (v) => process.env.NODE_ENV !== "production" || v.length >= 32,
      "JWT_ACCESS_SECRET must be at least 32 chars in production",
    )
    .refine(
      (v) => !v.includes("CHANGE_ME") && !v.includes("please-change-me"),
      "JWT_ACCESS_SECRET must not be a placeholder value",
    ),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, "JWT_REFRESH_SECRET must be at least 16 chars")
    .refine(
      (v) => process.env.NODE_ENV !== "production" || v.length >= 32,
      "JWT_REFRESH_SECRET must be at least 32 chars in production",
    )
    .refine(
      (v) => !v.includes("CHANGE_ME") && !v.includes("please-change-me"),
      "JWT_REFRESH_SECRET must not be a placeholder value",
    ),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),

  /**
   * Session cookies are `Lax` by default, which is right when the app and the
   * API share a site (app.example.com + api.example.com). When they are on
   * different sites (a Netlify frontend calling a Render API) the browser
   * refuses to send a Lax cookie on the API request, so every refresh would
   * sign the person out. Set this to "none" in that deployment; `secure` is
   * forced on whenever the value is "none", because browsers reject it
   * otherwise.
   */
  AUTH_COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  // This is one person's budget, not the office's: signed-in requests are
  // counted per access token (see middlewares/rateLimit.ts), so teammates
  // behind one NAT no longer share a bucket. 600 per 15 minutes leaves room
  // for a full workspace load plus normal browsing, while 5000 let a single
  // account scrape the API at will.
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(600),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),

  UPLOAD_DIR: z.string().default("./data/uploads"),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(15),

  /**
   * S3-compatible object storage (AWS S3, MinIO, Cloudflare R2, Backblaze B2, etc.)
   * When configured, uploads go to the bucket instead of the local filesystem.
   */
  S3_ENDPOINT: z.string().optional().default(""),
  S3_REGION: z.string().optional().default(""),
  S3_BUCKET: z.string().optional().default(""),
  S3_ACCESS_KEY_ID: z.string().optional().default(""),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(""),
  S3_PUBLIC_URL: z.string().optional().default(""),
  S3_FORCE_PATH_STYLE: bool(false),

  /**
   * ClamAV daemon for upload scanning. Empty = only the local EICAR test
   * signature is rejected; a real deployment should point this at clamd.
   */
  CLAMAV_HOST: z.string().optional().default(""),
  CLAMAV_PORT: z.coerce.number().int().positive().default(3310),
  CLAMAV_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),

  /** Optional Sentry error reporting. Empty = errors stay in local logs only. */
  SENTRY_DSN: z.string().optional().default(""),
  SENTRY_ENVIRONMENT: z.string().optional().default(""),
  SENTRY_RELEASE: z.string().optional().default(""),

  /**
   * Optional alert webhook — a Slack incoming webhook, or any URL that accepts
   * `{ text }`. Empty = alerts stay in the log file, and nobody is woken up.
   * Repeated alerts with the same title are throttled by ALERT_MIN_INTERVAL_MS
   * so a failing endpoint cannot fill the channel.
   */
  ALERT_WEBHOOK_URL: z.string().optional().default(""),
  ALERT_MIN_INTERVAL_MS: z.coerce.number().int().nonnegative().default(300_000),

  /**
   * Demo data is a development convenience. It must never land in a real
   * workspace by accident, so the default is "on in development, off in
   * production" and production additionally needs SEED_DEMO=true.
   */
  SEED_ON_START: bool(process.env.NODE_ENV !== "production"),
  SEED_DEMO: bool(process.env.NODE_ENV !== "production"),

  /**
   * Issues short-lived customer portal links. Defaults to FRONTEND_URL so a
   * generated link always points at the app the customer is meant to open,
   * not at the API host.
   */
  PORTAL_URL: z.string().optional().default(""),

  SEED_OWNER_EMAIL: z.string().email().default("owner@horizontravel.in"),
  SEED_OWNER_PASSWORD: z
    .string()
    .min(8)
    .default("Traveldesk@123")
    .refine(
      (v) => process.env.NODE_ENV !== "production" || v !== "Traveldesk@123",
      "SEED_OWNER_PASSWORD must be changed from the default in production",
    ),
  /** The SaaS owner account that manages organisations and plans on /platform. */
  SEED_SUPER_ADMIN_EMAIL: z.string().email().default("superadmin@traveldesk.io"),
  SEED_SUPER_ADMIN_PASSWORD: z
    .string()
    .min(8)
    .default("Superadmin@123")
    .refine(
      (v) => process.env.NODE_ENV !== "production" || v !== "Superadmin@123",
      "SEED_SUPER_ADMIN_PASSWORD must be changed from the default in production",
    ),

  LLM_PROVIDER: z.string().default("openai"),
  LLM_API_KEY: z.string().optional().default(""),
  LLM_MODEL: z.string().default("gpt-4o-mini"),
  LLM_BASE_URL: z.string().default("https://api.openai.com/v1"),

  /**
   * The daily email digest. The scheduler wakes up every few minutes and sends
   * to whichever organisation's local clock has passed its chosen hour; the
   * organisation-level switch in Settings decides whether anyone gets mail.
   */
  ENFORCE_SUBSCRIPTION: bool(process.env.NODE_ENV === "production"),

  /**
   * Two-factor enforcement for company admins, branch managers and finance.
   *
   * On by default in production. In development it stays off so a fresh clone
   * (and the seeded demo admin) can be opened without an authenticator app;
   * set `TWO_FACTOR_ENFORCEMENT=true` to exercise the gate locally.
   * Enrolment itself, and the per-account switch in Settings → Security, work
   * either way — this flag only decides whether the role is forced.
   */
  TWO_FACTOR_ENFORCEMENT: bool(process.env.NODE_ENV === "production"),

  /**
   * Refuse a password sign-in until the address has been verified. On in
   * production by default: an unverified address means password-reset mail and
   * invoices go to whoever typed the address, not necessarily its owner.
   * Existing sessions keep working until they expire; refresh is refused, so
   * the gate closes within one access-token lifetime.
   */
  REQUIRE_EMAIL_VERIFICATION: bool(process.env.NODE_ENV === "production"),

  /** Cloudflare Turnstile secret for the public lead form. Empty = no captcha. */
  TURNSTILE_SECRET_KEY: z.string().optional().default(""),
  /** Public Turnstile site key, returned with the hosted form metadata. */
  TURNSTILE_SITE_KEY: z.string().optional().default(""),

  DIGEST_ENABLED: bool(true),
  DIGEST_CHECK_MINUTES: z.coerce.number().int().positive().default(15),

  /**
   * Token for `GET /api/v1/metrics`. Empty means the endpoint is served in
   * development and hidden in production, so a public deployment never leaks
   * request paths and memory numbers by accident.
   */
  METRICS_TOKEN: z.string().optional().default(""),

  /**
   * In-process schedulers (digest, follow-ups, interrupted-campaign cleanup)
   * assume a single API process. On a multi-node deployment set this to
   * "false" everywhere except one worker, so a digest is never sent twice.
   */
  RUN_SCHEDULERS: bool(true),

  /**
   * Shared secret for the external cron tick endpoint (`POST /api/v1/cron/tick`).
   * Serverless deploys (Netlify) have no long-running process, so an external
   * scheduler calls this with `x-cron-secret` / `Authorization: Bearer`.
   * Empty = endpoint disabled (404), never publicly runnable.
   */
  CRON_SECRET: z.string().optional().default(""),

  /**
   * Maximum age (seconds) accepted for a signed webhook timestamp before the
   * request is rejected as a replay. Stripe signs `t=<unix>,v1=<hex>`.
   */
  WEBHOOK_TOLERANCE_SECONDS: z.coerce.number().int().positive().default(300),

  /** SMTP — real email delivery. Empty = emails stay queued in the outbox. */
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: bool(false),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASSWORD: z.string().optional().default(""),
  SMTP_FROM: z.string().optional().default(""),
  // OAuth client ids for the Google Workspace / Microsoft 365 tool cards.
  // Empty means the tool is listed but cannot complete a handshake yet.
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  MICROSOFT_CLIENT_ID: z.string().optional().default(""),
  MICROSOFT_CLIENT_SECRET: z.string().optional().default(""),

  /** WhatsApp Business Cloud API (Meta). Empty = sends stay queued. */
  WHATSAPP_TOKEN: z.string().optional().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(""),
  /**
   * The Meta app secret used to verify `X-Hub-Signature-256` on inbound
   * webhooks. Without it the server cannot prove a POST really came from Meta,
   * so production refuses unsigned inbound messages.
   */
  WHATSAPP_APP_SECRET: z.string().optional().default(""),
  /**
   * The token Meta echoes back when it verifies the inbound webhook. Empty =
   * verification is refused, so a random caller cannot claim the number.
   */
  WHATSAPP_VERIFY_TOKEN: z.string().optional().default(""),
  /**
   * Shared secret for inbound email. Empty = the organisation slug alone
   * authenticates, which is enough for a provider that cannot set headers.
   */
  INBOUND_EMAIL_SECRET: z.string().optional().default(""),

  /**
   * SMS delivery provider. Set provider to "msg91", "gupshup", or "twilio".
   * MSG91:   SMS_API_KEY=authkey, SMS_SENDER_ID=6-char sender, SMS_USER_ID not needed
   * Gupshup: SMS_API_KEY=apiKey, SMS_USER_ID=userId, SMS_SENDER_ID=source-number
   * Twilio:  SMS_API_KEY=authToken, SMS_USER_ID=accountSid, SMS_SENDER_ID=from-number
   * Empty = SMS messages are queued in MessageLog but never dispatched.
   */
  SMS_PROVIDER: z.enum(["msg91", "gupshup", "twilio", ""]).default(""),
  SMS_API_KEY: z.string().optional().default(""),
  SMS_USER_ID: z.string().optional().default(""),
  SMS_SENDER_ID: z.string().optional().default(""),

  /** Razorpay — real payment links and checkout. Empty = links are recorded, not charged. */
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),

  /** Amadeus flight search. Empty = the adapter reports "not configured". */
  AMADEUS_CLIENT_ID: z.string().optional().default(""),
  AMADEUS_CLIENT_SECRET: z.string().optional().default(""),
  AMADEUS_HOST: z.string().default("https://test.api.amadeus.com"),

  /**
   * Hotelbeds hotel search API.
   * Sign up at https://developer.hotelbeds.com — sandbox is free.
   * Empty = live search disabled; contract rates are shown as fallback.
   */
  HOTELBEDS_API_KEY: z.string().optional().default(""),
  HOTELBEDS_SECRET: z.string().optional().default(""),
  /** "sandbox" (default) or "production" */
  HOTELBEDS_ENV: z.string().default("sandbox"),

  /**
   * Web Push (VAPID) for browser push notifications.
   * Generate once: npx web-push generate-vapid-keys
   * VAPID_PUBLIC_KEY is also exposed to the frontend via /api/v1/push/vapid-key
   */
  REDIS_URL: z.string().optional().default(""),
  VAPID_PUBLIC_KEY: z.string().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().optional().default(""),
  VAPID_SUBJECT: z.string().default("mailto:admin@traveldesk.io"),

  /** Stripe payment gateway — card payments and payment links (global) */
  STRIPE_SECRET_KEY: z.string().optional().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().optional().default(""),
  STRIPE_PUBLIC_KEY: z.string().optional().default(""),
  /** Optional separate endpoint secret for platform subscription billing webhooks. */
  STRIPE_PLATFORM_WEBHOOK_SECRET: z.string().optional().default(""),

  /** PayPal payment gateway — PayPal checkout and payments */
  PAYPAL_CLIENT_ID: z.string().optional().default(""),
  PAYPAL_CLIENT_SECRET: z.string().optional().default(""),
  PAYPAL_WEBHOOK_ID: z.string().optional().default(""),
  PAYPAL_ENV: z.enum(["sandbox", "production"]).default("sandbox"),

  /** Viator activity search API key */
  VIATOR_API_KEY: z.string().optional().default(""),
  /** GetYourGuide activity search API key */
  GETYOURGUIDE_API_KEY: z.string().optional().default(""),

  /**
   * Master key for the supplier credential vault (envelope encryption,
   * AES-256-GCM). Exactly 32 bytes as base64 or 64-character hex.
   *
   * Generate one:  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   * Empty = the vault refuses to save supplier credentials (nothing is ever
   * written in plain text). Never commit the real key.
   */
  CREDENTIAL_MASTER_KEY: z
    .string()
    .optional()
    .default("")
    .refine(
      (v) => v === "" || v.length >= 32,
      "CREDENTIAL_MASTER_KEY must be at least 32 characters when set",
    ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Fail fast with a readable message instead of a cryptic runtime error later.
  console.error("✖ Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
