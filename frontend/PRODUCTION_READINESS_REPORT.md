# travl.js Travel CRM — Production Readiness Report

**Audit date:** 26 November 2026  
**Scope:** Frontend repository, its runtime/API integration layer, route coverage, configuration, and the previously inspected Traveldesk backend contract. This is a source-code readiness assessment, not a penetration test or a live deployment certification.  
**Verdict:** **Not production-ready yet.** The repository contains a substantial CRM UI and a real API client, but production release should wait for the P0 items and the acceptance gates in this report. Do not interpret the presence of a page or a successful API call as proof that the entire business workflow is production-grade.

> **How to read this report:** “Confirmed” means visible in the inspected source/repository state. “Verify” means the code alone cannot establish the deployed backend/provider/environment behavior. The `.env` file was not opened; only its repository presence/status was observed. No schema/migration files were inspected or changed in this audit.

## 1. Executive decision

The CRM is a **feature-rich product prototype with meaningful backend wiring**, rather than a fully certified production system. Several core journeys exist (lead, quotation, booking, invoice, voucher, operations, messaging), and earlier fixes improved dashboard data, role-aware routing, date-only display, lead/customer linking, and retry handling. The main remaining release risks are:

1. A demo credential is hard-coded in frontend source (`src/lib/api/client.ts:421–423`). Confirm that it cannot authenticate against any production tenant; remove it from production bundles.
2. A local `.env` exists as an untracked file and `.gitignore` does not ignore `.env`. Do not commit it. If it ever contained real credentials and was pushed/shared, rotate those credentials.
3. Access/refresh tokens are stored in `localStorage` (`src/lib/api/client.ts:56–84`), which increases account impact if any script injection occurs. Prefer a backend-managed `HttpOnly`, `Secure`, `SameSite` session cookie design, or document an accepted security decision with compensating controls.
4. Many list screens request at most 500 rows and filter client-side. Larger workspaces can silently hide records and make conversions/reports incomplete.
5. Some screens still contain seeded/sample datasets and hard-coded staff names. Every production screen must clearly use persisted workspace data or show an empty state; sample data must never be mistaken for customer records.
6. Cross-module workflows issue multiple independent writes. Frontend retry checks reduce duplicates, but only backend transactions/idempotency can protect against concurrent requests and ambiguous network failures.
7. The previous TypeScript check failed with diagnostics in `src/stageshow/**` (108 diagnostics were observed in the prior run). The current turn did not rerun it. Release requires a clean type-check/build/lint/test pipeline.
8. Only one test file is present under `src/test`; there is no evidence here of end-to-end coverage for the critical travel/finance workflows.
9. Production backend URL, tenant isolation, provider credentials, backups, monitoring, and legal/security controls must be verified in the actual deployment environment.

## 2. Priority definitions

| Priority | Meaning |
|---|---|
| **P0 — Release blocker** | Security, data loss/exposure, financial correctness, or deployment failure risk. Resolve before real customer data or public release. |
| **P1 — Required for dependable operations** | Breaks important day-to-day workflows, creates incomplete/incorrect records, or prevents support at realistic scale. Resolve before broad rollout. |
| **P2 — Operational maturity** | Strongly recommended for sustained production use; may be scheduled after a controlled pilot if the business accepts the risk. |
| **Verify** | Requires a backend, provider, infrastructure, legal, or live-environment check; source inspection alone cannot confirm it. |

## 3. P0 — Must close before production

### P0.1 Remove demo credential from production source

- **Finding — Confirmed:** `DEMO_CREDENTIALS` with a fixed email/password is present in `src/lib/api/client.ts:421–423`. The login form itself accepts normal credentials, but the credential constant is still part of client source/build unless tree-shaken. Treat it as public.
- **Required:** Remove the credential from production code/bundles. If demo access is needed, provide an isolated demo tenant with non-sensitive, disposable data and rotateable credentials. Ensure this account cannot access any customer tenant or platform administration.
- **Acceptance:** Search built assets for the demo email/password and confirm neither appears. Confirm the demo identity is disabled or restricted server-side in production.

### P0.2 Protect local environment files and rotate exposed secrets

- **Finding — Confirmed:** `.env` is present as an untracked repository file; current `.gitignore` has no `.env` ignore rule. Its contents were intentionally not inspected. `.env.example` contains the local API URL and demo-seed setting only.
- **Required:** Ignore `.env`, `.env.*`, and local secret files while explicitly allowing `.env.example`. Inspect the file locally using the team's secret-handling process; do not paste secrets into tickets/chat or commit them. If it has ever been pushed/shared, rotate affected credentials and review provider access logs.
- **Acceptance:** `git status` does not show local secret files; repository secret scanning is clean; production secrets are injected from the hosting/secret manager, not baked into `VITE_*` browser variables.

### P0.3 Replace local API fallback with fail-fast production configuration

- **Finding — Confirmed:** `src/lib/api/client.ts:19–22` falls back to `http://localhost:4000/api/v1`. `.env.example` also documents localhost. A production build without the correct environment variable can ship a UI that targets localhost and cannot reach the real API.
- **Required:** Validate the API URL at build/startup for each environment. Production must require HTTPS and must not silently fall back to localhost. Document the matching API origin, websocket/realtime origin, CORS allowlist, and cookie domain.
- **Acceptance:** Production build fails on a missing/localhost API URL; staging and production both use HTTPS; browser network trace shows only approved API origins.

### P0.4 Harden session storage and authorization boundary

- **Finding — Confirmed:** Access token, refresh token, and cached identity are stored in browser `localStorage` (`src/lib/api/client.ts:56–84`). The app has client-side route checks (`src/components/crm/Shell.tsx:208–231, 1030–1034`), but client guards are not a security boundary.
- **Required:** Backend must authorize every read/write by user, role, organization, branch, and record ownership. Review moving session tokens to `HttpOnly; Secure; SameSite` cookies with CSRF protection; if bearer/localStorage remains, perform a documented threat review and enforce strict CSP, output escaping, dependency hygiene, short token lifetime, refresh rotation/reuse detection, and forced revocation. Ensure platform-admin routes have independent server-side authorization.
- **Acceptance:** Automated API checks prove a user cannot read/change another tenant's records by changing IDs, URL, filters, or request body. Revoked/expired sessions stop working. CSRF and refresh-token rotation behavior are verified against the live backend.

### P0.5 Establish production security baseline for customer/traveler data

- **Required / Verify:** HTTPS everywhere; secure cookies; strict CORS; Content Security Policy; clickjacking, MIME-sniffing, and referrer protections; rate limits for login, OTP, public forms, imports, message sends, and expensive searches; password policy and account lockout; MFA policy for privileged/finance roles; audit logs for auth, export, role changes, financial writes, and sensitive document access; retention/deletion process; encrypted backups and restore tests.
- **Traveler data:** Passport, visa, birth-date, phone/email, payment references, and location data require least-privilege access, restricted exports, retention limits, and appropriate encryption. Confirm all sensitive fields are encrypted at rest where required and never emitted to browser logs/analytics.
- **Acceptance:** Written security review completed; production headers and rate limits inspected; authorization tests pass for each role/tenant; backup restore rehearsal succeeds; incident/contact owner is assigned.

### P0.6 Make public signup/form abuse-safe

- **Routes:** `/signup` and public `/f/$orgSlug/$formSlug` exist. Public-facing forms can attract spam, scripted submissions, and data poisoning.
- **Required / Verify:** Validate fields server-side; add abuse throttling and bot protection; enforce tenant/form publication state; prevent arbitrary field injection and mass assignment; add consent and privacy notice; sanitize/render submitted text safely; ensure public errors do not reveal tenant/user existence.
- **Acceptance:** Published form accepts only declared fields; unpublished/disabled form cannot submit; abuse limits work; created lead is attributed to the correct tenant/source and carries required consent metadata.

### P0.7 Restore a clean release build and static checks

- **Finding — Confirmed from prior check:** `tsc --noEmit` failed with 108 TypeScript diagnostics in `src/stageshow/**`; no errors in the then-modified CRM files were identified. `src/stageshow/**` appears unrelated to core CRM routes but is included in the TypeScript project, so the repo-wide check still fails.
- **Required:** Fix the diagnostics or isolate a deliberately excluded, independently validated package. Add CI steps for type-check, production build, lint, unit tests, and dependency/security scanning. Do not suppress strict checks globally to make CI green.
- **Acceptance:** All required CI jobs pass from a clean checkout using the documented lockfile and runtime; no ignored or local-only files are needed.

## 4. P1 — Data integrity and core business workflow

### P1.1 Remove/strictly gate sample data from operational screens

- **Finding — Confirmed:** Sample/seed structures remain in areas including bookings, follow-ups, meetings, itineraries, invoices, sales staff, leaves, WhatsApp automation/templates, and operations (examples: `src/routes/bookings.tsx`, `follow-ups.tsx`, `meetings.tsx`, `itineraries.tsx`, `invoices.tsx`, `staff.sales-executive.tsx`, `attendance.leaves.tsx`). Demo seeding is explicitly controlled in some places (`VITE_DEMO_SEED_DATA`) but source-level seeded arrays still exist in others.
- **Required:** For every screen, establish one production rule: persisted API data is authoritative; empty/error/loading states are explicit; fixtures are only available in a separate demo/test environment and are visibly labeled. Never merge fixture rows into live company data. Remove seeded staff identities from assignment/filter controls.
- **Acceptance:** New/empty company sees zero real records plus an empty-state action. Production build with demo seed disabled contains no visible seeded business records. API failure shows an error, never fabricated records.

### P1.2 Add server-side pagination, sorting, and filtering

- **Finding — Confirmed:** At least 41 source occurrences request `pageSize: 500`/`pageSize=500` across core routes/features. Many screens then filter in the browser. This is a hard ceiling and may also be expensive for memory/rendering.
- **Required:** Make paginated APIs the standard list contract with total count/cursor, server-side sort/filter/search, stable ordering, and page controls or virtualized scrolling. Apply it to leads, customers, companies, bookings, quotations, invoices, tasks, conversations, staff, and related-record pickers. For duplicate/retry checks, use a server-side lookup by unique source key rather than scanning a capped list.
- **Acceptance:** Seed >500 records and prove records beyond the first page can be found, edited, exported according to permission, and linked. Pagination does not skip/duplicate rows while records change.

### P1.3 Make multi-step workflows transactional and idempotent on the backend

- **Finding — Confirmed:** Frontend conversion flows create records and then separately create relations/tasks/documents. Retry detection exists in some paths, but multiple independent API calls cannot ensure atomicity or prevent simultaneous duplicate submissions.
- **Required:** Add backend transaction endpoints/idempotency keys for at least: lead + customer + relation + follow-up; quotation → booking + source relations + quotation status; booking → invoice/voucher + booking document reference; itinerary → quotation; campaign send/automation execution. Add unique constraints/keys for source relationships and deduplication where business rules allow. For expected retries, return the original result.
- **Acceptance:** Simulate timeout after server commit, double-click, two tabs, and concurrent requests. Exactly one business record is created; retry returns the same result; partial failures are recoverable and auditable.

### P1.4 Define canonical entities and relationship rules

- **Required:** Publish the data contract for lead, customer/traveler, company, quotation, booking, invoice/payment, supplier/payable, itinerary, voucher, conversation, task, and audit event. Use stable backend IDs; define allowed relation types and direction; decide which fields are authoritative and which are snapshots. Add merge/archive history and duplicate policies for email/phone with international normalization.
- **Acceptance:** Each UI label maps to a canonical API value; entity detail screens show linked records by ID; deleting/merging a record preserves required history and does not orphan invoices/bookings.

### P1.5 Complete lead-to-trip lifecycle

- **Minimum journey:** inquiry capture → owner/SLA → consent → traveler profile → qualification/pax/dates/budget/destination → follow-up/meeting → itinerary/quotation → customer approval → booking confirmation → supplier confirmation → payment/invoice → ticket/voucher → operations → post-trip feedback/refund/repeat marketing.
- **Required fields/rules:** Travel start/end dates, pax and passenger names, currency, destination flexibility, lead source/campaign, service status, lost reason/reactivation date, approval timestamps, supplier refs, payment schedule, cancellation/refund rules, visa/document dependencies, emergency contact, and trip status. Ensure conversion does not silently imply a confirmed trip or supplier booking.
- **Acceptance:** A trained travel agent can complete the end-to-end journey without re-entering the same traveler/contact/date/price data and can see the current owner, next action, blockers, and source links.

### P1.6 Finance correctness and accounting controls

- **Required / Verify:** Backend is authoritative for decimal/money arithmetic, exchange rates, tax/GST, invoice numbering, credit notes, payment allocation, refunds, write-offs, rounding, and balance/aging. Use immutable ledger entries; distinguish invoice status from booking status; prevent overpayment/duplicate payment; record payment method/reference/settlement; handle partial payments and cancellations. Confirm GST/e-invoice compliance for the target business and jurisdiction with the accountant/provider.
- **UI gaps to close or explicitly scope:** A consolidated receivables/payables/expense/reconciliation view, supplier payment tracking, refund/credit-note workflow, audit/export permissions, and reconciliation against bank/payment provider records. Do not claim accounting software parity until these work end-to-end.
- **Acceptance:** Reconcile invoice totals, GST, payment allocations, outstanding, refunds, and reports against backend ledger fixtures approved by finance. Concurrent edits cannot overwrite paid/billed amounts.

### P1.7 Use real staff membership and workload data

- **Finding — Confirmed:** Static `STAFF` names are used for assignment defaults, filters, demo activity, and itinerary/booking operations in multiple screens.
- **Required:** Load active members for the current organization/branch and use member IDs as stored values, names only as labels. Handle inactive/deleted members, unassigned work, role eligibility, branch boundaries, and reassignment audit. Confirm owner IDs do not depend on display names.
- **Acceptance:** A new company with different users sees only its actual eligible staff; assignment persists by ID and appears consistently in all linked pages.

### P1.8 Make dates, currency, and localization consistent

- **Required:** Define organization timezone and locale in workspace settings; store timestamps as UTC and date-only travel dates as date-only values. Apply a single formatter to all routes. Avoid `toISOString().slice(0,10)` for user-local date creation. Define currency per record; convert only with dated, auditable FX rates. Keep dashboard totals from mixing currencies.
- **Acceptance:** Test timezone boundaries, DST where applicable, overnight shifts, date-only travel/deadline fields, multi-currency bookings, and invoice rounding. Every screen displays the same date and currency for a record.

### P1.9 File/document handling and sensitive media

- **Required / Verify:** Enforce size/type/extension and magic-byte validation server-side; malware scan and quarantine; private object storage; short-lived signed links or authenticated streaming; retention and deletion; upload progress/error/retry; attachment access audit. Passport/visa documents must not be public URLs. Review preview iframe headers/content sanitization.
- **Acceptance:** Unauthorized user cannot download another tenant's file by guessing an ID/URL. Malicious/oversized files are rejected and logged; deletion removes access and meets retention policy.

### P1.10 Make integrations truthful and recoverable

- **Required / Verify:** Treat integration tiles as disconnected until actual OAuth/token handshake succeeds. Implement OAuth state/PKCE, token encryption/refresh, provider webhook signature checks, retries/backoff, dead-letter/replay visibility, rate limits, disconnect/revoke, sync cursors, and per-tenant connection ownership. Show last successful sync and actionable provider errors. Verify WhatsApp templates/opt-in, email bounce/unsubscribe, SMS consent, ad sync attribution, and provider terms.
- **Acceptance:** Each enabled integration passes a staging live-send/sync round trip with approved test recipients, webhook replay, expiry, disconnect, and failure recovery. No UI says “connected/sent” when only locally queued or opened.

## 5. P1 — Route/page readiness matrix

This inventory reflects current source routes and earlier source review; green/yellow status below is about UI coverage, not production certification.

| Area | Current coverage | Production work still required |
|---|---|---|
| Dashboard | API-backed KPI/agenda/alerts implemented | Validate metric definitions, role-filtered totals, date range semantics, currency aggregation, and stale/error states against backend. |
| Leads / lead detail / lost leads | Broad workflow UI and backend records | Pagination, staff IDs, dedup/merge policy, SLA, consent, attachments, complete source attribution, durable activity/audit, transactional conversion. |
| Contacts / companies | Contact and company pages exist | Golden traveler profile, multiple travelers/addresses/documents/consents, account policy/credit approval, server-side search/pagination and company-member relationships. |
| Follow-ups / tasks / meetings / deadlines / calendar | CRUD/view surfaces exist | Remove fixtures, unify task/meeting/deadline entity links, real reminders/escalation/calendar sync, recurrence, timezone handling, overdue rules, notification delivery audit. |
| Quotations / itineraries / bookings | Builder and lifecycle pages exist | Server-authoritative pricing/tax, versioning/approval, supplier confirmation, passenger details, availability constraints, transaction/idempotency, cancellation/reissue flow. |
| Invoices / finance | Invoices/payment UI and backend routes exist | Accountant-approved ledger rules, payables/expenses/reconciliation/refunds/credit notes, provider settlement, GST/e-invoice jurisdiction verification, immutable audit. |
| Vouchers / live operations / assets | Voucher/ops/upload surfaces exist | Prevent fixture fallback; real supplier confirmations, itinerary manifests, document security, operational exception handling, trip change/cancel/refund lifecycle. |
| WhatsApp / email / mailbox / marketing | Conversations, templates, campaigns and integrations exist | Consent/DNC enforcement, unified customer history, delivery/bounce/webhook status, assignment SLA, retry/duplicate-send protection, template approval and tenant/provider validation. |
| Automation / bot flows / workflows | Builders and APIs exist | Versioned publish/rollback, dry-run, validation, permissioning, rate/loop limits, execution logs, retry/dead-letter, consent check at send time. |
| Staff / attendance / leaves / location / academy | Pages and APIs exist | Replace seeds, role/branch checks, privacy/retention for location, approval audit, reliable device/permission handling, applicable employee policy review. |
| Integrations / settings / billing / admin | Management surfaces exist | Verify secrets never reach browser, platform separation, plan enforcement, privileged action audit, production-config validation, account recovery and support runbooks. |
| Public forms / signup / landing | Public routes exist | Abuse controls, consent/privacy copy, publish/unpublish, domain/tenant validation, spam monitoring and accessibility review. |

### Features that may warrant a new page or a dedicated workflow

Do not create pages just to increase page count. Add a dedicated page only if a role has a separate daily job and shared records cannot support it cleanly. Likely candidates after backend capability is confirmed:

- **Finance hub:** receivables, payables, expenses, reconciliation, refunds/credit notes, tax exports.
- **Unified Inbox:** shared WhatsApp/email/call queue with assignment, SLA, consent and complete customer timeline.
- **Visa & traveler documents:** application checklist, appointments, expiry/renewal reminders, access-controlled document vault.
- **Supplier management:** contracts, rate validity, confirmation, purchase orders, payable settlement and supplier performance.
- **Support/service recovery:** trip disruption, cancellations, complaints, refunds, escalation and post-trip resolution.

These are product scope recommendations, not claims that backend endpoints or schemas currently exist. Confirm operational requirements and Lovable-managed schema/backend support first.

## 6. P1 — UX, accessibility, and operational correctness

- Every screen needs loading, empty, permission-denied, API-error, stale-data, and retry states; never show invented fallback rows when the API fails.
- Prevent double-submit; make destructive actions confirmable and recoverable; explain what a status change triggers; preserve unsaved drafts and warn before navigation.
- Add field-level validation and server error mapping; normalize phone/email; validate travel dates (`return >= departure`), pax, currency, GST fields, and required booking/supplier information.
- Ensure responsive operation on common laptop/tablet/mobile sizes for field staff; tables need usable small-screen alternatives.
- Add keyboard navigation, visible focus, semantic labels, contrast, screen-reader status announcements, dialog focus management, and reduced-motion support.
- Add accessible export progress, row counts, filters, and permission-aware masking. Exports should log who exported what and when.
- Confirm status labels match backend enums; no UI-only status should imply a backend state that does not exist.

## 7. P2 — Reliability, scale, and maintainability

- Add structured frontend error reporting with request ID, route, organization-safe context, release version, and user consent policy; never attach tokens, secrets, passport data, or message content by default.
- Add production monitoring for API latency/error rate, auth failures, queue depth, integrations, realtime disconnects, upload failures, campaign delivery, and scheduled jobs.
- Define backup/restore RPO/RTO, incident response, data export/deletion support, support escalation, and deployment rollback process.
- Pin/verify Node/package-manager versions and use one canonical lockfile. This repository currently contains both `bun.lock` and `package-lock.json`; choose and document one CI/deployment path.
- Review dependency license, vulnerability, and update policy; run secret scanning and software composition analysis in CI.
- Add server pagination virtualization/caching limits, query invalidation policy, cancellation of stale requests, and measured performance targets for large tenants.
- Add organization-level audit/activity timeline with actor, timestamp, before/after, source, and correlation/request ID for business-critical mutations.
- Add soft-delete/restore policy where records are operationally sensitive; hard-delete only under controlled retention/privacy workflows.

## 8. Required verification plan before launch

No tests were run while preparing this report. The prior `tsc --noEmit` result is known to fail in `src/stageshow/**`. The following should be executed by CI/release owner before deployment:

1. **Static/release checks:** clean install from the selected lockfile; type-check; lint; production build; test suite; dependency and secret scans.
2. **API contract:** validate auth refresh, CSRF, errors/envelopes, pagination, optimistic concurrency, uploads, exports, websocket/SSE reconnect, and all used route/method combinations against staging.
3. **Role matrix:** owner/admin, sales, operations, finance, read-only, branch-limited, suspended, and platform-admin accounts. Test both navigation and direct URL/API access.
4. **Tenant isolation:** cross-tenant reads/writes, relation linking, search, exports, file IDs, public forms, campaign recipients, and realtime events.
5. **Critical journey E2E:** lead → customer → follow-up → meeting → itinerary/quotation → booking → supplier ops → invoice/payment → voucher → cancellation/refund → reports.
6. **Failure/retry tests:** double click, simultaneous requests, timeout after server commit, offline reconnect, partial relation/task failure, provider outage, expired credentials, duplicate webhook, and large imports.
7. **Finance reconciliation:** sample cases approved by finance/accounting: multi-currency, tax, rounding, partial payment, overpayment, refund, cancellation, credit note, outstanding and aging.
8. **Data and scale:** >500 records per major module; import/export at expected maximum; large inbox; long history; slow network; storage limits.
9. **Security/privacy:** XSS/CSRF/CORS, rate limits, OTP/reset, file upload/download authorization, CSP/headers, secrets in built assets, consent/DNC, retention/deletion, sensitive-field masking.
10. **User acceptance:** sales, operations, finance and admin staff perform a real scripted trip with seeded staging data and sign off on data correctness and handoff points.

## 9. Go-live gates

Go live only after all of these are true:

- [ ] P0.1–P0.7 closed and evidenced.
- [ ] No demo credentials, test tenant shortcuts, or seeded sample business data in production.
- [ ] `.env` and provider secrets are excluded from git/build artifacts and rotated if exposure is possible.
- [ ] Production API, websocket, CORS, cookies, HTTPS, domains, and tenant provisioning are verified.
- [ ] Backend authorization and tenant isolation are proven independently of frontend route guards.
- [ ] Critical create/convert/pay/send operations are backend-transactional/idempotent or carry an explicitly approved, tested recovery design.
- [ ] Pagination covers the complete dataset; no 500-row silent ceiling remains on operational flows.
- [ ] Finance and tax outcomes are signed off by the responsible finance/accounting owner.
- [ ] Backups restore successfully; monitoring, support owner, and rollback plan are active.
- [ ] Required CI and staging E2E/role/security checks pass from a clean checkout.
- [ ] Sales, operations, finance, and admin users sign off the real journey.

## 10. Recommended implementation order

**Phase 0 — Secure the release surface:** remove demo credential, protect/rotate secrets, fail-fast production env configuration, resolve TypeScript/build/lint failures, establish CI.

**Phase 1 — Protect data and access:** backend tenant/RBAC verification, session hardening, audit, public form abuse protection, upload access/security, backup/restore.

**Phase 2 — Make daily records dependable:** remove fixtures from production views, staff IDs, server pagination/search, canonical entities/relations, timezone/currency rules.

**Phase 3 — Guarantee workflow correctness:** backend transactions/idempotency for conversions/payments/vouchers/campaigns; finance sign-off; cancellation/refund and supplier lifecycle.

**Phase 4 — Verify integrations and launch:** provider staging round trips, observability, scale/security/E2E checks, user acceptance, staged rollout with rollback.

## 11. Final answer

**Today’s status: NOT READY for production customer data.** The project has a broad CRM surface and useful backend integration, but the P0 security/config/build gates and P1 data-integrity, scale, demo-data, finance, and end-to-end verification work remain. A page being present does not prove its workflow is complete. Close and evidence the gates above before calling the system production-ready.
