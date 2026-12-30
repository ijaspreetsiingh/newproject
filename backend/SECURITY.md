# Traveldesk Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

Please report security vulnerabilities to **security@yourdomain.com**.

Do not disclose vulnerabilities publicly until they have been addressed.

## Security Features

### Authentication & Authorization
- JWT access tokens (15 min TTL) + refresh tokens (30 day TTL)
- Refresh token rotation with hash storage
- API key authentication with prefix `tdk_`
- Role-Based Access Control (RBAC) with 6 built-in roles
- Branch scoping for multi-office organizations
- Per-endpoint permission middleware

### Transport Security
- HTTPS enforcement via HSTS (1 year, includeSubDomains, preload; production)
- TLS 1.2+ only with strong cipher suites (nginx config)
- HTTP/2 support
- Cookies: HttpOnly, Secure in production, SameSite configurable

### Content Security (audited 30 Dec 2026)
- API responses (`backend/src/middlewares/security.ts`): ACSP with
  `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'`; `upgrade-insecure-requests` in
  production. `frame-src`/`script-src` allow only the payment providers and
  Turnstile where needed. Note: `'unsafe-inline'` scripts/styles remain because
  the SSR app inlines hydration data; assets are same-origin.
- Frontend (nginx + `netlify.toml`): matching CSP, Permissions-Policy,
  Cross-Origin-Opener-Policy.
- X-Frame-Options: DENY (clickjacking protection)
- X-Content-Type-Options: nosniff (MIME sniffing protection)
- Referrer-Policy: strict-origin-when-cross-origin
- Permissions-Policy: disables camera, mic, geolocation, payment, USB, sensors
- X-DNS-Prefetch-Control: off, X-Permitted-Cross-Domain-Policies: none,
  Origin-Agent-Cluster: ?1, X-Powered-By removed

### Data Protection
- bcrypt password hashing
- JWT secrets validated (min 32 chars in production)
- Backup encryption at rest (optional, via BACKUP_ENCRYPTION_KEY)
- Soft deletes with audit trail for all record changes
- PII redaction in logs: emails, phone numbers, bearer tokens/JWTs and secret
  query params are scrubbed; PII keys are blanked (`backend/src/lib/redact.ts`,
  Pino formatter, error handler).
- Sentry envelopes are scrubbed with the same helpers before leaving the
  process; request query strings are never logged.
- DPDP Act 2023: consent records with channel enforcement, customer erasure
  API (`POST /api/v1/privacy/erasure`), recycle-bin retention, location-ping
  purge, encrypted backups. See `docs/DPDP.md`.
- Uploads: magic-byte verification, malware scan, private storage adapter,
  authenticated download, blocked executable extensions.
- Dependency hygiene: `multer` upgraded to 2.x (upload middleware).

### Rate Limiting
- General API: 5000 requests / 15 min
- Auth endpoints: 40 requests / 15 min

### Audit Trail
- Every create/update/delete/export action logged with actor, timestamp, IP
- Workflow execution history
- API key last-used tracking

## Deployment Checklist

- [ ] Set NODE_ENV=production
- [ ] Generate strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET (32+ chars)
- [ ] Set CORS_ORIGINS to your actual domain(s)
- [ ] Configure PostgreSQL (not SQLite for production)
- [ ] Configure SMTP for email delivery
- [ ] Set up SSL/TLS via Let's Encrypt (certbot)
- [ ] Set BACKUP_ENCRYPTION_KEY for encrypted backups
- [ ] Change default admin passwords
- [ ] Configure PLATFORM_ADMIN_EMAILS
- [ ] Set up daily backup cron job
- [ ] Monitor /api/v1/health endpoint
