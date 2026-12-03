# Production Readiness — working tracker

This tracker records **what has been verified in this repository**, not what an
older audit believed. Where the older reports (`frontend/PRODUCTION_READINESS_REPORT.md`,
`backend/DEEP-AUDIT-REPORT.md`) disagree with the code, the code and the checks
below win.

Last verified: 3 December 2026 (`railway-setup` branch).

## Checks that pass today

| Check | Command | Result |
| --- | --- | --- |
| Backend typecheck | `cd backend && npx tsc -p tsconfig.json --noEmit` | 0 errors |
| Backend tests | `cd backend && npx vitest run` | 327 passed, 12 skipped (DB-gated) |
| Frontend typecheck | `cd frontend && npx tsc -p tsconfig.json --noEmit` | 0 errors |
| Frontend tests | `cd frontend && npx vitest run` | 23 passed |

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

### P0.4 — upload storage: **open**

Uploads still write to local disk (`backend/src/modules/uploads.routes.ts`,
`UPLOAD_DIR`). Needed before multiple API replicas: a storage interface
(`put/get/delete/signedUrl`), local adapter for dev, S3-compatible adapter for
production, `Attachment.storedName` holding an object key, a migration script
for existing files, and scan-before-store for the object path. Call sites that
read the upload directory directly and must move with it:
`portal.routes.ts`, `customer-portal.routes.ts`, `services/whatsapp.ts`,
`services/data-erasure.ts`, `scripts/db-backup.mjs`.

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

## P1 highlights still open

- `DEPLOY.md` (deployment, rollback, secrets, runbook) is absent.
- Scheduler multi-node runbook: the advisory lock and `RUN_SCHEDULERS` exist in
  `backend/src/index.ts`, but ownership/failover is undocumented.
- Dependency advisories: `multer` 1.x → 2.x is the first upgrade.
- PII redaction in logs, Sentry scrubbing, CSP/HSTS audit, Redis-backed rate
  limits, India DPDP consent/retention/export-delete flow.
- Managed Postgres + PgBouncer, Redis for sockets/queues, encrypted backup
  restore drill, monitoring/alerting/WAF.

## Suggested order from here

1. P0.5 for contact/company fields (schema + backfill), then true server paging
   for `contacts` and `companies`.
2. P0.4 storage interface with local + S3 adapters (unblocks multi-replica).
3. `DEPLOY.md` + scheduler runbook (cheap, unblocks operations).
4. P0.8: stand up a disposable Postgres in CI so the DB suites run, then add the
   cross-tenant and RBAC matrix tests.
5. Playwright critical-path spec on the seeded E2E workspace.
