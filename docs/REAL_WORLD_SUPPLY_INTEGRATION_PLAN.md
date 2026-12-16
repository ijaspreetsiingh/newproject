# Real-World Travel Supply Integration Plan (A → Z)

**Project:** travl.js Travel CRM (`backend/` Express + Prisma + PostgreSQL, `frontend/` TanStack Start)
**Scope:** Flights, hotels, transfers, activities, rail/bus, visa, insurance, forex/eSIM/lounge — domestic (India) + international
**Model:** Multi-tenant SaaS. Har client company apni khud ki supplier ID / API key / agency code daalegi (BYO credentials), aur software usi account se search, book, ticket, cancel aur refund karega.
**Status:** Planning document. Ismein implementation nahi, poora blueprint hai.
**Date:** 4 December 2026

---

## 0. Ek line mein

Aaj project mein **Amadeus (flights)** aur **Hotelbeds (hotels)** ke basic search + book adapters hain, lekin woh demo-grade hain — per-company credentials save karne ka UI missing hai, secrets plaintext hain, markup engine nahi hai, dobara booking se bachne ka idempotency nahi hai, aur India ka main supplier ecosystem (TBO, TripJack, Riya, PKFARE) missing hai. Real-world banane ke liye pehle **supplier contract + credential vault + adapter SDK + pricing/markup + booking state machine + post-booking (cancel/refund/reissue) + reconciliation** banana hoga, uske baad ek-ek product (flight → hotel → transfer → activity → rail/bus → visa/insurance) rollout karna hoga.

---

## 1. Aaj code mein kya hai (grounded reality)

| Capability | Kahan hai | Kitna real hai |
|---|---|---|
| Amadeus flight search | `backend/src/services/amadeus.ts` → `searchFlightOffers()` | Real API call, par default host `https://test.api.amadeus.com` (`config/env.ts`). Test data, real ticket nahi. |
| Amadeus booking (order) | `amadeus.ts` → `createFlightOrder()` | Real call; poora raw offer signed JWT mein jaata hai (`flights.routes.ts`), 30 min TTL. Ticketing ke liye consolidator agreement chahiye. |
| Amadeus ticketing | `amadeus.ts` → `issueAmadeusTickets()` | Best-effort; payload (`flightOffers: []`, `travelers: []`) live API par verify nahi hua. Fail hone par manual ticket number recording. |
| Flight PNR queue | `backend/src/modules/pnr.routes.ts` + `FlightPNR` model | Real DB lifecycle: Active → Ticketed → Voided/Refunded/Expired, deadline urgency. Void/refund sirf status change hai, supplier call nahi. |
| Hotelbeds hotel search | `backend/src/modules/hotels.routes.ts` → `searchHotelbeds()` | Real call, per-org credentials, 20 hotels, rateKey return. Destination ko `slice(0,3)` karta hai — city name ke liye galat (DUB vs DXB). |
| Hotelbeds booking | `hotels.routes.ts` → `POST /hotels/book` | Real call + record create + voucher. `clientReference` `Date.now()` se banta hai — retry par duplicate booking ka risk. |
| Hotel contract rates | `HotelRate` model + `/hotels/contract-rates` | Manual CRUD, live search fail hone par fallback. |
| Per-company credentials | `services/channels.ts`, `IntegrationConnection` model (`schema.prisma:687`) | Provider name `contains "Amadeus"/"Hotelbeds"` + `status: "Connected"`; `config` JSON string. **Plaintext secrets, no encryption, koi UI nahi.** |
| Connection test | `modules/integrations-test.routes.ts` | Amadeus token probe, Hotelbeds `/status` probe. Real. |
| Integrations UI | `frontend/src/routes/integrations.tsx` | 10 cards (Meta, WhatsApp, website form, Swipe, Sheets, Ads, Justdial, MMT, Booking.com, Yatra). **Amadeus/Hotelbeds card nahi hai**, isliye client apni API key UI se daal hi nahi sakta. |
| Manual modules | `transfers.routes.ts` (rail/bus/cruise, fleet, drivers), `visa.routes.ts`, `packages`, `groups`, `finance/GST` | Achhe manual workflows; supplier APIs nahi. |
| Marketing/business integrations | `integrations.routes.ts`, `provider-integrations.routes.ts` | Lead-source integrations real hain; travel supply se inka koi lena-dena nahi. |

### Iska matlab
Backend ka **plumbing** (multi-tenancy, RBAC, audit, money as Decimal, GST, PDF/voucher, queue, webhooks, notifications) pehle se strong hai. Jo missing hai woh **travel supply ka core** hai: supplier abstraction, pricing, booking safety, servicing aur reconciliation.

---

## 2. Gaps jo real-world use rokte hain (priority ke saath)

### P0 — inke bina live booking karna khatarnak hai

| # | Gap | Asar | Fix |
|---|---|---|---|
| G1 | Amadeus/Hotelbeds ke liye `/integrations/:provider/config` ka provider entry nahi hai | Client apni API key daal hi nahi sakta | `provider-integrations.routes.ts` ke `PROVIDER_MAP` mein supplier entries + UI cards |
| G2 | Credentials `IntegrationConnection.config` mein plaintext JSON | DB leak = client ke supplier account se fraud | Envelope encryption (AES-256-GCM + per-org DEK + KMS/master key), masked reads, audit |
| G3 | Ek product = ek supplier | India domestic LCC fares TBO/TripJack ke bina competitive nahi | Adapter registry + routing (supplier priority by domestic/international) |
| G4 | Supplier ka net price hi customer ko dikhta hai | Agency ka margin zero / loss | Markup + commission + service fee + tax engine, price breakup |
| G5 | Search ke baad price revalidate nahi hota | Fare change hone par galat price par booking, ya supplier reject | `revalidate` step mandatory before payment; PRICE_CHANGED consent flow |
| G6 | Booking par idempotency nahi | Double booking + double charge | `BookingIntent` + client reference + supplier-side lookup before retry |
| G7 | Cancel/refund/reissue supplier API se nahi hote | Refund track nahi hota, customer ko galat promise | Servicing APIs + supplier transaction ledger + credit note |
| G8 | Secrets/keys logs mein ja sakte hain; PII (passport/DOB) plain DB | DPDP + fraud risk | Redaction, field-level encryption, access control, retention |
| G9 | Koi supplier webhook/status poll nahi | Airline schedule change, hotel cancel, refund status miss | Webhook receiver + polling jobs + idempotent event table |
| G10 | Tax engine sirf recorded amount par | GST/TCS galat invoice | Rule-based tax engine (cabin, hotel slab, package, TCS) + configurable rates |

### P1 — real operations ke liye chahiye

- Fare rules, baggage, refundability, seat/meal ancillaries normalize karna.
- Multi-city, return, child/infant pax, cabin class, nearby airports, currency.
- Hotel static content (images, amenities, geo) sync + cross-supplier hotel dedupe (GIATA/code mapping).
- Hotel `checkrate` before book + structured cancellation policy.
- Wallet/deposit balance, credit limit, low-balance alert, supplier ledger.
- Daily reconciliation: supplier statement vs bookings vs tickets vs invoices.
- B2B agent net/selling price, credit limit, commission; corporate policy + approval.
- Queue-based async search (TBO style token/poll), circuit breaker, per-supplier timeout budget.
- Supplier health dashboard, request log viewer, markup simulator.

### P2 — scale ke baad

- NDC/direct airline APIs, fare families, branded fares.
- Insurance, visa, forex, eSIM, lounge, meet & assist.
- Dynamic packaging (flight + hotel + transfer bundle pricing).
- AI fare prediction / cheapest-date calendar (only after clean data).

---

## 3. Sabse pehle commercial reality (code se pehle contract)

Ye sabse important section hai. **API integration ek technical kaam hai, par travel supply ek commercial business hai.** Bina supplier account ke koi adapter kaam nahi karega.

### 3.1 Market ke 3 raaste

| Raasta | Kya chahiye | Kis ke liye | India mein speed |
|---|---|---|---|
| **GDS / IATA** (Amadeus, Sabre, Travelport) | IATA/ARC accreditation ya consolidator host agency, BSP deposit, ARC/BSP reconciliation | Bade agencies, corporate travel, full-service airlines | Slow (weeks–months), high compliance |
| **Consolidator / B2B aggregator** (TBO, TripJack, Riya, PKFARE, Duffel) | Agency KYC, prepaid wallet/deposit, certification | Sabse zyada Indian agencies, startups, OTAs | Fast (days–weeks) |
| **Direct** (airline/hotel chain API) | Volume commitment, direct contract | Bade OTAs, hotel chains | Selective |

**Aaj ka code Amadeus Self-Service use karta hai.** Amadeus ke apne FAQ ke mutabakat:
- Self-Service test free hai, production pay-as-you-go, par **ticket issue karne ke liye consolidator agreement mandatory** hai (IATA/ARC sirf Enterprise framework mein).
- Isliye "Amadeus laga diya = real tickets" galat hai. Consolidator contract ke bina ye sirf search/booking demo hai.

Hotelbeds bhi test credentials free deta hai, par **production/live credentials commercial agreement + certification** ke baad milte hain (workflow, CheckRate, confirmation, voucher, content review).

TBO bhi: portal login API login nahi hai; alag API credentials, agency approval, aur production se pehle **certification** (logs verification, general queries, portal verification). TBO India ki ek important product rule hai: international hotel bookings sirf Indian nationality ke liye, PAN required — isko product/UX mein handle karna padta hai.

> **Rule:** Har supplier ke liye "contract + sandbox + certification + live credentials" ko ek gate maano. Adapter likhna 30% kaam hai; onboarding 70%.

### 3.2 Supplier shortlist (recommended, verify current commercials directly)

| Category | Supplier | Model / auth | Best for | Notes |
|---|---|---|---|---|
| Flights (India domestic + intl) | **TBO** | SOAP/XML + REST wrappers; Basic auth + `Authenticate` token (valid till midnight); separate static vs booking credentials | Indian LCC + full-service, consolidator fares | Certification + wallet; TBO India intl rules; 15-min tracking id |
| Flights (India + intl) | **TripJack** | REST/JSON, API key/agency credentials | Modern Indian API, flights + hotels | Verify current docs/commercials; good for domestic LCC |
| Flights (India) | **Riya Connect** | Agency credentials / XML | Consolidator inventory | Common in Indian trade |
| Flights (global) | **PKFARE** | REST/JSON; sandbox UAT → production co-test | International content, 600+ airlines, ancillaries | UAT file + live co-test + wallet |
| Flights (global, dev-friendly) | **Duffel** | REST/JSON, test token | Small agencies, NDC-style content | Per-order fees; India coverage verify |
| Flights (GDS) | **Amadeus** (Self-Service → Enterprise) | OAuth2 client credentials | Global published fares, hotels, transfers | Production ticketing needs consolidator; today's code test host |
| Flights (GDS) | **Sabre / Travelport** | SOAP/REST, PCC/agency credentials | Full-service, corporate | Enterprise contracts |
| Hotels | **TBO Holidays** | REST/JSON, agency credentials | India + Dubai/Thailand/Maldives etc. | Static content APIs; Indian nationality rule; certification |
| Hotels | **Hotelbeds (HBX)** | REST/JSON, Api-key + X-Signature (SHA256) | Global 200k+ hotels | Test free, production needs agreement; CheckRate + rateKey |
| Hotels | **RateHawk / ETG** | REST/JSON, key + IP allow-list | Global, competitive net rates | Good for Europe/CIS; contract |
| Hotels | **Booking.com / Expedia Rapid** | XML/REST partner APIs | Global chains | Partner approval, certification |
| Transfers | **Hotelbeds Transfers**, **Mozio**, **Hoppa/KiwiTaxi** | REST/JSON | Airport ↔ hotel | Vehicle class, meet & greet, flight tracking |
| Activities | **Viator**, **GetYourGuide**, **Klook**, **Tiqets** | REST/JSON partner APIs | Sightseeing, tickets | Product content sync + availability |
| Rail (India) | **IRCTC via authorised PSP/B2B provider** | SOAP/REST via principal service provider | Indian rail | Direct IRCTC API restricted; B2B/ICS route common |
| Bus (India) | **redBus / AbhiBus / SeatSeller** | REST/JSON B2B | Intercity bus | Seat map, boarding points |
| Visa | Manual workflow (already exists) → **Atlys / VisaHQ / iVisa** partner | REST/JSON | Visa applications | Mostly manual + partner status |
| Insurance | **Tata AIG / ICICI Lombard / Bajaj Allianz** or aggregator | REST/JSON | Travel insurance | Quote, issue, endorsement, claim intimation |
| Forex | **BookMyForex / Thomas Cook** partner | REST/JSON | Forex cards/currency | KYC heavy |
| eSIM | **Airalo / eSIM Go** partner | REST/JSON | International connectivity | Simple catalog + fulfilment |
| Lounge | **DreamFolks / Priority Pass** | REST/JSON | Airport lounge/meet & assist | Indian market strong |

**Recommendation:** Phase 1 mein **TBO (flights domestic) + Amadeus (flights international)** ya **TripJack + PKFARE**, aur hotels ke liye **TBO + Hotelbeds**. Isse domestic LCC aur international dono cover ho jaate hain, aur ek supplier down ho to fallback rehta hai.

### 3.3 Onboarding checklist (har supplier ke liye)

1. Company KYC: GSTIN, PAN, incorporation, bank proof, IATA/consolidator letter (if any).
2. Commercial: net/net ya net/gross, markup allowed?, PLB/incentive, payment terms (prepaid wallet vs credit), deposit amount, refund TAT, ADM policy.
3. Product coverage: domestic/intl, LCC/FSC, cabins, pax types, ancillaries, multi-city, currency, POS.
4. Technical: base URLs (sandbox/prod), auth method, IP allow-list, rate limits, timeout, async/poll, webhook availability, idempotency support, test cases.
5. Certification: cases list, logs, portal/website review, sign-off.
6. Live: credentials, wallet top-up, small-value real booking + cancel + refund drill.
7. Ops: support contact, escalation matrix, 24×7?, refund/ADM contact, statement frequency.

---

## 4. "Real-world perfect" ka definition of done

Har product ke liye ye 12 cheezein chahiye, warna woh production-ready nahi:

1. **Search** — supplier se live availability, normalized, filters ke saath.
2. **Price** — per-pax breakup, markup, fees, GST/TCS, currency.
3. **Revalidate** — book se pehle price/availability confirm.
4. **Book** — idempotent, supplier reference mapped, failure par safe.
5. **Ticket/Confirm** — PNR/ticket number/confirmation, customer ko PDF/email/WhatsApp.
6. **Cancel** — penalty quote, supplier cancel, refund record.
7. **Refund** — supplier credit track, customer refund, credit note.
8. **Amend/Reissue** — date change/name correction, fare difference.
9. **Webhook/Poll** — status change, schedule change, supplier cancel.
10. **Reconcile** — supplier ledger vs booking vs invoice daily.
11. **Invoice/Voucher** — GST-compliant, correct entity, voucher with supplier confirmation.
12. **Support** — timeline, audit, notes, SLA, escalation.

---

## 5. Target architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│ Frontend (TanStack Start)                                            │
│  Flights workspace │ Hotels workspace │ Integrations (Suppliers)     │
│  Agent portal      │ Corporate policy │ Admin ops console            │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ REST /api/v1 (JWT + CSRF + RBAC)
┌───────────────────────────────▼──────────────────────────────────────┐
│ API layer (Express)                                                  │
│  /suppliers  /search  /offers  /bookings  /servicing  /admin         │
│  Validation (zod) · Auth · RBAC · Rate limit · Audit                 │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│ Orchestration layer                                                  │
│  Supplier router  →  Search orchestrator  →  Pricing/markup engine   │
│  Booking state machine  →  Servicing  →  Reconciliation              │
│  Credential vault  →  Adapter registry  →  Normalizers               │
└───────┬──────────────────┬──────────────────┬────────────────────────┘
        │                  │                  │
┌───────▼───────┐  ┌───────▼───────┐  ┌───────▼────────────────────────┐
│ Adapters      │  │ Data          │  │ Async / infra                  │
│ TBO Flight    │  │ PostgreSQL    │  │ Redis (cache, queue, locks)    │
│ TBO Hotel     │  │  bookings,    │  │ BullMQ workers                 │
│ Amadeus       │  │  offers,      │  │  - async search poll           │
│ Hotelbeds     │  │  ledger,      │  │  - webhook processing          │
│ TripJack      │  │  credentials  │  │  - static content sync         │
│ Viator ...    │  │ Object storage│  │  - reconciliation              │
└───────────────┘  └───────────────┘  └────────────────────────────────┘
```

**Design rules**
- Har supplier ek adapter; core code supplier name kabhi directly nahi janta.
- Supplier ka raw payload **always** store hota hai (`rawRequest`, `rawResponse`, PII redacted) — support/dispute ke liye.
- Search stateless; booking state DB mein; async kaam queue mein.
- Credentials sirf vault se, request path mein decrypt, memory mein short-lived.
- Koi bhi supplier call **timeout + circuit breaker** ke bina nahi.

---

## 6. Canonical domain model

### 6.1 TypeScript core types (shared, backend-first)

```ts
type Currency = "INR" | "USD" | "EUR" | "AED" | string;
type PaxType = "ADT" | "CHD" | "INF";

type Money = { amount: number; currency: Currency };

type Passenger = {
  type: PaxType;
  title: "Mr" | "Ms" | "Mrs" | "Mstr";
  firstName: string;
  lastName: string;
  dob?: string;            // YYYY-MM-DD
  gender?: "M" | "F" | "X";
  nationality?: string;    // ISO-3166 alpha-2
  passport?: { number: string; issuingCountry: string; expiry: string };
  pan?: string;            // India international hotel rule
  contact?: { email?: string; phone?: string };
  frequentFlyer?: { airline: string; number: string };
};

type Segment = {
  marketingCarrier: string; operatingCarrier?: string;
  flightNumber: string;
  origin: string; destination: string;      // IATA
  departureAt: string; arrivalAt: string;    // ISO with TZ
  durationMinutes: number;
  cabin: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
  bookingClass?: string;                     // Y, M, L...
  aircraft?: string;
  stops: number;
  baggage?: { checkInKg?: number; cabinKg?: number; pieces?: number };
};

type FareComponent = { code: string; label: string; amount: Money };

type Offer = {
  offerId: string;                 // our id
  supplier: string;                // "tbo-flight"
  supplierOfferId: string;
  product: "FLIGHT" | "HOTEL" | "TRANSFER" | "ACTIVITY" | "RAIL" | "BUS";
  itineraryKey: string;            // dedupe key
  segments?: Segment[];
  hotel?: HotelOffer;
  price: {
    supplierNet: Money;
    components: FareComponent[];   // base, taxes, fees, surcharge
    markup: Money;
    serviceFee: Money;
    discount: Money;
    tax: Money;                    // GST
    tcs: Money;
    total: Money;
    perPax: Array<{ type: PaxType; total: Money }>;
  };
  refundable: boolean;
  fareRules?: string[];
  cancellationPolicy?: CancellationPolicy;
  baggageSummary?: string;
  seatsLeft?: number;
  expiresAt: string;               // revalidate before this
  raw: unknown;                    // server-only, never sent to browser
};

type CancellationPolicy = {
  refundable: boolean;
  rules: Array<{ fromHoursBefore: number; penalty: Money; note?: string }>;
  noShowPenalty?: Money;
};
```

### 6.2 Naye Prisma models (proposed)

```prisma
/// Supplier account per organisation (or per branch).
model SupplierConnection {
  id              String   @id @default(cuid())
  organizationId  String
  branchId        String?
  supplierKey     String   // "tbo-flight", "amadeus", "hotelbeds"
  displayName     String
  category        String   // flight | hotel | transfer | activity | rail | bus | visa | insurance | forex | esim | lounge
  environment     String   @default("sandbox") // sandbox | production
  status          String   @default("not_connected") // not_connected | pending | connected | error
  /// Encrypted JSON blob (AES-256-GCM). Never read directly by general code.
  credentialsEnc  String   @default("")
  keyVersion      Int      @default(1)
  /// Non-secret config: POS, agency code, currency, markup profile, priority.
  settings        String   @default("{}")
  capabilities    String   @default("{}") // { flightsDomestic: true, hotels: false, ... }
  priority        Int      @default(100)
  isDefault       Boolean  @default(false)
  lastCheckedAt   DateTime?
  lastError       String   @default("")
  connectedAt     DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  @@unique([organizationId, branchId, supplierKey, environment])
  @@index([organizationId, category, status])
}

/// One search session (fan-out across suppliers) for support + analytics.
model SearchSession {
  id             String   @id @default(cuid())
  organizationId String
  userId         String?
  product        String
  request        String   // normalized JSON
  supplierStatus String   @default("{}") // {tbo:"ok", amadeus:"timeout"}
  resultCount    Int      @default(0)
  durationMs     Int      @default(0)
  createdAt      DateTime @default(now())
  @@index([organizationId, createdAt])
}

/// Immutable snapshot of what the customer was shown and accepted.
model OfferSnapshot {
  id             String   @id @default(cuid())
  organizationId String
  searchSessionId String?
  supplierKey    String
  supplierOfferId String
  product        String
  itineraryKey   String
  payload        String   // normalized offer JSON (no secrets)
  rawPayload     String   @default("{}") // redacted supplier payload
  currency       String
  supplierNet    Decimal  @db.Decimal(14, 2)
  sellingTotal   Decimal  @db.Decimal(14, 2)
  priceBreakup   String   // JSON
  expiresAt      DateTime
  createdAt      DateTime @default(now())
  @@index([organizationId, itineraryKey])
}

/// Booking attempt — the idempotency + audit anchor.
model BookingIntent {
  id              String   @id @default(cuid())
  organizationId  String
  userId          String?
  product         String
  supplierKey     String
  idempotencyKey  String
  clientReference String   // sent to supplier; stable per intent
  status          String   @default("created")
  // created | priced | payment_pending | supplier_pending | confirmed | ticketed | failed | cancelled
  offerSnapshotId String?
  recordId        String?  // links to existing Record (bookings module)
  amount          Decimal  @db.Decimal(14, 2)
  currency        String
  errorCode       String   @default("")
  errorMessage    String   @default("")
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  @@unique([organizationId, idempotencyKey])
  @@index([organizationId, status])
}

/// Supplier-side booking mirror.
model SupplierBooking {
  id               String   @id @default(cuid())
  organizationId   String
  bookingIntentId  String
  supplierKey      String
  supplierBookingId String
  supplierPnr      String   @default("")
  status           String   @default("pending")
  confirmationNo   String   @default("")
  ticketNumbers    String   @default("[]")
  supplierPayload  String   @default("{}")
  ticketingDeadline DateTime?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  @@unique([supplierKey, supplierBookingId])
  @@index([organizationId, status])
}

/// Cancel / refund / reissue / void / ADM / ACM.
model SupplierTransaction {
  id               String   @id @default(cuid())
  organizationId   String
  supplierBookingId String
  type             String   // cancel | refund | reissue | void | no_show | adm | acm
  status           String   @default("requested")
  supplierRef      String   @default("")
  amount           Decimal  @default(0) @db.Decimal(14, 2)
  currency         String   @default("INR")
  penalty          Decimal  @default(0) @db.Decimal(14, 2)
  refundAmount     Decimal  @default(0) @db.Decimal(14, 2)
  reason           String   @default("")
  rawPayload       String   @default("{}")
  completedAt      DateTime?
  createdAt        DateTime @default(now())
  @@index([organizationId, status])
}

/// Encrypted credential encryption metadata + rotation.
model CredentialKey {
  id             String   @id @default(cuid())
  organizationId String
  version        Int
  wrappedDek     String   // DEK encrypted by master key (KMS/env)
  createdAt      DateTime @default(now())
  retiredAt      DateTime?
  @@unique([organizationId, version])
}

/// Markup / commission rules, highest priority wins.
model MarkupRule {
  id             String   @id @default(cuid())
  organizationId String
  branchId       String?
  name           String
  product        String   // flight | hotel | all
  supplierKey    String   @default("") // "" = any
  scope          String   @default("all") // all | domestic | international
  airline        String   @default("")
  cabin          String   @default("")
  routeFrom      String   @default("")
  routeTo        String   @default("")
  agentTier      String   @default("")
  corporate      Boolean  @default(false)
  type           String   // percent | flat | per_pax | per_segment
  value          Decimal  @db.Decimal(10, 2)
  minAmount      Decimal  @default(0) @db.Decimal(14, 2)
  maxAmount      Decimal  @default(0) @db.Decimal(14, 2)
  priority       Int      @default(100)
  active         Boolean  @default(true)
  validFrom      DateTime?
  validTo        DateTime?
  createdAt      DateTime @default(now())
  @@index([organizationId, product, active, priority])
}

/// Configurable tax rules (GST/TCS). Rates change; code ko hardcode mat karo.
model TaxRule {
  id             String   @id @default(cuid())
  organizationId String?
  country        String   @default("IN")
  product        String   // flight | hotel | package | service_fee
  condition      String   @default("{}") // {cabin:"ECONOMY"} / {tariffMax:7500}
  taxType        String   // GST | TCS
  ratePercent    Decimal  @db.Decimal(6, 3)
  basis          String   // supplier_net | selling | basic_fare | package_gross
  effectiveFrom  DateTime
  effectiveTo    DateTime?
  notes          String   @default("")
  @@index([country, product, taxType, effectiveFrom])
}

/// Supplier wallet / deposit / credit movements.
model SupplierWalletEntry {
  id             String   @id @default(cuid())
  organizationId String
  supplierKey    String
  type           String   // topup | booking_debit | refund_credit | adjustment | adm | acm
  amount         Decimal  @db.Decimal(14, 2)
  currency       String   @default("INR")
  balanceAfter   Decimal? @db.Decimal(14, 2)
  reference      String   @default("")
  note           String   @default("")
  createdAt      DateTime @default(now())
  @@index([organizationId, supplierKey, createdAt])
}

/// Inbound supplier webhooks, idempotent.
model SupplierWebhookEvent {
  id            String   @id @default(cuid())
  supplierKey   String
  eventId       String
  eventType     String
  payload       String
  signatureOk   Boolean  @default(false)
  processedAt   DateTime?
  status        String   @default("received")
  error         String   @default("")
  createdAt     DateTime @default(now())
  @@unique([supplierKey, eventId])
  @@index([status, createdAt])
}

/// Supplier request log (support + debugging). PII redacted before write.
model SupplierApiLog {
  id             String   @id @default(cuid())
  organizationId String?
  supplierKey    String
  operation      String   // search | revalidate | book | cancel | refund
  correlationId  String
  status         String   // ok | error | timeout
  httpStatus     Int?
  durationMs     Int
  errorCode      String   @default("")
  requestRedacted  String @default("{}")
  responseRedacted String @default("{}")
  createdAt      DateTime @default(now())
  @@index([supplierKey, createdAt])
  @@index([organizationId, createdAt])
}
```

**Existing models ka mapping**
- `Record` (bookings module) = customer-facing booking shell; `SupplierBooking` = supplier source of truth.
- `FlightPNR` = ticketing queue; isme `supplierKey`, `bookingIntentId`, `segments` add karna hoga (ya `SupplierBooking` se link).
- `HotelRate` = contract/manual rates; live hotel offers `OfferSnapshot` mein, book hone par `Record` + `SupplierBooking`.
- `RecordLineItem` = invoice lines; price breakup se generate.
- `IntegrationConnection` = marketing/business integrations ke liye rehne do; travel supply ke liye `SupplierConnection` separate rakho (wajah: encryption, capabilities, environment, priority).

---

## 7. Multi-tenant BYO credentials — "client apni ID/API daalegi"

Ye aapke request ka core hai. Isko product feature ki tarah treat karo, sirf config field nahi.

### 7.1 Kya save hoga (per supplier, per environment)

| Field | Example | Secret? |
|---|---|---|
| `supplierKey` | `tbo-flight` | No |
| Display name | `TBO Flights (Mumbai branch)` | No |
| Environment | `sandbox` / `production` | No |
| Agency/Client ID | `TechIndia` | Semi |
| Username | `agency_user` | Semi |
| API password / API key | `••••` | **Yes** |
| API secret / signing key | `••••` | **Yes** |
| Agency code / PCC / IATA | `DEL123` | No |
| Point of sale / currency | `IN`, `INR` | No |
| Base URL override | only from allow-list | No |
| Capabilities | domestic flights, intl flights, hotels | No |
| Priority / default | 10 | No |
| Markup profile | `India retail` | No |

### 7.2 Encryption design

- **Envelope encryption:** per-organisation Data Encryption Key (DEK), DEK ko master key (env `CREDENTIAL_MASTER_KEY` ya cloud KMS) se wrap karo. DB mein sirf ciphertext + `keyVersion`.
- Algorithm: `AES-256-GCM`, random 12-byte IV, auth tag, AAD = `organizationId + supplierKey + keyVersion`. AAD se ek org ka ciphertext doosre org mein copy nahi ho sakta.
- Decrypt sirf `services/credential-vault.ts` mein; baaki code ko `getSupplierCredentials(orgId, supplierKey)` milta hai, DB row nahi.
- Secrets kabhi API response mein nahi; GET masked (`••••` + last 4), PUT mein blank/placeholder = existing value retain (pattern already `provider-integrations.routes.ts` mein hai).
- Logs/error/Sentry mein redaction; `lib/redact.ts` extend karo.
- Rotation: naya DEK version, purane records lazily re-encrypt; master key rotation runbook.
- Production mein KMS/HSM recommended; env key sirf chhote deployment ke liye.

### 7.3 Resolution order (request time)

```
branch-specific connection (if exists and connected)
  → organisation default connection for that supplier
    → organisation connection for same category (fallback supplier)
      → platform default credentials (only if org plan allows "platform supply")
        → NO_CREDENTIALS error (clear message, never a fake result)
```

Har resolution ka result `SupplierApiLog` mein `credentialSource` ke saath.

### 7.4 Admin UX (Integrations → Travel suppliers)

Card par: logo, category, environment badge, status (Connected / Sandbox / Error), last checked, capabilities, wallet balance (agar API de), priority, "Set as default".

Connect drawer:
1. Environment select (Sandbox/Production).
2. Credential fields (supplier-specific schema).
3. Non-secret settings (agency code, POS, currency, markup profile).
4. **Test connection** button (mandatory before save; warna save warn kare).
5. Capabilities checkboxes (flights domestic/intl, hotels, transfers…).
6. Save → encrypted, audited.
7. "Set routing priority" aur "Markup profile" links.

Safety:
- Production credentials sirf `company_admin`; branch manager apne branch ke liye.
- Save/rotate/disconnect par audit + email alert.
- Sandbox mode mein production endpoint block; production mode mein sandbox endpoint block (galti se live booking na ho).
- "Kill switch" — supplier ko turant disable, fallback chalu.
- Credential health cron (15 min): token test, status update, low wallet alert.

---

## 8. Supplier Adapter SDK

### 8.1 Interface

```ts
export type SupplierCapability = {
  product: "FLIGHT" | "HOTEL" | "TRANSFER" | "ACTIVITY" | "RAIL" | "BUS";
  scope: "DOMESTIC" | "INTERNATIONAL" | "BOTH";
  multiCity?: boolean;
  ancillaries?: boolean;
  hold?: boolean;
  webhooks?: boolean;
  asyncSearch?: boolean;
};

export interface SupplierAdapter {
  key: string;                     // "tbo-flight"
  name: string;
  category: string;
  credentialSchema: z.ZodTypeAny;  // validated on save
  capabilities: SupplierCapability[];

  health(creds: SupplierCredentials): Promise<HealthResult>;

  searchFlight?(input: FlightSearchInput, ctx: SupplierContext): Promise<Offer[]>;
  searchHotel?(input: HotelSearchInput, ctx: SupplierContext): Promise<Offer[]>;

  revalidate?(offer: Offer, ctx: SupplierContext): Promise<Offer>;
  book(input: BookInput, ctx: SupplierContext): Promise<BookResult>;
  ticket?(booking: SupplierBooking, ctx: SupplierContext): Promise<TicketResult>;
  cancel?(input: CancelInput, ctx: SupplierContext): Promise<CancelResult>;
  refund?(input: RefundInput, ctx: SupplierContext): Promise<RefundResult>;
  reissue?(input: ReissueInput, ctx: SupplierContext): Promise<ReissueResult>;
  getBooking?(supplierBookingId: string, ctx: SupplierContext): Promise<SupplierBooking>;
  verifyWebhook?(headers: Record<string, string>, rawBody: string): boolean;
  syncStaticContent?(ctx: SupplierContext): Promise<SyncResult>;
}
```

`SupplierContext` = `{ organizationId, supplierKey, credentials, environment, correlationId, logger, signal }`.

### 8.2 Error taxonomy

| Code | Kya karna hai |
|---|---|
| `AUTH_FAILED` | Credentials mark error, admin alert, no retry |
| `SUPPLIER_TIMEOUT` | Circuit breaker count, fallback supplier, user ko "try again" |
| `RATE_LIMITED` | Queue + backoff, search cache |
| `NO_AVAILABILITY` | Empty state, alternate dates suggest |
| `PRICE_CHANGED` | Naya price dikhao, consent lo, re-book |
| `INVALID_PAX` | Field-level error, form highlight |
| `DUPLICATE_BOOKING` | Existing booking return karo (idempotent success) |
| `PAYMENT_REQUIRED` | Wallet top-up / payment step |
| `SUPPLIER_DOWN` | Fallback + status page |
| `VALIDATION` | Supplier-specific message map to user-friendly |
| `UNKNOWN` | Raw log + support ticket, never silent |

Retry policy: sirf **read-only idempotent** calls (search, status, getBooking). `book`/`cancel`/`refund` kabhi blind retry nahi — pehle supplier se status poochho.

### 8.3 Normalizers + fixtures

- Har supplier ke liye `normalizers/tbo-flight.ts`, `amadeus-flight.ts`, etc.
- Response ko canonical `Offer` mein map karo; unknown fields `raw` mein.
- Har adapter ke liye recorded fixtures (`tests/fixtures/tbo/search-success.json`) — CI mein live call nahi.
- Contract test: fixture → normalize → snapshot; schema change par test fail.

---

## 9. Search & pricing engine

### 9.1 Search flow (flight example)

```
User: DEL → DXB, 2027-02-14, 2 ADT + 1 CHD, Economy, return
        │
        ▼
1. Validate + normalize (IATA, dates, pax mix, cabin)
2. Resolve suppliers by capability + scope + priority + health
3. Fan-out parallel (per-supplier timeout 6–8s, total budget 12s)
   - Amadeus: REST sync
   - TBO: Authenticate → Search → (if async) poll by tracking id
4. Normalize each response → Offer[]
5. Dedupe: marketing carrier + flight no + date + cabin + fare family
6. Merge: same itinerary, cheapest offer; mark supplier
7. Price: markup + fee + GST + TCS + FX → selling price
8. Sort/filter server-side, return first 50 + total count
9. Persist SearchSession + OfferSnapshots (TTL 30 min)
```

### 9.2 Dedupe keys

- Flight: `carrier|flightNo|depDate|cabin|fareFamily|route`; connection ke liye segment list hash.
- Hotel: `giataId` ya `supplierHotelCode + city`; cross-supplier mapping table.
- Transfer: `fromZone|toZone|vehicleClass|date|time`.

### 9.3 Caching (Redis)

| Data | TTL | Note |
|---|---|---|
| Airport/city lookup, airline logos | 24h–7d | Static |
| Hotel static content | 24h | Nightly full sync |
| FX rates | 1h | Existing `fx-live.ts` use karo + buffer |
| Cheapest-date calendar | 15–30 min | Optional |
| Search results | 60–120s | Only for identical query; booking price always revalidate |
| Offer snapshot | 30 min | DB, signed token ki jagah |

**Kabhi bhi** bookable price ko 30 min se zyada cache mat karo.

### 9.4 Markup / commission engine

Order of application (recommended):

```
supplier net
  + supplier taxes/fees (as returned)
  + markup (rule engine)
  + service fee (per pax / flat)
  − discount/promo
  = taxable value
  + GST (rule by product/cabin/slab)
  + TCS (if applicable)
  = customer total
```

Rules priority: corporate > agent tier > branch > route/airline/cabin > supplier > product > default. Same priority par higher specificity jeete. `min/max` cap lagao. Sab kuch **paise/rupee** mein Decimal, rounding rule (`round to ₹1` ya `₹5`) config.

**Commission vs markup:** agar supplier commission de raha hai (PLB/incentive), use booking ke margin report mein alag column mein rakho — selling price mein include mat karo, warna reconciliation mismatch hoga.

### 9.5 Revalidation + price change

- Payment page khulne se pehle `revalidate(offer)`.
- Price same → proceed.
- Price changed → modal: "Fare ₹X se ₹Y ho gaya. Accept / search again."
- Availability gone → alternate offers.
- Har revalidation `OfferSnapshot` update + audit; customer ne jo accept kiya wahi invoice mein.

### 9.6 FX

- Supplier currency (USD/EUR/AED) → INR, rate + 0.5–2% buffer.
- Booking par used rate `SupplierBooking`/`Record.meta` mein freeze.
- Refund usi rate par ya supplier credit rate par — policy define karo (recommended: refund par original booking rate, difference FX gain/loss ledger mein).

---

## 10. Booking engine (flight)

### 10.1 State machine

```
created → priced → payment_pending → paid
   → supplier_pending → booked → ticketed
   → cancelled / refunded / failed
```

Har transition DB transaction + audit + timeline event. `BookingIntent` idempotency key unique.

### 10.2 Payment order (critical)

**Recommended:** customer payment pehle (Razorpay/Stripe/wallet/credit), phir supplier book. Agar supplier fail → auto refund/void + credit note. Isse agency ka cash flow safe rehta hai.

Alternative (bade corporate accounts): supplier book on credit → customer invoice later. Ye tabhi jab supplier credit limit ho.

### 10.3 Sequence (happy path)

```
1. POST /bookings/intents          → BookingIntent(created), offer snapshot linked
2. POST /bookings/intents/:id/pay  → payment capture (idempotent)
3. Worker: supplier.book(intent)   → SupplierBooking(booked), PNR
4. Worker: supplier.ticket(...)    → ticket numbers, FlightPNR(Ticketed)
5. Post: Record update, invoice, voucher, email/WhatsApp, timeline, wallet debit
6. Response: booking id, PNR, tickets, invoice link
```

### 10.4 Failure path

```
supplier.book fails (timeout/unknown)
  → do NOT retry blindly
  → getBooking(clientReference) se status poochho
     → found: treat as success
     → not found: retry once with same clientReference
        → still fail: mark failed, auto-refund, alert ops
```

`clientReference` stable: `TD-{orgShort}-{intentId}` — `Date.now()` nahi (aaj hotel booking mein yahi bug hai).

### 10.5 Ticketing

- LCC: book + instant ticket; PNR + ticket numbers.
- GDS/FSC: book → PNR → ticketing time limit → ticket. Existing `FlightPNR.ticketDeadline` + queue use karo.
- Auto-ticket only if supplier supports; warna ops queue + reminder.
- Void window (usually midnight/24h) ko track karo; auto-void suggestion.

### 10.6 Documents

- E-ticket PDF (per pax), invoice (GST), receipt, voucher (hotel/transfer/activity).
- Email + WhatsApp + portal link.
- Existing `invoice-pdf.ts`, `voucher-pdf.ts`, `email.ts` reuse karo.

---

## 11. Post-booking / servicing

| Operation | Flow | Data |
|---|---|---|
| **Cancel quote** | supplier cancel-policy + airline penalty + service fee + GST | `CancellationQuote` (transient) |
| **Cancel** | `SupplierTransaction(cancel)` → supplier call → status → refund record | supplier ref, penalty, refund |
| **Refund** | supplier refund status poll → customer refund (Razorpay/Stripe/manual) → credit note | `SupplierTransaction(refund)` + `CreditNote` |
| **Reissue/date change** | quote fare difference + penalty → pay → supplier reissue → new ticket | `SupplierTransaction(reissue)` |
| **Void** | within window only; supplier void → tickets void | `SupplierTransaction(void)` |
| **No-show** | mark + supplier rules; refund usually zero | note |
| **Partial cancel** | segment/pax level; supplier support check | per-pax |
| **Name correction** | supplier rules; often chargeable | audit |
| **Schedule change** | webhook/poll → notify customer → accept/rebook/refund SLA | event |
| **ADM/ACM** | supplier debit/credit note → payable/receivable → dispute workflow | `SupplierTransaction(adm/acm)` |

**Refund TAT promise** customer ko realistic do: supplier TAT + payment gateway TAT. System mein expected date calculate karo, jhooth mat bolo.

---

## 12. Hotels

### 12.1 Flow

```
1. Destination (city code / geo / hotel ids)
2. Static content: hotel name, images, star, amenities, geo, GIATA mapping
3. Availability: check-in/out, rooms, adults, children + ages, nationality
4. Normalize room + rate + board + cancellation policy
5. Markup + tax
6. CheckRate (mandatory) — price/availability confirm
7. Book with holder + pax + special requests
8. Confirmation → voucher → customer
9. Cancel/modify per policy
```

### 12.2 Must-fix in current code

- `destination.toUpperCase().slice(0,3)` — city name se destination code guess karna galat hai. City/hotel code mapping table chahiye.
- `filter.maxHotels: 20` — configurable karo; pagination support.
- `rateKey` ko `OfferSnapshot` mein store karo (signed token bhi chalega, par expiry clear ho).
- `clientReference` stable karo (idempotency).
- `checkrate` add karo book se pehle.
- Cancellation policy ko string join ki jagah structured `CancellationPolicy` banao.
- Voucher par supplier confirmation, hotel address/phone, inclusions, cancellation deadline.

### 12.3 Domestic vs international

- India: GST slab by tariff (≤₹7,500 → 5%, above → 18%; rates configurable), PAN for TBO international bookings (Indian nationality rule).
- International: nationality, passport, city tax/resort fee (pay at hotel), FX, TCS applicability (package), visa advisory.
- Pay-at-hotel vs prepaid: payment flow alag; voucher par clearly likho.

### 12.4 Content sync

- Nightly full sync + delta; object storage for images (ya supplier CDN URL).
- Cross-supplier dedupe: GIATA ID best; warna name + geo + star fuzzy match, manual review queue.
- Content versioning — supplier content change par cached pages invalidate.

---

## 13. Other products (phase-wise)

### 13.1 Transfers (P1)
- Supplier: Hotelbeds Transfers / Mozio / Hoppa; ya apna fleet (already `transfers.routes.ts`).
- Input: pickup/drop zone, date/time, pax, luggage, flight no (tracking), meet & greet.
- Output: vehicle class, price, cancellation, driver details (later), voucher.
- Domestic: airport ↔ hotel, outstation; international: shared/private, language.

### 13.2 Activities (P1)
- Viator/GetYourGuide/Klook/Tiqets.
- Product sync (title, images, inclusions, meeting point, duration), availability by date, options (time slot, language, pickup).
- Booking → voucher with QR; cancellation policy; supplier confirmation.
- Cross-sell: itinerary builder mein activity add.

### 13.3 Rail (P2, India)
- IRCTC direct restricted; authorised PSP/B2B provider se API (Akbar/other listed PSPs).
- Features: availability, fare, seat map, booking, PNR status, cancellation, TDR.
- Waitlist/rac handling; boarding point; passenger ID rules.
- Agar API nahi, manual workflow already hai — usko strong rakho (PNR, status, refund).

### 13.4 Bus (P2, India)
- redBus/AbhiBus/SeatSeller B2B.
- Route search, seat map, boarding/drop points, booking, cancellation.
- Operator cancellation handling.

### 13.5 Visa (P2)
- Manual workflow exists (`visa.routes.ts`): checklist, appointment, status, email.
- Partner API (Atlys/VisaHQ/iVisa) optional: application status, document upload, fee.
- Country rules config: documents, processing time, appointment required, biometrics.

### 13.6 Insurance (P3)
- Insurer/aggregator API: quote by age/destination/days/sum insured, issue policy, endorsement, claim intimation.
- Policy PDF + customer documents; commission.
- Regulatory: IRDAI-approved products only; agent code.

### 13.7 Forex / eSIM / Lounge (P3)
- Forex: BookMyForex/Thomas Cook partner; KYC, rate, order, pickup/delivery.
- eSIM: Airalo/eSIM Go; catalog, purchase, QR delivery.
- Lounge: DreamFolks/Priority Pass; eligibility, QR, usage.
- Ye sab "ancillary" hain — booking ke baad cross-sell.

---

## 14. Frontend / UX plan

### 14.1 Integrations → Travel suppliers (new tab)
- Cards by category: Flights, Hotels, Transfers, Activities, Rail, Bus, Visa, Insurance, Forex, eSIM, Lounge.
- Status chips, environment badge, last checked, capabilities, wallet.
- Connect drawer (schema-driven), Test, Save, Disconnect, Set default, Priority.
- "Credential health" list + error reason.

### 14.2 Flights workspace
- Search: one-way/return/multi-city, from/to (airport autocomplete), dates, pax (ADT/CHD/INF), cabin, direct only, nearby airports, currency.
- Results: sort (price/duration/departure), filters (stops, airline, time, baggage, refundable), fare family compare, "cheapest/fastest/best" tabs.
- Detail: segments, layovers, baggage, fare rules, cancellation policy, seats left.
- Passenger form: per pax, passport (international mandatory), DOB, gender, contact, PAN where needed; validation.
- Review: price breakup (base/tax/fee/markup/GST/TCS), terms, revalidate status.
- Pay → confirmation: PNR, tickets, invoice, WhatsApp/email.
- PNR queue: deadlines, urgency, ticket/void/refund actions.
- Servicing: cancel quote, refund status, reissue.

### 14.3 Hotels workspace
- Search: destination, dates, rooms/guests/children ages, nationality.
- Results: list + map, filters (star, price, board, cancellation, amenities, distance), room table.
- Detail: images, amenities, room options, cancellation policy, check-in/out, city tax.
- Book: holder + guests, special requests, prepaid/pay-at-hotel.
- Voucher + confirmation; cancel/modify.

### 14.4 Admin ops console
- Supplier health (auth, latency, error rate, last success).
- Request log viewer (redacted, correlation id).
- Markup simulator: net → selling with rules.
- Wallet balances + low alerts.
- Reconciliation queue: mismatches, refunds pending, ADM/ACM.
- Certification status per supplier.

### 14.5 B2B / corporate
- Agent portal: net vs selling, credit limit, ledger, booking on credit.
- Corporate: policy (cabin class, fare cap, preferred airlines/hotels), approval workflow, cost centre, invoice.
- Customer portal: booking details, voucher, invoice, cancel request.

---

## 15. Security, compliance, privacy

### 15.1 Security
- Secrets: encrypted vault, KMS, masked API, audit, rotation, no logs.
- SSRF: supplier base URLs allow-list; user-supplied URL kabhi fetch mat karo.
- Rate limits: per org, per supplier, per endpoint; search quota plan-based.
- RBAC: supplier credentials company_admin/branch_manager only; booking refund approve permission.
- CSRF + JWT already; public search par CAPTCHA/Turnstile.
- Webhook: signature verification, timestamp window, idempotency table, replay protection.
- PCI: card data kabhi store nahi; hosted checkout/token only.
- Tenant isolation tests: cross-org credential, offer, booking, invoice access.

### 15.2 PII / DPDP
- Passport, DOB, contact, address: field-level encryption ya encrypted column; access log.
- Retention: booking ke baad defined period; erasure request workflow (existing `data-erasure.ts` extend).
- Consent for marketing; privacy notice; data processor agreements with suppliers.
- Logs/Sentry redaction; support screens masked by default, reveal with reason + audit.

### 15.3 Tax (configurable, CA se confirm)
- Air: economy 5% GST, premium/business/first 18% (22 Sep 2025 se). Domestic + international ex-India.
- Hotel: tariff ≤ ₹7,500/night 5% (no ITC), above 18%.
- Tour package: 5% without ITC ya 18% with ITC (operator option).
- Agent commission/service fee: 18%.
- TCS on overseas tour packages: separate rule, 2026 mein changes hue hain — **rate table configurable rakho**, hardcode mat karo. Invoice par TCS line alag dikhao.
- Air ticket agent valuation (Rule 32(3)): 5% domestic / 10% international basic fare option — CA se decide karo.
- Sab rates `TaxRule` table se, effective dates ke saath; invoice par rate snapshot.

---

## 16. Reliability & observability

### 16.1 Patterns
- **Timeout** per supplier/operation (search 6–8s, book 30–60s, cancel 30s).
- **Circuit breaker** per supplier+operation (5 failures → open 60s → half-open).
- **Bulkhead**: supplier A slow ho to supplier B ke threads block na hon.
- **Retry**: only idempotent reads, exponential backoff + jitter, max 2.
- **Queue**: BullMQ (Redis) for async search, booking workers, webhooks, sync, reconciliation, notifications.
- **Distributed lock**: same booking intent par ek hi worker (Redis lock).
- **Outbox**: DB transaction + event; worker publish (booking confirmed → email/WhatsApp/invoice).

### 16.2 Metrics
- Search: p50/p95 latency, success rate, results count, supplier timeout %.
- Booking: success %, failure reason mix, price mismatch %, duplicate prevented.
- Ticketing: auto-ticket %, time-to-ticket, deadline misses.
- Servicing: cancel/refund TAT, pending refunds, ADM count.
- Business: margin per booking, supplier mix, conversion, cost per booking.
- Infra: queue depth, circuit open count, wallet balance.

### 16.3 Alerts
- Supplier auth failed (any).
- Error rate > 10% for 5 min.
- Booking stuck > 15 min.
- Wallet below threshold.
- Webhook signature failures spike.
- Refund pending > TAT.
- Sync job failed.

### 16.4 Runbooks
- Supplier down → fallback on, status banner, ops notify.
- Price mismatch spike → check supplier version/currency, pause auto-book.
- Duplicate booking → reconcile, refund, incident.
- Credential leak → rotate, revoke, audit, notify.
- Refund stuck → supplier escalation matrix.

---

## 17. Testing & certification

| Layer | Kya | Tool |
|---|---|---|
| Unit | markup, tax, dedupe, normalizers, state machine | Vitest |
| Contract | recorded fixtures per supplier, schema snapshot | Vitest + fixtures |
| Integration | sandbox E2E per supplier (search → book → cancel) | Vitest + sandbox creds |
| Failure | timeout, 500, duplicate callback, price change, partial response | fault injection |
| Security | tenant isolation, secret leakage, SSRF, rate limit, webhook replay | API tests |
| Load | 50–100 concurrent searches, 10 bookings/min | k6/artillery |
| UAT | agency staff real scenarios, Hindi/English | manual script |
| Live drill | small-value real booking + cancel + refund per supplier, monthly | ops |

**Certification gate per supplier:** logs verified, all mandatory fields, cancellation policy visible, voucher correct, live credentials, sign-off. Iske bina production off.

---

## 18. Phased roadmap

> Effort estimates indicative hain (1 backend dev = 1 person-week). Actual supplier docs par depend karega.

### Phase 0 — Discovery & contracts (Week 1–2)
- Supplier shortlist final, commercial talks, KYC docs.
- Sandbox credentials request (TBO, TripJack, Hotelbeds, Amadeus).
- Architecture sign-off, credential vault design, data model.
- **Exit:** 2 flight + 2 hotel suppliers ke sandbox credentials + commercials in writing.

### Phase 1 — Foundation + flights (Week 3–6)
- `SupplierConnection` + `CredentialKey` + vault + encryption + audit.
- Adapter SDK + registry + error taxonomy + logs.
- Integrations → Travel suppliers UI (flights + hotels cards).
- Markup engine + tax rules + price breakup.
- Flight search orchestrator (Amadeus + TBO/TripJack), dedupe, revalidate.
- Booking state machine + idempotency + payment + PNR + ticket + invoice.
- **Exit:** domestic + international flight sandbox booking end-to-end; duplicate retry safe; price change handled.

### Phase 2 — Hotels (Week 7–9)
- Hotelbeds + TBO hotel adapter.
- Static content sync + city/hotel code mapping.
- CheckRate, cancellation policy, book, voucher, cancel.
- **Exit:** hotel sandbox booking + cancel + voucher; content cached.

### Phase 3 — Servicing + ops (Week 10–12)
- Cancel/refund/reissue/void APIs + credit note.
- Webhook receiver + polling jobs.
- Wallet ledger + reconciliation + admin ops console.
- Alerts + runbooks.
- **Exit:** refund end-to-end (supplier → customer), daily recon report, ops dashboard.

### Phase 4 — More products (Week 13–16)
- Transfers (one supplier) + activities (one supplier).
- Rail/bus (India) — choose one, partner API.
- B2B agent pricing/credit + corporate policy.
- **Exit:** one booking each product; B2B net/selling correct.

### Phase 5 — Hardening + pilot (Week 17–18)
- Load/failure/security tests, certification, UAT.
- Pilot with 1–2 friendly agencies, small volume.
- Fix list, go-live gate.
- **Exit:** production credentials, live small-value bookings, support rota.

### Phase 6 — Expansion (ongoing)
- Insurance, visa partner, forex, eSIM, lounge.
- NDC/branded fares, dynamic packaging.
- More suppliers / rate parity.

---

## 19. Team & rough cost (indicative)

| Role | Count | Phase |
|---|---|---|
| Backend engineer (integrations) | 2 | 0–5 |
| Frontend engineer | 1–2 | 1–5 |
| QA / automation | 1 | 1–5 |
| Product/ops (travel domain) | 1 | 0–6 |
| DevOps (Redis/queue/KMS/observability) | 0.5 | 0–5 |

**One-time/commercial (verify directly):**
- Supplier deposits/wallets: ₹1–5 lakh per supplier (TBO/PKFARE type), refundable/adjustable per contract.
- Amadeus Self-Service: pay-per-call after free quota; consolidator ticketing agreement.
- Hotelbeds: commercial agreement + certification; deposit/credit per contract.
- Infra: Redis, object storage, KMS, monitoring — ₹15–40k/month at pilot scale.
- Certification/travel for supplier onboarding: minimal.

**Timeline:** realistic 4–5 months for flight + hotel + servicing with a 2–3 dev team; 6–8 months for all products.

---

## 20. Risks & mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Supplier approval delay | Launch slip | Apply early, multiple suppliers, manual fallback |
| Amadeus/consolidator ticketing gap | Book but no ticket | Consolidator contract before Phase 1 exit |
| API breaking change | Outage | Adapter versioning, contract tests, supplier changelog watch |
| Price mismatch | Loss/dispute | Mandatory revalidate, snapshot, consent |
| Double booking | Refund + reputation | Idempotency key, client reference lookup, lock |
| Supplier down | Lost sales | Multi-supplier routing, circuit breaker, fallback |
| ADM/penalty | Margin loss | Fare rules display, policy checks, ADM ledger |
| Refund stuck | Customer anger | Expected TAT, tracking, escalation |
| Credential leak | Fraud | Encryption, KMS, least privilege, rotation |
| Tax/TCS error | Compliance | Configurable rules, CA review, invoice snapshots |
| Fake/invalid content | Mis-selling | Certification, content sync, review |
| Low margin | Business not viable | Markup rules, commission tracking, supplier mix reports |

---

## 21. KPIs (go-live ke baad)

- Search success rate ≥ 98%, p95 latency ≤ 4s.
- Booking success rate ≥ 95% (excluding no availability).
- Price mismatch ≤ 2% of bookings.
- Auto-ticketing ≥ 80% (where supported).
- Cancellation/refund TAT within promised window ≥ 90%.
- Duplicate bookings = 0.
- Margin per booking tracked 100%.
- Supplier concentration < 60% (avoid single point).
- Support tickets per 100 bookings trending down.

---

## 22. Kya **nahi** banana (scope control)

- Apna GDS/airline inventory — supplier APIs use karo.
- Apna payment gateway — Razorpay/Stripe/PayPal already hain.
- Apna hotel content CMS — supplier content sync.
- Har supplier ka custom UI — adapter + canonical model.
- AI price prediction before clean data.
- Crypto/forex trading, insurance underwriting — sirf distribution.

---

## 23. Decisions jo aapko lene hain

1. **Pehla supplier kaunsa?** TBO (India domestic + hotels) recommended, ya TripJack.
2. **IATA/consolidator status?** Agar nahi, to Amadeus production ticketing ke liye consolidator tie-up karna hoga.
3. **Deposit budget** per supplier kitna?
4. **Domestic-first ya dono saath?** Recommended: domestic flights + hotels pehle, international parallel.
5. **B2C, B2B, corporate — kaun pehle?** Pricing/markup design isi par depend karega.
6. **24×7 ops desk** kaun chalayega? Refund/ADM/schedule change ke liye zaroori.
7. **Tax treatment** — CA se confirm: agent valuation vs principal, TCS rate current, package vs components.
8. **Go-live date** aur pilot agency kaun?

---

## Appendix A — Naye env vars / secrets

```env
# Credential vault
CREDENTIAL_MASTER_KEY=            # 32-byte base64; production mein KMS use karo
CREDENTIAL_KEY_VERSION=1

# Redis / queue (agar pehle se nahi)
REDIS_URL=
QUEUE_PREFIX=traveldesk

# Supplier defaults (optional platform fallback)
TBO_API_BASE=
TBO_STATIC_BASE=
TRIPJACK_API_BASE=
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
AMADEUS_HOST=https://test.api.amadeus.com
HOTELBEDS_API_KEY=
HOTELBEDS_SECRET=
HOTELBEDS_ENV=sandbox

# Ops
SUPPLIER_SEARCH_TIMEOUT_MS=8000
SUPPLIER_BOOK_TIMEOUT_MS=60000
SUPPLIER_CIRCUIT_FAILURES=5
SUPPLIER_CIRCUIT_COOLDOWN_MS=60000
WALLET_LOW_BALANCE_INR=50000
```

> Per-org credentials env mein nahi, DB vault mein. Env sirf platform default ke liye.

---

## Appendix B — Naye API endpoints (proposed)

```
# Supplier admin
GET    /api/v1/suppliers
POST   /api/v1/suppliers
GET    /api/v1/suppliers/:id
PUT    /api/v1/suppliers/:id
DELETE /api/v1/suppliers/:id
POST   /api/v1/suppliers/:id/test
POST   /api/v1/suppliers/:id/rotate
POST   /api/v1/suppliers/:id/disable
GET    /api/v1/suppliers/health
GET    /api/v1/suppliers/logs

# Flights
POST   /api/v1/flights/search          # fan-out, returns offers + session
POST   /api/v1/flights/revalidate
GET    /api/v1/flights/calendar        # lowest fare by date (optional)
POST   /api/v1/bookings/intents        # create intent (product=flight)
POST   /api/v1/bookings/intents/:id/pay
GET    /api/v1/bookings/:id
POST   /api/v1/bookings/:id/cancel/quote
POST   /api/v1/bookings/:id/cancel
POST   /api/v1/bookings/:id/refund
POST   /api/v1/bookings/:id/reissue/quote
POST   /api/v1/bookings/:id/reissue

# Hotels
POST   /api/v1/hotels/search
POST   /api/v1/hotels/checkrate
POST   /api/v1/hotels/book
POST   /api/v1/hotels/:id/cancel
GET    /api/v1/hotels/content/:code

# Transfers / activities / rail / bus
POST   /api/v1/transfers/search
POST   /api/v1/transfers/book
POST   /api/v1/activities/search
POST   /api/v1/activities/book
POST   /api/v1/rail/search
POST   /api/v1/rail/book
POST   /api/v1/bus/search
POST   /api/v1/bus/book

# Ops
GET    /api/v1/ops/reconciliation
POST   /api/v1/ops/reconciliation/run
GET    /api/v1/ops/wallets
GET    /api/v1/ops/markup/simulate
POST   /api/v1/webhooks/supplier/:supplierKey
```

---

## Appendix C — Supplier onboarding questions (copy-paste)

1. Sandbox credentials kab milenge? Production ke liye kya chahiye?
2. Auth method? Token expiry? IP allow-list?
3. Rate limits (search/book/cancel per minute)?
4. Search sync hai ya async (token/poll)? Timeout?
5. Booking idempotency? Client reference support?
6. Cancel/refund/reissue API hai? TAT?
7. Webhook support? Signature? Retry?
8. Domestic/international coverage? LCC/FSC? Cabins? Pax types?
9. Ancillaries (baggage/seat/meal) API?
10. Currency/POS? FX kaun karta hai?
11. Wallet/deposit/credit terms? Low balance API?
12. Commercials: net/net, markup allowed, PLB, ADM policy?
13. Certification process aur timeline?
14. Support escalation matrix (L1/L2/L3, 24×7)?
15. Statement/reconciliation file format?

---

## Appendix D — 30 / 60 / 90 day checklist

**Day 1–30**
- [ ] 2 flight + 2 hotel suppliers shortlist, NDA/commercial talks
- [ ] Sandbox credentials received
- [ ] `SupplierConnection` + credential vault + encryption
- [ ] Integrations → Travel suppliers UI (connect/test/save)
- [ ] Adapter SDK + Amadeus adapter refactor
- [ ] Markup + tax rule engine
- [ ] Flight search fan-out + dedupe

**Day 31–60**
- [ ] TBO/TripJack flight adapter (search/revalidate/book/ticket)
- [ ] Booking state machine + idempotency + payment
- [ ] PNR + invoice + ticket PDF + notifications
- [ ] Hotelbeds/TBO hotel search + checkrate + book + voucher
- [ ] Price change + failure handling
- [ ] Supplier API log viewer

**Day 61–90**
- [ ] Cancel/refund/reissue + credit note
- [ ] Webhook + polling + reconciliation
- [ ] Wallet ledger + low balance alert
- [ ] Ops dashboard + alerts + runbooks
- [ ] Sandbox E2E per supplier + certification
- [ ] Live small-value booking drill
- [ ] Pilot agency UAT + go/no-go

---

## Appendix E — Is repo mein file-by-file change map

| File | Change |
|---|---|
| `backend/prisma/schema.prisma` | Naye models (Section 6.2), `FlightPNR` extend, indexes |
| `backend/src/config/env.ts` | Naye env vars (Appendix A) |
| `backend/src/services/credential-vault.ts` | **New** — encrypt/decrypt, resolve, rotate |
| `backend/src/services/suppliers/registry.ts` | **New** — adapter registry |
| `backend/src/services/suppliers/types.ts` | **New** — canonical types + interface |
| `backend/src/services/suppliers/tbo-flight.ts` | **New** — TBO flight adapter |
| `backend/src/services/suppliers/tbo-hotel.ts` | **New** — TBO hotel adapter |
| `backend/src/services/suppliers/amadeus-flight.ts` | Refactor `services/amadeus.ts` into adapter |
| `backend/src/services/suppliers/hotelbeds.ts` | Move Hotelbeds logic out of `hotels.routes.ts` |
| `backend/src/services/pricing.ts` | **New** — markup, fees, FX, rounding |
| `backend/src/services/tax.ts` | **New** — GST/TCS rules |
| `backend/src/services/search-orchestrator.ts` | **New** — fan-out, dedupe, merge |
| `backend/src/services/booking-engine.ts` | **New** — state machine, idempotency |
| `backend/src/services/servicing.ts` | **New** — cancel/refund/reissue |
| `backend/src/services/reconciliation.ts` | Extend for supplier ledger |
| `backend/src/modules/suppliers.routes.ts` | **New** — admin CRUD/test |
| `backend/src/modules/flights.routes.ts` | Use orchestrator + engine; extend schema (return, multi-city, pax, cabin) |
| `backend/src/modules/hotels.routes.ts` | Use adapter; remove inline Hotelbeds; add checkrate/cancel |
| `backend/src/modules/bookings.routes.ts` | **New** — intents/pay/cancel/refund |
| `backend/src/modules/webhooks.routes.ts` | **New** — supplier webhook receiver |
| `backend/src/modules/ops.routes.ts` | **New** — health, logs, recon, wallets |
| `backend/src/modules/pnr.routes.ts` | Link `SupplierBooking`; cancellation/refund via adapter |
| `backend/src/modules/provider-integrations.routes.ts` | Travel suppliers alag rakho; marketing waise hi |
| `backend/src/middlewares/rbac.ts` | Naye permissions: `suppliers.manage`, `bookings.refund` |
| `frontend/src/routes/integrations.tsx` | Travel suppliers tab + cards |
| `frontend/src/features/suppliers/*` | **New** — connect drawer, health, logs |
| `frontend/src/features/flights/*` | **New** — search, results, pax, review, PNR, servicing |
| `frontend/src/features/hotels/*` | **New** — search, map, room table, book |
| `frontend/src/routes/flights.tsx` | **New** or wire existing flights workspace |
| `frontend/src/routes/hotels.tsx` | **New** or wire existing hotels workspace |
| `frontend/src/lib/api/types.ts` | Canonical Offer/Booking types |
| `backend/tests/suppliers/*` | **New** — contract tests + fixtures |

---

### Closing note

Aaj ka code ek achha **demo integration** hai: Amadeus search, Hotelbeds search, PNR queue, voucher, per-org credential lookup. Real-world ke liye usko **supplier-agnostic, priced, idempotent, serviceable aur reconcilable** banana hoga. Sabse pehle commercial contracts aur credential vault, phir flights, phir hotels, phir servicing. Is order ko ulta karoge to baad mein rework hoga.

Jab aap pehla supplier finalise kar lo, next step hai `SupplierConnection` + vault + TBO/Amadeus adapter skeleton — main woh code likh sakta hoon.
