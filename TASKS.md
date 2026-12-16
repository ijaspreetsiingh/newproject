# Frontend Bug Fixes — Task Tracker

> Status legend: `[ ]` pending · `[x]` done · `[-]` skipped / deferred  
> Priority: **EASY** (< 1 hr each) → **MEDIUM** (2–4 hrs) → **HARD** (1+ day)

---

## ✅ EASY — Fast wins (do first)

- [x] **#1** Create this TASKS.md checkpoint file
- [ ] **#2** Dead checkboxes — `selectable={false}` on every `DataTablePro` that has no `bulkActions`
  - Files: `m.$moduleId.tsx`, `vouchers.tsx`, `tasks.tsx`, `meetings.tsx`, `deadlines.tsx`,
    `tags.tsx`, `notifications.tsx`, `cold-data.tsx`, `contacts.tsx` (feature), `companies.tsx` (feature),
    `facebook-ads.tsx`, `email-templates.tsx`, `tour-packages` / `packages.tsx`
  - Root cause: `DataTablePro` defaults `selectable=true`, renders checkboxes with no attached action → user confusion
- [ ] **#3** Leads Advanced Filters — `FormDrawer` has no `onSubmit` → Apply button does nothing
  - File: `leads.index.tsx` ~line 1192
  - Fix: Add `onSubmit` that updates `fSource`, `fStage`, `fAssigned`, `from`, `to` state
- [ ] **#4** `window.confirm` in `m.$moduleId.tsx` delete row button → replace with `ConfirmDialog`
  - File: `m.$moduleId.tsx` ~line 103
- [ ] **#5** `window.confirm` in `workflows.tsx` `remove()` → replace with `ConfirmDialog`
  - File: `workflows.tsx` ~line 263
- [ ] **#6** `window.prompt` in `about-company.tsx` "Change Logo" → replace with inline URL input form
  - File: `about-company.tsx` ~line 395

---

## 🔧 MEDIUM — Needs a bit more thought

- [ ] **#7** Bookings fake bulk buttons — "Send Voucher", "Share Itinerary", "Send Reminder" just toast + redirect
  - File: `bookings.tsx` ~lines 641–676
  - Fix: Disable these buttons with tooltip "Open booking workspace to perform this action",
    OR wire to real API calls if endpoint exists
- [ ] **#8** Bookings "Assign Ops" uses `window.prompt` → replace with proper `<select>` dialog using staff list
  - File: `bookings.tsx` ~line 615
- [x] **#9** Quotations GST — only single "GST" aggregate line; item-wise tax rate already stored
  - File: `quotations.tsx` ~lines 718, 954
  - Fix: In PDF preview totals, split GST into CGST + SGST (intra-state) or IGST (inter-state) per line,
    matching the invoice component's existing pattern

---

## 🏗️ HARD — Multi-session / backend work

- [x] **#10** Itinerary catalog — `ITINERARY_CATALOG` is hardcoded local array, cannot be managed by agency
  - File: `itineraries.tsx` ~lines 566–575
  - Fix: Fetch from `/api/itinerary-catalog` (endpoint already exists in backend); fall back to
    local seed data while loading; add Create / Edit catalog entries in the UI

---

## 📋 Backlog (after above)

- [ ] **#B1** Customer portal profile is read-only — PATCH `/api/customers/me` for name / phone
- [ ] **#B2** Customer portal preferences stored in `localStorage` → move to server
- [ ] **#B3** Reports "Call export" is toast-only — wire to export endpoint or hide button
- [ ] **#B4** `builder.tsx` / `superadmin.tsx` `window.prompt` → `ConfirmDialog` / `FormModal`
- [ ] **#B5** Bookings amendment / refund workflow — milestone split 30/40/30 is hardcoded
- [ ] **#B6** Vouchers, Tasks, Contacts, Companies, Tours — add bulk actions + CSV export

---

*Last updated: auto-updated as tasks complete*
