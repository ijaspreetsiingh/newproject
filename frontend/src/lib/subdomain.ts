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

/** Returns the subdomain (org slug) if the current host is a tenant subdomain. */
export function getSubdomain(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname.toLowerCase();
  if (APP_HOSTS.has(host)) return null;
  // Strip port
  const parts = host.split(".");
  // Need at least 3 parts for a subdomain (sub.domain.tld) or 2 for localhost-style.
  if (parts.length < 3) return null;
  // The last two parts are the registered domain (e.g. yourdomain.com).
  // Anything before that is the subdomain.
  const sub = parts.slice(0, parts.length - 2).join(".");
  if (!sub || sub === "www" || sub === "app" || sub === "api") return null;
  return sub;
}

export function isSubdomainHost(): boolean {
  return getSubdomain() !== null;
}