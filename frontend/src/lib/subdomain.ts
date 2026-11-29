/**
 * Subdomain helpers for multi-tenant vanity URLs.
 *
 * A company's public pages and CRM can be served from a subdomain such as
 * `acme.yourdomain.com`. The subdomain is treated as the organisation slug.
 *
 * Railway's default `*.up.railway.app` domain does not support wildcard
 * subdomains without a custom domain, so this only takes effect once a
 * wildcard DNS record + custom domain are configured (see docs).
 */

const APP_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
]);

/** Base domain configured via VITE_BASE_DOMAIN (e.g. "yourdomain.com"). */
function baseDomain(): string | null {
  const configured = (import.meta.env["VITE_BASE_DOMAIN"] as string | undefined)?.trim().toLowerCase();
  if (!configured) return null; // subdomain feature disabled unless configured
  return configured.replace(/^\.+/, "");
}

/** Returns the subdomain (org slug) if the current host is a tenant subdomain. */
export function getSubdomain(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname.toLowerCase();
  if (APP_HOSTS.has(host)) return null;
  const base = baseDomain();
  if (!base) return null; // feature disabled
  if (host === base || host === "www." + base) return null;
  if (!host.endsWith("." + base)) return null;
  const sub = host.slice(0, host.length - base.length - 1);
  if (!sub || sub === "www" || sub === "app" || sub === "api") return null;
  return sub;
}

export function isSubdomainHost(): boolean {
  return getSubdomain() !== null;
}