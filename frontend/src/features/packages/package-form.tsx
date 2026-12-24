/**
 * Package form — covers the full package lifecycle section by section:
 * basic info, validity, travellers & occupancy, supplier-wise costing,
 * pricing & tax, inclusions/highlights, day-wise itinerary, media, terms,
 * internal notes and audit/version history.
 */
import { useState, type Dispatch, type SetStateAction } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { listingRooms, useMasterListingsCatalog } from "@/lib/master-listings";
import {
  inputCls,
  Field,
  FieldRow,
  FieldRow3,
  ChipPicker,
  NumInput,
  Card as FCard,
} from "./shared";
import { PKG_STATUSES, PKG_TYPES, SEASONS, MEAL_PLANS } from "./types";
import {
  calcMarginPct,
  calcMarkupPct,
  computeCosting,
  durationLabel,
  hotelLineTotal,
  transportLineTotal,
  sightseeingLineTotal,
  serviceLineTotal,
  type PackageDraft,
  type PackageDraftDay,
} from "./package-model";

const MEALS = ["Breakfast", "Lunch", "Dinner", "Hi-Tea"];

const INCLUSION_SUGGESTIONS = [
  "Hotel stay",
  "Daily breakfast",
  "Dinner",
  "All meals",
  "Airport transfers",
  "Private AC vehicle",
  "Sightseeing",
  "Licensed guide",
  "Monument entry fees",
  "24×7 on-ground support",
  "Travel insurance",
  "Visa assistance",
];
const EXCLUSION_SUGGESTIONS = [
  "Airfare / train fare",
  "Lunch",
  "Personal expenses",
  "Adventure activities",
  "Travel insurance",
  "Visa fees",
  "Beverages",
  "Laundry",
  "Optional tours",
  "Camera fees",
];

const SECTIONS = [
  { id: "basics", label: "Basic Info" },
  { id: "dates", label: "Validity & Dates" },
  { id: "travellers", label: "Travellers & Occupancy" },
  { id: "costing", label: "Supplier Costing" },
  { id: "pricing", label: "Pricing & Tax" },
  { id: "inclusions", label: "Inclusions & Highlights" },
  { id: "itinerary", label: "Itinerary" },
  { id: "terms", label: "Media & Terms" },
  { id: "internal", label: "Internal & Audit" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/* --------------------------- Reusable list editor ------------------------ */

export function ListEditor({
  label,
  hint,
  items,
  suggestions,
  onChange,
  placeholder,
}: {
  label: string;
  hint?: string;
  items: string[];
  suggestions?: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}) {
  const [custom, setCustom] = useState("");
  const addCustom = () => {
    const value = custom.trim();
    if (!value) return;
    if (!items.includes(value)) onChange([...items, value]);
    setCustom("");
  };
  const remaining = (suggestions ?? []).filter((item) => !items.includes(item));
  return (
    <Field label={label}>
      <div className="space-y-2">
        {hint && <p className="text-[11.5px] text-muted-foreground">{hint}</p>}
        {items.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {items.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground"
              >
                {item}
                <button
                  type="button"
                  onClick={() => onChange(items.filter((value) => value !== item))}
                  aria-label={`Remove ${item}`}
                  className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            className={inputCls}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={placeholder}
          />
          <Button type="button" variant="outline" size="sm" onClick={addCustom} disabled={!custom.trim()}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>
        {remaining.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {remaining.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onChange([...items, item])}
                className="rounded-full border border-dashed border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
              >
                + {item}
              </button>
            ))}
          </div>
        )}
      </div>
    </Field>
  );
}

/* ----------------------------- Small helpers ---------------------------- */

function nextRowId<T extends { id: number }>(rows: T[]): number {
  return rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-input accent-[var(--primary)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={"flex items-center justify-between text-sm " + (strong ? "border-t pt-2 font-bold" : "")}>
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? "" : "font-medium"}>{value}</span>
    </div>
  );
}

/* ----------------------------- Master select ---------------------------- */

type LinkedOption = { id: string; name: string; meta?: string };

function LinkedSelect({
  options,
  value,
  legacyLabel,
  placeholder,
  ariaLabel,
  onSelect,
}: {
  options: LinkedOption[];
  value?: string | undefined;
  legacyLabel?: string;
  placeholder: string;
  ariaLabel: string;
  onSelect: (id: string) => void;
}) {
  const hasValue = Boolean(value && options.some((option) => option.id === value));
  const showLegacy = !hasValue && Boolean(legacyLabel?.trim());
  return (
    <select
      className={inputCls}
      aria-label={ariaLabel}
      value={hasValue ? value : showLegacy ? "__legacy" : ""}
      onChange={(e) => {
        if (e.target.value === "__legacy") return;
        onSelect(e.target.value);
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
          {option.meta ? ` · ${option.meta}` : ""}
        </option>
      ))}
      {showLegacy && (
        <option value="__legacy">{legacyLabel?.trim()} (not linked to Master Listings)</option>
      )}
    </select>
  );
}

/* ----------------------------- Form component --------------------------- */

export function PackageFormFields({
  draft,
  setDraft,
  destinationOptions,
}: {
  draft: PackageDraft;
  setDraft: Dispatch<SetStateAction<PackageDraft>>;
  destinationOptions: string[];
}) {
  const [section, setSection] = useState<SectionId>("basics");
  // Single source of truth: Master Listings (hotels, transports, activities & flights).
  const { items: masterItems, types: masterTypes } = useMasterListingsCatalog();

  const hotelMaster = masterItems
    .filter((item) => item.type === "hotels")
    .map((item) => ({
      id: item.id,
      name: item.name,
      city: item.city,
      category: item.tags[0] ?? "",
      price: item.price,
      rooms: listingRooms(item),
    }));

  const transportMaster = masterItems.filter((item) => item.type === "transports");
  const activityMaster = masterItems.filter((item) => item.type === "activities");
  const serviceMaster = masterItems.filter((item) => item.type !== "hotels" && item.type !== "transports" && item.type !== "activities" && item.type !== "flights");
  const flightTypeSlugs = new Set(
    ["flights", ...masterTypes.map((t) => t.slug)].filter((slug) => {
      const def = masterTypes.find((t) => t.slug === slug);
      return slug === "flights" || /flight|air/i.test(`${slug} ${def?.name ?? ""}`);
    }),
  );
  const flightMaster = masterItems.filter((item) => flightTypeSlugs.has(item.type));

  const optionMeta = (item: (typeof masterItems)[number], priceUnit: string) =>
    [item.city, item.price > 0 ? `${inr(item.price)}/${priceUnit}` : ""].filter(Boolean).join(" · ");

  const patch = (updater: Partial<PackageDraft> | ((d: PackageDraft) => PackageDraft)) => {
    setDraft((d) => (typeof updater === "function" ? updater(d) : { ...d, ...updater }));
  };

  const costing = computeCosting({
    hotelCosts: draft.hotelCosts,
    transportCosts: draft.transportCosts,
    sightseeingCosts: draft.sightseeingCosts,
    flightCost: draft.flightCost,
    serviceCosts: draft.serviceCosts,
    miscCost: draft.miscCost,
    costBreakdown: draft.costBreakdown,
  });
  const totalCost = costing.total;
  const price = Number(draft.price) || 0;
  const margin = calcMarginPct(price, totalCost);
  const markup = calcMarkupPct(price, totalCost);
  const profit = price - totalCost;
  const duration = durationLabel(draft.nights, draft.days) || draft.duration;

  /* ------------------------------ Itinerary ----------------------------- */
  const addDay = () => {
    setDraft((d) => {
      const nextNo = d.itinerary.length + 1;
      const nextId = d.itinerary.reduce((max, day) => Math.max(max, day.id), 0) + 1;
      const day: PackageDraftDay = {
        id: nextId,
        day: nextNo,
        title: `Day ${nextNo}`,
        city: d.destination,
        description: "",
        meals: ["Breakfast"],
        activities: [],
        hotel: "",
        transport: "",
        sightseeing: "",
        dateOffset: Math.max(0, nextNo - 1),
      };
      const itinerary: PackageDraftDay[] = [...d.itinerary, day];
      const nights = Math.max(0, itinerary.length - 1);
      const days = itinerary.length;
      return { ...d, itinerary, nights, days, duration: durationLabel(nights, days) };
    });
  };
  const updateDay = (id: number, delta: Partial<PackageDraftDay>) => {
    setDraft((d) => ({
      ...d,
      itinerary: d.itinerary.map((day): PackageDraftDay =>
        day.id === id ? { ...day, ...delta, dateOffset: delta.dateOffset ?? day.dateOffset } : day,
      ),
    }));
  };
  const removeDay = (id: number) => {
    setDraft((d) => {
      const kept = d.itinerary
        .filter((day) => day.id !== id)
        .map((day, index): PackageDraftDay => ({ ...day, day: index + 1, dateOffset: index }));
      const nights = kept.length > 0 ? kept.length - 1 : 0;
      const days = kept.length;
      return {
        ...d,
        itinerary: kept,
        nights,
        days,
        duration: durationLabel(nights, days) || d.duration,
      };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 rounded-[12px] border border-border/70 bg-muted/25 p-1.5">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSection(s.id)}
            className={
              "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors " +
              (section === s.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground")
            }
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === "basics" && (
        <>
          <FCard title="1. Basic Info">
            <div className="grid gap-3">
              <FieldRow>
                <Field label="Package Name *">
                  <input
                    className={inputCls}
                    value={draft.name}
                    onChange={(e) => patch({ name: e.target.value })}
                    placeholder="Rajasthan Heritage Circuit 7N/8D"
                  />
                </Field>
                <Field label="Code / SKU">
                  <input
                    className={inputCls}
                    value={draft.code}
                    onChange={(e) => patch({ code: e.target.value })}
                    placeholder="Auto-generated if left blank"
                  />
                </Field>
              </FieldRow>
              <FieldRow>
                <Field label="Destination(s) *">
                  <input
                    className={inputCls}
                    list="package-destinations"
                    value={draft.destination}
                    onChange={(e) => patch({ destination: e.target.value })}
                    placeholder="Jaipur, Jodhpur, Udaipur…"
                  />
                  <datalist id="package-destinations">
                    {destinationOptions.map((destination) => (
                      <option key={destination} value={destination} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Country">
                  <input
                    className={inputCls}
                    value={draft.country}
                    onChange={(e) => patch({ country: e.target.value })}
                    placeholder="India"
                  />
                </Field>
              </FieldRow>
              <FieldRow>
                <Field label="City">
                  <input
                    className={inputCls}
                    value={draft.city}
                    onChange={(e) => patch({ city: e.target.value })}
                    placeholder="Jaipur"
                  />
                </Field>
                <Field label="Tagline (cover line)">
                  <input
                    className={inputCls}
                    value={draft.tagline}
                    onChange={(e) => patch({ tagline: e.target.value })}
                    placeholder="Royal forts, lakeside palaces and heritage stays"
                  />
                </Field>
              </FieldRow>
              <FieldRow3>
                <Field label="Package Type">
                  <NativeSelect
                    value={draft.type}
                    onChange={(v) => patch({ type: v as PackageDraft["type"] })}
                    options={PKG_TYPES}
                  />
                </Field>
                <Field label="Status">
                  <NativeSelect
                    value={draft.status}
                    onChange={(v) => patch({ status: v as PackageDraft["status"] })}
                    options={PKG_STATUSES}
                  />
                </Field>
                <Field label="Season">
                  <NativeSelect
                    value={draft.season}
                    onChange={(v) => patch({ season: v as PackageDraft["season"] })}
                    options={SEASONS}
                  />
                </Field>
              </FieldRow3>
              <FieldRow3>
                <Field label="Nights">
                  <NumInput
                    value={draft.nights}
                    onChange={(v) => {
                      const nights = Math.max(0, v);
                      const days = Math.max(1, nights + 1);
                      patch({ nights, days, duration: durationLabel(nights, days) });
                    }}
                  />
                </Field>
                <Field label="Days">
                  <NumInput
                    value={draft.days}
                    onChange={(v) => {
                      const days = Math.max(1, v);
                      patch({ days, duration: durationLabel(draft.nights, days) });
                    }}
                  />
                </Field>
                <Field label="Default Travellers">
                  <div className="flex h-10 items-center rounded-[10px] border bg-muted/40 px-3 text-sm font-semibold">
                    {draft.pax} ({draft.adults} adult{draft.adults === 1 ? "" : "s"}
                    {draft.children ? `, ${draft.children} child` : ""}
                    {draft.infants ? `, ${draft.infants} infant` : ""})
                  </div>
                </Field>
              </FieldRow3>
              <p className="text-xs text-muted-foreground">
                Duration: <span className="font-semibold text-foreground">{duration || "—"}</span> ·
                Default travellers are set in the Travellers &amp; Occupancy tab.
              </p>
            </div>
          </FCard>
        </>
      )}

      {section === "dates" && (
        <FCard title="2. Validity & Dates">
          <div className="grid gap-3">
            <p className="text-xs text-muted-foreground">
              Use travel dates for fixed departures, and validity dates to tell the team how long
              this price can be quoted.
            </p>
            <FieldRow>
              <Field label="Travel Starts">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.startDate}
                  onChange={(e) => patch({ startDate: e.target.value })}
                />
              </Field>
              <Field label="Travel Ends">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.endDate}
                  onChange={(e) => patch({ endDate: e.target.value })}
                />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Rates Valid From">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.validFrom}
                  onChange={(e) => patch({ validFrom: e.target.value })}
                />
              </Field>
              <Field label="Rates Valid To">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.validTo}
                  onChange={(e) => patch({ validTo: e.target.value })}
                />
              </Field>
            </FieldRow>
            <ListEditor
              label="Blackout Dates"
              hint="Dates on which this package or rate is not available."
              items={draft.blackoutDates}
              onChange={(items) => patch({ blackoutDates: items })}
              placeholder="e.g. 2026-12-25"
            />
          </div>
        </FCard>
      )}

      {section === "travellers" && (
        <FCard title="3. Travellers & Occupancy">
          <div className="grid gap-4">
            <FieldRow3>
              <Field label="Default Adults">
                <NumInput
                  value={draft.adults}
                  onChange={(v) => patch({ adults: Math.max(1, v) })}
                />
              </Field>
              <Field label="Default Children">
                <NumInput
                  value={draft.children}
                  onChange={(v) => patch({ children: Math.max(0, v) })}
                />
              </Field>
              <Field label="Default Infants">
                <NumInput
                  value={draft.infants}
                  onChange={(v) => patch({ infants: Math.max(0, v) })}
                />
              </Field>
            </FieldRow3>
            <p className="text-xs text-muted-foreground">
              Occupancy pricing is the total package price for that room configuration. Leave 0 to
              hide it from the proposal.
            </p>
            <FieldRow3>
              <Field label="Double Occupancy (2 adults)">
                <NumInput
                  value={draft.occupancy.double}
                  onChange={(v) => patch({ occupancy: { ...draft.occupancy, double: Math.max(0, v) } })}
                />
              </Field>
              <Field label="Triple Occupancy (3 adults)">
                <NumInput
                  value={draft.occupancy.triple}
                  onChange={(v) => patch({ occupancy: { ...draft.occupancy, triple: Math.max(0, v) } })}
                />
              </Field>
              <Field label="Single Occupancy (1 adult)">
                <NumInput
                  value={draft.occupancy.single}
                  onChange={(v) => patch({ occupancy: { ...draft.occupancy, single: Math.max(0, v) } })}
                />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Child with Bed (price)">
                <NumInput
                  value={draft.occupancy.childWithBed}
                  onChange={(v) =>
                    patch({ occupancy: { ...draft.occupancy, childWithBed: Math.max(0, v) } })
                  }
                />
              </Field>
              <Field label="Child with Bed (age range)">
                <input
                  className={inputCls}
                  value={draft.occupancy.childWithBedAge}
                  onChange={(e) =>
                    patch({ occupancy: { ...draft.occupancy, childWithBedAge: e.target.value } })
                  }
                  placeholder="6–11 years"
                />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Child without Bed (price)">
                <NumInput
                  value={draft.occupancy.childWithoutBed}
                  onChange={(v) =>
                    patch({ occupancy: { ...draft.occupancy, childWithoutBed: Math.max(0, v) } })
                  }
                />
              </Field>
              <Field label="Child without Bed (age range)">
                <input
                  className={inputCls}
                  value={draft.occupancy.childWithoutBedAge}
                  onChange={(e) =>
                    patch({ occupancy: { ...draft.occupancy, childWithoutBedAge: e.target.value } })
                  }
                  placeholder="2–5 years"
                />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Infant (price)">
                <NumInput
                  value={draft.occupancy.infant}
                  onChange={(v) => patch({ occupancy: { ...draft.occupancy, infant: Math.max(0, v) } })}
                />
              </Field>
              <Field label="Infant (age range)">
                <input
                  className={inputCls}
                  value={draft.occupancy.infantAge}
                  onChange={(e) =>
                    patch({ occupancy: { ...draft.occupancy, infantAge: e.target.value } })
                  }
                  placeholder="0–2 years"
                />
              </Field>
            </FieldRow>
          </div>
        </FCard>
      )}

      {section === "costing" && (
        <>
          <FCard
            title="4. Hotel Costing (internal)"
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  patch({
                    hotelCosts: [
                      ...draft.hotelCosts,
                      {
                        id: nextRowId(draft.hotelCosts),
                        name: "",
                        city: "",
                        category: "",
                        room: "",
                        mealPlan: "CP",
                        nights: Math.max(1, draft.nights),
                        rate: 0,
                        vendor: "",
                      },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" /> Add Hotel
              </Button>
            }
          >
            {draft.hotelCosts.length === 0 ? (
              <p className="py-3 text-center text-sm text-muted-foreground">
                No hotel cost lines yet. Add each hotel with rate per traveller per night.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.hotelCosts.map((line, index) => {
                  const linkedHotel = hotelMaster.find((h) => h.id === line.masterId);
                  const linkedRooms = linkedHotel?.rooms ?? [];
                  return (
                  <div key={line.id} className="rounded-xl border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Hotel {index + 1} · {inr(hotelLineTotal(line))}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          patch({ hotelCosts: draft.hotelCosts.filter((l) => l.id !== line.id) })
                        }
                        aria-label="Remove hotel line"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <LinkedSelect
                        ariaLabel={`Hotel ${index + 1} from Master Listings`}
                        placeholder="Select a hotel from Master Listings"
                        options={hotelMaster.map((h) => ({
                          id: h.id,
                          name: h.name,
                          meta: [h.city, h.category, h.rooms.length ? `${h.rooms.length} room types` : ""]
                            .filter(Boolean)
                            .join(" · "),
                        }))}
                        value={line.masterId}
                        legacyLabel={line.name}
                        onSelect={(id) => {
                          const match = hotelMaster.find((h) => h.id === id);
                          const firstRoom = match?.rooms.length === 1 ? match.rooms[0] : undefined;
                          patch({
                            hotelCosts: draft.hotelCosts.map((l) =>
                              l.id === line.id
                                ? {
                                    ...l,
                                    name: match?.name ?? "",
                                    city: match?.city ?? "",
                                    category: match?.category ?? "",
                                    masterId: match?.id,
                                    masterType: match ? "hotels" : undefined,
                                    room: firstRoom?.name ?? "",
                                    roomId: firstRoom?.id,
                                    rate: firstRoom?.rate ?? match?.price ?? 0,
                                  }
                                : l,
                            ),
                          });
                        }}
                      />
                      <input
                        className={inputCls}
                        value={line.city}
                        onChange={(e) =>
                          patch({
                            hotelCosts: draft.hotelCosts.map((l) =>
                              l.id === line.id ? { ...l, city: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="City"
                      />
                      <input
                        className={inputCls}
                        value={line.category}
                        onChange={(e) =>
                          patch({
                            hotelCosts: draft.hotelCosts.map((l) =>
                              l.id === line.id ? { ...l, category: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="Category (4-Star Heritage)"
                      />
                      {linkedRooms.length > 0 ? (
                        <LinkedSelect
                          ariaLabel={`Hotel ${index + 1} room type`}
                          placeholder="Select room type"
                          options={linkedRooms.map((room) => ({
                            id: room.id,
                            name: room.name,
                            meta: [
                              room.rate > 0 ? `${inr(room.rate)}/night` : "",
                              room.maxPax ? `max ${room.maxPax} pax` : "",
                            ]
                              .filter(Boolean)
                              .join(" · "),
                          }))}
                          value={line.roomId}
                          legacyLabel={line.room}
                          onSelect={(roomId) => {
                            const room = linkedRooms.find((item) => item.id === roomId);
                            patch({
                              hotelCosts: draft.hotelCosts.map((l) =>
                                l.id === line.id
                                  ? {
                                      ...l,
                                      room: room?.name ?? "",
                                      roomId: room?.id,
                                      ...(room && room.rate > 0 ? { rate: room.rate } : {}),
                                    }
                                  : l,
                              ),
                            });
                          }}
                        />
                      ) : (
                        <input
                          className={inputCls}
                          value={line.room}
                          onChange={(e) =>
                            patch({
                              hotelCosts: draft.hotelCosts.map((l) =>
                                l.id === line.id
                                  ? { ...l, room: e.target.value, roomId: undefined }
                                  : l,
                              ),
                            })
                          }
                          placeholder="Room type (add rooms in Master Listings)"
                        />
                      )}
                      <select
                        className={inputCls}
                        value={line.mealPlan}
                        onChange={(e) =>
                          patch({
                            hotelCosts: draft.hotelCosts.map((l) =>
                              l.id === line.id ? { ...l, mealPlan: e.target.value } : l,
                            ),
                          })
                        }
                      >
                        {MEAL_PLANS.map((plan) => (
                          <option key={plan} value={plan}>
                            {plan}
                          </option>
                        ))}
                      </select>
                      <input
                        className={inputCls}
                        value={line.vendor}
                        onChange={(e) =>
                          patch({
                            hotelCosts: draft.hotelCosts.map((l) =>
                              l.id === line.id ? { ...l, vendor: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="Vendor / supplier"
                      />
                      <Field label="Nights">
                        <NumInput
                          value={line.nights}
                          onChange={(v) =>
                            patch({
                              hotelCosts: draft.hotelCosts.map((l) =>
                                l.id === line.id ? { ...l, nights: Math.max(0, v) } : l,
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="Rate / traveller / night (₹)">
                        <NumInput
                          value={line.rate}
                          onChange={(v) =>
                            patch({
                              hotelCosts: draft.hotelCosts.map((l) =>
                                l.id === line.id ? { ...l, rate: Math.max(0, v) } : l,
                              ),
                            })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </FCard>

          <FCard
            title="Transport Costing (internal)"
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  patch({
                    transportCosts: [
                      ...draft.transportCosts,
                      {
                        id: nextRowId(draft.transportCosts),
                        service: "Transfer",
                        vehicle: "",
                        route: "",
                        days: 1,
                        rate: 0,
                        vendor: "",
                      },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" /> Add Transport
              </Button>
            }
          >
            {draft.transportCosts.length === 0 ? (
              <p className="py-3 text-center text-sm text-muted-foreground">
                No transport cost lines yet.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.transportCosts.map((line, index) => (
                  <div key={line.id} className="rounded-xl border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Transport {index + 1} · {inr(transportLineTotal(line))}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          patch({
                            transportCosts: draft.transportCosts.filter((l) => l.id !== line.id),
                          })
                        }
                        aria-label="Remove transport line"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        className={inputCls}
                        value={line.service}
                        onChange={(e) =>
                          patch({
                            transportCosts: draft.transportCosts.map((l) =>
                              l.id === line.id ? { ...l, service: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="Service (Airport pickup)"
                      />
                      <LinkedSelect
                        ariaLabel={`Transport ${index + 1} vehicle from Master Listings`}
                        placeholder="Select a vehicle from Master Listings"
                        options={transportMaster.map((item) => ({
                          id: item.id,
                          name: item.name,
                          meta: optionMeta(item, "day"),
                        }))}
                        value={line.masterId}
                        legacyLabel={line.vehicle}
                        onSelect={(id) => {
                          const match = transportMaster.find((item) => item.id === id);
                          patch({
                            transportCosts: draft.transportCosts.map((l) =>
                              l.id === line.id
                                ? {
                                    ...l,
                                    vehicle: match?.name ?? "",
                                    masterId: match?.id,
                                    masterType: match ? "transports" : undefined,
                                    ...(match && match.price > 0 ? { rate: match.price } : {}),
                                    ...(match?.city && !l.route ? { route: match.city } : {}),
                                  }
                                : l,
                            ),
                          });
                        }}
                      />
                      <input
                        className={inputCls}
                        value={line.route}
                        onChange={(e) =>
                          patch({
                            transportCosts: draft.transportCosts.map((l) =>
                              l.id === line.id ? { ...l, route: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="Route (Jaipur → Jodhpur)"
                      />
                      <input
                        className={inputCls}
                        value={line.vendor}
                        onChange={(e) =>
                          patch({
                            transportCosts: draft.transportCosts.map((l) =>
                              l.id === line.id ? { ...l, vendor: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="Vendor / supplier"
                      />
                      <Field label="Days">
                        <NumInput
                          value={line.days}
                          onChange={(v) =>
                            patch({
                              transportCosts: draft.transportCosts.map((l) =>
                                l.id === line.id ? { ...l, days: Math.max(0, v) } : l,
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="Rate / traveller / day (₹)">
                        <NumInput
                          value={line.rate}
                          onChange={(v) =>
                            patch({
                              transportCosts: draft.transportCosts.map((l) =>
                                l.id === line.id ? { ...l, rate: Math.max(0, v) } : l,
                              ),
                            })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </FCard>

          <FCard
            title="Sightseeing & Services (internal)"
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  patch({
                    sightseeingCosts: [
                      ...draft.sightseeingCosts,
                      {
                        id: nextRowId(draft.sightseeingCosts),
                        site: "",
                        guide: 0,
                        entryFee: 0,
                        vendor: "",
                      },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" /> Add Sightseeing
              </Button>
            }
          >
            {draft.sightseeingCosts.length === 0 ? (
              <p className="py-3 text-center text-sm text-muted-foreground">
                No sightseeing cost lines yet.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.sightseeingCosts.map((line, index) => (
                  <div key={line.id} className="rounded-xl border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Sightseeing {index + 1} · {inr(sightseeingLineTotal(line))}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          patch({
                            sightseeingCosts: draft.sightseeingCosts.filter((l) => l.id !== line.id),
                          })
                        }
                        aria-label="Remove sightseeing line"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <LinkedSelect
                        ariaLabel={`Sightseeing ${index + 1} from Master Listings`}
                        placeholder="Select sightseeing from Master Listings"
                        options={activityMaster.map((item) => ({
                          id: item.id,
                          name: item.name,
                          meta: optionMeta(item, "person"),
                        }))}
                        value={line.masterId}
                        legacyLabel={line.site}
                        onSelect={(id) => {
                          const match = activityMaster.find((item) => item.id === id);
                          patch({
                            sightseeingCosts: draft.sightseeingCosts.map((l) =>
                              l.id === line.id
                                ? {
                                    ...l,
                                    site: match?.name ?? "",
                                    masterId: match?.id,
                                    masterType: match ? "activities" : undefined,
                                    ...(match && match.price > 0 ? { entryFee: match.price } : {}),
                                  }
                                : l,
                            ),
                          });
                        }}
                      />
                      <input
                        className={inputCls}
                        value={line.vendor}
                        onChange={(e) =>
                          patch({
                            sightseeingCosts: draft.sightseeingCosts.map((l) =>
                              l.id === line.id ? { ...l, vendor: e.target.value } : l,
                            ),
                          })
                        }
                        placeholder="Guide / vendor"
                      />
                      <Field label="Guide charges (₹)">
                        <NumInput
                          value={line.guide}
                          onChange={(v) =>
                            patch({
                              sightseeingCosts: draft.sightseeingCosts.map((l) =>
                                l.id === line.id ? { ...l, guide: Math.max(0, v) } : l,
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="Entry fee (₹)">
                        <NumInput
                          value={line.entryFee}
                          onChange={(v) =>
                            patch({
                              sightseeingCosts: draft.sightseeingCosts.map((l) =>
                                l.id === line.id ? { ...l, entryFee: Math.max(0, v) } : l,
                              ),
                            })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </FCard>

          <FCard
            title="Flights, Services & Misc (internal)"
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  patch({
                    serviceCosts: [
                      ...draft.serviceCosts,
                      { id: nextRowId(draft.serviceCosts), name: "", vendor: "", amount: 0 },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" /> Add Service
              </Button>
            }
          >
            <div className="grid gap-3">
              {draft.serviceCosts.map((line, index) => (
                <div key={line.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]">
                  <LinkedSelect
                    ariaLabel={`Service ${index + 1} from Master Listings`}
                    placeholder="Select a service from Master Listings"
                    options={serviceMaster.map((item) => ({
                      id: item.id,
                      name: item.name,
                      meta: optionMeta(item, "person"),
                    }))}
                    value={line.masterId}
                    legacyLabel={line.name}
                    onSelect={(id) => {
                      const match = serviceMaster.find((item) => item.id === id);
                      patch({
                        serviceCosts: draft.serviceCosts.map((l) =>
                          l.id === line.id
                            ? {
                                ...l,
                                name: match?.name ?? "",
                                masterId: match?.id,
                                masterType: match?.type,
                                ...(match && match.price > 0 ? { amount: match.price } : {}),
                              }
                            : l,
                        ),
                      });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={line.vendor}
                    onChange={(e) =>
                      patch({
                        serviceCosts: draft.serviceCosts.map((l) =>
                          l.id === line.id ? { ...l, vendor: e.target.value } : l,
                        ),
                      })
                    }
                    placeholder="Vendor"
                  />
                  <NumInput
                    value={line.amount}
                    onChange={(v) =>
                      patch({
                        serviceCosts: draft.serviceCosts.map((l) =>
                          l.id === line.id ? { ...l, amount: Math.max(0, v) } : l,
                        ),
                      })
                    }
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      patch({ serviceCosts: draft.serviceCosts.filter((l) => l.id !== line.id) })
                    }
                    aria-label="Remove service line"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  <p className="text-[11px] text-muted-foreground sm:col-span-4">
                    Service total: {inr(serviceLineTotal(line))}
                  </p>
                </div>
              ))}
              <FieldRow>
                <Field label="Flights cost / traveller (₹)">
                  <NumInput
                    value={draft.flightCost}
                    onChange={(v) => patch({ flightCost: Math.max(0, v) })}
                  />
                  {flightMaster.length > 0 && (
                    <div className="mt-1.5">
                      <LinkedSelect
                        ariaLabel="Flight from Master Listings"
                        placeholder="Pick flight from Master Listings"
                        options={flightMaster.map((f) => ({
                          id: f.id,
                          name: f.name,
                          meta: [f.city, f.price > 0 ? `${inr(f.price)}/person` : ""]
                            .filter(Boolean)
                            .join(" · "),
                        }))}
                        value={draft.flightMasterId}
                        legacyLabel={draft.flightLabel}
                        onSelect={(id) => {
                          const f = flightMaster.find((item) => item.id === id);
                          patch({
                            flightMasterId: f?.id ?? "",
                            flightLabel: f ? f.name : "",
                            ...(f ? { flightCost: Math.max(0, f.price) } : {}),
                          });
                        }}
                      />
                    </div>
                  )}
                </Field>
                <Field label="Misc cost / traveller (₹)">
                  <NumInput
                    value={draft.miscCost}
                    onChange={(v) => patch({ miscCost: Math.max(0, v) })}
                  />
                </Field>
              </FieldRow>
              <div className="space-y-2 rounded-[12px] border border-border/70 bg-muted/25 p-3">
                <SummaryRow label="Hotels" value={inr(costing.breakdown.hotels)} />
                <SummaryRow label="Transport" value={inr(costing.breakdown.transport)} />
                <SummaryRow label="Sightseeing" value={inr(costing.breakdown.sightseeing)} />
                <SummaryRow label="Flights" value={inr(costing.breakdown.flights)} />
                <SummaryRow label="Services" value={inr(costing.breakdown.services)} />
                <SummaryRow label="Misc" value={inr(costing.breakdown.misc)} />
                <SummaryRow label="Total cost per traveller" value={inr(totalCost)} strong />
              </div>
            </div>
          </FCard>
        </>
      )}

      {section === "pricing" && (
        <>
          <FCard title="5. Pricing (customer-facing)">
            <div className="grid gap-3">
              <FieldRow3>
                <Field label="Selling Price / Traveller (₹) *">
                  <NumInput
                    value={draft.price}
                    onChange={(v) => patch({ price: Math.max(0, v) })}
                  />
                </Field>
                <Field label="Seasonal Surcharge %">
                  <NumInput
                    value={draft.seasonalSurchargePct}
                    onChange={(v) => patch({ seasonalSurchargePct: Math.max(0, v) })}
                  />
                </Field>
                <Field label="Profit / Traveller">
                  <div
                    className={
                      "flex h-10 items-center rounded-[10px] border bg-muted/40 px-3 text-sm font-semibold " +
                      (profit < 0 ? "text-destructive" : "text-success")
                    }
                  >
                    {price > 0 ? inr(profit) : "—"}
                  </div>
                </Field>
              </FieldRow3>
              <FieldRow3>
                <Field label="Margin % (auto)">
                  <div
                    className={
                      "flex h-10 items-center rounded-[10px] border bg-muted/40 px-3 text-sm font-semibold " +
                      (margin < 0 ? "text-destructive" : "text-success")
                    }
                  >
                    {price > 0 ? `${margin}%` : "—"}
                  </div>
                </Field>
                <Field label="Markup % (auto)">
                  <div className="flex h-10 items-center rounded-[10px] border bg-muted/40 px-3 text-sm font-semibold">
                    {totalCost > 0 ? `${markup}%` : "—"}
                  </div>
                </Field>
                <Field label="Total Cost / Traveller">
                  <div className="flex h-10 items-center rounded-[10px] border bg-muted/40 px-3 text-sm font-semibold">
                    {inr(totalCost)}
                  </div>
                </Field>
              </FieldRow3>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Optional Add-ons</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    patch({
                      addOns: [
                        ...draft.addOns,
                        { id: nextRowId(draft.addOns), name: "", price: 0, unit: "person", note: "" },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4" /> Add Add-on
                </Button>
              </div>
              {draft.addOns.length === 0 ? (
                <p className="text-xs text-muted-foreground">No add-ons yet.</p>
              ) : (
                <div className="space-y-2">
                  {draft.addOns.map((addOn) => (
                    <div key={addOn.id} className="grid gap-2 sm:grid-cols-[1fr_120px_90px_1fr_auto]">
                      <input
                        className={inputCls}
                        value={addOn.name}
                        onChange={(e) =>
                          patch({
                            addOns: draft.addOns.map((a) =>
                              a.id === addOn.id ? { ...a, name: e.target.value } : a,
                            ),
                          })
                        }
                        placeholder="Add-on name"
                      />
                      <NumInput
                        value={addOn.price}
                        onChange={(v) =>
                          patch({
                            addOns: draft.addOns.map((a) =>
                              a.id === addOn.id ? { ...a, price: Math.max(0, v) } : a,
                            ),
                          })
                        }
                      />
                      <input
                        className={inputCls}
                        value={addOn.unit}
                        onChange={(e) =>
                          patch({
                            addOns: draft.addOns.map((a) =>
                              a.id === addOn.id ? { ...a, unit: e.target.value } : a,
                            ),
                          })
                        }
                        placeholder="unit"
                      />
                      <input
                        className={inputCls}
                        value={addOn.note}
                        onChange={(e) =>
                          patch({
                            addOns: draft.addOns.map((a) =>
                              a.id === addOn.id ? { ...a, note: e.target.value } : a,
                            ),
                          })
                        }
                        placeholder="Note"
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => patch({ addOns: draft.addOns.filter((a) => a.id !== addOn.id) })}
                        aria-label="Remove add-on"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </FCard>

          <FCard title="6. Tax Configuration">
            <div className="grid gap-3">
              <FieldRow3>
                <Field label="GST Rate %">
                  <NumInput
                    value={draft.gstRate}
                    onChange={(v) => patch({ gstRate: Math.max(0, v) })}
                  />
                </Field>
                <div className="flex items-end pb-2">
                  <Check
                    checked={draft.gstInclusive}
                    onChange={(value) => patch({ gstInclusive: value })}
                    label="GST inclusive in price"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <Check
                    checked={draft.tcsApplicable}
                    onChange={(value) => patch({ tcsApplicable: value })}
                    label="TCS applicable"
                  />
                </div>
              </FieldRow3>
            </div>
          </FCard>
        </>
      )}

      {section === "inclusions" && (
        <FCard title="7 & 8. Inclusions, Exclusions & Highlights">
          <div className="grid gap-4">
            <ListEditor
              label="Inclusions"
              hint="What the customer gets in this package."
              items={draft.inclusions}
              suggestions={INCLUSION_SUGGESTIONS}
              onChange={(items) => patch({ inclusions: items })}
              placeholder="e.g. 7 nights hotel stay"
            />
            <ListEditor
              label="Exclusions"
              hint="What is not covered so there are no surprises later."
              items={draft.exclusions}
              suggestions={EXCLUSION_SUGGESTIONS}
              onChange={(items) => patch({ exclusions: items })}
              placeholder="e.g. Airfare, lunch, personal expenses"
            />
            <ListEditor
              label="Highlights (marketing bullets)"
              hint="5–6 short selling points shown at the top of the proposal."
              items={draft.highlights}
              onChange={(items) => patch({ highlights: items })}
              placeholder="e.g. Sunset boat ride on Lake Pichola"
            />
          </div>
        </FCard>
      )}

      {section === "itinerary" && (
        <FCard
          title={`9. Day-wise Itinerary${draft.itinerary.length ? ` (${draft.itinerary.length} days)` : ""}`}
          actions={
            <Button size="sm" variant="outline" onClick={addDay}>
              <Plus className="h-4 w-4" /> Add Day
            </Button>
          }
        >
          {draft.itinerary.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No days yet. Click &quot;Add Day&quot; to build the itinerary.
            </p>
          ) : (
            <div className="space-y-3">
              {draft.itinerary.map((day) => (
                <div key={day.id} className="rounded-xl border border-border/70 p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {day.day}
                    </span>
                    <input
                      className="flex-1 rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm font-medium outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                      value={day.title}
                      onChange={(e) => updateDay(day.id, { title: e.target.value })}
                      placeholder={`Day ${day.day} title`}
                      aria-label={`Day ${day.day} title`}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeDay(day.id)}
                      title="Remove day"
                      aria-label={`Remove day ${day.day}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="grid gap-2">
                    <textarea
                      className="w-full rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                      rows={2}
                      value={day.description}
                      onChange={(e) => updateDay(day.id, { description: e.target.value })}
                      placeholder="Describe the day's plan…"
                    />
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <input
                        className="rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                        value={day.city}
                        onChange={(e) => updateDay(day.id, { city: e.target.value })}
                        placeholder="City"
                      />
                      <LinkedSelect
                        ariaLabel={`Day ${day.day} hotel`}
                        placeholder="Hotel / stay"
                        options={hotelMaster.map((item) => ({
                          id: item.id,
                          name: item.name,
                          meta: item.city,
                        }))}
                        value={day.hotelMasterId}
                        legacyLabel={day.hotel}
                        onSelect={(id) => {
                          const match = hotelMaster.find((item) => item.id === id);
                          updateDay(day.id, {
                            hotel: match?.name ?? "",
                            hotelMasterId: match?.id,
                          });
                        }}
                      />
                      <LinkedSelect
                        ariaLabel={`Day ${day.day} transport`}
                        placeholder="Transport"
                        options={transportMaster.map((item) => ({
                          id: item.id,
                          name: item.name,
                          meta: item.city,
                        }))}
                        value={day.transportMasterId}
                        legacyLabel={day.transport}
                        onSelect={(id) => {
                          const match = transportMaster.find((item) => item.id === id);
                          updateDay(day.id, {
                            transport: match?.name ?? "",
                            transportMasterId: match?.id,
                          });
                        }}
                      />
                      <LinkedSelect
                        ariaLabel={`Day ${day.day} sightseeing`}
                        placeholder="Sightseeing"
                        options={activityMaster.map((item) => ({
                          id: item.id,
                          name: item.name,
                          meta: item.city,
                        }))}
                        value={day.sightseeingMasterId}
                        legacyLabel={day.sightseeing}
                        onSelect={(id) => {
                          const match = activityMaster.find((item) => item.id === id);
                          updateDay(day.id, {
                            sightseeing: match?.name ?? "",
                            sightseeingMasterId: match?.id,
                          });
                        }}
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
                      <Field label="Day offset (from start)">
                        <NumInput
                          value={day.dateOffset}
                          onChange={(v) => updateDay(day.id, { dateOffset: Math.max(0, v) })}
                        />
                      </Field>
                      <Field label="Activities (comma separated)">
                        <input
                          className={inputCls}
                          value={day.activities.join(", ")}
                          onChange={(e) =>
                            updateDay(day.id, {
                              activities: e.target.value
                                .split(",")
                                .map((item) => item.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="Guided walk, boat ride"
                        />
                      </Field>
                    </div>
                    <div>
                      <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
                        Meals included
                      </span>
                      <ChipPicker
                        options={MEALS}
                        selected={day.meals}
                        onToggle={(value) =>
                          updateDay(day.id, {
                            meals: day.meals.includes(value)
                              ? day.meals.filter((meal) => meal !== value)
                              : [...day.meals, value],
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </FCard>
      )}

      {section === "terms" && (
        <>
          <FCard title="10. Media">
            <div className="grid gap-3">
              <Field label="Hero Image URL">
                <input
                  className={inputCls}
                  value={draft.heroImage}
                  onChange={(e) => patch({ heroImage: e.target.value })}
                  placeholder="https://…"
                />
              </Field>
              <ListEditor
                label="Destination Photos (URLs)"
                items={draft.galleryImages}
                onChange={(items) => patch({ galleryImages: items })}
                placeholder="https://…"
              />
              <ListEditor
                label="Hotel Photos (URLs)"
                items={draft.hotelPhotos}
                onChange={(items) => patch({ hotelPhotos: items })}
                placeholder="https://…"
              />
            </div>
          </FCard>

          <FCard title="11. Terms & Policies">
            <div className="grid gap-3">
              <Field label="Terms & Conditions (shown to the customer)">
                <textarea
                  className={inputCls + " h-auto min-h-[90px] py-2"}
                  value={draft.terms}
                  onChange={(e) => patch({ terms: e.target.value })}
                  placeholder="Validity, confirmation, hotel substitutions, itinerary changes…"
                />
              </Field>
              <p className="text-xs font-medium text-muted-foreground">Cancellation Policy</p>
              <FieldRow3>
                <Field label="30+ days before travel">
                  <input
                    className={inputCls}
                    value={draft.cancellationPolicy.moreThan30}
                    onChange={(e) =>
                      patch({
                        cancellationPolicy: {
                          ...draft.cancellationPolicy,
                          moreThan30: e.target.value,
                        },
                      })
                    }
                    placeholder="Free cancellation"
                  />
                </Field>
                <Field label="15–29 days before travel">
                  <input
                    className={inputCls}
                    value={draft.cancellationPolicy.between15And29}
                    onChange={(e) =>
                      patch({
                        cancellationPolicy: {
                          ...draft.cancellationPolicy,
                          between15And29: e.target.value,
                        },
                      })
                    }
                    placeholder="50% refund"
                  />
                </Field>
                <Field label="Less than 14 days">
                  <input
                    className={inputCls}
                    value={draft.cancellationPolicy.lessThan14}
                    onChange={(e) =>
                      patch({
                        cancellationPolicy: {
                          ...draft.cancellationPolicy,
                          lessThan14: e.target.value,
                        },
                      })
                    }
                    placeholder="No refund"
                  />
                </Field>
              </FieldRow3>
              <FieldRow>
                <Field label="Advance %">
                  <NumInput
                    value={draft.advancePct}
                    onChange={(v) => patch({ advancePct: Math.max(0, Math.min(100, v)) })}
                  />
                </Field>
                <Field label="Balance due (days before travel)">
                  <NumInput
                    value={draft.balanceDueDays}
                    onChange={(v) => patch({ balanceDueDays: Math.max(0, v) })}
                  />
                </Field>
              </FieldRow>
            </div>
          </FCard>
        </>
      )}

      {section === "internal" && (
        <>
          <FCard title="12. Internal Notes (team only)">
            <div className="grid gap-3">
              <Field label="Supplier Notes">
                <textarea
                  className={inputCls + " h-auto min-h-[70px] py-2"}
                  value={draft.supplierNotes}
                  onChange={(e) => patch({ supplierNotes: e.target.value })}
                  placeholder="Hotel confirmation deadlines, vendor contacts…"
                />
              </Field>
              <Field label="Permit Reminders">
                <textarea
                  className={inputCls + " h-auto min-h-[70px] py-2"}
                  value={draft.permitReminders}
                  onChange={(e) => patch({ permitReminders: e.target.value })}
                  placeholder="Rohtang permit, inner-line permit…"
                />
              </Field>
              <Field label="Seasonal Caveats">
                <textarea
                  className={inputCls + " h-auto min-h-[70px] py-2"}
                  value={draft.seasonalCaveats}
                  onChange={(e) => patch({ seasonalCaveats: e.target.value })}
                  placeholder="Road closures, monsoon warnings…"
                />
              </Field>
              <p className="text-[11.5px] text-muted-foreground">
                Internal notes, supplier costing and markup stay on the internal PDF and are never
                sent to the client.
              </p>
            </div>
          </FCard>

          <FCard title="13. Audit & Version History">
            <div className="grid gap-3">
              <FieldRow>
                <Field label="Created By">
                  <input className={inputCls} value={draft.createdBy} readOnly />
                </Field>
                <Field label="Last Updated By">
                  <input className={inputCls} value={draft.updatedBy} readOnly />
                </Field>
              </FieldRow>
              <FieldRow>
                <Field label="Created On">
                  <input className={inputCls} value={draft.createdAt} readOnly />
                </Field>
                <Field label="Last Updated">
                  <input className={inputCls} value={draft.updatedAt} readOnly />
                </Field>
              </FieldRow>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Version History</p>
                <div className="space-y-1.5">
                  {(draft.versions ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">No versions recorded yet.</p>
                  )}
                  {[...(draft.versions ?? [])].reverse().map((v) => (
                    <div
                      key={`${v.version}-${v.at}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-foreground">v{v.version}</span>
                      <span className="text-muted-foreground">{v.note || "Package updated"}</span>
                      <span className="text-muted-foreground">
                        {v.by || "—"} · {v.at ? v.at.slice(0, 10) : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FCard>
        </>
      )}
    </div>
  );
}
