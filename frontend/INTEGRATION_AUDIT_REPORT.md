# Travel CRM — Frontend ↔ Backend Integration Audit Report

**Date:** 23 Nov 2026  
**Frontend:** `C:\Users\ijasp\OneDrive\Desktop\traveling_product\repo\new\complete-travel-crm` ("travl.js Travel CRM")  
**Backend:** `C:\Users\ijasp\OneDrive\Desktop\traveling_product\repo\crm-interface-builder-main\backend` ("Traveldesk")  
**Purpose:** Deep integration feasibility — kya-kya frontend ke under hai aur kya uska backend support ready hai, aur backend me kya extra hai jo frontend me nahi hai.

---

## Integration status update (26 Nov 2026)

All 10 cards on `/integrations` are now wired to the backend. Nothing on that screen is a
display-only placeholder any more.

| Integration | Backend endpoints | Leads flow into CRM? |
|---|---|---|
| Meta (Facebook & Instagram) | `PUT /integrations/meta-ads/config`, `POST /integrations/meta-ads/sync`, `GET/POST /inbound/meta/:slug` | ✅ Lead-form webhooks fetch the form answers from the Graph API and create `leads` records |
| WhatsApp | `PUT/DELETE /channels/whatsapp`, `GET /channels/whatsapp/web`, `POST /channels/whatsapp/web/{connect,disconnect,test}`, `POST /inbound/whatsapp/:slug` | ✅ Inbound messages land in the shared inbox; QR pairing sends from the agency's own number |
| Website form | `PUT/GET/DELETE /integrations/website-form/config`, `POST /inbound/website-form/:slug` | ✅ Bearer-key POST creates a lead |
| Swipe (Razorpay) | `PUT/DELETE /channels/razorpay`, `POST /webhooks/razorpay` | n/a (payments) |
| Google Sheets | `PUT/GET/DELETE /integrations/google-sheets/config`, `POST /inbound/google-sheets/:slug/sync` | ✅ "Sync now" imports sheet rows as leads |
| Google Ads | `PUT/GET/DELETE /integrations/google-ads/config`, `POST /inbound/google-ads/:slug` | ✅ Lead-form extension webhook creates a lead |
| Justdial | `PUT/GET/DELETE /integrations/justdial/config`, `POST /inbound/justdial/:slug` | ✅ API-key verified push creates a lead |
| MakeMyTrip | `PUT/GET/DELETE /integrations/makemytrip/config`, `POST /inbound/makemytrip/:slug` | ✅ HMAC-verified enquiry creates a lead |
| Booking.com | `PUT/GET/DELETE /integrations/booking-com/config`, `POST /inbound/booking-com/:slug` | ✅ Basic-auth verified reservation creates a lead |
| Yatra | `PUT/GET/DELETE /integrations/yatra/config`, `POST /inbound/yatra/:slug` | ✅ API-key verified enquiry creates a lead |

Each config drawer now shows the exact inbound URL to paste in the provider dashboard
(`{API}/inbound/<provider>/<org-slug>`). Verified end-to-end on 26 Nov 2026: a Justdial
webhook created lead `LD-2422` (then removed as test data), and the Meta verification
handshake returned the challenge correctly.

> Note: the tables below are the original 23 Nov snapshot and predate the data layer.
> For current integration behaviour use this section.

---

## 0. Executive Summary (ek nazar me)

| Cheez | Frontend | Backend |
|---|---|---|
| Nature | Pure UI prototype / mock | Production-grade multi-tenant SaaS API |
| Stack | React 19 + TanStack Start/Router + Vite 8 + Tailwind 4 + shadcn/Radix | Node 20 + Express 4 + Prisma 5 + PostgreSQL |
| Routes / Screens | **35 leaf routes** | **473 API routes** across 75 route files |
| Data | 100% `useState` + hardcoded seeds | **67 Prisma models**, 19 migrations, 133+ indexes |
| API calls | **0** (`fetch`/`useQuery`/`useMutation` ka istemal nahi) | Complete REST API under `/api/v1` |
| Auth | Hardcoded user `BD Admin 3` in `Shell.tsx:490` | JWT + refresh + 2FA + RBAC + API keys + CSRF + rate limits |
| Persistence | None (reload = data loss) | Full DB + audit logs + trash/restore + backups |
| Realtime | Simulated/static | Socket.IO (`/ws`) + SSE + Web Push |
| Files | Inputs sirf filename pakadte hain | Real uploads with magic-byte check + ClamAV |
| Integrations | 10 dummy config cards + toasts | Real SMTP, WhatsApp, SMS, Razorpay, Stripe, PayPal, Amadeus, Hotelbeds, etc. |

**Bottom line:** Backend frontend se **kahin zyada mature** hai. Frontend ke ~85% screens ke liye backend me directly ya loosely API available hai. Lekin frontend abhi "data layer + auth layer" se bilkul khali hai — integration ka matlab hai **poora frontend data layer banana**, sirf URLs badalna nahi.

**Ready count (rough):** ✅ Direct ready ~14 screens · 🟡 Partial/mapping/wiring needed ~19 · 🔵 Schema-only (small API needed) ~4.

> **Important correction (content-level audit):** Neeche wali readiness matrix route/screen-level hai. Page-nirnay ke liye `EXTRA_PAGES_ROADMAP.md` dekho — usme 35 routes ke **andar ke tabs/forms/modals** bhi padhe gaye hain. Final result: **27 backend modules me se 12 strong, 9 partial, 6 gap**; aur **sirf 4 naye top-level pages** (Customers, Companies, Inbox, Finance) justify hote hain. Baaki sab existing pages ke tabs/nesting + API wiring hai. Is report me kuch jagah purana "~30 pages" wala framing ho to wo superseded samajho.

---

## 1. Tech stack comparison

### Frontend (`package.json`)
- React 19, `@tanstack/react-router` 1.170, `@tanstack/react-start` 1.168, Nitro (Cloudflare default)
- `@tanstack/react-query` installed but **zero queries/mutations**
- `react-hook-form` + `zod` installed but **not used in route code**
- Tailwind 4, 43 shadcn/Radix primitives, Recharts, Sonner, date-fns, lucide-react
- **No Supabase client, no .env usage, no API client**

### Backend (`package.json`)
- Express 4, Prisma 5, PostgreSQL, Zod, JWT, bcryptjs
- Helmet, CORS, CSRF, express-rate-limit, Pino
- Socket.IO + Redis adapter, SSE, web-push
- Multer, PDFKit, ExcelJS, qrcode, Nodemailer
- Razorpay SDK + direct REST for Stripe/PayPal
- Baileys (WhatsApp Web), MSG91/Gupshup/Twilio SMS
- Docker, nginx, backup scripts, 35 test files

---

## 2. Frontend screen → Backend readiness matrix

Legend: ✅ Ready · 🟡 Partial / mapping required · 🔴 Missing / new backend work

### 2.1 General (Dashboard, Leads, Follow-ups…)

| Frontend screen | Backend surface | Status | Notes |
|---|---|---|---|
| `/` Dashboard | `GET /api/v1/dashboard/overview`, `/alerts`, `/counters`, `/workspace/:module/stats`, `/reports/:report` | 🟡 | Backend KPI/alerts/counters ready. Frontend ke static charts (`index.tsx:209-313`) ko API se replace karna hai. "My Insights" vs "Company Insights" ke liye `req.auth` role/branch scope use karo. |
| `/leads` Leads list | `GET/POST/PATCH/DELETE /api/v1/workspace/:module/records` (module `leads`), `/import`, `/export.csv`, `/bulk`, `/duplicates`, `/merge`, `/saved-views`, `/favorites` | ✅ | Backend generic record engine + custom fields + saved views se poora lead CRUD/import/export cover hota hai. |
| `/leads/$id` Lead 360° | `/workspace/:module/records/:id`, `/timeline/:recordId`, `/relations/:recordId`, `/comms`, `/tasks`, `/attachments` | ✅ | Call logs, follow-up entries, meeting entries, quote/invoice links — sab backend models/endpoints me exist karte hain. Frontend ka local `CallLog/FollowUpEntry/MeetingEntry` (`leads.$id.tsx:78-107`) adapter se map karna hoga. |
| `/follow-ups` | `Task` model + `/tasks`, `followups` scheduler (`services/followups.ts:302-323`) | 🟡 | Dedicated "FollowUp" model nahi hai; tasks ko follow-up type se map karna hoga. Overdue/due-today filters backend query se aayenge. |
| `/meetings` | Module catalogue me `meetings` hai; `/workspace/:module/records`, `/tasks` | 🟡 | Meeting CRUD ready (generic), lekin frontend ka auto-generated join URL `meet.trevion.app` backend me generate nahi hota — naya field/service chahiye ya frontend hi generate kare. |
| `/cold-data` | Module catalogue me `cold-data`; `/workspace/:module/records`, `/comms` | 🟡 | Cold lead records + call logs ready. Dialpad/interaction logging `/comms` se wire hoga. |
| `/autodialer` | `dialer.routes.ts` + `DialerCampaign`/`DialerContact` models exist, **par `routes/index.ts` me mounted nahi** | 🟡 | Backend code hai, bas mount karna hoga; phir frontend campaign/queue/disposition wire karo. |
| `/lost-leads` | Leads filtered by status + `/reports` | ✅ | Koi naya API nahi — status filter + lost-reason report. |
| `/calendar` | ❌ No dedicated calendar events API. `/tasks`, meetings, attendance se data mil sakta hai | 🟡 | Agar sirf aggregation hai to ready; proper calendar events CRUD chahiye to new endpoint/model. |
| `/reports` | `/reports/:report`, `/reports/:report/export.xlsx|pdf`, `/reports/saved`, `/reports/targets`, `/gst/*`, `/tally/tally` | ✅ | Backend yahan frontend se zyada powerful hai. Frontend ke hardcoded chart arrays (`reports.tsx:45-84`) backend reports se aayenge. |
| `/email-marketing` | `/campaigns`, `/campaigns/:id/send`, `/email-outbox`, `/uploads`, SMTP service | 🟡 | Campaign + send ready. Frontend ka "Upload Excel + column mapping" (`email-marketing.tsx:202-260`) stub hai — real upload aur mapping backend import se wire hoga. |

### 2.2 WhatsApp suite

| Frontend screen | Backend surface | Status | Notes |
|---|---|---|---|
| `/whatsapp/chats` | `/conversations`, `/conversations/:id/messages`, `/conversations/channels`, inbound WhatsApp webhook, Socket.IO `message:new` | ✅ | Sabse strong match. Inbound/outbound + realtime + templates + assigned-to-me (`ME = "BD Admin 3"` ko `auth.me.id` se replace karo). |
| `/whatsapp/templates` | `/conversations/templates`, `MessageTemplate` model | ✅ | Template CRUD ready. Meta approval status field mapping check karna hoga. |
| `/whatsapp/automation` | `/workflows`, `/workflows/:id/run`, workflow runs/retry, `/campaigns` | 🟡 | Rule builder ka trigger/condition/action/delay model backend workflow engine se milta-julta hai, exact 1:1 nahi. Translation layer ya backend extension. |
| `/whatsapp/marketing` | `/campaigns` + `campaign-scheduler.ts` (2 min poll), `/channels/whatsapp`, `/comms/consents` | ✅/🟡 | Broadcast + scheduling ready. Frontend ka "daily limit 10,000 / 2,226 used" (`whatsapp.marketing.tsx:119-125`) backend me quota/usage metrics se aana chahiye. |
| `/whatsapp/automated-chats` | `/assistant/chat`, `/workflows`, AI service + prompt guard | 🟡 | Chatbot AI ready, **visual node/flow builder** (`whatsapp.automated-chats.tsx:229-313`) ka JSON graph backend me nahi hai. Node graph ko workflow steps me compile karna hoga. |

### 2.3 Travel documents & sales

| Frontend screen | Backend surface | Status | Notes |
|---|---|---|---|
| `/itineraries` | `/itinerary-catalog/templates`, `/facets`, `/templates/:id/plan`, `/sightseeing`, `/packages/:reference/package.pdf` | ✅ | Frontend ka 4-step wizard (Template → Basic → Day plan → Pricing) catalog endpoints se directly map hota hai. |
| `/quotations` | Workspace `quotations` module + `/finance/quotations/:reference/quote.pdf`, `/share-link`, `/send`, `/public/quote/:token` | ✅ | GST totals engine backend `services/gst.ts` me hai — client-side `totals()` (`quotations.tsx:179-186`) hata dena. Amount-in-words bhi backend se mangwana better. |
| `/invoices` | Workspace `invoices`, `/finance/invoices/:reference/invoice.pdf`, `/payment-link`, `/payment-link/stripe|paypal`, `/credit-notes`, `/einvoice/*`, `/gst/*` | ✅ | Frontend ka QR placeholder (`invoices.tsx:211-220`) → `/einvoice/:recordId/qr`. Payment recording → `/payments`. |
| `/vouchers` | `/operations/voucher/:recordId`, `/operations-ext/vouchers/:recordId`, `/hotels/:recordId/voucher`, `/visa/:recordId/email` | ✅ | Voucher generation + email backend ready. |
| `/master-listings` | `/hotel-rates`, `/hotel-allotments`, `/hotels/contract-rates`, `/ext/activities/search`, `/transfers/*`, `/itinerary-catalog/sightseeing` | 🟡 | 3 frontend types (Hotel/Transport/Activity) ko alag-alag backend endpoints se map karna hoga; ek unified "master listing" endpoint nahi hai. |
| `/bookings` | Workspace `bookings`, `/flights/book`, `/hotels/book`, `/pnr/*`, `/groups/*`, `/transfers/*`, `/visa/*`, `/payables`, `/payments`, `/attachments` | ✅ | Wizard ke passenger/itinerary/milestone/payable/docs sab cover hote hain. Frontend `Milestone/Payable` (`bookings.tsx:553-554`) → backend `Payable` + `PayablePayment`. |

### 2.4 Operations, staff, setup

| Frontend screen | Backend surface | Status | Notes |
|---|---|---|---|
| `/live-operations` | `/operations/departures`, `/operations/deadlines`, `/operations-ext/daily-dashboard`, `/operations-ext/incidents`, `/operations/manifest`, Socket.IO | ✅ | Frontend ka static `MOVEMENTS/TIMELINE` real endpoints + realtime events se replace hoga. |
| `/assets` | `/uploads` (POST/GET/DELETE), `Attachment` model | 🟡 | Binary + metadata ready. Frontend ka `FormModal` sirf metadata hai — real `FormData` bhejna hoga. |
| `/attendance/records` + `/attendance/calendar` | `/attendance/me`, `/check-in`, `/check-out`, `/team`, `/summary`, `Attendance` model | ✅ | Records + calendar data ready. |
| `/attendance/leaves` | `leaves.routes.ts` + `LeaveRequest` model exist, **par mounted nahi** | 🟡 | Route file ko `routes/index.ts` me mount karo; balance/apply/approve APIs already likhi hain. |
| `/track-location` | `StaffLocation` model schema me hai, par koi route/service nahi | 🔵 | Schema ready, API likhni padegi (short work). Frontend ka CSS fake map real pings se replace hoga. |
| `/staff/sales-executive` | `/members`, `/roles`, `/roles/matrix`, `/members/workload/share`, RBAC | ✅ | Frontend ke 27 module permission toggles (`staff.sales-executive.tsx:33-61`) backend `ModuleId` 27 + actions (view/create/edit/approve/export/delete) se map hote hain. |
| `/staff/flow-chart` | `/organizations/current/branches`, `/members`, `/roles` | 🟡 | Hierarchy derive ki ja sakti hai; dedicated org-chart endpoint nahi hai. |
| `/integrations` | `/integrations`, `/integrations/:id/connect|disconnect`, `/channels/*`, `/integrations/test/*`, `/webhooks` | ✅ | Frontend ke 10 cards (Meta, WhatsApp, Website form, Swipe, Google Sheets, Google Ads, Justdial, MMT, Booking.com, Yatra) me se WhatsApp/email/SMS/payments real hain; baaki ke liye provider adapters/channels banana padega. |
| `/tools` | `/channels/email`, `/channels/whatsapp`, `/channels/sms` | 🟡 | Google Workspace / Microsoft 365 OAuth backend me nahi — SMTP test ready hai, OAuth nahi. |
| `/settings` | `/organizations/current`, `/preferences`, `/roles`, `/auth/change-password`, `/auth/2fa/*`, `/organizations/current/digest|sod-rules|purge-settings` | ✅/🟡 | Zyadatar ready. Frontend ke "Role Labels", "Lead Statuses", "Notification matrix" ko `Preference`/`CustomField` me store karna hoga. |
| `/about-company` | `/organizations/current`, `/organizations/current/branches`, GSTIN env, brand fields | 🟡 | Company profile/branches ready. Bank account details ke liye dedicated model nahi mila (Payment/Payable alag hain). |
| `/academy` | `AcademyCourse` + `AcademyProgress` models schema me hain, API nahi | 🔵 | Schema ready, chhote CRUD endpoints banana honge. |

---

## 3. Backend me kya EXTRA hai jo frontend me nahi hai

Ye wo area hai jahan backend frontend se bahut aage hai. Integration ke baad ye capabilities frontend me expose karne ka option milega:

### 3.1 Identity, tenancy & security
- Multi-tenant `Organization`, `Membership`, `Branch`, `Subscription`, `Plan`, `UsageRecord`
- Platform admin (`PLATFORM_ADMIN_EMAILS`) + `/platform/*` super-admin APIs
- Registration, login, refresh, logout-all, password reset, email verification
- **2FA (TOTP) + recovery codes** — `company_admin`, `branch_manager`, `finance` roles ke liye forced
- API keys (`tdk_...`) with scope, expiry, IPv4/CIDR allowlist
- CSRF double-submit, rate limits, audit log, Sentry + alert webhook, `x-request-id`
- RBAC: 6 actions (`view/create/edit/approve/export/delete`), 6 built-in roles, 27 modules

### 3.2 Generic workspace engine (frontend me iska koi UI nahi)
- `/workspace/:module/records` CRUD for every module
- Custom fields, saved views, favorites, preferences
- Trash → restore → purge-now, bulk ops, duplicate detect, merge
- Import/export CSV, cross-module search, relations, timeline

### 3.3 Finance depth
- `Payable`, `PayablePayment`, `Expense`, P&L, `CreditNote`
- Reconciliation, dunning, e-invoice (IRN/QR), **GSTR1 + GSTR3B**, Tally export
- Live FX (`open.er-api.com`, 1h cache)
- Razorpay webhook + Stripe/PayPal payment links + refunds + portal token payments

### 3.4 Travel supply & operations depth
- Amadeus flight search/order/ticketing, Hotelbeds, Viator, GetYourGuide, GDS search
- Hotel rates, contract rates, allotments with hold/release + scheduler
- Groups: members, rooming, manifest, room blocks
- PNR lifecycle: create, ticket, void, refund
- Visa checklist + reminders + email, transfers (rail/bus/cruise, vehicles, drivers, assignment)
- Package versioning, corporate travel requests/cost centres/policies, distribution/B2B portal, public lead forms & quote portal

### 3.5 Comms, automation & realtime
- SMS providers (MSG91/Gupshup/Twilio), consent records, message logs, email outbox
- Inbound WhatsApp/email webhooks, webhook dispatch with HMAC + backoff `[1,5,15,60,240,720]` + SSRF guard
- Workflows engine with runs + retry scheduler
- Digest, follow-up, campaign, SLA, trash-purge, allotment-release schedulers
- Socket.IO rooms (`org:*`, `user:*`), SSE `/notifications/stream`, Web Push/VAPID
- AI assistant + sales intelligence + operations insights + prompt guard

### 3.6 Files & quality
- Uploads: magic-byte verification, blocked-extension→`.bin`, ClamAV, path-traversal guard, inline only for images/PDF
- 19 migrations, 133 indexes, 35 test files, Docker/nginx/backup tooling

---

## 4. Contract mismatches (integration me sabse zyada time yahin lagega)

| # | Area | Frontend abhi | Backend expect karta hai | Fix |
|---|---|---|---|---|
| 1 | **API envelope** | Raw arrays/objects | `{ success:true, data }` / error `{ success:false, error:{code,message,details,requestId} }` | Ek `apiClient` adapter banako poore app me unwrap karo |
| 2 | **Auth** | Hardcoded user | `Authorization: Bearer <JWT>` ya `access_token` cookie + `x-csrf-token` | Login flow + token storage + CSRF decide karo; `/auth/me` se shell hydrate karo |
| 3 | **CORS** | Any/local | `CORS_ORIGINS` explicit, credentials allowed | Backend `.env` me frontend origin add karo |
| 4 | **IDs** | `number` IDs, codes like `EMP-1001`, `INV-0012` | Prisma string/cuid IDs + `Sequence` service | Types `string` karo, display codes backend sequence se lo |
| 5 | **Entity shapes** | 30+ alag-alag local TS types | Generic `Record` + domain models | Per-module adapters/DTOs; domain types ko `src/lib/api/types.ts` me centralize karo |
| 6 | **Status enums** | Title-case labels ("New", "Follow Up") | Prisma me enums nahi, string fields | Canonical values + label map (i18n style) rakho |
| 7 | **Money** | `inr()` float formatting | `DECIMAL(14,2)` | Amounts string/decimal se lo, client me `Intl.NumberFormat('en-IN')` |
| 8 | **Tax** | Client-side IGST/CGST totals | `services/gst.ts` authoritative | Client calculation hatao; backend totals dikhao |
| 9 | **Dates/TZ** | Local ISO strings | UTC storage + org timezone | `date-fns-tz`/Intl with org timezone |
| 10 | **Permissions** | Local 27 toggles, no enforcement | RBAC actions + branch scope | Nav/route guards backend `/auth/me` + `/roles/matrix` se |
| 11 | **2FA** | Nahi hai | Admin roles ke liye forced | Login UI me 2FA step add karna padega |
| 12 | **Uploads** | Filename only | `multipart/form-data`, field `file`, ≤15MB, virus scan | Real `FormData` + error handling |
| 13 | **Exports** | Toast only | Real PDF/XLSX endpoints | Blob download helper (`/reports/:report/export.pdf`, finance PDFs) |
| 14 | **Realtime** | Static arrays | Socket.IO `/ws` + SSE + push | `socket.io-client` add karo (frontend me abhi dependency nahi hai) |
| 15 | **Env/Secrets** | Koi env nahi | 82 config keys, secrets backend-managed | `VITE_API_URL`, `VITE_WS_URL` frontend; secrets **never** browser me (AGENTS.md rule) |
| 16 | **Integration credentials** | Dummy values UI me | Per-org `IntegrationConnection`, server-side encrypted | Frontend se secrets hatao, sirf connect/disconnect/status dikhako |

---

## 5. Risks / contradictions in backend (dhyaan dena)

1. **DB provider contradiction:** `schema.prisma` + README PostgreSQL bolte hain, par `src/config/env.ts:35` default `file:./data/traveldesk.db` hai aur `prisma/data/` me SQLite artifacts hain → PostgreSQL ko authoritative maano.
2. **Env drift:** 16 keys sirf `env.ts` me, 16 sirf `.env.example` me. Kai secrets `process.env` se directly read hote hain (Zod bypass).
3. **Module count drift:** Code me 27 modules, README me 24.
4. **Duplicate route:** `POST /api/v1/suppliers-ext/purchase-orders/:id/email` do baar define (`suppliers-ext.routes.ts:407` aur `:544`).
5. **README stale:** "No external side effects from UI actions" likha hai, par code me real provider calls hain.
6. **PayPal webhook verification** simplified hai (certificate verify nahi hota) — production se pehle harden karo.
7. **Schedulers in-process** — multi-node pe sirf ek node par `RUN_SCHEDULERS=true`.
8. **Default demo credentials** (`owner@horizontravel.in / Traveldesk@123`, `superadmin@traveldesk.io / Superadmin@123`) — production me change karna zaroori.
9. **Per-route DTO audit abhi partial** — 473 routes me se jo routes integrate karoge unke request/response schemas individually verify karo.

---

## 6. Recommended integration plan

### Phase 0 — Foundation (sabse pehle)
1. Frontend me `src/lib/api/client.ts`: base URL from `VITE_API_URL`, envelope unwrap, error normalization, `x-request-id` logging.
2. Backend `.env` me `CORS_ORIGINS` me frontend URL, `FRONTEND_URL` set.
3. `src/lib/api/types.ts` me domain types centralize (abhi 30+ route files me bikharo hain).
4. Adapters: backend `Record` ↔ frontend `Lead/Booking/Invoice/...`.
5. QueryClient already wired hai (`__root.tsx:129`) — `useQuery`/`useMutation` use karna shuru karo.

### Phase 1 — Auth + Shell
- `/auth/csrf`, `/auth/login`, `/auth/refresh`, `/auth/me`, `/auth/logout`
- `AuthProvider` + route guard; `Shell.tsx` ka hardcoded user hatao
- Nav ko backend RBAC se filter karo; 2FA step
- Notifications: SSE `/notifications/stream` + unread-count
- (Already fixed in this session: SSR-safe dark mode + `navigator.platform` in `Shell.tsx`)

### Phase 2 — Core sales
- Leads list/detail, follow-ups (tasks), meetings, cold data, lost leads, dashboard
- Bulk import/export, saved views, favorites, timeline/relations
- Reporting ke liye `/reports/:report`

### Phase 3 — Documents & money
- Itineraries → catalog templates + plan
- Quotations → PDF/share/send/public quote
- Invoices → PDF, payment links, credit notes, e-invoice QR, GST
- Bookings → passengers, milestones, payables, payments, attachments, vouchers

### Phase 4 — Ops, comms, people
- Live operations + Socket.IO realtime
- WhatsApp chats/templates/marketing + campaign scheduler
- Email marketing + uploads
- Attendance, staff/members/roles, assets
- Master listings mapping

### Phase 5 — Setup + gaps
- Integrations/channels connect-disconnect, settings/preferences, org profile
- **Thoda backend wiring pending:** `dialer.routes.ts` + `leaves.routes.ts` mount karo; `StaffLocation`, `AcademyCourse/Progress`, `BotFlow` models ke API likho; calendar events (optional), Google/Microsoft OAuth tools
- Frontend ke toast-only exports/uploads ko real implementations se replace karo

---

## 7. Great question to decide before coding

1. Token storage: **httpOnly cookie + CSRF** ya **Bearer in memory/localStorage**? (Backend dono support karta hai.)
2. Generic `Record` model use karein ya har frontend entity ke liye dedicated Prisma model add karein? (Lovable rule: schema changes Lovable se karwane honge.)
3. Kya frontend ke 27 module permission toggles ko backend `ModuleId` se exact map karna hai ya role-based simplified karna hai?
4. Kya nouveaux features (autodialer/location/academy/leaves) is integration me scope me hain ya phase 2 me?

---

## Appendix — Key file references

**Frontend**
- `src/lib/crm-data.ts` — central mock store (Lead, FollowUp, Meeting, Cold, Campaign, Invoice)
- `src/components/crm/Shell.tsx` — nav tree, hardcoded user, theme, command palette
- `src/components/crm/kit.tsx` — FormDrawer/FormModal/DataTablePro/Kanban (inert forms)
- `src/components/crm/lead-modals.tsx` — lead wizard + all lead modals
- `src/routes/*.tsx` — 35 screens, all `useState(SEED)` + `toast.success`

**Backend**
- `src/app.ts:17-105` — global middleware + `/api/v1` mount
- `src/routes/index.ts:80-198` — all router mounts
- `prisma/schema.prisma` — 59 models
- `src/domain/rbac.ts`, `src/domain/modules.ts` — RBAC + 27 modules
- `src/middlewares/auth.ts`, `csrf.ts`, `rbac.ts`, `validate.ts`, `error.ts`
- `src/lib/socket.ts` — Socket.IO `/ws`
- `src/modules/notifications.routes.ts:58-90` — SSE stream
- `src/modules/workspace.routes.ts` — generic record engine
- `src/services/*` — gst, payments, whatsapp, email, sms, amadeus, hotelbeds, workflows, schedulers, webhook-dispatch

---

*Report prepared from read-only analysis. No source files were modified during the audit (except the SSR-safety fix in `Shell.tsx` requested separately in this session).*
