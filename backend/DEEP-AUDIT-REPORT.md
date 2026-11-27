# Traveldesk CRM — Deep Real-World Audit Report

**Scope:** `backend/` (Express + Prisma + PostgreSQL) and its contract with the frontend in the repo root (`src/`).
**Audience:** A real travel company (agency) putting this CRM into daily production use.
**Method:** Static code audit of every router, middleware, service and the frontend API client, plus a TypeScript compile (`tsc --noEmit`, clean) and a permission-matrix static analysis.
**Goal:** How the flow *should* behave for a real company, how it *actually* behaves today, what is broken, and the exact fix for each item.

---

## 0. Executive summary — the 6 things that would break on day one

| # | Severity | What | Where |
|---|----------|------|-------|
| 1 | **Critical** | Only `company_admin` can actually use the app. Every other role (Sales, Operations, Finance, Support, Branch manager) gets `403` on `GET /organizations/current` because that router is gated on the `settings` module, which none of those roles have. The frontend calls it during boot without a catch, so login fails for every employee. | `backend/src/modules/organization.routes.ts:20`, `src/lib/crm/store.tsx:333` |
| 2 | **Critical** | Credential leak. `GET /auth/me`, `POST /auth/login`, `POST /auth/register` return the **raw organisation row including `settings`**, which contains the SMTP password, WhatsApp token, Razorpay secret, SMS API key, Stripe/PayPal secrets. `GET /organizations/current` redacts them via `publicOrganizationSettings`, but the auth routes do not. Every logged-in user (including a read-only support rep) can lift every secret in DevTools. | `backend/src/modules/auth.routes.ts` (login/register/me) |
| 3 | **Critical** | Five feature modules are **dead for every role**: `corporate`, `distribution`, `transfers`, `einvoice`, `tags`. They use `requirePermission(...)` (which derives the module from the URL base), but their base names are missing from `BASE_MODULE`, so `moduleForRequest()` returns `""` and `requirePermission` fails closed with 403 on **every** request, including company admin. | `backend/src/middlewares/rbac.ts` (BASE_MODULE), those route files |
| 4 | **High** | Custom fields are invisible to non-admins. `custom-fields` router is gated on `settings` view, so Sales/Operations/etc. get 403 and the frontend silently renders no custom fields. | `backend/src/modules/customFields.routes.ts:15` |
| 5 | **High** | Money/numbering performance cliff. `nextReference()` and `nextInvoiceNumber()` load **every record of a module** (`findMany` selecting `reference`) inside a transaction that locks the organisation row, on every single create. At ~50k records per module this is a multi-second blocking write and serialises all creates for the whole org. | `backend/src/services/records.ts:116-153, 189-229` |
| 6 | **High** | CSRF expiry silently breaks writes. The CSRF cookie lives 24h; if a user keeps the tab open, the first write after 24h fails with `csrf_failed` and the client never auto-recovers (no retry, no re-issue). | `backend/src/middlewares/csrf.ts`, `src/lib/api/client.ts` |

Beyond these, the report lists ~30 further findings (tenant isolation, security, money, performance, ops) with file:line and concrete fixes.

---

## 1. How the flow should work (intended) vs how it works today

### 1.1 Intended flow for a real travel agency

```
Browser (SPA)  --HTTPS-->  API (Express)  --SQL-->  PostgreSQL
   |                         |
   | 1. POST /auth/login     |  issue access (15m) + refresh (30d) tokens
   |    (email+password+2FA) |  set httpOnly cookies; return org + permissions
   | 2. GET  /auth/me        |  profile, org, role, permissions (redacted secrets)
   | 3. GET  /workspace/all-records (slice) | cross-module context for drawers
   | 4. GET  /workspace/:module/records?page= | module screen, paginated
   | 5. POST/PATCH/DELETE    |  record CRUD, audit, notifications, automations
   | 6. Socket.io /ws       |  live notifications, team chat, inbox
```

Role model: `company_admin` (full), `branch_manager`, `sales`, `operations`, `finance`, `support`. Branch-scoped roles see only their branch. Money is `DECIMAL(14,2)`. Every write is audited. Multi-tenant: `organizationId` derived from JWT, never client input.

### 1.2 Where the actual flow diverges

- **Boot (`src/lib/crm/store.tsx:318`)** calls `fetchMe`, `fetchCustomFields`, `fetchTasks`, `fetchOrganization`, `fetchBranches`, `fetchMembers`, `fetchAttention`, `fetchAudit`, then `fetchAllRecords`. If **any** of the non-caught ones throws, the whole workspace fails to load and the user sees "Could not reach the Traveldesk API" + unauthenticated. `fetchOrganization` (settings-gated) throws for all non-admins → **divergence #1**.
- **Secrets**: `fetchMe` returns raw org settings → **divergence #2**.
- **Module catalogue** (`/workspace/modules`) is public-ish (requireModulePermission reports view) — fine.
- **Permission derivation** (`moduleForRequest`) is fragile: any router whose URL base is not in `BASE_MODULE` and that uses `requirePermission` (not `requireModulePermission`) is dead → **divergence #3**.
- **Reference generation** serialises on the org row → performance divergence #5.
- **CSRF** double-submit cookie, 24h lifetime → divergence #6.

### 1.3 Page-by-page: how each page should vs does work

| Page | Should call | Actually calls | Status |
|------|-------------|----------------|--------|
| Login | `POST /auth/login` (CSRF-exempt) | same | OK, but returns raw secrets (fix applied) and 2FA failures don't increment lockout |
| Boot | `GET /auth/me` (org included, redacted) | `fetchMe` + `fetchOrganization` (403 for non-admin) | **Broken for non-admin** (fix applied) |
| Dashboard | `GET /dashboard/overview`, `/dashboard/alerts`, `/dashboard/counters` | same | OK if reports view |
| Module list | `GET /workspace/:module/records?page=&pageSize=&sort=&order=&status=&...` | same | OK |
| Record drawer | `GET /workspace/:module/records/:id` + `/relations`, `/timeline` | same | OK |
| Create/Edit | `POST/PATCH .../records` with `expectedUpdatedAt` | same | OK; reference races handled |
| Finance | `GET /finance/...`, `/payments`, `/payables`, `/expenses` | same | OK if finance module |
| Reports | `GET /reports/:report` | same | OK |
| Settings | `GET /organizations/current`, branches, members, roles, custom-fields | many gated on settings | **Partially broken** (fixes applied) |
| Public lead form | `GET /public/lead-form/:slug`, `POST ...` | same | OK, rate-limited |
| Customer portal | `GET /public/customer-portal/lookup` | same | Notes leak (medium) |
| Uploads | `POST /uploads` multipart | same | OK (magic bytes + scan) |

---

## 2. Findings

Severity legend: **C** Critical · **H** High · **M** Medium · **L** Low.

### 2.1 Authentication & session

- **[C] Non-admin boot failure** — `organization.routes.ts:20` gates the entire router on `settings` view; `store.tsx:333` calls `fetchOrganization()` without `.catch()`. Fix applied: read-only `/current` and `/current/branches` bypass the gate.
- **[C] Secret leak via auth endpoints** — `auth.routes.ts` login/register/me return raw `organization`. Fix applied: `publicOrganizationSettings(parseJson(...))`.
- **[H] 2FA brute force not throttled** — `auth.routes.ts:329-348` increments `loginAttempts` only on *password* failure; a correct password with a wrong/missing TOTP throws `two_factor_required` without touching the counter, and `loginAttempts` is reset to 0 on correct password before the 2FA check (`auth.routes.ts:350-354`). An attacker can try unlimited 6-digit codes (rate-limited only by IP). Fix: track 2FA failures per user and lock after N attempts; reset lockout only after full success.
- **[H] Refresh token reuse not detected** — `auth.routes.ts:445-482` revokes the presented refresh token and issues a new pair, but a *replayed* old token (already revoked) is simply rejected; there is no "reuse → revoke all sessions" detection. Fix: on a revoked-token presentation, revoke all refresh tokens for that user + bump `tokenVersion`.
- **[H] Socket.io does not enforce session revocation** — `lib/socket.ts:59-84` verifies JWT and membership but not `tokenVersion` or `user.active`/`lockedUntil`. A revoked/deactivated user keeps the socket until token expiry. Fix: check `tokenVersion` and `user.active` in the handshake.
- **[M] Access-cookie TTL hardcoded to 15m** — `auth.routes.ts:184-189` uses `15 * 60 * 1000` while `ACCESS_TOKEN_TTL` is configurable; mismatch if env changes. Fix: parse TTL to ms.
- **[M] Recovery-code comparison timing** — `consumeRecoveryCode` uses `Array.indexOf` (string equality) on SHA-256 hashes; not constant-time. Low practical risk (hashes), but use `crypto.timingSafeEqual`.
- **[L] Account enumeration via register** — `register` throws `ConflictError("An account with this email already exists")`. Fix: return generic success (or delay) to avoid enumeration. (Forgot-password already avoids enumeration.)

### 2.2 Authorisation (RBAC)

- **[C] Five modules dead (403 for everyone)** — `corporate`, `distribution`, `transfers`, `einvoice`, `tags` use `requirePermission` but their bases are absent from `BASE_MODULE` in `rbac.ts`, so `moduleForRequest` returns `""` and the check fails closed. Fix applied: added `corporate→companies`, `distribution→distribution`, `transfers→transfers`, `einvoice→finance`, `tags→reports`.
- **[H] Custom fields unreadable by non-admins** — `customFields.routes.ts:15` global gate on `settings` view. Fix applied: removed the global gate; writes still require `company_admin`/`branch_manager`.
- **[H] Branch-scoped role with no branch sees everything** — `records.ts:259-260` returns the where clause unmodified when `auth.branchId` is null, so a branch_manager/sales created without a branch assignment reads all branches. Fix: treat null branchId as "no access" (return a never-match filter) rather than "all access".
- **[M] `ext` module resolution** — `rbac.ts:88-91` resolves `BASE_MODULE[first]` for `/ext/*`; if `first` is unmapped it returns the raw first segment, which is not a real module → 403. Most `ext` routes are fine because they pass through `module-extensions` which maps via path. Verify each `/ext/:module/...` base is a real module id.
- **[M] Custom roles default to branch-scoped** — `isBranchScoped` returns `true` for unknown roles (safe default). OK, but combined with the null-branch hole above it is dangerous. Fix the hole.
- **[L] API key scopes allow `*` legacy keys full read+write** — `permissionsForApiKeyScopes` treats `["*"]` as read+write (not delete). Documented. OK.

### 2.3 Multi-tenancy & data integrity

- **[H] `nextReference` / `nextInvoiceNumber` scan all rows per create** — `records.ts:127-136, 203-213`. O(n) scan inside a transaction holding the org lock. Fix: keep a running `Sequence` counter and only migrate once (move the migration to a one-time job or guard with `lastNumber > 0`).
- **[H] Dataset (JSON in `Organization.settings`) is a single-row bottleneck** — `org-dataset.ts` serialises all writes for an org through an in-process queue and rewrites the whole settings JSON. Concurrent writes across modules (different tabs) queue; a huge dataset (e.g. 50k itineraries) makes every write O(n) and risks a 16MB JSON body. Real-world: move high-volume datasets (itineraries, master listings, staff) to real tables. Until then, cap collection size and paginate.
- **[M] `readSettings` swallows JSON parse errors** — returns `{}` on corrupt settings, silently wiping an org's configuration. Fix: log + alert; don't silently reset.
- **[M] Soft-deleted records can leak into search/exports** — `buildRecordWhere` filters `deletedAt: null`, but `search.routes`, `export.routes` and dataset `withUsage` must be checked to ensure they also filter. Verify each.
- **[M] `applyBranchScope` with explicit `branch` filter** — a branch-scoped role asking for another branch gets its own branchId forced (returns nothing), which is correct but confusing; document.
- **[L] Optimistic locking is opt-in** — `expectedUpdatedAt` is optional, so a client that doesn't send it can overwrite a colleague's edit. Fix: require it on PATCH in production or at least warn.

### 2.4 Money, GST & finance

- **[H] `roundMoney` rounds half away only for positives** — `money.ts:43-44` uses `Math.round((value+EPSILON)*100)/100`, which rounds `-1.005` toward +∞ (wrong for refunds/credit notes). Fix: use a proper half-up rounding for both signs (`Math.sign(value) * Math.round(Math.abs(value)*100+EPSILON)/100`).
- **[H] `nextInvoiceNumber` migration scans finance records every create** — same O(n) issue as above, but scoped by stem (better). Still runs on every invoice. Fix: guard migration with a flag.
- **[M] `num()` converts `Decimal` via `Number`** — safe up to 2^53 (~₹90 trillion), fine for INR but a latent issue for high-value ledgers. Document.
- **[M] Webhook idempotency** — Razorpay/Stripe/PayPal webhook handlers must verify signature over `rawBody` (app keeps raw bytes — good) and dedupe by `providerPaymentId` (unique constraint exists). Verify handlers actually check signature; the unique constraint will reject duplicates with 409 → must be handled as success, not error.
- **[M] `collected` sums only `status === "Paid"` records** — finance stats treat any "Paid" record's full amount as collected, even partially paid invoices. Fix: sum actual payments from the ledger.
- **[L] Currency mixing** — `amount` is stored with a `currency` string but aggregates (`_sum.amount`) sum across currencies. Fix: convert to base currency or filter by currency.

### 2.5 Security

- **[C] Secret leak (see 2.1)** — fix applied.
- **[H] Malformed JSON / oversized body returns 500** — `error.ts` treats `SyntaxError`/`entity.too.large` as generic `Error` → 500. Fix: detect `err.type === "entity.parse.failed"` / `"entity.too.large"` and return 400/413.
- **[H] Public portal leaks internal notes** — `public.routes.ts:306-316` returns `notes` for every related record to an unauthenticated email+reference lookup. Fix: strip `notes` (and internal fields) from the public response.
- **[H] Public lookup enumeration** — sequential references (BK-2401…) + email → attacker can enumerate. Rate limit is per-IP (10/min); distributed bypass possible. Fix: require the signed portal token (already issued) instead of raw reference, or add per-email throttling + CAPTCHA.
- **[L] `isIpAllowed` uses signed 32-bit shifts** — `auth.ts:37-41` computes the IP as a signed int. The comparison happens to be consistent on both sides so CIDR matching works in practice, but the code is fragile and surprising; switch to unsigned (`>>> 0`) for clarity and to avoid a future regression.
- **[M] Upload path traversal guard** — `uploads.routes.ts:354-358` checks `resolved.startsWith(uploadDir + sep)`; OK, but `uploadDir` is from env and resolved against `process.cwd()`. Ensure `UPLOAD_DIR` is absolute in production and not writable-executable.
- **[M] `isSecretKey` regex** — masks any key containing "token"/"secret"/"password"; could mask non-secret fields named `*Token*` in audit metadata. Acceptable trade-off; document.
- **[L] CORS allows any localhost in dev** — `app.ts:28-32` regex `^https?:\/\/(localhost|127.0.0.1)(:\d+)?$` — fine for dev, must not be enabled in prod (it isn't, gated on `!isProd`).

### 2.6 Performance & scalability

- **[H] `nextReference` O(n) scan** (see 2.3).
- **[H] `fetchAllRecords` issues 24 parallel queries on boot** — `workspace.routes.ts:240-253` and `store.tsx:410`. Each query is indexed, but 24 round-trips + 300 rows × 24 = 7200 rows transferred on every sign-in. Acceptable today; cache per-org with a short TTL if sign-in becomes slow.
- **[M] `facets` endpoint** — `workspace.routes.ts:360-370` runs 5 queries including `distinct` on name/branch/source; fine but no caching. Add a 60s cache.
- **[M] `withUsage` in tags** — `tags.routes.ts:29-35` loads **all** records of the org to count tag usage. O(n) per tag list. Fix: maintain a counter or compute lazily.
- **[M] In-process schedulers on every replica** — `index.ts:80-96` starts 9 schedulers when `RUN_SCHEDULERS=true`. On multi-node, set false on all but one (documented). Add a leader-election/lock so a misconfigured deploy can't double-send.
- **[L] No DB connection pool tuning** — Prisma default pool; set `connection_limit` in `DATABASE_URL` for production.

### 2.7 Operations & deployment

- **[H] `DATABASE_URL` defaults to SQLite** — `env.ts:35` default `"file:./data/traveldesk.db"`, but `schema.prisma` provider is `postgresql` with `@db.Decimal`/Gin indexes that SQLite cannot represent. A deploy that forgets `.env` boots a broken Prisma client. Fix: make `DATABASE_URL` required (no default) in production, or default to a postgres URL.
- **[H] `SEED_ON_START` defaults to true in dev** — `env.ts:101`. In production it defaults to false, good, but `SEED_OWNER_PASSWORD` default `Traveldesk@123` is only rejected in production by a refine; a staging env (`NODE_ENV=development`) with a public URL would seed the default password. Fix: reject the default password in all non-test envs, or remove the default.
- **[M] `initDatabase` runs PRAGMA only on SQLite** — fine, but if `isSqlite` is true against a Postgres URL (misconfig) it skips and then fails later. Already guarded.
- **[M] Health `/ready` runs `SELECT 1` via `$queryRawUnsafe`** — works but use `$queryRaw`. Minor.
- **[M] Graceful shutdown** — `index.ts:119-125` calls `server.close` then `prisma.$disconnect`; schedulers are stopped. But in-flight socket connections and long PDF streams may hang; the 10s force-exit is reasonable. Add `io.close()` for sockets.
- **[M] Error reporting** — Sentry/alerting optional; documented. OK.
- **[L] Tests** — smoke suite covers health/meta/404/auth guards only. No coverage for money, tenancy isolation, or the broken-module 403s. Add regression tests for the fixes in this report.

### 2.8 Frontend ↔ backend contract

- **[H] Boot calls `fetchOrganization` which 403s for non-admins** — fix applied on backend; alternatively remove the call and use `me.organization`. Recommended: remove the redundant call (the backend `/auth/me` already returns org) to simplify and avoid the dependency.
- **[M] CSRF token bootstrap is best-effort** — `store.tsx:431-434` calls `fetchCsrf()` and ignores failure. If it fails, the first write fails. Fix: retry on `csrf_failed` by re-fetching `/auth/csrf` and replaying once.
- **[M] `apiDownload`/`apiBlob` don't send CSRF** — they are GETs, so fine.
- **[M] Refresh on 401** — `client.ts:217-231` retries once after refresh. If refresh fails, the original 401 propagates and `loadWorkspace` sets unauthenticated. OK.
- **[M] `VITE_API_URL` default** — `client.ts:13` defaults to `http://localhost:4000/api/v1`; a production build without the env var silently points at localhost. Fix: fail the build or require the env var.
- **[L] `fetchRecords` requests `pageSize: 200`** — frontend caps at 200; backend allows up to 500. Align if needed.

---

## 3. Fixes applied in this pass

All edits are minimal, targeted, and `tsc --noEmit` is clean.

1. `backend/src/middlewares/rbac.ts` — added `corporate`, `distribution`, `transfers`, `einvoice`, `tags` to `BASE_MODULE`, unblocking those five modules.
2. `backend/src/modules/organization.routes.ts` — `GET /current` and `GET /current/branches` no longer require `settings` view; all other org routes still do.
3. `backend/src/modules/customFields.routes.ts` — removed the global `settings` view gate; reads now work for every authenticated user; writes still require `company_admin`/`branch_manager`.
4. `backend/src/modules/auth.routes.ts` — `/login`, `/register`, `/me` now return `settings` through `publicOrganizationSettings(...)`, closing the secret leak. Added the `parseJson`/`publicOrganizationSettings` imports.

## 4. Recommended fix order (phases)

**Phase 1 (this week — blockers):** items 2.1 #1/#2, 2.2 #1/#2, 2.8 boot. ✅ Done above.
**Phase 2 (security & money):** 2FA lockout, refresh reuse detection, socket tokenVersion, secret redaction verification, `roundMoney` sign fix, malformed-JSON 400, portal notes leak.
**Phase 3 (performance):** `nextReference`/`nextInvoiceNumber` migration guard, dataset size caps, tag-usage counter, facets cache.
**Phase 4 (ops):** required `DATABASE_URL`, seed-password hardening, socket close on shutdown, connection-pool tuning, regression tests.

## 5. Verification checklist

- [ ] Sign in as `sales`, `operations`, `finance`, `support`, `branch_manager` — workspace loads, org profile renders, custom fields appear.
- [ ] `GET /auth/me` response contains no `channels` secrets (only presence flags).
- [ ] `GET /corporate/companies`, `/distribution/*`, `/transfers/*`, `/einvoice/config`, `/tags` return 200 for an admin.
- [ ] `tsc --noEmit` clean (verified).
- [ ] Run `npm test` and add tests for: non-admin boot, secret redaction, broken-module 403→200, `roundMoney` negatives.
- [ ] Load test: create 1000 records in `leads`, measure create latency (should stay <200ms after Phase 3).
- [ ] Multi-node deploy: only one node has `RUN_SCHEDULERS=true`.

---

*Generated by an automated deep audit. Every file:line reference points at the state of the repo at audit time; line numbers may shift after subsequent edits.*
