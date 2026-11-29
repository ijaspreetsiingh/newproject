# travl.js Travel CRM — Real-World Logical Page Linkage & Missing-Features Report

**Date:** 25 Nov 2026  
**Frontend analyzed:** `complete-travel-crm` (travl.js Travel CRM, React 19 + TanStack Start/Router)  
**Backend reference:** `crm-interface-builder-main/backend` (Traveldesk, Express + Prisma + PostgreSQL)  
**Purpose:** Har page ko real-world logical travel-company use ke liye set karna: kya already hai, kya missing hai, aur data ek page se dusre pages me kaise flow hona chahiye.  
**Scope note:** Ye report sirf analysis/roadmap hai. Koi source file change nahi kiya gaya.

---

## 0. Executive summary

- Frontend ke pages **alag-alag mock screens** ki tarah bane hain, lekin real travel company me data **entity-centric** hota hai: ek `Lead` → `Contact` → `Quotation` → `Booking` → `Invoice` → `Voucher` → `Live Ops` → `Reports`.
- Abhi kuch pages (Leads, Cold Data, Follow Ups, Meetings, Deadlines, Tasks) alag data model rakhte hain. Real use me inhe **same IDs + relations** se jodna hoga, warna duplicate data, orphan records aur manual re-entry hoga.
- **Sabse important principle:** Page = view, Entity = single source of truth. Lead create hote hi Contact, Follow-up, Calendar event, Notification, Audit log bhi create hona chahiye.
- Backend already strong hai (generic workspace records, tasks, RBAC, finance, GST, uploads, realtime). Frontend ka main kaam **data layer + entity linking + auth/RBAC + realtime** add karna hai, naye pages banana nahi.
- Is report me har page ke liye: **Real-world purpose → Currently present → Missing → Must link to (data flow)** diya gaya hai.

---

## 1. Global cross-cutting requirements (har page pe apply hona chahiye)

Ye cheezein ek baar ban kar saare pages use karein:

1. **Single API client + envelope unwrap** (`{ success, data }` / `{ success:false, error:{code,message,details,requestId} }`).
2. **Auth context** (`/auth/me` se user, role, branch, permissions) — Shell ka hardcoded user hatao.
3. **RBAC guards** — nav/route/button level par backend `ModuleId` + actions (view/create/edit/approve/export/delete).
4. **Entity IDs** — frontend `number` IDs ko backend cuid/string IDs se replace karo; display codes backend `Sequence` service se lo.
5. **Money** — amounts backend se string/decimal; UI me `Intl.NumberFormat('en-IN')`. Client-side tax calculation hatao (GST backend authoritative).
6. **Dates/TZ** — UTC store, org timezone display (date-fns-tz/Intl).
7. **Status enums** — canonical backend values + label map (i18n style), title-case UI labels.
8. **Attachments** — real `multipart/form-data` upload (≤15MB, virus scan), metadata + preview.
9. **Audit trail** — har create/update/delete/status change ka log (who, when, what).
10. **Trash/restore** — soft delete + restore + purge, not immediate delete.
11. **Realtime** — Socket.IO/SSE for new lead, new message, task overdue, invoice payment, ops update.
12. **Notifications** — bell drawer + SSE stream, unread count, deep-link to entity.
13. **Saved views / filters / export** — per-user saved views, CSV/PDF export blob download.
14. **Global search / command palette** — leads, contacts, bookings, invoices, quotations cross-module.
15. **Multi-tenant / branch scope** — org + branch filter on every list/query.
16. **Consent & DNC** — marketing/email/WhatsApp opt-in, do-not-contact flags.
17. **Dedup/merge** — phone/email based duplicate detection on Lead/Contact/Cold data.
18. **Attachments virus scan + magic-byte check** (backend already does).

---

## 2. Page-by-page real-world requirements

### 2.1 Leads (`/leads`, `/leads/$id`)

**Real-world purpose:** Sales pipeline ka core. Har inquiry yahan se start hoti hai.

**Already present (frontend):**
- Table + Kanban, 9 quick views, advanced filters, bulk assign/status/export, import modal with column mapping, Lead 360° tabs (Activity/Call Logs/Follow Ups/Meetings/Quotations/Invoices).

**Missing (must have):**
- Lead scoring (hot/warm/cold + score reason).
- Duplicate detection & merge (phone/email).
- Saved views per user/role.
- Lead source attribution + campaign/UTM tracking.
- Expected travel dates, pax, budget currency, destination flexibility.
- SLA: first response time, follow-up due, escalation.
- Lost reason + reactivation date (link to Lost Leads).
- Multi-traveller/passenger capture (link to Contacts/Bookings).
- Notes/activities timeline (calls, WhatsApp, email, meetings).
- Attachments (passport, visa, inquiry screenshots).
- Consent/opt-in flags (marketing, WhatsApp).
- Owner history & reassignment audit.
- Auto-create Follow-up/Task on status change.
- Auto-create Contact if not exists (golden record).
- Lead → Quotation → Booking → Invoice conversion chain with back-links.

**Must link to:**
- Contacts (create/update contact)
- Companies (corporate lead)
- Follow Ups (auto task)
- Deadlines (doc/payment deadlines)
- Meetings (schedule)
- Cold Data (source batch)
- Lost Leads (status lost)
- Calendar (due dates)
- Tasks & Notes (activities)
- WhatsApp/Email/Mailbox (comms log)
- Quotations/Invoices/Bookings/Itineraries/Vouchers (sales docs)
- Live Operations (after booking)
- Master Listings/Packages (interest)
- Reports (pipeline analytics)

---

### 2.2 Contacts (`/contacts`)

**Real-world purpose:** Client/contact ka golden record — ek jagah pe sab.

**Already present:** `ContactsModule` (tabs Contacts/Companies) — contact list, tags, birthdays, comm history (from route meta).

**Missing:**
- Multiple phones/emails/addresses per contact.
- Passport/visa document vault with expiry alerts.
- Family members / co-travellers.
- Preferences (hotel star, meal, airline, budget range, destinations).
- Loyalty points / tier / referral tracking.
- Consent/opt-in + DNC.
- Communication timeline unified (calls, WhatsApp, email, meetings).
- Related entities links (leads, bookings, invoices, quotations, itineraries).
- Dedup/merge + import/export.
- GDPR/privacy deletion request handling.
- Contact owner & branch scope.

**Must link to:**
- Leads (inquiry history)
- Companies (employer/corporate)
- Bookings (travellers)
- Invoices/Quotations (billing)
- Itineraries (shared plans)
- Vouchers (issued)
- Follow Ups/Meetings/Deadlines/Tasks (activities)
- WhatsApp/Email/Mailbox (comms)
- Calendar (birthdays/anniversaries/reminders)
- Reports (customer analytics)

---

### 2.3 Companies (`/companies`)

**Real-world purpose:** Corporate client ka procurement — policy, approval, cost centre, consolidated billing.

**Already present:** tab under ContactsModule.

**Missing:**
- Company profile (GSTIN, PAN, billing address, industry).
- Travel policy (allowed cabin class, hotel star, per-diem, approval thresholds).
- Approval chain (who approves what amount).
- Cost centres / departments / projects.
- Negotiated rates / corporate fares.
- Credit limit & outstanding.
- Consolidated invoicing (monthly).
- Account manager assignment.
- Corporate travel requests.
- Document vault (agreements, KYC).

**Must link to:**
- Contacts (employees/travellers)
- Leads (corporate inquiry)
- Quotations/Invoices (corporate billing)
- Bookings (corporate trips)
- Finance (receivables, P&L by company)
- Reports (corporate revenue)
- Settings (policy templates)

---

### 2.4 Follow Ups (`/follow-ups`)

**Real-world purpose:** Sales follow-up execution engine — overdue/due-today/upcoming.

**Already present:** table/today/kanban views, filters, bulk complete/reassign/reschedule, WhatsApp open, create dialog, drawer with call outcome logging, task API wiring.

**Missing:**
- Auto-create follow-up from Lead status/stage change.
- Recurring follow-ups (weekly/monthly).
- SLA & escalation (manager alert on overdue).
- Call disposition analytics (connected/no answer/busy).
- WhatsApp/email template send (not just open wa.me).
- Calendar sync (due date → event).
- Linked entity deep-link (lead/contact/booking).
- Owner workload balancing.
- Follow-up outcome → lead status update suggestion.
- Snooze with reason.
- Saved views.

**Must link to:**
- Leads (related record, status update)
- Contacts (contact phone)
- Meetings (convert follow-up to meeting)
- Deadlines (payment/doc deadlines)
- Calendar (due events)
- Tasks & Notes (activity log)
- WhatsApp/Email (send template)
- Reports (call/follow-up performance)

---

### 2.5 Deadlines (`/deadlines`)

**Real-world purpose:** Track time-critical items (docs, payments, visa, ticketing).

**Already present:** deadline CRUD, reasons management, status auto-overdue, filters, export, detail sheet.

**Missing:**
- Deadline types/templates (document collection, payment, visa appointment, ticketing, hotel confirmation).
- Recurring deadlines.
- Dependency chains (doc deadline → visa → ticketing).
- Reminders (email/WhatsApp/SMS) before due.
- Escalation on overdue.
- Linked entity (lead/booking/invoice/visa application).
- Calendar sync.
- Bulk operations.
- Audit trail.

**Must link to:**
- Leads/Contacts (client deadlines)
- Bookings (ticketing/payment deadlines)
- Invoices (payment due)
- Visa applications (appointment)
- Itineraries (finalization)
- Calendar (due dates)
- Notifications (reminders)
- Reports (SLA compliance)

---

### 2.6 Meetings (`/meetings`)

**Real-world purpose:** Schedule/run/track meetings with leads/clients.

**Already present:** table, filters, create dialog, modes (Office/Video/Client Place), status, agenda, notes, outcome, join URL, backend record wiring.

**Missing:**
- Real calendar sync (Google/Outlook).
- Auto-generated join URL (Meet/Zoom/Teams) — backend service.
- Reminders (email/SMS/WhatsApp).
- Meeting minutes/attachments.
- No-show handling + re-schedule flow.
- Outcome → lead status/quotation conversion tracking.
- Availability/conflict detection.
- Recurring meetings.
- Attendee RSVP.

**Must link to:**
- Leads/Contacts/Companies (attendees)
- Follow Ups (convert)
- Calendar (event)
- Tasks & Notes (minutes/action items)
- WhatsApp/Email (invite + reminder)
- Reports (meeting conversion)

---

### 2.7 Cold Data (`/cold-data`)

**Real-world purpose:** Purchased/scraped/old leads pool for outbound calling.

**Already present:** dialpad, bulk upload, convert-to-lead, edit/delete, filters, dialer campaign creation, backend wiring.

**Missing:**
- Bulk import with column mapping + validation + dedup.
- Auto-dialer queue integration (disposition → status).
- Call recording + playback.
- DNC (do-not-call) list + consent.
- Retry rules (no answer → retry after X days).
- Source quality scoring.
- Conversion analytics (cold → lead → booking).
- Assignment rules (round-robin).
- Notes/interest capture during call.

**Must link to:**
- Leads (convert)
- AutoDialer (campaigns)
- Contacts (create on convert)
- WhatsApp/Email (follow-up)
- Reports (conversion funnel)

---

### 2.8 AutoDialer (`/autodialer`)

**Real-world purpose:** Outbound calling campaigns at scale.

**Already present:** campaign list, stats dialog, live campaign, call next, backend models exist but **routes not mounted** (audit).

**Missing:**
- Mount backend `dialer.routes.ts`.
- Real telephony integration (provider).
- Campaign scheduling & throttling.
- Agent assignment & performance.
- Disposition mapping → lead/cold status.
- Recordings storage + playback.
- Compliance (calling hours, DNC, consent).
- Retry logic & queue management.
- Analytics (connect rate, conversion).

**Must link to:**
- Cold Data / Leads (source contacts)
- Contacts (create/update)
- Follow Ups (auto create on interested)
- Reports (agent/campaign performance)
- Settings (calling hours, DNC)
- Notifications (campaign alerts)

---

### 2.9 Lost Leads (`/lost-leads`)

**Real-world purpose:** Track and revive lost opportunities.

**Already present:** leads filtered by status + lost reason report (audit).

**Missing:**
- Lost reason taxonomy (price, competitor, no response, dates, budget).
- Reactivation pipeline (scheduled re-contact).
- Win-back campaigns (email/WhatsApp).
- Competitor tracking.
- Lost → Cold/Lead re-entry flow.
- Analytics (loss reasons, by source/staff/destination).

**Must link to:**
- Leads (status change)
- Follow Ups (reactivation tasks)
- Email Marketing/WhatsApp (win-back)
- Reports (loss analysis)
- Cold Data (move to cold pool)

---

### 2.10 Calendar (`/calendar`)

**Real-world purpose:** Unified time view of everything time-bound.

**Already present:** calendar events read (audit), event rows.

**Missing:**
- Dedicated calendar events CRUD (backend gap).
- Auto-populate from Follow-ups, Meetings, Deadlines, Booking travel dates, Payment due, Staff leave.
- External calendar sync (Google/Outlook).
- Reminders & notifications.
- Drag-and-drop reschedule → update source entity.
- Color coding by type.
- Availability/conflict detection.
- Multi-staff view.

**Must link to:**
- Follow Ups, Meetings, Deadlines, Tasks (events)
- Bookings (travel dates)
- Invoices (due dates)
- Attendance/Leaves (staff availability)
- Notifications (reminders)

---

### 2.11 Tasks & Notes (`/tasks`)

**Real-world purpose:** General work management (not just follow-ups).

**Already present:** task CRUD, adapter to task DTO, API wiring, pagination.

**Missing:**
- Subtasks & checklists.
- Notes with rich text + attachments.
- Mentions/collaboration.
- Reminders & recurrence.
- Templates.
- Linked entity (lead/booking/invoice).
- Kanban view.
- Time tracking (optional).

**Must link to:**
- Leads/Contacts/Companies/Bookings (related)
- Follow Ups (convert task ↔ follow-up)
- Calendar (due dates)
- Notifications (reminders)
- Reports (productivity)

---

### 2.12 WhatsApp suite (`/whatsapp/*`)

**Real-world purpose:** Primary client communication channel in India travel market.

**Already present:** Chats (assignment, quick replies, notes, lead context, archive/export), Templates (CRUD, approval states), Automation (rules/triggers/conditions/actions/drip), Marketing (broadcast + delivery analytics), Automated Chats (visual flow + AI builder).

**Missing:**
- Unified inbox with Email + Call logs (not 3 separate places).
- Real realtime (Socket.IO) + typing indicators.
- Template approval status sync with Meta.
- Flow graph → backend workflow compile (node graph not stored).
- Quota/usage metrics from backend (daily limit).
- Media handling (images/docs) with virus scan.
- Consent/opt-in management + unsubscribe.
- Quick reply templates with variables.
- Auto-create lead from inbound WhatsApp.
- Chat assignment rules & SLA.
- Delivery failure retry.

**Must link to:**
- Leads/Contacts (chat context, auto-create lead)
- Follow Ups (create from chat)
- Quotations/Invoices (send via WhatsApp)
- Itineraries/Vouchers (send docs)
- Bookings (trip updates)
- Cold Data (outbound campaigns)
- Email Marketing (unified comms)
- Reports (delivery/read/reply analytics)

---

### 2.13 Email Marketing (`/email-marketing`)

**Real-world purpose:** Bulk email campaigns to leads/clients.

**Already present:** upload + column mapping stub, compose, metrics, backend campaigns + SMTP.

**Missing:**
- Real upload + mapping (backend import).
- Template library with variables.
- Segmentation (by destination, status, tags).
- Scheduling + throttling.
- A/B testing.
- Bounce/complaint/unsubscribe handling.
- Suppression list.
- Deliverability metrics (open/click/bounce).
- Consent management.

**Must link to:**
- Leads/Contacts/Companies (recipients)
- Tags (segmentation)
- Email Templates (reuse)
- Reports (campaign performance)
- Settings (SMTP config)
- Consent/DNC

---

### 2.14 Mailbox (`/mailbox`)

**Real-world purpose:** Shared email inbox for client communication.

**Already present:** route exists (audit says gap/unified).

**Missing:**
- IMAP/SMTP sync (backend channels).
- Threading & conversation view.
- Assignment & SLA.
- Canned responses / templates.
- Attachments with virus scan.
- Search & labels.
- Auto-create lead/contact from inbound email.
- Link email to lead/booking/invoice.

**Must link to:**
- Leads/Contacts (auto-create/link)
- Email Templates (canned replies)
- Follow Ups/Tasks (create from email)
- WhatsApp (unified inbox)
- Reports (response time)

---

### 2.15 Email Templates (`/email-templates`)

**Real-world purpose:** Reusable email content with variables.

**Already present:** route exists.

**Missing:**
- Dynamic variables from lead/contact/booking/invoice.
- Version history.
- Preview (desktop/mobile).
- Test send.
- Approval workflow.
- Localization.
- Usage analytics.

**Must link to:**
- Email Marketing (campaign content)
- Mailbox (canned replies)
- Quotations/Invoices/Itineraries/Vouchers (send docs)
- Leads/Contacts (personalization)
- Settings (branding)

---

### 2.16 Invoices (`/invoices`)

**Real-world purpose:** Billing & receivables.

**Already present:** invoice list, GST, line items, payments, aging, QR placeholder, reminders, backend PDF/payment links/credit notes/e-invoice.

**Missing:**
- Payment recording (partial/full) → backend `/payments`.
- Credit notes & refunds.
- E-invoice IRN/QR (backend ready).
- TDS handling.
- Multi-currency + FX.
- Recurring invoices.
- Dunning/reminder automation.
- Payment link (Razorpay/Stripe/PayPal) generation.
- Aging report & alerts.
- Attachments (PO, contract).

**Must link to:**
- Quotations (convert to invoice)
- Bookings (trip invoice)
- Contacts/Companies (billing party)
- Payments (collection)
- Finance (receivables, P&L)
- Vouchers (cost side)
- Reports (GST/GSTR)
- Notifications (payment received/overdue)

---

### 2.17 Itineraries (`/itineraries`)

**Real-world purpose:** Day-wise travel plan builder.

**Already present:** 4-step wizard (Template → Basic → Day plan → Pricing), catalog templates, backend mapping.

**Missing:**
- Supplier rate linkage (hotel/transport/activity).
- Availability check.
- Versioning & approval.
- Collaborative editing.
- Client portal sharing (public link).
- Offline PDF with branding.
- Margin analysis.
- Convert to quotation/booking with back-link.
- Media gallery (images).

**Must link to:**
- Master Listings (hotels/transport/activities)
- Packages (fixed departures)
- Quotations (pricing)
- Bookings (execution)
- Vouchers (ops docs)
- Contacts (share)
- Reports (margin)

---

### 2.18 Travel Bookings (`/bookings`)

**Real-world purpose:** End-to-end trip execution.

**Already present:** day-wise ops, transit, vendors/payables, collections, profit, documents/vouchers, guest preferences, 5-step wizard, backend mapping.

**Missing:**
- PNR lifecycle (create/ticket/void/refund).
- Ticketing & reissues.
- Group rooming & manifest.
- Visa tracking.
- Payment reconciliation (collections vs payables).
- Attachment vault (passports, tickets, vouchers).
- Guest preference capture at booking.
- Realtime ops updates.
- Supplier booking references.

**Must link to:**
- Leads/Contacts/Companies (client)
- Quotations (source quote)
- Invoices (billing)
- Itineraries (plan)
- Vouchers (issue)
- Master Listings (vendors)
- Live Operations (movement)
- Finance (payables/collections/profit)
- Reports (revenue/profit)

---

### 2.19 Live Operations (`/live-operations`)

**Real-world purpose:** Day-of-travel control room.

**Already present:** arrivals/departures/upcoming, ops assignment, sync, checklist, backend endpoints + realtime.

**Missing:**
- Flight status integration (delays/cancellations).
- Incident management (lost baggage, medical, complaint).
- Customer comms (WhatsApp/SMS updates).
- Checklist templates.
- GPS/live tracking integration.
- Staff assignment & handover.
- Manifest generation.
- Alert escalation.

**Must link to:**
- Bookings (trip details)
- Vouchers (hotel/transfer)
- Contacts (travellers)
- Master Listings (vendors)
- Tasks & Notes (incident tasks)
- WhatsApp/SMS (updates)
- Reports (ops performance)
- Calendar (travel dates)

---

### 2.20 Master Listings (`/master-listings`)

**Real-world purpose:** Product catalog (hotels, transports, activities) with rates.

**Already present:** Hotels/Transport/Activity tabs, backend endpoints (hotel-rates, allotments, contract-rates, transfers, activities).

**Missing:**
- Unified listing API (currently 3 separate).
- Inventory & allotment management (hold/release scheduler).
- Rate plans (seasonal, corporate, B2B).
- Supplier contracts & documents.
- Availability search.
- Reviews/ratings.
- Image gallery.

**Must link to:**
- Itineraries (product usage)
- Bookings (vendor selection)
- Vouchers (issued)
- Packages (fixed departures)
- Live Ops (vendor contact)
- Finance (payables)
- Reports (supplier performance)

---

### 2.21 Packages (`/packages`)

**Real-world purpose:** Sellable fixed-departure packages.

**Already present:** route exists (packages feature dir).

**Missing:**
- Fixed departure dates & seat inventory.
- Dynamic pricing (seasonal, early-bird, group).
- Inclusions/exclusions.
- Brochure generation.
- Booking link (public).
- Waitlist.
- Reviews.
- Versioning.

**Must link to:**
- Itineraries (base plan)
- Master Listings (components)
- Quotations (pricing)
- Bookings (execution)
- Reports (sales)

---

### 2.22 Travel Quotations (`/quotations`)

**Real-world purpose:** Price proposal to client.

**Already present:** builder, line items, inclusions/exclusions, terms, advance%, GST totals, amount-in-words, A4 preview, PDF, WhatsApp/email, convert-to-invoice, board/table, backend wiring.

**Missing:**
- Versioning (revised quotes).
- Approval workflow (manager approve discount).
- Client view tracking (opened/viewed).
- Expiry date & auto-reminder.
- Multi-currency.
- Margin analysis (cost vs sell).
- Template library.
- Convert to booking (not just invoice).
- E-signature (optional).

**Must link to:**
- Leads/Contacts/Companies (client)
- Itineraries (plan)
- Master Listings/Packages (cost basis)
- Invoices (convert)
- Bookings (convert)
- WhatsApp/Email (send)
- Reports (conversion/win rate)

---

### 2.23 Vouchers (`/vouchers`)

**Real-world purpose:** Issue hotel/transfer/visa vouchers to suppliers & travellers.

**Already present:** voucher generation + email backend ready.

**Missing:**
- Template library (hotel, transfer, visa, activity).
- QR verification.
- Delivery tracking (sent/opened).
- Audit (who issued when).
- Reissue/void flow.
- Branding per org.
- Bulk issue for groups.

**Must link to:**
- Bookings (trip)
- Master Listings (vendors)
- Contacts (travellers)
- Invoices (cost)
- Live Ops (check-in)
- Reports (voucher stats)

---

## 3. Cross-page data flow matrix (single source of truth)

| Entity created on | Must propagate to | Trigger |
|---|---|---|
| Lead | Contact, Follow-up, Calendar, Task, Notification, Reports | on create |
| Lead status → Lost | Lost Leads, Follow-up (reactivation), Reports | on status change |
| Cold Data → Convert | Lead, Contact, Follow-up, Reports | on convert |
| Meeting scheduled | Calendar, Follow-up (reminder), Lead activity, Notification | on create |
| Deadline created | Calendar, Notification, Lead/Booking, Reports | on create |
| Quotation sent | Lead status, Follow-up, Email/WhatsApp, Reports | on send |
| Quotation → Invoice | Invoice, Booking (optional), Finance, Reports | on convert |
| Invoice created | Finance (receivable), Notification, Reports | on create |
| Payment received | Invoice status, Finance (cash), Booking collection, Notification, Reports | on payment |
| Booking created | Contact (traveller), Itinerary, Voucher (draft), Live Ops, Finance (payable/collection), Reports | on create |
| Voucher issued | Booking, Live Ops, Supplier, Reports | on issue |
| Task/Follow-up completed | Lead activity, Calendar (remove), Reports | on complete |
| WhatsApp/Email inbound | Lead/Contact (auto-create), Inbox, Notification, Reports | on webhook |
| Staff assignment | Lead/Task/Follow-up/Booking owner, Reports | on assign |

---

## 4. Backend gaps still to close (true gaps)

From audit + this analysis:

1. **Mount pending routes:** `dialer.routes.ts`, `leaves.routes.ts` in `routes/index.ts`.
2. **Schema-only models need API:** `StaffLocation`, `AcademyCourse/Progress`, `BotFlow` (node graph), `RecordLineItem`.
3. **Calendar events CRUD** — no dedicated model/route; either aggregate or add.
4. **Google/Microsoft OAuth for Tools** — backend only SMTP test, no OAuth.
5. **Unified inbox** — WhatsApp + Email + Call logs aggregation endpoint.
6. **Unified master listing endpoint** — currently 3 separate (hotel/transport/activity).
7. **Corporate travel** — requests, cost centres, policies, approval chain APIs (partially).
8. **Team chat, agent network, distribution CMS, AI assistant** — phase 2.
9. **E-invoice IRN/QR, GSTR1/GSTR3B, Tally export, reconciliation, dunning, SLA, loyalty, reviews** — backend exists, frontend needs exposure.
10. **Audit logs, custom fields, subscriptions, API keys, platform admin** — admin-only UI missing.

---

## 5. Recommended implementation order (no mistakes)

**Phase 0 — Foundation (do first):**
- API client + types + adapters
- Auth provider + route guards
- RBAC nav filtering
- QueryClient usage everywhere
- Env (`VITE_API_URL`, `VITE_WS_URL`)

**Phase 1 — Core sales linkage:**
- Leads ↔ Contacts ↔ Follow-ups ↔ Meetings ↔ Deadlines ↔ Tasks (shared IDs + relations)
- Auto-create follow-up/task on lead create/status change
- Calendar aggregation
- Notifications + realtime

**Phase 2 — Documents & money:**
- Quotations → Invoices → Bookings → Vouchers → Finance
- GST totals from backend
- Payment recording + credit notes + e-invoice QR
- PDF/blob downloads

**Phase 3 — Comms & ops:**
- WhatsApp realtime + templates + marketing
- Email marketing + mailbox + templates
- Live operations + incidents + manifest
- Master listings + packages

**Phase 4 — Setup & gaps:**
- Integrations/channels connect-disconnect
- Settings/preferences/org profile
- Mount dialer/leaves + schema-only APIs
- Admin-only tabs (audit, custom fields, API keys, platform)

---

## 6. Final one-line answer

**Real company me 23 listed pages alag pages nahi hain — ye ek hi entity graph (Lead → Contact → Quotation → Booking → Invoice → Voucher → Live Ops → Reports) ke different views hain. Sabse pehle shared IDs + relations + auto-create flows banana hai; phir missing features (scoring, dedup, SLA, realtime, finance depth, consent) add karne hain. Naye top-level pages sirf Contacts/Companies/Inbox/Finance justify karte hain; baaki existing pages ke tabs/wiring hai.**

---

*Report prepared from frontend route/content scan + backend audit reports. No source files modified.*
