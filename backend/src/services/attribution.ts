/**
 * Lead attribution for the public enquiry form.
 *
 * An ad click used to arrive as "Website", which made the Lead sources report
 * lie about where enquiries came from. We keep the parameters the visitor's
 * browser actually sent, give the common ad platforms their plain name, and
 * never guess a campaign that was not supplied.
 */

export type LeadAttributionInput = {
  /** Explicit `source` query parameter, useful on offline QR codes and ads. */
  source?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
};

const PLATFORM_NAMES: Record<string, string> = {
  facebook: "Facebook ads",
  fb: "Facebook ads",
  meta: "Facebook ads",
  instagram: "Instagram ads",
  insta: "Instagram ads",
  google: "Google ads",
  googleads: "Google ads",
  adwords: "Google ads",
  linkedin: "LinkedIn ads",
  youtube: "YouTube ads",
  whatsapp: "WhatsApp",
  website: "Website",
};

const clean = (value: string | undefined) => (value ?? "").trim().slice(0, 200);

/** Plain, human-readable name for a channel the visitor actually came from. */
export function leadAttribution(input: LeadAttributionInput): {
  source: string;
  details: Record<string, string>;
} {
  const utmSource = clean(input.utmSource);
  const explicit = clean(input.source);
  const raw = utmSource || explicit;
  const key = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  const source = PLATFORM_NAMES[key] ?? (raw ? raw.slice(0, 80) : "Website");
  const details: Record<string, string> = {};
  for (const [keyName, value] of [
    ["utmSource", utmSource],
    ["utmMedium", clean(input.utmMedium)],
    ["utmCampaign", clean(input.utmCampaign)],
    ["utmTerm", clean(input.utmTerm)],
    ["utmContent", clean(input.utmContent)],
    ["source", explicit],
  ] as const) {
    if (value) details[keyName] = value;
  }
  return { source, details };
}
