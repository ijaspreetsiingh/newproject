# Final Page Coverage & Roadmap — Content-Level Corrected

**Date:** 23 Nov 2026  
**Correction:** Pichhle version me maine **route names** count kiye the aur ~30 naye pages bole the. Tumhari shikayat sahi thi — frontend ke 35 pages ke **andar** pehle se hi bahut content bana hai. Neeche wahi **literal tabs/forms/modals** padh kar nikal gayi hai.

**Audit source:** saare 35 leaf routes + `Shell.tsx`, `kit.tsx`, `lead-modals.tsx`, `crm-data.ts` ka content-level scan.

---

## 1. Sabse bada correction

| Pehle bola | Ab sahi |
|---|---|
| "~30 naye pages" | **Sirf 4 naye top-level pages** justify hote hain |
| "19 modules missing" | **12 modules strong**, **9 partial**, **6 gap** — aur gap bhi page nahi, tab/wiring hai |
| "Flights/Hotels/Transfers/Visa/Groups page banao" | Ye sab **Bookings + Master Listings + Live Ops** ke andar pehle se hain |
| "Inbox page banao" | WhatsApp Chats + Email Marketing + Call Logs already hain — sirf **unify** karna hai |
| "Automation page banao" | WhatsApp Automation (rules + drip) aur Automated Chats (visual flow + AI builder) already hain |

**Bottom line:** Tumhara frontend pehle se hi ~65–70% feature coverage rakhta hai. Kaam **"naye pages banana" nahi, "existing pages ko real backend se wire karna + chhote gaps fill karna"** hai.

---

## 2. 27 backend modules — content-level coverage

### 🟢 Strong (12) — page pehle se hai, bas backend wire karo

| Module | Existing page / content |
|---|---|
| `leads` | `/leads` table + Kanban, 9 quick views, advanced filters, bulk assign/status/export, import modal with column mapping, `/leads/$id` 360° (Activity/Call Logs/Follow Ups/Meetings/Quotations/Invoices tabs) |
| `meetings` | `/meetings` — Today/Upcoming/Completed/Cancelled/No-show, Day Agenda, modes, reminders, outcomes, Google Calendar mock |
| `cold-data` | `/cold-data` — dialpad, bulk upload, convert-to-lead, edit/delete, filters |
| `quotations` | `/quotations` — builder, line items, inclusions/exclusions, terms, advance%, GST totals, amount-in-words, A4 preview, PDF, WhatsApp/email, convert-to-invoice, board/table |
| `bookings` | `/bookings` — day-wise ops, transit, vendors/payables, collections, profit, documents/vouchers, guest preferences, 5-step wizard |
| `operations` | `/live-operations` — arrivals/departures/upcoming, ops assignment, sync, checklist; plus bookings day-wise ops |
| `attendance` | 3 pages — Calendar (heatmap), Records (matrix), Leaves (approve/reject/apply) |
| `automation` | `/whatsapp/automation` — triggers, conditions, actions, stop conditions, drip sequences, rule builder; `/whatsapp/automated-chats` — visual flow builder + AI Flow Builder |
| `reports` | `/reports` — 6 tabs (Lead Reports, Sales & Conversion, Call Reports, Booking Revenue, Destination Analysis, Staff Performance) + CSV export |
| `integrations` | `/integrations` — 10 cards (Meta, WhatsApp, Website, Swipe, Google Sheets/Ads, Justdial, MMT, Booking.com, Yatra) with credentials + test; `/tools` — Gmail/Drive/Calendar/Outlook/Teams + SMTP |
| `settings` | `/settings` — 7 sections (Notifications, Invoice, Attendance, Role Labels, Lead Statuses, Company, Security/2FA/password/IP) |
| `campaigns` | `/whatsapp/marketing` (broadcast + delivery analytics), `/email-marketing` (upload + mapping + compose + metrics), `/whatsapp/templates` (12 templates, approval states) |

### 🟡 Partial (9) — andar hai, par kuch hissa gap

| Module | Kya hai | Kya kam hai |
|---|---|---|
| `inbox` | WhatsApp Chats (assignment, quick replies, notes, lead context, archive/export), Call Logs lead detail me, Email Marketing | Unified shared inbox nahi — 3 jagah bikhra hai; Consent tab nahi |
| `flights` | Bookings me PNR/ticket no., arrival flight, transit | Flight search, PNR queue, ancillaries, reissues/refunds — nahi |
| `hotels` | Master Listings (Hotels tab), vouchers, booking hotel vendor | Room inventory, rate plans, allotments — nahi |
| `packages` | Itineraries (templates, day-wise, pricing/margin), Master Listings Activities | Fixed departures, seasonal rates — nahi |
| `transfers` | Bookings transit (pickup/drop, driver, vehicle), Master Listings Transports | Vehicles/Drivers roster, rail-bus-cruise — nahi |
| `visa` | Lead wizard me Visa field, voucher/itinerary me visa docs | Applications, checklists, appointments, advisories — nahi |
| `groups` | Booking me pax/group tour, WhatsApp chats me Group filter | Group trips, delegates, room blocks — nahi |
| `suppliers` | Bookings me Vendors & Payables, Master Listings | Contracts, purchase orders, settlements — nahi |
| `finance` | Invoices (GST, line items, payments, aging, QR, reminders), Quotations, Bookings payables | Payments hub, Payables ledger, Expenses, Reconciliation, P&L — nahi |

### 🔴 Gap (6) — frontend me koi page/content nahi

| Module | Status | Decision |
|---|---|---|
| `customers` | Customer data leads/bookings/invoices me bikhra; Traveller profiles, Loyalty, Documents nahi | **NEW top-level page** |
| `companies` | Corporate travel requests, policies, cost centres — koi UI nahi | **NEW top-level page** (agar corporate business hai; nahi to Contacts ka tab) |
| `support` | Tickets/refunds/escalations/feedback/KB — nahi | Operations ke andar tab |
| `agents` | B2B agent network, KYC, credit, commissions — nahi | Phase 2 nested page |
| `assistant` | AI assistant / sales intelligence / ops insights — nahi | Tools ke andar tab |
| `distribution` | Website pages, B2C/B2B portal, SEO — nahi | Settings/Setup ke andar tab |

---

## 3. Final recommend kya karein (customer company ki nazar se)

### ✅ Sirf 4 naye top-level pages

| Page | Business reason | Backend |
|---|---|---|
| **Contacts** | Client/contact ka golden record — quotes, bookings, passport, preferences, loyalty, birthdays, tags ek jagah. Aaj lead/bookings me bikhra hai. | `/contacts` ✅ built (mock) |
| **Companies** | Corporate client ka procurement alag — policy, approval chain, cost centre, consolidated invoice. Lead jaisa nahi. | `/corporate/*` 🟢 |
| **Inbox** | Client WhatsApp + email + call karta hai. Agent 3 pages me reply bhool jata hai. Unified queue + assignment + SLA. | `/conversations/*`, `/comms/*` 🟢 |
| **Finance** | Accountant ko lead Kanban nahi — receivables/payables/GST/reconciliation/P&L chahiye. `/invoices` sirf ek hissa hai. | `/payments`, `/payables`, `/expenses`, `/gst/*`, `/reconciliation` 🟢 |

### ❌ Naye top-level pages MAT banao (ye existing pages me tabs hain)

| Backend module | Kahan rakhna hai |
|---|---|
| Flights, Hotels, Transfers, Visa, Groups | **Bookings** ke detail tabs / wizard steps (pehle se wahan hain) |
| Suppliers, Support | **Operations** ke tabs (Vendor/Payable pehle se bookings me hai) |
| Agents, Distribution | **Setup** ke andar, sirf admin/role-based |
| Assistant, Workflows | **Tools / WhatsApp Automation** ke andar |
| Team chat | Floating launcher/drawer — sidebar page nahi |
| Notifications, Search | Bell drawer + command palette already hain |
| Billing, API keys, Audit logs, Custom fields, Platform | **Settings** ke admin-only sub-tabs |
| Academy, Track Location, AutoDialer, Leaves | Pages **pehle se hain** — bas backend wiring pending |

---

## 4. Final sidebar (role-aware, ~7 groups)

```
Dashboard
Sales      → Leads, Contacts, Companies, Quotations, Meetings, Follow-ups, Inbox, Marketing
Bookings   → Bookings, Itineraries, Vouchers, Master Listings
Operations → Live Operations, Attendance (Records/Calendar/Leaves), Assets, Track Location, AutoDialer
Finance    → Invoices, Finance hub, Reports
Automation → WhatsApp (Chats/Templates/Marketing/Automation/Automated Chats), Email Marketing
Setup      → Integrations, Tools, Staff, About Company, Settings, Academy
```

Role-based filtering: sales ko Finance nahi, accountant ko Lead Kanban nahi, admin ko sab. Backend RBAC (6 roles, 27 modules, 6 actions) yahi karta hai.

---

## 5. Backend me jo abhi bhi bilkul naya hai (true backend-only)

Ye frontend me nahi aur na hi existing pages me cover hai — phase 2 me add kar sakte ho:
- Team chat (channels/DM/reactions/files/mentions)
- Agent network (KYC, credit limits, commissions, agent portal)
- Distribution CMS (website pages, destinations, B2C/B2B portal, public lead form, public quote)
- AI assistant (sales intelligence, operations insights, itinerary generator)
- E-invoice IRN/QR, GSTR1/GSTR3B, Tally export, reconciliation, dunning, SLA, loyalty, reviews
- Audit logs, custom fields, subscriptions, API keys, platform admin
- Webhook delivery logs, consent records, message logs
- Dialer + Leaves routes **mount pending**; `StaffLocation`, `AcademyCourse/Progress`, `BotFlow`, `RecordLineItem` models **schema-only**

---

## 6. Ek line me final answer

**~30 naye pages nahi — 4 naye pages (Contacts, Companies, Inbox, Finance).** Packages/Inventory module bhi ab naya deep page ban gaya hai (`/packages`). Baaki sab tumhare existing pages ke andar pehle se bana hua hai; usko real API se wire karo aur chhote tabs add karo. Yehi customer company ki soch hai.

---

*Content-level read-only audit. No source files modified.*
