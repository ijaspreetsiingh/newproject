# DPDP Act 2023 — consent, retention and erasure runbook

This document maps the India Digital Personal Data Protection Act 2023 (DPDP)
duties to the controls that exist in this repository. It is a working runbook
for an agency using Traveldesk, not legal advice.

## 1. Roles

- The **agency** is the Data Fiduciary for its customers' data.
- Traveldesk (the software operator) is the Data Processor unless the agency
  hosts its own instance, in which case the agency controls both roles.
- The agency must name a **grievance officer** (name, email, phone) on its
  website and in customer communications.

## 2. Lawful purpose and consent

| Purpose | Where consent is captured | Enforcement in code |
| --- | --- | --- |
| Marketing email, WhatsApp, SMS, calls | Inbox → Consent (`ConsentRecord`: `email`, `whatsapp`, `sms`, `calls`, `source`, `capturedAt`) | Campaign send skips a contact without consent for that channel; missing consent for WhatsApp/SMS is treated as no consent (`backend/src/services/campaigns.ts`, `whatsapp-sms-fallback.ts`). |
| Transactional messages (booking, voucher, invoice, password reset) | Contract / service delivery — no marketing consent needed | Sent by the relevant service; not gated by marketing consent. |
| Public lead form | Form submission + Turnstile (when configured) | `public.routes.ts` stores the enquiry as a lead; no marketing message is sent without a consent row. |
| Customer portal login | Phone number on the booking, HttpOnly session cookie | `customer-auth.routes.ts`; scoped to one organisation + exact email. |
| Unsubscribe | Link in marketing email (`/unsubscribe` signed token) | `services/unsubscribe.ts` writes `email: false` (and the channel) to `ConsentRecord`. |

Consent records are per organisation and keyed by contact email, so they survive
record edits. A customer can withdraw consent at any time from the unsubscribe
link or by staff updating Inbox → Consent.

## 3. Data inventory (personal data held)

| Data | Storage | Notes |
| --- | --- | --- |
| Leads, customers, bookings, invoices, vouchers | `Record` (`name`, `email`, `phone`, `notes`, `extra` JSON) | Tax invoices keep the buyer identity; contact fields are erased on request. |
| Passport / visa / insurance scans | Attachments (local disk or private S3 via storage adapter) | Scanned for malware on upload; served only through authenticated `/api/v1/uploads/:id`. |
| Chats, call logs, consent rows | `Conversation`, `Message`, `CallLog`, `ConsentRecord` | Erased with the customer. |
| Staff location pings | `StaffLocation` | Retention purge endpoint (`DELETE /api/v1/location/purge?days=90`, company admin only). |
| Audit trail | `AuditLog` | Stores actor + action; erasure audit entry contains counts only, never erased values. |
| Application logs and error reports | Log files / Sentry (optional) | Scrubbed: emails, phone numbers, bearer tokens, JWTs, secret query params, and PII keys are masked before they are written or sent (`backend/src/lib/redact.ts`, `logger.ts`, `error.ts`, `services/sentry.ts`). |
| Backups | Encrypted `pg_dump` + uploads archive (`BACKUP_ENCRYPTION_KEY`) | Retained per `BACKUPS_TO_KEEP`; off-site copy recommended (see `DEPLOYMENT.md`). |

## 4. Retention

| Data | Default retention | Control |
| --- | --- | --- |
| Trashed records (leads, bookings, cancelled items) | 30 days after soft delete | Recycle-bin auto-purge scheduler; per-org `purgeAfterDays` setting (`GET/PUT /api/v1/organizations/current/purge-settings`, `0` = never). |
| Soft-deleted records in trashed state | Until restored or purged | Admin can purge now: `POST /api/v1/workspace/trash/purge-now`. |
| Staff location pings | Operator chosen (default purge window 90 days when triggered) | `DELETE /api/v1/location/purge?days=N` (company admin). Run it on a schedule from cron if location tracking is used. |
| Attachments tied to a record | Deleted with the record / on customer erasure | Storage adapter deletes the object (local file or S3). |
| Tax invoices | Retain per GST law (typically 8 years) | Erasure keeps the invoice legal identity and removes contact fields (`retainedForTax`). |
| Backups | 14 daily backups by default | `BACKUPS_TO_KEEP`; delete old off-site copies on the same schedule. |
| Application logs | Host log rotation policy | Configure log rotation outside the app (Docker `json-file` max-size or host logrotate); do not keep logs longer than needed. |

## 5. Data-subject requests

### Erasure

`POST /api/v1/privacy/erasure` (requires `delete` on `customers`, i.e. company
admin) with `{ "email": "...", "phone": "...", "recordId": "...", "reason": "..." }`.

What it does (`backend/src/services/data-erasure.ts`):

- matches records by exact email or digits-normalised phone (formatted numbers
  such as `+91 98190 01219` match),
- anonymises contact fields in one transaction, soft-deletes personal records,
- keeps tax invoices but strips `email`, `phone`, `notes` and `extra`,
- deletes conversations, messages, call logs, consent rows, queued email, tasks,
  notifications and attachments (including the stored file),
- writes one audit entry with counts only and returns an `erasure_<id>` summary,
- is idempotent: a second run reports zero remaining rows.

### Access / portability

`GET /api/v1/export/...` (organisation export) returns records, conversations,
consents and payments as JSON for the organisation; staff can export a filtered
list to CSV/XLSX from each module. A customer access request can be answered by
exporting the matching lead/customer and related invoices/bookings.

### Correction

Staff edit the record in the workspace; every change is written to the audit
trail.

## 6. Breach notification

Under DPDP, a personal-data breach must be reported to the Data Protection
Board of India and to affected data principals without delay. Operational
steps:

1. Detect: `ALERT_WEBHOOK_URL` alerts (5xx bursts, crashes, failed webhooks,
   failed backups) and `SENTRY_DSN` exceptions.
2. Contain: rotate `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`, `CREDENTIAL_MASTER_KEY`,
   `BACKUP_ENCRYPTION_KEY`, payment webhook secrets and API keys; revoke sessions
   (password change bumps `tokenVersion` and kills existing sessions).
3. Assess scope from audit logs (`AuditLog`) and access logs (query strings are
   dropped; PII is scrubbed).
4. Notify the Board and affected customers with the facts, impact and
   mitigation.

## 7. Security controls that support DPDP

- Multi-tenant isolation: every query scopes `organizationId` from the JWT;
  branch-scoped roles with no branch see nothing.
- RBAC: built-in role matrix pinned by `backend/tests/rbac-matrix.test.ts`.
- Sessions: short-lived access token + rotating refresh token, `tokenVersion`
  revocation, 2FA enforced in production for admin/branch_manager/finance.
- Secrets: org channel secrets redacted from responses; credential vault for
  supplier secrets (AES-256-GCM with `CREDENTIAL_MASTER_KEY`).
- Uploads: magic-byte verification, malware scan, private storage, authenticated
  download, safe stored filenames.
- Logging: PII scrubbing and Sentry envelope scrubbing.
- Transport: HSTS, TLS 1.2+, restrictive CSP and security headers (see
  `SECURITY.md`).

## 8. Operator checklist

- [ ] Publish grievance officer details and a privacy notice on the agency site.
- [ ] Keep `SEED_ON_START=false` / no demo data in production.
- [ ] Set `purgeAfterDays` for recycle bin and schedule location purge.
- [ ] Configure `SENTRY_DSN` / `ALERT_WEBHOOK_URL` and test an alert.
- [ ] Keep `BACKUP_ENCRYPTION_KEY` outside the backup destination; test restore.
- [ ] Rotate secrets on staff exit or suspected incident.
- [ ] Run `POST /api/v1/privacy/erasure` for verified erasure requests and store
      the returned `requestId` in your request register.
