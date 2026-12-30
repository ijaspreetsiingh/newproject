/**
 * Keeping credentials out of API responses.
 *
 * Organisation channel settings, integration configs and webhook secrets all
 * live in JSON blobs so a workspace can be configured without a migration for
 * every supplier. That convenience is only safe if the *read* path never
 * returns the raw blob: a viewer, an accountant or a read-only API key must
 * not be able to lift the company's SMTP password or payment gateway secret.
 *
 * These helpers are deliberately allow-list shaped: anything whose key looks
 * like a credential is masked, no matter where it sits in the object.
 */

const SECRET_KEY = /(pass(word)?(?!port)|secret|token|api[_-]?key|private[_-]?key|key[_-]?secret|authorization|credential|cookie|session)/i;

/** True when a JSON key is expected to hold a credential. */
export function isSecretKey(key: string): boolean {
  return SECRET_KEY.test(key);
}

/** Masks one value while still telling the reader that something is stored. */
export function maskValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  // Objects/functions/symbols are masked whole — never stringified, because
  // `String(obj)` can throw on a null-prototype or cyclic value.
  if (typeof value === "object" || typeof value === "function" || typeof value === "symbol") {
    return "••••";
  }
  const raw = String(value);
  if (raw.length <= 6) return "••••";
  return `${raw.slice(0, 3)}••••${raw.slice(-3)}`;
}

/* ------------------------------------------------------------------ *
 * Personal data scrubbing for logs and error reports.
 *
 * DPDP / GDPR expect personal data to stay out of log files and third-party
 * error trackers. These helpers mask emails, phone numbers, bearer tokens and
 * secret query parameters inside free text, and redact common PII keys in an
 * object graph. They are intentionally pattern-based and conservative: keep
 * enough context to debug, drop the data that identifies a traveller.
 * ------------------------------------------------------------------ */

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const BEARER_PATTERN = /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const INDIAN_PHONE_PATTERN = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g;
const LONG_DIGITS_PATTERN = /(?<!\d)\d{10,13}(?!\d)/g;
const CARD_PATTERN = /(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}(?!\d)/g;
const SECRET_QUERY_PATTERN = /([?&](?:secret|token|key|api_key|password)=)[^&\s]+/gi;

const PII_KEY =
  /(email|phone|mobile|whatsapp|passport|aadhaar|aadhar|pannumber|pan_no|dateofbirth|^dob$|^pan$|address|emergencycontact|medical|healthnotes)/i;

/** Masks personal data inside free text (error messages, URLs, notes). */
export function scrubText(input: string): string {
  return input
    .replace(BEARER_PATTERN, "Bearer [redacted]")
    .replace(JWT_PATTERN, "[jwt]")
    .replace(EMAIL_PATTERN, "[email]")
    .replace(CARD_PATTERN, "[card]")
    .replace(INDIAN_PHONE_PATTERN, "[phone]")
    .replace(LONG_DIGITS_PATTERN, "[number]")
    .replace(SECRET_QUERY_PATTERN, "$1[redacted]");
}

/**
 * Deep copy safe to write to logs or send to Sentry: secrets are masked,
 * personal-data keys are blanked and free-text values are scrubbed.
 */
export function redactPii<T>(value: T, seen = new WeakSet<object>()): T {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return scrubText(value) as unknown as T;
  if (typeof value !== "object") return value;
  if (value instanceof Date) return value;
  if (value instanceof Error) {
    return { name: value.name, message: scrubText(value.message) } as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactPii(item, seen)) as unknown as T;
  }
  if (seen.has(value as object)) return "[circular]" as unknown as T;
  seen.add(value as object);
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (isSecretKey(key)) {
      out[key] = maskValue(entry);
    } else if (
      PII_KEY.test(key) &&
      (typeof entry === "string" || typeof entry === "number") &&
      entry !== ""
    ) {
      out[key] = "[redacted]";
    } else {
      out[key] = redactPii(entry, seen);
    }
  }
  return out as T;
}

/**
 * Returns a deep copy with every credential-looking value replaced by a mask.
 * Non-secret keys are preserved so the UI can still render host names, ports,
 * phone number ids and "connected" flags.
 */
export function redactSecrets<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => redactSecrets(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (isSecretKey(key)) {
        out[key] = maskValue(entry);
      } else {
        out[key] = redactSecrets(entry);
      }
    }
    return out as unknown as T;
  }
  return value;
}

/**
 * The org settings a client may read: everything except the `channels` blob,
 * which is replaced with a short "configured" summary. Channel detail is
 * served by GET /channels, which knows who is asking.
 */
export function publicOrganizationSettings(settings: Record<string, unknown>): Record<string, unknown> {
  const { channels, bankAccounts: _bankAccounts, aiAgent, ...rest } = settings as {
    channels?: { email?: unknown; whatsapp?: unknown; razorpay?: unknown };
    bankAccounts?: unknown;
    aiAgent?: unknown;
  } & Record<string, unknown>;

  /*
   * The workspace's AI provider key lives beside the other settings. It is
   * write-only for the same reason SMTP and Razorpay are: any member reading
   * the org profile must not be able to lift it.
   */
  const safeAiAgent =
    aiAgent && typeof aiAgent === "object" && !Array.isArray(aiAgent)
      ? (() => {
          const { apiKey, ...agent } = aiAgent as Record<string, unknown>;
          return { ...agent, hasApiKey: Boolean(apiKey), apiKey: apiKey ? maskValue(apiKey) : "" };
        })()
      : aiAgent;

  if (!channels) return { ...rest, ...(safeAiAgent !== undefined ? { aiAgent: safeAiAgent } : {}) };

  return {
    ...rest,
    ...(safeAiAgent !== undefined ? { aiAgent: safeAiAgent } : {}),
    // A presence flag is all the shell needs; never the values.
    channels: {
      email: Boolean(channels.email),
      whatsapp: Boolean(channels.whatsapp),
      razorpay: Boolean(channels.razorpay),
    },
  };
}
