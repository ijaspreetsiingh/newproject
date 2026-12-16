# travl.js CRM — Feature Parity & Maturity Plan

**Goal:** Bring travl.js CRM's travel-specific depth (itinerary, voucher, supplier) and overall polish up to the level of established travel CRMs (e.g. TravoCRM), so it is "battle-tested, polished" and market-ready. Strictly additive — no existing content, level, or feature is removed.

**Scope:** Frontend (panel only) + Backend. No DB schema changes (Lovable-managed); use existing `Record`/`extra`/`meta` JSON columns and new service modules.

---

## Status (as of 2026-12-15)

| Phase | Area | State |
| ----- | ---- | ----- |
| Phase 1 | Itinerary (day-wise) | ✅ Done — day CRUD + reorder + branded PDF live (`itineraries.routes.ts`, `itinerary-builder`/`itinerary-plan`). |
| Phase 2 | Voucher (end-to-end) | ✅ Done — generate/send/cancel/PDF/verify-link live (`vouchers.routes.ts`, `voucher-pdf.ts`). |
| Phase 3 | Supplier (rate cards, allotments, PO, ledger) | ⏳ Partial — `hotelRates`/`hotelAllotments`/`purchase-order-pdf` exist; ledger + performance + unified supplier sheet still open. |
| Phase 4 | UX polish | ⏳ Partial — skeletons, confirm dialogs, help sheet, flow-chart, website-builder link done; breadcrumbs, nav filter, a11y/mobile passes still open. |
| Phase 5 | Branded customer portal | ✅ Done — org logo + brandColor wired through portal, PDFs and email (`services/branding.ts`). |
| Phase 6 | Onboarding & help | ⏳ Partial — per-page "How to use" + help sheet done; guided tour, help centre, shortcuts sheet, jargon tooltips open. |

> The travel-specific gap closure is tracked separately in `trea.md`. All six
> tracked gaps are now **done** (white-label branding, visa direct-send,
> rate-card → quotation pricing, traveller profile depth, promotional flyer
> studio, content-library depth).

---

## 0. Current state (already strong)
- Core CRM, sales pipeline, AI agent, automation, comms, marketing, ops, HR, reports, portal, platform admin.
- Gaps vs mature travel CRM: day-wise itinerary builder, polished voucher flow, supplier rate/allotment/PO/ledger, branded portal, UX polish (skeletons, autosave, breadcrumbs, a11y, mobile).

---

## Phase 1 — Itinerary (mature, day-wise)

### Backend
- `backend/src/services/itinerary-builder.ts` (new): build day-wise structure from a booking's linked itinerary record.
  - Parse `record.extra.days[]` = `[{ day, date, title, hotel, meals, transfers[], sightseeing[], notes, inclusions[], exclusions[] }]`.
  - Auto-generate from a package: if booking links a package, pull `package.extra.days` template.
- `backend/src/modules/itineraries.routes.ts`: add
  - `POST /itineraries/:reference/days` — add a day.
  - `PATCH /itineraries/:reference/days/:dayIndex` — update a day.
  - `DELETE /itineraries/:reference/days/:dayIndex` — remove a day.
  - `POST /itineraries/:reference/reorder` — reorder days.
  - `GET /itineraries/:reference/pdf` — day-wise PDF (reuse `generateItineraryPdf` if exists, else add).
- Validation: day index bounds, date within trip range, required hotel/transfer.

### Frontend
- `frontend/src/routes/itineraries.tsx`:
  - Day-wise editor: each day is a collapsible card with hotel select, meals (B/L/D toggles), transfers (from City Transport inventory), sightseeing (from Sightseeing inventory), notes textarea.
  - Drag-to-reorder days (reuse `@dnd-kit` or HTML5 drag; already have Kanban drag pattern).
  - "Generate from package" button → pulls package days template.
  - "Add day" / "Remove day" with confirm.
  - Inclusions/Exclusions editor (line items).
  - Print/PDF button → calls `/itineraries/:reference/pdf`.
  - Share to customer portal (button → POST /portal/token with recordId).
- `frontend/src/routes/leads.$id.tsx` / bookings: "Create itinerary from booking" action.
- `frontend/src/routes/portal.$token.tsx` + `customer.tsx`: render day-wise itinerary (Day 1, Day 2...) with hotel/meals/transfers.

### Acceptance
- A booking can have a multi-day itinerary with hotels/transfers/sightseeing per day.
- Reorder works; PDF exports; customer portal shows day-wise plan.
- No data loss on reorder.

---

## Phase 2 — Voucher (mature, end-to-end)

### Backend
- `backend/src/services/voucher.ts` (new): voucher generation from a booking.
  - Types: Hotel voucher, Flight ticket, Transfer voucher, Activity voucher, Full package voucher.
  - Auto-populate from booking + linked supplier records (hotel allotment, flight inventory).
  - Status: Draft → Issued → Sent → Used → Cancelled.
  - `voucherNumber` = `VCH-YYYY-NNNN` (sequence per org).
- `backend/src/modules/vouchers.routes.ts`: add
  - `POST /vouchers/generate` — from bookingId + type.
  - `POST /vouchers/:id/send` — email to customer (uses mailbox SMTP).
  - `POST /vouchers/:id/cancel` — with reason.
  - `GET /vouchers/:id/pdf` — voucher PDF.
  - `GET /vouchers/:id/verify-link` — mint the signed public verification link (auth).
  - `GET /vouchers/verify/:token` — public verification, scoped to the issuing organisation by the token.

### Frontend
- `frontend/src/routes/vouchers.tsx`:
  - "Generate voucher" wizard: select booking → select type → preview → issue.
  - Voucher preview card (hotel name, dates, room type, meal plan, supplier, confirmation number).
  - Status badges + filters (Issued/Used/Cancelled).
  - Send to customer (email) + download PDF + copy link.
  - Cancel with reason (confirm dialog).
  - Bulk issue (select multiple bookings → generate vouchers).
- `frontend/src/routes/bookings.tsx`: "Issue voucher" action on booking row.
- Customer portal: voucher list with download (already partially there).

### Acceptance
- Voucher generated from booking in <3 clicks.
- PDF downloads; email sends; status tracked.
- Cancelled vouchers marked clearly.

---

## Phase 3 — Supplier (mature: rate cards, allotments, PO, ledger)

### Backend
- `backend/src/modules/suppliers.routes.ts` (new or extend master-listings):
  - Supplier CRUD (name, type: hotel/airline/transport/activity, contact, GSTIN, bank details).
  - Rate cards: `POST /suppliers/:id/rates` (room type, season, rate, currency, validFrom/To).
  - Allotments: `POST /suppliers/:id/allotments` (total rooms, used, release date).
  - Purchase orders: `POST /suppliers/:id/purchase-orders` (from booking, items, amount).
  - Supplier payments: `POST /suppliers/:id/payments` (amount, mode, reference).
  - Supplier ledger: `GET /suppliers/:id/ledger` (POs, payments, balance).
  - Supplier performance: `GET /suppliers/:id/performance` (bookings count, revenue, on-time %).
- Reuse existing `hotelAllotments`, `hotelRates` modules (already present).

### Frontend
- `frontend/src/routes/master-listings.tsx` (extend Suppliers tab):
  - Supplier list with type filter + search.
  - Supplier detail sheet: profile, rate cards table, allotments (with used/total progress), POs, payments, ledger, performance.
  - Rate card editor (add/edit with season + validity).
  - Allotment editor (total rooms, release date).
  - PO creation from booking (select booking → create PO).
  - Payment recording (amount, mode, reference, date).
  - Ledger view (debit/credit/balance).
  - Performance dashboard (bookings, revenue, avg rating).
- `frontend/src/routes/bookings.tsx`: "Create PO" action.

### Acceptance
- Supplier CRUD + rate cards + allotments + POs + payments + ledger all work.
- Allotment shows used/total with progress bar.
- Ledger balances correctly.

---

## Phase 4 — UX Polish (battle-tested, professional)

### 4.1 Loading & empty states
- Replace all "Loading…" text with skeleton components (`Skeleton` primitive in kit.tsx).
- Empty states: icon + explanation + primary CTA + "learn how" link (already started; complete everywhere).
- Error states: friendly message + retry button + "report issue" link.

### 4.2 Form UX
- Unsaved changes guard: `beforeunload` + dirty banner + "Discard/Save" (all forms).
- Autosave indicator on long forms (Settings, Profile).
- Field-level validation (inline errors, not just toasts).
- Required field markers (already started in kit).
- Smart defaults (currency from org, dates from today).
- Duplicate detection warnings (leads, contacts, tags).

### 4.3 Navigation & findability
- Breadcrumbs under header (section → page).
- Nav search input in sidebar (filter visible items).
- Collapsible nav sections with localStorage memory (already have per-section state; persist).
- Active state: left accent bar + bolder label + aria-current.
- Remove duplicate nav destinations (Meetings, Cold Data, Corporate in "More modules").
- Add /staff/flow-chart to Staff group (done).
- Fix Website Builder link (done).

### 4.4 Accessibility
- aria-label on all icon-only buttons.
- Focus-visible styles on nav/menu buttons.
- Skip-to-content link.
- Keyboard navigation in tables (arrow keys, Enter to open).
- Screen reader labels on pagination, checkboxes.
- Color-independent status (icon + text, not just color).

### 4.5 Mobile
- Responsive tables → card lists on small screens.
- Mobile sidebar drawer: focus trap, Escape close, background scroll lock.
- 44px touch targets.
- Bottom action bar for primary actions on mobile.

### 4.6 Professional touches
- Toasts with undo (delete, status change).
- Confirmation dialogs for all destructive actions (already started; complete).
- "Last updated" timestamps on records.
- Optimistic updates (status changes, toggles).
- Print stylesheets (already started for portal; add for itineraries/vouchers/invoices).
- Skeleton loading on dashboard.

### Acceptance
- No "Loading…" text anywhere; skeletons everywhere.
- All destructive actions have confirm dialogs.
- Mobile usable on 360px width.
- Keyboard navigable.

---

## Phase 5 — Branded Customer Portal (mature, white-label)

### Backend
- Organization settings: `branding.logoUrl`, `branding.primaryColor`, `branding.portalWelcome`, `branding.supportEmail`, `branding.supportPhone`, `branding.customDomain`.
- Portal token includes org branding snapshot.
- Email templates use org branding (logo, color, signature).

### Frontend
- `frontend/src/routes/customer.tsx`:
  - Agency logo in sidebar/header (already uses organizationName; add logoUrl).
  - Primary color theming (CSS variable `--cp-mint` → org primary color).
  - Custom welcome message.
  - Support email/phone already there.
  - Custom domain support (already subdomain logic).
- `frontend/src/routes/portal.$token.tsx`: branded header (logo, org name, phone).
- Email templates: logo + signature from org settings.

### Acceptance
- Portal shows agency logo and brand color.
- Emails have agency logo + signature.
- Custom domain works (already).

---

## Phase 6 — Onboarding & Help (battle-tested)

### Frontend
- Real tutorials (replace fake placeholder — already started as "Help" sheet).
- Per-page "How to use" (already started via `help` prop).
- First-run checklist on dashboard (already have SetupBanner; extend).
- Interactive tour (step-by-step overlay for first login).
- Help center page (`/help`) with searchable docs.
- Keyboard shortcuts sheet (`?` key).
- Contextual tooltips on jargon (GST, PAX, margin, voucher, etc.).

### Acceptance
- New user can complete setup in <10 min with guidance.
- Every page has real help content.

---

## Implementation order (suggested)

1. **Phase 4 (UX polish)** — highest impact on "professional" feel; mostly frontend.
2. **Phase 1 (Itinerary)** — core travel depth.
3. **Phase 2 (Voucher)** — core travel depth.
4. **Phase 5 (Branded portal)** — customer-facing polish.
5. **Phase 3 (Supplier)** — backend-heavy, can parallel.
6. **Phase 6 (Onboarding/help)** — last, content-heavy.

## Guardrails (from AGENTS.md / Lovable)
- No edits to `supabase/migrations/` or `drizzle/` — schema changes via Lovable.
- No generated files edited.
- Keep `LOVABLE_API_KEY` out of browser code.
- Secrets via Lovable Secrets.
- Branch: `main` (and `railway-setup` for Railway deploys).
- No force push / history rewrite.

## Files touched (estimate)
- Backend: ~15 new/modified service + route files.
- Frontend: ~20 page/component files + 1 new CSS file.
- No DB schema changes (use `extra`/`meta` JSON + new service modules).

## Testing
- Unit: form validation, date parsing, ledger calc.
- E2E: lead → quotation → booking → itinerary → voucher → invoice → payment → portal view.
- Manual: mobile (360px), keyboard nav, screen reader.
- Load: 1000 leads, 100 bookings.

## Success metrics
- New user completes setup in <10 min.
- Zero "fake" UI elements (tutorials, dead buttons, raw errors).
- Mobile usable.
- Customer portal shows branded, day-wise itinerary with PDF download.
- Supplier ledger balances correctly.
- All destructive actions have confirm dialogs.