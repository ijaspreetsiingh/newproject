# TREA — Travo Feature-Gap Closure Tracker

> Ye file batati hai ki Travo ke saath jitne gaps hain, unme se kya-kya kaam ho chuka hai.
> **Legend:** ✅ = ho gaya (deep verified) · ⏳ = in progress · ❌ = pending (baaki hai)

Last updated: 2026-12-15

---

## 0. Doc hygiene
- ✅ `docs/feature-parity-plan.md` ko update karna — top pe Status table add kiya; Phase 1 (day-wise itinerary), Phase 2 (voucher) & Phase 5 (branded portal) ko DONE mark kiya; baaki phases ke real state likhe.

---

## 1. White-label branding (Organization.logoUrl + brandColor ko har jagah wire karna)
> DB mein `logoUrl` + `brandColor` already hain par kahin use nahi hote. Sabse bada easy win.
- ✅ Shared branding helper (`backend/src/services/branding.ts`) — org logo buffer + initials + brandColor resolve karta hai.
- ✅ Itinerary PDF — hardcoded `#1f4d44` hata kar org brandColor + real logo image.
- ✅ Quotation PDF — org logo image + brandColor theme.
- ✅ Invoice PDF — org logo image + brandColor.
- ✅ Voucher PDF — org logo image + brandColor.
- ✅ Package/brochure PDF — org logo image + brandColor.
- ✅ Purchase-order PDF — org logo image + brandColor.
- ✅ `/customer` self-service portal — travl.js hardcoded logo hataya, org logo + brand color lagaya.
- ✅ `/portal/$token` shared portal — verify (already branded).
- ✅ Email branding (`buildBrandedHtml`) — verify logo/brandColor use ho raha hai.
- ✅ Verify: backend + frontend `npm run typecheck` exit 0.

---

## 2. Visa documents — direct WhatsApp send
> `/email` already wired tha. Sirf direct WhatsApp send missing tha.
- ✅ Backend: `POST /visa/:recordId/whatsapp` endpoint (`visa.routes.ts:322`, checklist + missing docs seed ke saath, `sendWhatsApp` service use karta hai).
- ✅ Frontend: naya `/visa` **Visa Desk** page (`frontend/src/routes/visa.tsx`) — application table + document checklist sheet + "Send on WhatsApp" / "Send email" / "Create reminder task".
- ✅ Audit + outbox logging (baaki channels jaisa — queued vs sent honestly report karta hai).
- ✅ Nav entry ko "More modules" se hata kar Travel Desk group mein daala + `ROUTE_MODULE["/visa"]` RBAC mapping.
- ✅ Verify: backend + frontend `npm run typecheck` exit 0.

---

## 3. Rate card → quotation auto-pricing
> HotelRate model + `/hotel-rates/lookup` hai, par quotation UI se linked nahi.
- ✅ Backend: `GET /hotel-rates/quote-options` — sell-side-only rate list (no `costPrice`/margin), `quotations` permission se guarded (`requireModulePermission("quotations","view")`) taaki salesperson ko hotels master na dena pade.
- ✅ Frontend: Quotation composer ke `LineItemsEditor` mein "Add from rate card" picker (hotel-wise grouped) → line item desc + HSN 996311 + unit (Night/Stay) + selling rate auto-fill.
- ✅ Margin/cost guard — sirf `sellingPrice` browser tak jaata hai; cost leak nahi.
- ✅ Verify: backend + frontend `npm run typecheck` exit 0.

---

## 4. Traveller profile depth
> Contacts `Record.extra` JSON pe hain. GroupMember mein passport + nationality hai. Missing: passport expiry, traveller type, visa history.
- ✅ Contacts: traveller profile fields (passport no., passport expiry, nationality, traveller type) `extra` JSON mein (no risky migration) — `frontend/src/features/contacts/{types.ts,contacts.tsx}`.
- ✅ Contacts UI: "Traveller profile" section (view + edit) + passport-expiry warning.
- ✅ GroupMember: `passportExpiry` + `travellerType` columns (migration `20261215090000_group_member_traveller_profile`, DB pe applied) — `groups.routes.ts` + `schema.prisma`.
- ✅ Visa application: traveller identity fields surface (passport no./expiry/type) — `frontend/src/routes/visa.tsx`.
- ✅ Verify: backend + frontend `npm run typecheck` exit 0.

---

## 5. Promotional Flyer designer (sabse bada gap)
> Approach: template-based generator (backend pdfkit + frontend Flyer Studio page).
- ✅ Backend: flyer templates (6 pre-designed layouts) + `POST /flyers/render` → PDF — `services/flyer-pdf.ts` + `modules/flyers.routes.ts`.
- ✅ Backend: org branding (logo + brandColor) flyer mein bake.
- ✅ Frontend: `/flyers` **Flyer Studio** page — template chuno, fields bharo, live (debounced) PDF preview, PDF download/save.
- ✅ Flyer → Assets save (`POST /flyers/save`, moduleId `distribution`) + WhatsApp share (`POST /flyers/share`, moduleId `inbox` + `sendWhatsAppMedia`).
- ✅ Nav entry ("Flyer Studio", Travel Desk group) + RBAC module registration (`ROUTE_MODULE["/flyers"] = "distribution"`).
- ✅ Verify: backend + frontend `npm run typecheck` exit 0.

---

## 6. Preloaded content library (depth)
> Backend seed pehle 51 templates + 335 places; frontend 46 templates. Import pipeline already hai.
- ✅ Backend seed: +15 naye itinerary templates → **66 total** (`seed-itinerary-catalog.ts`).
- ✅ Backend seed: +~74 naye sightseeing places → **409 total** (saath mein `CITY_STATE`/`CITY_COUNTRY` maps).
- ✅ Frontend local catalog sync: +15 naye templates → **61 total** (`frontend/src/lib/itinerary-catalog.ts`).
- ✅ Verify: backend + frontend `npm run typecheck` exit 0.

---

## 7. Extra gaps jo audit mein mile (isi kaam ke dauran)
- ❌ TBD (har phase ke deep code review ke baad bharenge)
