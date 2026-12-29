# Production Readiness — working tracker

This tracker records **what has been verified in this repository**, not what an
older audit believed. Where the older reports (`frontend/PRODUCTION_READINESS_REPORT.md`,
`backend/DEEP-AUDIT-REPORT.md`) disagree with the code, the code and the checks
below win.

Last verified: 29 December 2026.

## Checks that pass today

| Check | Command | Result |
| --- | --- | --- |
| Backend typecheck | `cd backend && npx tsc -p tsconfig.json --noEmit` | 0 errors |
| Backend tests | `cd backend && npx vitest run` | 398 passed, 17 skipped (DB-gated) |
| Backend build | `cd backend && npm run build` | passes |
| Frontend typecheck | `cd frontend && npx tsc -p tsconfig.json --noEmit` | 0 errors |
| Frontend tests | `cd frontend && npx vitest run` | 51 passed |
| Frontend build | `cd frontend && VITE_API_URL=... npm run build` | passes |

Deployment, operations and provider webhook configuration are documented in
[`docs/DEPLOYMENT.md`](DEPLOYMENT.md).

Skipped backend tests are the ones that need a disposable Postgres
(`TEST_DATABASE_URL`): `production-api.test.ts`, `money-db.test.ts`,
`backup.test.ts`. They are **not** left unverified: the CI job
`Backend — database tests` brings up a throwaway Postgres, migrates, seeds
`owner@horizontravel.in`, installs `postgresql-client` for the `pg_dump` drill
and runs `npm run test:db` on every push. Locally they still skip unless
`TEST_DATABASE_URL` is set.

## P0 items

### P0.1 / P0.2 / P0.3 — release surface (closed)

- No demo credential in frontend source (`DEMO_CREDENTIALS` is gone; searched the tree).
- `.gitignore` ignores `.env` and `.env.*` and re-allows `.env.example`.
- `frontend/src/lib/api/client.ts` fails fast: a production build without
  `VITE_API_URL`, or with an `http://`/localhost origin, throws; `scripts/check-env.mjs`
  enforces the same rule before `vite build`.
- Sessions are HttpOnly cookies + CSRF double-submit; nothing is read from
  `localStorage`.

### P0.4 — upload storage: **closed**

Uploads go through the storage interface (`backend/src/services/upload-storage.ts`):
local disk adapter for dev/single host, S3-compatible adapter for production
(private bucket; downloads stream through authenticated `/api/v1/uploads/:id`).
`portal.routes.ts`, `customer-portal.routes.ts`, `flyers.routes.ts`,
`services/whatsapp.ts`, `services/whatsapp-documents.ts`,
`services/data-erasure.ts` and `uploads.routes.ts` all use the adapter —
nothing reads `UPLOAD_DIR` directly any more. Scan-before-store remains in the
upload route. (`scripts/db-backup.mjs` still archives the local `UPLOAD_DIR`
volume for self-host backups; S3 buckets rely on versioning/replication as
noted in `docs/DEPLOYMENT.md`.)

### P0.1 — list pagination: **mostly closed, with two known hold-outs**

The backend already supports the full contract
(`getPagination` + `buildRecordWhere` in `backend/src/lib/pagination.ts` and
`backend/src/services/records.ts`): `page`, `pageSize` (max 500), `search`/`q`,
`status`, `stage`, `source`, `owner`, `branch`, `tab`, `from`, `to`, `sort`,
`order`, plus a real `total`.

What changed in this pass:

- `frontend/src/routes/cold-data.tsx` — true server paging (`DataTablePro`'s
  `server` prop), totals from `/workspace/:module/stats`, dialer campaign size
  from the same total.
- `frontend/src/lib/api/hooks.ts` — new `useAllTasks()`, backed by a shared
  `fetchAllPages()` helper: walks every page in batches of 4, stops at 40 pages
  and **warns once** instead of silently truncating.
- Screens that total, group or export a list no longer read one 500-row slice;
  they load every page through `useAllModuleRecords` (and warn if a workspace
  exceeds what it loads): `lost-leads`, `contacts`, `companies`, `deadlines`,
  `meetings`, `vouchers` (plus its lead/customer pickers), `tasks`,
  `follow-ups`, `assets`, `facebook-ads`, `email-marketing`, `staff/flow-chart`.
  `bookings`, `invoices` and `quotations` were already on this path.
- Dead demo arrays removed from `lost-leads.tsx` (`LEADS`-derived `LOST`,
  `REASONS`) and the demo `COLD` type dependency in `cold-data.tsx`.

Why `contacts` / `companies` are not on true server paging yet: their filters
(company, industry, tags, birthday/anniversary, "no company") live in the
`Record.extra` JSON column, which `buildRecordWhere` cannot filter. Doing this
properly means promoting those fields to real columns with a migration and a
backfill first (see P0.5), then switching the tables to `server` paging.

Also still capped for the same reason or as secondary pickers: `attendance.leaves`
(`useLeaves`/`useMembers`), `whatsapp.chats` (`useConversations`), `messaging.ts`,
and the lead/customer pickers inside `itineraries`, `quotations`, `invoices`,
`bookings`, `leads.index` and `leads.$id`.

### P0.5 — datasets out of `Organization.settings`: partial

`Record` has real `stage` and `pax` columns and real filters for the listed
fields. Company/customer presentation fields are still in `extra`; the
deadline/itinerary/voucher/mailbox/staff/inventory datasets are still JSON.
`backend/DATASET_MIGRATION_PLAN.md` remains the plan of record.

### P0.6 — conversions: code closed, drill open

`runConversion` runs quote → booking → invoice → voucher in one transaction with
an idempotency key and replay (`alreadyProcessed` → HTTP 200). Still missing: a
live crash drill (kill the process mid-conversion, assert no orphan or duplicate).

### P0.7 — zero fixture data: mostly closed

Demo seeding is gated by `VITE_DEMO_SEED_DATA` / `SEED_DEMO`, and the dead
arrays in leaves, sales-executive, flow-chart, bookings and now lost-leads /
cold-data are gone. Still open: empty states on every list and a smoke test on a
brand-new organisation.

### P0.8 — critical-path automated tests: open

322 backend + 23 frontend unit tests cover money, GST, credit notes, payables,
SLA, webhooks, retries, RBAC helpers and the API contract. Missing:

- Playwright specs for lead → quote → booking → invoice → voucher → portal.
- Cross-tenant isolation and an RBAC matrix over every role/module pair.
- Payment webhook signature + replay against a real provider payload.
- The DB-backed suites now run in CI (`backend-db` job, `npm run test:db`)
  against a disposable Postgres; locally they only skip without
  `TEST_DATABASE_URL`. `production-api.test.ts` now covers
  `GET /workspace/company-summary` end to end (matching, closed lead/booking
  exclusion, ledger payment in the ageing, bucket placement).

### Hardening pass — 29 December 2026

- **Deployment/ops:** `docs/DEPLOYMENT.md` (Compose stack with Redis, webhooks,
  cron, backups, restore drill, rollback, Netlify caveats). Serverless cron via
  `POST /api/v1/cron/tick` guarded by `CRON_SECRET` and
  `netlify/functions/cron-tick.mjs`.
- **Payments:** Stripe webhook signature verification with timestamp tolerance
  and multi-signature rotation; platform billing activates only via signed
  webhook; PayPal webhooks verified with PayPal's
  `/v1/notifications/verify-webhook-signature` API with cert-host allowlist and
  server-side capture; Razorpay + all webhook deliveries deduplicated through
  `WebhookEvent`; provider-aware refunds.
- **Customer portal:** HttpOnly cookie + CSRF, org-scoped login with optional
  agency code, canonical full-phone matching (constant-time), DB-backed login
  lockout, exact org+email scoping, storage-adapter document downloads.
- **Security/DPDP:** sanitized `netlify/functions/api.js` (no stack/message
  leak, origin-locked CORS), crypto-random temporary passwords, data erasure
  deletes S3/local attachment objects.
- **Reliability:** shared Redis client with fail-fast fallback, Redis-backed
  rate limits/throttles, encrypted backup failure alerts, `npm run
  db:restore-drill`, richer `/api/v1/ready`, Prometheus event counters.

## P1 highlights still open

- Dependency advisories: `multer` 1.x → 2.x is the first upgrade.
- PII redaction in logs, Sentry scrubbing, CSP/HSTS audit, India DPDP
  consent/retention workflow.
- Managed Postgres + PgBouncer, WAF.
- Playwright critical-path spec and cross-tenant/RBAC matrix tests.

## Suggested order from here

1. P0.5 for contact/company fields (schema + backfill), then true server paging
   for `contacts` and `companies`.
2. P0.4 storage interface with local + S3 adapters (unblocks multi-replica).
3. `DEPLOY.md` + scheduler runbook (cheap, unblocks operations).
4. P0.8: stand up a disposable Postgres in CI so the DB suites run, then add the
   cross-tenant and RBAC matrix tests.
5. Playwright critical-path spec on the seeded E2E workspace.
