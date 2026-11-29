# Dataset (JSON in Organization.settings) → Real Tables Migration Plan

## Why
Packages, master listings, website pages/forms, deadlines, vouchers, workflows and
mailbox data currently live in `Organization.settings` as JSON blobs. This is a
single-row bottleneck (in-process queue, 16 MB cap, O(n) rewrites). High-volume
tenants will hit the cap and slow writes.

## Target tables (Prisma models to add)
- `Package` (id, organizationId, name, destination, duration, price, published, version, createdAt, updatedAt)
- `MasterListing` (id, organizationId, type [hotel|transport|activity], name, supplier, rate, currency, meta JSON, createdAt, updatedAt)
- `WebsitePage` (id, organizationId, slug, name, mode, html, css, published, createdAt, updatedAt)
- `LeadForm` (id, organizationId, slug, title, fields JSON, published, createdAt, updatedAt)
- `Deadline` (id, organizationId, title, dueDate, reason, status, createdAt, updatedAt)
- `Workflow` already has a real model? Check — workflows.routes uses dataset. If real model exists, migrate.
- `Voucher`, `MailboxMessage` similarly.

## Migration steps
1. Add Prisma models + migration (`prisma migrate dev`).
2. Dual-write: org-dataset writes to both JSON and new table (feature flag).
3. Backfill: script reads JSON, inserts rows.
4. Switch reads to new table (feature flag).
5. Remove JSON path after verification.

## Effort
Large — requires schema migration, data backfill script, and frontend API switch.
Until then: size guard (8 MB) + this plan. Do not store > 8 MB in settings.