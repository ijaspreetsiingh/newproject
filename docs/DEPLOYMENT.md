# Traveldesk Deployment & Operations Runbook

This is the operational runbook for taking Traveldesk to production. The
**self-hosted Docker Compose stack is the reference deployment**; Netlify /
serverless notes are at the end because a few features need explicit wiring
there.

---

## 1. Self-hosted stack (Docker Compose)

`backend/docker-compose.prod.yml` runs:

- `api` — Express API (Node 20), migrations applied on boot by `docker-entrypoint.sh`
- `frontend` — TanStack Start / Nitro SSR server
- `postgres` — PostgreSQL 16 (named volume `traveldesk-pgdata`)
- `redis` — Redis 7 (rate limits, portal throttles, socket.io fan-out)
- `nginx` — TLS termination and reverse proxy
- `certbot` — Let's Encrypt certificates
- `clamav` — malware scanning for uploads
- `backup` — daily encrypted backup scheduler (02:00 container TZ by default)

### 1.1 Prepare the host

1. Linux VM with Docker Engine + Compose v2, ports 80/443 open, DNS A records
   for `yourdomain.com` and `api.yourdomain.com`.
2. Clone the repo and create `backend/.env` from `backend/.env.example`.
3. Fill in every `CHANGE_ME` and generate real secrets:
   - `POSTGRES_PASSWORD`
   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (`openssl rand -hex 32`)
   - `SEED_SUPER_ADMIN_PASSWORD`, `SEED_OWNER_PASSWORD`
   - `BACKUP_ENCRYPTION_KEY` (required when `NODE_ENV=production`)
   - `CREDENTIAL_MASTER_KEY` (32 bytes base64 or 64-char hex)
   - `ALERT_WEBHOOK_URL` (Slack/Teams-compatible `{"text": "..."}` endpoint)
   - `METRICS_TOKEN` (protects `/api/v1/metrics` in production)
   - `CRON_SECRET` (only needed if you drive `POST /api/v1/cron/tick` from an external scheduler)
4. Set `DOMAIN`, `APP_URL`, `FRONTEND_URL`, `PORTAL_URL`, `CORS_ORIGINS`,
   `AUTH_COOKIE_SAME_SITE=lax` (use `none` only when the frontend and API are on
   different sites).
5. Object storage is optional for a single-host install (local volume
   `traveldesk-data:/app/data`). For multi-replica or serverless, configure
   `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`,
   optional `S3_ENDPOINT` (MinIO/R2), `S3_PUBLIC_URL`, `S3_FORCE_PATH_STYLE`.
   Downloads always stream through the authenticated `/api/v1/uploads/:id`
   route, so the bucket can stay private.
6. Payment providers (optional):
   - Stripe (tenant invoice payments): `STRIPE_SECRET_KEY`,
     `STRIPE_WEBHOOK_SECRET`, webhook URL
     `https://api.yourdomain.com/api/v1/webhooks/stripe`.
     Subscribe to `checkout.session.completed`,
     `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `checkout.session.expired`,
     `payment_intent.succeeded`.
   - Stripe (platform subscription billing): same `STRIPE_SECRET_KEY` and
     webhook URL `https://api.yourdomain.com/api/v1/webhooks/stripe/platform`
     with its own `STRIPE_PLATFORM_WEBHOOK_SECRET` (or shared
     `STRIPE_WEBHOOK_SECRET` if both endpoints share a secret). Subscribe to
     `checkout.session.completed`,
     `checkout.session.async_payment_succeeded`,
     `customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`, `invoice.paid`,
     `invoice.payment_failed`.
   - PayPal: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV`
     (`sandbox`/`production`), `PAYPAL_WEBHOOK_ID`, webhook URL
     `https://api.yourdomain.com/api/v1/webhooks/paypal`. Subscribe to
     `CHECKOUT.ORDER.APPROVED` and `PAYMENT.CAPTURE.COMPLETED`. The handler
     verifies every delivery through PayPal's
     `POST /v1/notifications/verify-webhook-signature` API and captures the
     order server-side before marking the invoice paid.
   - Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
     `RAZORPAY_WEBHOOK_SECRET`, webhook URL
     `https://api.yourdomain.com/api/v1/webhooks/razorpay`.
   - All webhook deliveries are deduplicated in the `WebhookEvent` table;
     retries of an already-processed event return 200 without repeating side
     effects.
7. **SMTP is mandatory for a real deployment.** Without `SMTP_HOST`
   (plus `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`) password
   reset links, email verification, invoice/voucher mail and marketing
   campaigns stay queued in `EmailOutbox` and are never delivered. Set
   `SMTP_FROM` to an address on a domain with SPF/DKIM configured.
8. Mail/WhatsApp/inbound secrets: `WHATSAPP_TOKEN`,
   `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`,
   `INBOUND_EMAIL_SECRET`, Turnstile keys if using the public lead form.
   Provider keys for live Flights/Hotels: `AMADEUS_CLIENT_ID`,
   `AMADEUS_CLIENT_SECRET`, `AMADEUS_HOST`; `HOTELBEDS_API_KEY`,
   `HOTELBEDS_SECRET`, `HOTELBEDS_ENV`. Without them the search screens show
   clearly-labelled demo fares (Flights) or the agency's own contract rates
   (Hotels); nothing is booked or charged with a provider.
9. **URL variables — do not leave the localhost defaults:**
   - `APP_URL` — public API origin (`https://api.yourdomain.com`). Used in
     attachment URLs and emails.
   - `FRONTEND_URL` — public web app origin (`https://yourdomain.com`). Used
     for links in emails and redirects.
   - `PORTAL_URL` — public customer portal origin; defaults to
     `FRONTEND_URL` when empty. Set it when the portal is on its own host.
   - `CORS_ORIGINS` — comma-separated list of exact frontend origins.
   - `AUTH_COOKIE_SAME_SITE=lax` when app and API share a site; `none` only
     when they are on different sites (forces `Secure` cookies).

### 1.2 First deploy

```bash
cd backend
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f api
```

On startup the API runs `prisma migrate deploy` (including
`20261229000000_webhook_events_and_portal_throttle`). Check:

```bash
curl -s https://api.yourdomain.com/api/v1/health
curl -s https://api.yourdomain.com/api/v1/ready
```

`/api/v1/ready` reports database status, Redis (`up` / `down` /
`not-configured`), storage backend (`s3`/`local`), scheduler mode, webhook
configuration presence, malware scanning, alerting and error reporting. A
production deploy should show `database: "up"`, `redis: "up"`, and the expected
storage backend.

### 1.3 TLS certificates

Issue the first certificate with certbot (see comments at the top of
`docker-compose.prod.yml`) and schedule renewal:

```bash
docker compose -f docker-compose.prod.yml run --rm certbot renew --quiet
# run daily from host cron
```

### 1.4 Schedulers and cron

The API process runs the in-process schedulers (digest, follow-ups, webhook
retries, campaigns, workflow delays/retries, SLA escalation, trash purge,
invoice overdue, hotel allotments, WhatsApp→SMS fallback, bot flow delays) when
`RUN_SCHEDULERS=true`. The scheduler takes a Postgres advisory lock, so on a
multi-replica deployment either keep `RUN_SCHEDULERS=true` on all replicas
(lock elects one leader) or run it on exactly one replica.

For serverless or external orchestration, every job is also exposed
idempotently:

```bash
curl -X POST https://api.yourdomain.com/api/v1/cron/tick \
  -H "x-cron-secret: $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{}'
```

`Authorization: Bearer $CRON_SECRET` also works. Body `{"jobs":"digest,followups"}`
runs a subset; omit it to run all jobs. The endpoint returns 404 when
`CRON_SECRET` is unset, 401 on a wrong secret, and 500 with per-job results if
any job failed (failures are also logged, counted in
`traveldesk_events_total{event="scheduler_job"}`, and sent to
`ALERT_WEBHOOK_URL`).

Example crontab entry (every 5 minutes):

```cron
*/5 * * * * curl -fsS -X POST https://api.yourdomain.com/api/v1/cron/tick -H "x-cron-secret: $CRON_SECRET" -H "Content-Type: application/json" -d '{}' >/dev/null
```

### 1.5 Backups, restore drill and DR

The `backup` service runs `node scripts/backup-scheduler.mjs` daily (02:00
`TZ`, default `Asia/Kolkata`), which executes `scripts/db-backup.mjs`: a
`pg_dump` of Postgres plus a tar of `UPLOAD_DIR`, both encrypted with
`BACKUP_ENCRYPTION_KEY` (AES-256-GCM), checksummed (SHA-256) and recorded in a
manifest (`traveldesk-manifest-<timestamp>.json`). The newest
`BACKUPS_TO_KEEP` (default 14) are retained. A failed scheduled backup posts
to `ALERT_WEBHOOK_URL`.

- **Object storage:** `db-backup.mjs` archives the local uploads directory. If
  uploads live in S3/R2/MinIO, enable bucket versioning and cross-region
  replication (or run your provider's backup tool) in addition to the DB
  dump — the database backup does not copy S3 objects.
- **Off-site:** copy `BACKUP_DIR` to a separate bucket/host (encrypted at
  rest), and keep `BACKUP_ENCRYPTION_KEY` outside the backup destination.
- **Restore drill (run at least monthly and after any schema/provider
  change):**

```bash
cd backend
npm run db:restore-drill -- --backup-dir data/backups
# Optionally apply the decrypted dump to a disposable database:
npm run db:restore-drill -- --backup-dir data/backups \
  --target-database-url postgres://user:pass@host:5432/traveldesk_restore_test
```

The drill verifies the manifest checksums, decrypts through
`restore-backup.mjs`, validates the SQL header and uploads tar magic, and
exits non-zero on any mismatch. Never point `--target-database-url` at
production: the dump contains `DROP`/`CREATE` statements.

**Actual restore procedure:**

1. Announce maintenance; stop write traffic (`docker compose stop api frontend`).
   Keep Postgres running or have a clean database ready.
2. Decrypt into a scratch directory:
   `BACKUP_ENCRYPTION_KEY=... node scripts/restore-backup.mjs --db data/backups/traveldesk-<ts>.bak --uploads data/backups/traveldesk-uploads-<ts>.tar.gz.bak --out restore-<ts>`.
3. Apply the SQL dump to Postgres (`psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f restore-<ts>/database.sql`).
4. Restore uploads: `tar -xzf restore-<ts>/uploads.tar.gz -C <project data dir>`
   or sync your S3 bucket from its backup/replica. Ensure the upload volume is
   mounted where `UPLOAD_DIR` expects it.
5. Start `api`, confirm `/api/v1/health` and `/api/v1/ready`, then start
   `frontend` and smoke-test sign-in, a record list, an upload download and a
   test invoice payment webhook.
6. Re-issue/rotate any credential that lived only in the failed environment.

### 1.6 Monitoring and alerting

- `GET /api/v1/health` — liveness (process/database ping).
- `GET /api/v1/ready` — readiness + guarding services summary.
- `GET /api/v1/metrics` — Prometheus exposition (HTTP rates/latency/memory,
  webhook events, payment events, scheduler jobs, alerts). In production it
  requires `Authorization: Bearer $METRICS_TOKEN`.
- `ALERT_WEBHOOK_URL` receives throttled (per key, `ALERT_MIN_INTERVAL_MS`)
  alerts for 5xx bursts, crashes, failed webhooks, failed scheduler jobs and
  failed backups.
- `SENTRY_DSN` optionally sends exceptions to Sentry.
- Recommended external probes: `/health` every 30s, `/ready` every 60s,
  alert on backup manifest age > 26h and on `traveldesk_events_total{event="webhook_event",result="failed"}`
  increasing.

### 1.7 Rolling back

1. Deploy the previous image tag with Compose (`image:` pin or rebuild from the
   previous commit).
2. If a migration must be reverted, restore the pre-deploy backup into a new
   database, verify it, then swap `DATABASE_URL` / the Postgres volume. Prisma
   migrations are not automatically down-migrated.
3. Check `/api/v1/ready` and alerting after rollback.

---

## 2. Netlify / serverless deployment

`netlify.toml` builds the frontend SSR bundle and the backend function
(`netlify/functions/api.js`, which wraps `backend/dist/netlify-entry.js`).

Required Netlify environment variables (beyond `DATABASE_URL`,
`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`,
`VITE_API_URL`, `NODE_ENV=production`):

| Variable | Why |
| --- | --- |
| `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION` (optional `S3_ENDPOINT`, `S3_PUBLIC_URL`, `S3_FORCE_PATH_STYLE`) | Serverless local disk is ephemeral — uploads must go to S3-compatible storage. `netlify-entry` logs a warning at boot when missing. |
| `CRON_SECRET` | Enables `POST /api/v1/cron/tick`. Without it scheduled jobs never run on serverless. |
| `APP_URL` (or Netlify's `URL`) | Used by the scheduled function to reach the site. |
| `AUTH_COOKIE_SAME_SITE=none` | Required when the frontend and API are on different sites. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PLATFORM_WEBHOOK_SECRET` | Invoice + platform billing. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_ENV` | Invoice PayPal + webhook verification. |
| `ALERT_WEBHOOK_URL`, `SENTRY_DSN` | Failure visibility (scheduler failures and webhook failures alert here). Sentry envelopes are scrubbed of PII and secrets before sending. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Mandatory for password reset, verification and document email; otherwise mail stays in `EmailOutbox`. |
| `FRONTEND_URL`, `PORTAL_URL` | Public web app and customer portal origins used in emails and share links. Do not leave the localhost defaults. |
| `REDIS_URL` (optional) | Shared rate limiting/Portal lookup throttle across function instances. Memory fallback is per-instance only. |

**Scheduled jobs:** `netlify/functions/cron-tick.mjs` is a Netlify scheduled
function (schedule `*/5 * * * *`) that calls `POST ${APP_URL}/api/v1/cron/tick`
with `x-cron-secret`. It needs `CRON_SECRET` and `APP_URL`/`URL` set in the
Netlify UI (or configure the schedule in the Netlify dashboard if you prefer
not to rely on the in-code schedule).

**Startup notes:** the Netlify entry initialises the database connection before
any route runs, and it logs warnings if S3, `CRON_SECRET` or payment webhook
secrets are missing. Socket.io real-time events and in-process schedulers do
not run on serverless; rely on the cron tick and polling.

**500 errors:** `netlify/functions/api.js` returns a generic JSON error body
and never leaks `error.message`, stack traces or a wildcard CORS origin.

---

## 3. Customer portal authentication

- `POST /api/v1/auth/customer/login` accepts `{ email, password, organization? }`
  where `password` is the phone number on the booking (exact match after
  stripping formatting and country/trunk prefixes; no partial/contains match).
  If the same email exists with multiple agencies, the response asks for the
  agency code (`organization`/`orgSlug`, or the `?org=` / `?agency=` link
  parameter).
- Successful login sets the HttpOnly `customer_token` cookie (4h TTL,
  `SameSite` from `AUTH_COOKIE_SAME_SITE`, `Secure` in production) and still
  returns the token in the body for API clients using `Authorization: Bearer`.
- Failed attempts are rate-limited per IP (`authLimiter`) and locked per email
  in `PortalLoginThrottle` after 5 failures for 15 minutes.
- Portal writes require the double-submit CSRF token (`/api/v1/auth/csrf`
  + `X-CSRF-Token`); the web client sends `credentials: "include"` and the
  header automatically. `POST /api/v1/auth/customer/logout` clears the cookie.
- All portal queries and document downloads are scoped to the session's
  `organizationId` **and** exact email; documents are fetched via the storage
  adapter (local or S3) and never by path contains/phone fragment.

---

## 3.1 Security headers, WAF, database pooling and DPDP

- **Security headers:** the Express app sets CSP, HSTS (production only),
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and
  `Cache-Control`/fingerprinting hardening on every API response
  (`backend/src/middlewares/security.ts`). `backend/nginx.conf` sets the same
  headers plus a CSP for the SSR frontend, and `netlify.toml` sets them for the
  Netlify deployment. Verify after deploy with
  `curl -sI https://api.yourdomain.com/api/v1/health` and
  `curl -sI https://yourdomain.com/` — expect `strict-transport-security`,
  `content-security-policy`, `x-frame-options`, and no `x-powered-by`.
- **WAF / edge protection:** put Cloudflare (or your cloud WAF) in front of the
  domain. Enable managed OWASP rules, bot mode on `/api/v1/public/*` and
  `/api/v1/auth/*`, rate-limit `/api/v1/auth/login` and portal lookup at the
  edge as an extra layer beside the app's own rate limiter. Allow WebSocket
  upgrade on `/api/v1/ws` and do not cache `/api/*`. Keep the app's
  `TRUST_PROXY`/`trust proxy` behavior in mind: nginx already forwards
  `X-Forwarded-For`, so do not expose the API port directly.
- **Managed PostgreSQL + PgBouncer:** for a managed database (RDS, Cloud SQL,
  Neon, Supabase, DigitalOcean) append `?connection_limit=10&pool_timeout=20`
  to `DATABASE_URL` per API replica. When several replicas or serverless
  functions share one database, put **PgBouncer** in transaction pooling mode in
  front (`DATABASE_URL` points at PgBouncer) and keep `DIRECT_URL` for
  migrations (`prisma migrate deploy` needs a session connection). Prisma
  `connection_limit` applies per process; size it so replicas × limit stays
  under the database's `max_connections`. Run migrations as a separate release
  step against `DIRECT_URL`.
- **DPDP:** see [`DPDP.md`](DPDP.md) for consent enforcement, retention
  schedules, erasure API and breach-notification steps.

## 4. Post-deploy checklist

- [ ] `/api/v1/health` and `/api/v1/ready` show database up, expected storage,
      Redis up (if enabled) and webhook secrets present.
- [ ] `PLATFORM_ADMIN_EMAILS` matches the real platform admins; 2FA enrolled.
- [ ] Test a Stripe invoice webhook and a Stripe platform webhook from each
      provider dashboard (expect 200; duplicate replay returns
      `{duplicate:true}`).
- [ ] Test PayPal webhook verification (expect 200; unsigned/invalid cert host
      rejected with 400).
- [ ] Trigger `POST /api/v1/cron/tick` with the secret; inspect per-job
      results.
- [ ] Run `npm run db:restore-drill` against the live backup directory.
- [ ] `ALERT_WEBHOOK_URL` receives a test alert (e.g. trigger a controlled
      failed job/backup).
- [ ] Portal login works with agency code when needed; old localStorage tokens
      are gone (users sign in again).
- [ ] Verify CSP/HSTS at nginx and that `/api/v1/metrics` rejects unauthenticated
      requests in production.
- [ ] `curl -I` the frontend and API: `strict-transport-security`,
      `content-security-policy`, `x-frame-options: DENY`, `permissions-policy`
      present; `x-powered-by` absent.
- [ ] Send a real password-reset email (SMTP configured) and confirm a
      verification email arrives.
- [ ] Confirm `FRONTEND_URL` / `PORTAL_URL` links in an email point at the
      public domain, not localhost.
- [ ] Confirm `DELETE /api/v1/location/purge` and recycle-bin auto-purge
      schedules match the agency's DPDP retention policy.
