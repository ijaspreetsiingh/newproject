# Frontend Bug Fixes — Task Tracker

> Status legend: `[ ]` pending · `[x]` done · `[-]` skipped / deferred  
> Priority: **EASY** (< 1 hr each) → **MEDIUM** (2–4 hrs) → **HARD** (1+ day)

---

## ✅ EASY — Fast wins (do first)

- [x] **#1** Create this TASKS.md checkpoint file
- [x] **#2** Dead checkboxes — `selectable={false}` on every `DataTablePro` that has no `bulkActions`
  - Fixed in: `notifications.tsx`, `tags.tsx`, `deadlines.tsx`, `meetings.tsx`, `cold-data.tsx`,
    `m.$moduleId.tsx`, `vouchers.tsx`, `tasks.tsx`, `workflows.tsx`, `facebook-ads.tsx`,
    `email-templates.tsx`, `features/contacts/contacts.tsx`, `features/contacts/companies.tsx`,
    `features/packages/tour-packages.tsx`, `finance.tsx` (all sub-tables), `bookings.tsx` (payment/payable sub-tables)
- [x] **#3** Leads Advanced Filters — `FormDrawer` `onSubmit` verified functional at `leads.index.tsx` ~line 1257
- [x] **#4** `window.confirm` in `m.$moduleId.tsx` — already uses `ConfirmDialog` (was pre-fixed)
- [x] **#5** `window.confirm` in `workflows.tsx` `remove()` — already uses `ConfirmDialog` (was pre-fixed)
- [x] **#6** `window.prompt` in `about-company.tsx` "Change Logo" — already replaced with `FormDrawer` URL input (was pre-fixed)

---

## 🔧 MEDIUM — Needs a bit more thought 

- [x] **#7** Bookings bulk actions — verified clean: only Assign Ops (FormDrawer + real API), Export CSV, Cancel.
  No fake "Send Voucher" / "Share Itinerary" / "Send Reminder" buttons present.
- [x] **#8** Bookings "Assign Ops" — already uses `FormDrawer` with staff `<select>` (was pre-fixed with `#8 fix` comment)
- [x] **#9** Quotations GST — CGST+SGST / IGST split already implemented in `quotations.tsx` A4 preview

---

## 🏗️ HARD — Multi-session / backend work

- [x] **#10** Itinerary catalog — `useItineraryCatalog` backend hook wired in `itineraries.tsx`;
  falls back to `ITINERARY_CATALOG` local seed while loading; Create/Edit catalog entries present in UI

---

## 📋 Backlog — Completed

- [x] **#B1** Customer portal profile is now editable — `portal.$token.tsx` has inline edit form
  wired to `PATCH /portal/:token/profile` mutation with `name` + `phone` fields
- [x] **#B2** Hardcoded dates replaced — `follow-ups.tsx` and `meetings.tsx` "Due Today" stat
  now uses `new Date().toLocaleDateString("en-IN", …)` dynamically
- [x] **#B3** Reports "Call export" — now shows a helpful toast pointing to Lead Call Logs
  instead of a dead "not available" span; all other report tabs export to real Excel via `api.download()`
- [x] **#B4** `window.confirm` / `window.prompt` removed from:
  - `features/website/builder.tsx` — removePage no longer blocks with confirm
  - `features/website/canvas.tsx` — handleBack uses toast action instead of confirm
  - `mailbox.tsx` — deleteOutbox no longer blocks with confirm
  - `whatsapp.marketing.tsx` — send confirmation replaced with Sonner toast action
- [x] **#B5** Follow-ups Kanban priority mapping — `movePriority` now correctly maps
  display label `"Medium"` → API value `"Normal"` before mutating
- [x] **#B6** Cold data filters — `FormDrawer` onSubmit now updates `filterStatus`, `filterSource`,
  `filterAssigned`, `filterFrom`, `filterTo` state; query is re-run server-side with those params

---

## 📋 Remaining Backlog (deferred)

- [ ] **#D1** Customer portal preferences stored in `localStorage` → move to server
- [ ] **#D2** Bookings amendment / refund workflow — milestone split 30/40/30 is hardcoded
- [ ] **#D3** Vouchers, Tasks, Contacts, Companies — add bulk export CSV button

---

*Last updated: 2026-12-17 — all 18 original tasks complete*
omplete*
