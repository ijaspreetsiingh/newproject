import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef, type ReactNode } from "react";
import {
  BedDouble,
  Bus,
  CalendarDays,
  Check,
  Columns3,
  Copy,
  Download,
  Eye,
  Filter,
  LayoutGrid,
  LayoutList,
  LayoutTemplate,
  Mail,
  Map,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Route as RouteIcon,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Star,
  Trash2,
  X,
  CheckCircle2,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PdfImageField } from "@/components/crm/pdf-image-field";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Avatar,
  Breadcrumbs,
  Card,
  ConfirmDialog,
  DataTablePro,
  DescriptionList,
  FormDrawer,
  LineItemsEditor,
  NativeSelect,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SegmentedControl,
  SkeletonTable,
  StatusPill,
  TabBar,
  meta,
  toastWithUndo,
  type ProCol,
} from "@/components/crm/kit";
import { SendChoice } from "@/components/crm/send-choice";
import { DESTS, LEADS, STAFF, inr } from "@/lib/crm-data";
import { ITINERARY_CATALOG } from "@/lib/itinerary-catalog";
import {
  mapTemplateDaysToWizard,
  type ItineraryTemplateDay,
} from "@/lib/itinerary-template";
import { calculateItineraryMargin } from "@/lib/itinerary-financials";
import { useStaffOptions } from "@/lib/staff";
import {
  useAllModuleRecords,
  useCreateRecord,
  useDeleteRecord,
  useModuleRecords,
  useUpdateRecord,
  useItineraryCatalog,
  useItineraryTemplateDetail,
  usePersistentValue,
  type ItineraryTemplateSummaryDto,
} from "@/lib/api/hooks";
import { TOUR_PACKAGES, type TourPackage, type ItineraryDay as PkgDay } from "@/features/packages/data";
import {
  buildQuoteItemsFromItinerary,
  formatInrPrice,
  useMasterListingsCatalog,
} from "@/lib/master-listings";
import { extraNumber, extraString, numericId, formatDateTime } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import type { RecordDto } from "@/lib/api/types";
import { errorMessage } from "@/lib/api/auth";
import {
  DUMMY_DESIGN_DATA,
  ITINERARY_DESIGNS,
  ItineraryDesignDocument,
  designPageCount,
  getDesignMeta,
  normalizeDesignId,
  toDesignData,
  type ItineraryDesignId,
} from "@/components/itinerary/design-preview";
import {
  READY_ITINERARIES,
  getReadyItinerary,
  readyItineraryToDayPlans,
  readyItineraryToDesignData,
  type ReadyItinerary,
} from "@/components/itinerary/ready-itineraries";
export const Route = createFileRoute("/itineraries")({
  validateSearch: (search: Record<string, unknown>): { open?: string } => {
    const open = typeof search["open"] === "string" && search["open"] ? search["open"] : undefined;
    return open ? { open } : {};
  },
  head: () => meta("Itineraries", "Build, preview and share premium day-wise travel itineraries."),
  component: Itineraries,
});

/* ---------- Types ---------- */
type DayPlan = {
  id: number;
  title: string;
  desc: string;
  hotel: string;
  meals: string;
  transport: string;
  activities: string;
  supplier: string;
  rooming: string;
  dayCost: number;
  inclusions: string[];
  exclusions: string[];
  /** Linked Master Listings IDs (snapshot names remain above). */
  hotelMasterId?: string | undefined;
  transportMasterId?: string | undefined;
  sightseeingMasterId?: string | undefined;
  /** Public JPG/PNG link shown beside this day in the PDF. */
  image?: string;
};
type ItineraryTemplate = {
  id: string;
  name: string;
  destination: string;
  totalDays: number;
  category: string;
  travellers: number;
  pricePerPerson: number;
};
type ItnStatus = "Draft" | "Sent" | "Quoted" | "Approved" | "Booked";
type Itinerary = {
  id: number;
  recordId?: string;
  templateId?: string;
  ref: string;
  subject: string;
  client: string;
  dest: string;
  duration: string;
  nights: number;
  pax: number;
  startDate: string;
  endDate: string;
  price: number;
  costPrice: number;
  template: string;
  locations: string;
  /** Public JPG/PNG link used as the PDF cover photo. */
  coverImage?: string;  createdBy: string;
  createdAt: string;
  status: ItnStatus;
  rating: number;
  days: DayPlan[];
  inclusions: string[];
  exclusions: string[];
  leadRecordId?: string;
  email?: string;
  phone?: string;
  /** Proposal design chosen in the create flow (cart null = classic). */
  design?: ItineraryDesignId;
};

/* ---------- Static lookups ---------- */
const TEMPLATES = [
  { name: "Premium Honeymoon", days: 6, tag: "Best Seller" },
  { name: "Family Delight", days: 5, tag: "Family" },
  { name: "Adventure Trek", days: 7, tag: "Adventure" },
  { name: "Luxury Retreat", days: 4, tag: "Luxury" },
  { name: "Budget Explorer", days: 5, tag: "Budget" },
  { name: "Group Departure", days: 6, tag: "Group" },
];

const HOTEL_NAMES = [
  "The Himalayan Grand, Manali",
  "Taj Exotica, Goa",
  "Dal View Resort, Srinagar",
  "Backwater Bliss, Alleppey",
  "Rixos Premium, Dubai",
  "The Oberoi, Shimla",
  "Bali Cliff Resort",
  "Anantara Riverside, Bangkok",
  "Radisson Blu, Leh",
  "Barefoot Resort, Havelock",
  "Marina Bay Sands, Singapore",
  "Rambagh Palace, Jaipur",
];

const MEALS_OPTIONS = ["Breakfast only", "Breakfast & Dinner", "All Meals Included", "Room Only"];
const TRANSPORT_OPTIONS = [
  "Private Innova Crysta",
  "Tempo Traveller",
  "Private Sedan",
  "Shared Transfer",
  "Force Urbania",
];

const DAY_TITLES: Record<number, string> = {
  1: "Arrival & Check-in",
  2: "Sightseeing & Activities",
  3: "Excursion Day",
  4: "Leisure & Shopping",
  5: "Adventure & Experiences",
  6: "Cultural Immersion",
  7: "Relaxation Day",
  8: "Departure",
};

const ACTS: Record<string, string[]> = {
  Manali: [
    "Solang Valley paragliding",
    "Rohtang Pass snow trip",
    "Mall Road & Hadimba Temple",
    "River rafting Kullu",
  ],
  Goa: [
    "Baga Beach & water sports",
    "Old Goa churches",
    "Dudhsagar Falls day trip",
    "Anjuna flea market",
  ],
  Kashmir: [
    "Shikara ride Dal Lake",
    "Gulmarg cable car",
    "Pahalgam Lidder valley",
    "Mughal Gardens",
  ],
  Kerala: [
    "Alleppey houseboat cruise",
    "Periyar wildlife safari",
    "Kathakali performance",
    "Kovalam beach",
  ],
  Dubai: [
    "Burj Khalifa 148th floor",
    "Desert Safari & BBQ",
    "Dubai Mall & aquarium",
    "Dhow cruise Creek",
  ],
  Bali: [
    "Ubud rice terraces",
    "Tanah Lot temple sunset",
    "Seminyak beach club",
    "Mount Batur sunrise trek",
  ],
  Thailand: [
    "Grand Palace & Wat Pho",
    "Floating market",
    "Phi Phi Islands boat",
    "Elephant sanctuary",
  ],
  Ladakh: [
    "Pangong Lake day trip",
    "Khardung La pass",
    "Leh Palace & Shanti Stupa",
    "Magnetic Hill",
  ],
  Shimla: [
    "The Ridge & Mall Road",
    "Jakhu Temple & Kufri",
    "Toy train Kalka-Shimla",
    "Wildflower Hall",
  ],
  Andaman: [
    "Cellular Jail light show",
    "Radhanagar Beach",
    "Scuba diving Elephant Beach",
    "Glass-bottom boat",
  ],
  Singapore: [
    "Gardens by the Bay",
    "Universal Studios",
    "Marina Bay Sands skypark",
    "Singapore Zoo",
  ],
  Rajasthan: [
    "Amber Fort jeep ride",
    "City Palace & Hawa Mahal",
    "Sam Sand Dunes camel safari",
    "Mehrangarh Fort",
  ],
};

const ROUTES: Record<string, string> = {
  Manali: "Delhi → Manali → Solang → Kullu → Delhi",
  Goa: "Fly In → North Goa → South Goa → Old Goa → Fly Out",
  Kashmir: "Fly Srinagar → Dal Lake → Gulmarg → Pahalgam → Fly Out",
  Kerala: "Fly Kochi → Munnar → Alleppey → Kovalam → Fly Out",
  Dubai: "Fly Dubai → Downtown → Desert → Marina → Fly Out",
  Bali: "Fly Bali → Seminyak → Ubud → Nusa Dua → Fly Out",
  Thailand: "Fly Bangkok → Pattaya → Phuket → Phi Phi → Fly Out",
  Ladakh: "Fly Leh → Nubra Valley → Pangong → Leh → Fly Out",
  Shimla: "Delhi → Chandigarh → Shimla → Kufri → Delhi",
  Andaman: "Fly Port Blair → Havelock → Neil Island → Fly Out",
  Singapore: "Fly Singapore → City tour → Sentosa → Gardens → Fly Out",
  Rajasthan: "Delhi → Jaipur → Jodhpur → Udaipur → Delhi",
};

const SUBJECTS = [
  "Manali Honeymoon Special",
  "Goa Beach Getaway",
  "Kashmir Winter Escape",
  "Kerala Backwater Tour",
  "Dubai City Break",
  "Bali Island Hopper",
  "Thailand Phuket & Bangkok",
  "Leh Ladakh Road Trip",
  "Shimla Family Break",
  "Andaman Islands Escape",
  "Singapore Family Fun",
  "Rajasthan Heritage Trail",
];

const STATUS_CYCLE: ItnStatus[] = [
  "Sent",
  "Approved",
  "Draft",
  "Booked",
  "Sent",
  "Approved",
  "Sent",
  "Draft",
  "Booked",
  "Approved",
  "Sent",
  "Draft",
];

function pick<T>(a: T[], i: number): T {
  return a[i % a.length] as T;
}

function mkDays(dest: string, nights: number): DayPlan[] {
  const acts = ACTS[dest] ?? ["Sightseeing", "Local market", "Free day", "Cultural tour"];
  return Array.from({ length: nights + 1 }, (_, n) => ({
    id: n + 1,
    title: DAY_TITLES[n + 1] ?? `Day ${n + 1}`,
    desc:
      n === 0
        ? "Arrive & meet representative. Transfer to hotel. Check-in and leisure."
        : n === nights
          ? "Breakfast, check-out and transfer to airport/station. Tour ends with great memories."
          : `Full day: ${pick(acts, n)}. Return to hotel for dinner.`,
    hotel: n < nights ? pick(HOTEL_NAMES, (nights + n) % HOTEL_NAMES.length) : "Check-out day",
    meals: pick(MEALS_OPTIONS, n),
    transport: pick(TRANSPORT_OPTIONS, n),
    activities: pick(acts, n),
    supplier: "",
    rooming: "",
    dayCost: 0,
    inclusions: [],
    exclusions: [],
  }));
}

/* ---------- 24-item seed ---------- */
const SEED: Itinerary[] = !LEADS.length ? [] : Array.from({ length: 24 }, (_, i) => {
  const dest = DESTS[i % DESTS.length]!;
  const lead = LEADS[i % LEADS.length]!;
  const nights = 3 + (i % 6);
  const price = 85000 + (i % 10) * 22000;
  return {
    id: i + 1,
    ref: `ITN-${String(1001 + i).slice(-4)}`,
    subject: `${SUBJECTS[i % SUBJECTS.length]!} — ${nights + 1} Days`,
    client: lead.name,
    dest,
    duration: `${nights + 1}D / ${nights}N`,
    nights,
    pax: lead.pax + 1,
    startDate: `${String(2 + (i % 24)).padStart(2, "0")} Dec 2026`,
    endDate: `${String(2 + (i % 24) + nights).padStart(2, "0")} Dec 2026`,
    price,
    costPrice: Math.round(price * 0.65),
    template: pick(TEMPLATES, i).name,
    locations: ROUTES[dest] ?? `${dest} circuit`,
    coverImage: DEST_COVER_IMAGES[dest] ?? DEST_COVER_IMAGES["default"] ?? "",
    createdBy: pick(STAFF, i),
    createdAt: `${String(2 + (i % 26)).padStart(2, "0")} Nov 2026`,
    status: STATUS_CYCLE[i % STATUS_CYCLE.length]!,
    rating: 3 + (i % 3),
    days: mkDays(dest, nights),
    inclusions: ["Accommodation as per itinerary", "Daily breakfast", "All transfers", "Tour escort"],
    exclusions: ["Airfare", "Personal expenses", "Tips & gratuities", "Travel insurance"],
  };
});

/* ---------- helpers ---------- */
const inp =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Lbl({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) {
  return (
    <label className={cn("block", full && "sm:col-span-2")}>
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function dateInputValue(value?: string): string {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value ? new Date(value) : new Date();
  if (!value) date.setDate(date.getDate() + 1);
  if (Number.isNaN(date.getTime())) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return dateInputValue(tomorrow.toISOString());
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Master-backed picker that stores both the display name and the linked master ID. */
function MasterPick({
  label,
  options,
  value,
  legacyValue,
  placeholder,
  onSelect,
  full = false,
}: {
  label: string;
  options: { id: string; name: string; meta?: string }[];
  value?: string | null;
  legacyValue?: string | null;
  placeholder: string;
  onSelect: (picked: { id: string; name: string } | null) => void;
  full?: boolean;
}) {
  const linked = options.find((o) => o.id === value);
  const showLegacy = !linked && Boolean((legacyValue ?? "").trim());
  return (
    <Lbl label={label} full={full}>
      <select
        className={inp}
        defaultValue=""
        onChange={(e) => {
          const picked = options.find((o) => o.id === e.target.value);
          onSelect(picked ? { id: picked.id, name: picked.name } : null);
        }}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
            {o.meta ? ` · ${o.meta}` : ""}
          </option>
        ))}
        {showLegacy && (
          <option value="__legacy">{legacyValue} (not linked)</option>
        )}
      </select>
      {linked || showLegacy ? (
        <p className="text-[11px] text-muted-foreground">
          {linked ? `Linked: ${linked.name}` : `Free text: ${legacyValue}`}
        </p>
      ) : null}
    </Lbl>
  );
}

/* ---------- Day editor ---------- */
function DayEditor({ days, onChange }: { days: DayPlan[]; onChange: (d: DayPlan[]) => void }) {
  const [open, setOpen] = useState<number | null>(1);
  const { items: masterItems } = useMasterListingsCatalog();
  const masterHotels = useMemo(
    () => masterItems.filter((item) => item.type === "hotels"),
    [masterItems],
  );
  const masterTransports = useMemo(
    () => masterItems.filter((item) => item.type === "transports"),
    [masterItems],
  );
  const masterActivities = useMemo(
    () => masterItems.filter((item) => item.type === "activities"),
    [masterItems],
  );
  const upd = (id: number, p: Partial<DayPlan>) =>
    onChange(days.map((d) => (d.id === id ? { ...d, ...p } : d)));
  const add = () =>
    onChange([
      ...days,
      {
        id: (days.at(-1)?.id ?? 0) + 1,
        title: `Day ${days.length + 1}`,
        desc: "",
        hotel: "",
        hotelMasterId: undefined,
        meals: "Breakfast & Dinner",
        transport: "",
        transportMasterId: undefined,
        activities: "",
        sightseeingMasterId: undefined,
        supplier: "",
        rooming: "",
        dayCost: 0,
        inclusions: [],
        exclusions: [],
      },
    ]);
  const rm = (id: number) => onChange(days.filter((d) => d.id !== id));

  return (
    <div className="space-y-2">
      {days.map((d) => (
        <div key={d.id} className="rounded-xl border">
          <div className="flex items-center gap-3 p-3">
            <button
              type="button"
              aria-expanded={open === d.id}
              onClick={() => setOpen(open === d.id ? null : d.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                D{d.id}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{d.title}</p>
                <p className="truncate text-xs text-muted-foreground">{d.hotel || "Hotel not set"}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={(e) => {
                rm(d.id);
              }}
              disabled={days.length === 1}
              aria-label={`Remove Day ${d.id}`}
              className="grid h-6 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {open === d.id && (
            <div className="border-t p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl label="Day Title">
                  <input
                    className={inp}
                    value={d.title}
                    onChange={(e) => upd(d.id, { title: e.target.value })}
                  />
                </Lbl>
                <MasterPick
                  label="Hotel"
                  options={masterHotels.map((h) => ({
                    id: h.id,
                    name: h.name,
                    meta: [h.city, h.price > 0 ? `${formatInrPrice(h.price)}/night` : ""]
                      .filter(Boolean)
                      .join(" · "),
                  }))}
                  value={d.hotelMasterId ?? null}
                  legacyValue={d.hotel}
                  placeholder="Pick hotel from Master Listings…"
                  onSelect={(picked) =>
                    upd(d.id, {
                      hotel: picked?.name ?? "",
                      hotelMasterId: picked?.id ?? undefined,
                    })
                  }
                />
                <Lbl label="Meals">
                  <select
                    className={inp}
                    value={d.meals}
                    onChange={(e) => upd(d.id, { meals: e.target.value })}
                  >
                    {(MEALS_OPTIONS.includes(d.meals) || !d.meals
                      ? MEALS_OPTIONS
                      : [d.meals, ...MEALS_OPTIONS]
                    ).map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </Lbl>
                <MasterPick
                  label="Transport"
                  options={masterTransports.map((t) => ({
                    id: t.id,
                    name: t.name,
                    meta: [t.city, t.price > 0 ? `${formatInrPrice(t.price)}/day` : ""]
                      .filter(Boolean)
                      .join(" · "),
                  }))}
                  value={d.transportMasterId ?? null}
                  legacyValue={d.transport}
                  placeholder="Pick transport from Master Listings…"
                  onSelect={(picked) =>
                    upd(d.id, {
                      transport: picked?.name ?? "",
                      transportMasterId: picked?.id ?? undefined,
                    })
                  }
                />
                <Lbl label="Supplier">
                  <input
                    className={inp}
                    value={d.supplier}
                    onChange={(e) => upd(d.id, { supplier: e.target.value })}
                    placeholder="Hotel / transport vendor"
                  />
                </Lbl>
                <Lbl label="Rooming">
                  <input
                    className={inp}
                    value={d.rooming}
                    onChange={(e) => upd(d.id, { rooming: e.target.value })}
                    placeholder="Room type / sharing"
                  />
                </Lbl>
                <Lbl label="Day Cost (₹)">
                  <input
                    type="number"
                    className={inp}
                    value={d.dayCost || ""}
                    onChange={(e) => upd(d.id, { dayCost: Number(e.target.value) || 0 })}
                  />
                </Lbl>
                <MasterPick
                  label="Activities"
                  full
                  options={masterActivities.map((a) => ({
                    id: a.id,
                    name: a.name,
                    meta: [a.city, a.price > 0 ? `${formatInrPrice(a.price)}/person` : ""]
                      .filter(Boolean)
                      .join(" · "),
                  }))}
                  value={d.sightseeingMasterId ?? null}
                  legacyValue={d.activities}
                  placeholder="Pick sightseeing / activity from Master Listings…"
                  onSelect={(picked) =>
                    upd(d.id, {
                      activities: picked?.name ?? "",
                      sightseeingMasterId: picked?.id ?? undefined,
                    })
                  }
                />
                <Lbl label="Day photo (optional, printed with this day)" full>
                  <PdfImageField
                    value={d.image ?? ""}
                    onChange={(v) => upd(d.id, { image: v })}
                    placeholder="https://…/day-photo.jpg"
                  />
                </Lbl>
                <Lbl label="Description" full>
                  <textarea
                    rows={2}
                    className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                    value={d.desc}
                    onChange={(e) => upd(d.id, { desc: e.target.value })}
                  />
                </Lbl>
              </div>
              {/* Per-day inclusions / exclusions */}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <LineItemsEditor
                  label="Day Inclusions"
                  items={d.inclusions ?? []}
                  onChange={(items) => upd(d.id, { inclusions: items })}
                  placeholder="e.g. Breakfast included"
                />
                <LineItemsEditor
                  label="Day Exclusions"
                  items={d.exclusions ?? []}
                  onChange={(items) => upd(d.id, { exclusions: items })}
                  placeholder="e.g. Lunch not included"
                />
              </div>
            </div>
          )}
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add}>
        <Plus className="h-4 w-4" />
        Add Day
      </Button>
    </div>
  );
}

/* ---------- Wizard ---------- */
const STEPS = ["Design", "Destination", "Basic Details", "Day-wise Plan", "Review & Price"];

type ItineraryLeadOption = {
  id: string;
  name: string;
  email: string;
  phone: string;
  destination: string;
};
type ItineraryCustomerOption = {
  id: string;
  name: string;
  email: string;
  phone: string;
  destination: string;
};
/** A lead handed over from the Lead 360° screen, carried in `crm.leadDraft`. */
type ItineraryPreset = {
  id: string;
  name: string;
  email: string;
  phone: string;
  destination: string;
  pax: number;
};
/* Destination cover images for template cards */
const DEST_COVER_IMAGES: Record<string, string> = {
  default: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=80",
  Manali: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600&q=80",
  Goa: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&q=80",
  Kashmir: "https://images.unsplash.com/photo-1566837945700-30057527ade0?w=600&q=80",
  Kerala: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&q=80",
  Dubai: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=80",
  Bali: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&q=80",
  Thailand: "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=600&q=80",
  Ladakh: "https://images.unsplash.com/photo-1626263041625-b6e38fcd39e8?w=600&q=80",
  Shimla: "https://images.unsplash.com/photo-1626514905820-8d0fb6f92fec?w=600&q=80",
  Andaman: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80",
  Singapore: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=600&q=80",
  Rajasthan: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=600&q=80",
};

function ItineraryWizard({
  trigger,
  initial,
  preset,
  onSave,
  leadOptions,
  customerOptions = [],
}: {
  trigger: ReactNode;
  initial?: Itinerary;
  preset?: ItineraryPreset | undefined;
  onSave: (i: Itinerary) => void | Promise<void>;
  leadOptions: ItineraryLeadOption[];
  customerOptions?: ItineraryCustomerOption[];
}) {
  const staffOptions = useStaffOptions();
  const [open, setOpen] = useState(Boolean(initial) || Boolean(preset));
  const [step, setStep] = useState(initial || preset ? 2 : 0);
  const [design, setDesign] = useState<ItineraryDesignId>(initial?.design ?? "classic");
  const [preview, setPreview] = useState<{ design: ItineraryDesignId; live: boolean } | null>(null);
  const [previewReadyId, setPreviewReadyId] = useState(READY_ITINERARIES[0]!.id);
  const [autoBuild, setAutoBuild] = useState(!initial);
  const [nightsWanted, setNightsWanted] = useState(initial?.nights && initial.nights > 0 ? initial.nights : 4);
  const [tpl, setTpl] = useState(initial?.template ?? "");
  const [templateId, setTemplateId] = useState(initial?.templateId ?? "");
  const [templateLoading, setTemplateLoading] = useState(false);
  const [templateError, setTemplateError] = useState("");
  const [planChosen, setPlanChosen] = useState(Boolean(initial));
  const [saving, setSaving] = useState(false);
  const [dest, setDest] = useState(initial?.dest ?? preset?.destination ?? "");
  const [locations, setLocations] = useState(
    initial?.locations && initial.locations !== "—"
      ? initial.locations
      : preset?.destination
        ? (ROUTES[preset.destination] ?? `${preset.destination} circuit`)
        : "",
  );
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [client, setClient] = useState(initial?.client ?? preset?.name ?? leadOptions[0]?.name ?? "");
  const [selectedLeadId, setSelectedLeadId] = useState(
    initial?.leadRecordId ?? preset?.id ?? leadOptions[0]?.id ?? "",
  );
  const [pax, setPax] = useState(initial?.pax ?? (preset && preset.pax > 0 ? preset.pax : 2));
  const [startDate, setStartDate] = useState(() => dateInputValue(initial?.startDate));
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [costPrice, setCostPrice] = useState(initial?.costPrice ?? 0);
  const [days, setDays] = useState<DayPlan[]>(
    initial?.days ?? (preset ? mkDays(preset.destination || "Custom", 4) : []),
  );
  const [inclusions, setInclusions] = useState<string[]>(
    initial?.inclusions ?? ["Accommodation as per itinerary", "Daily breakfast", "All transfers", "Tour escort"],
  );
  const [exclusions, setExclusions] = useState<string[]>(
    initial?.exclusions ?? ["Airfare", "Personal expenses", "Tips & gratuities", "Travel insurance"],
  );

  /* Live catalog from the backend; local seed is the fallback while loading */
  const catalogQuery = useItineraryCatalog({ limit: 200 });
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const detailQuery = useItineraryTemplateDetail(pendingTemplateId);

  /* Agency's own tour packages as an additional source for itinerary plans */
  const [agencyPackages] = usePersistentValue<TourPackage[]>("inventory", "tourPackages", TOUR_PACKAGES);
  const [pkgSearch, setPkgSearch] = useState("");

  const templateList: Array<{
    id: string; name: string; destination: string; totalDays: number;
    travellers: number; pricePerPerson: number; category: string;
  }> = catalogQuery.data?.items.length
    ? catalogQuery.data.items.map((c: ItineraryTemplateSummaryDto) => ({
        id: c.id,
        name: c.name,
        destination: c.destination,
        totalDays: c.totalDays,
        travellers: c.travellers,
        pricePerPerson: c.pricePerPerson,
        category: c.category,
      }))
    : ITINERARY_CATALOG.map((c) => ({
        id: c.id,
        name: c.name,
        destination: c.destination,
        totalDays: c.totalDays,
        travellers: c.travellers,
        pricePerPerson: c.pricePerPerson,
        category: c.categoryPill,
      }));

  const selectedTemplate = templateList.find((template) => template.id === templateId);
  const destinationDiffersFromTemplate =
    selectedTemplate != null &&
    selectedTemplate.destination.trim().toLocaleLowerCase() !== dest.trim().toLocaleLowerCase();

  /* When the detail query resolves for a pending template, apply its days */
  const prevDetailId = useRef<string | null>(null);
  if (
    detailQuery.data?.template &&
    pendingTemplateId &&
    prevDetailId.current !== pendingTemplateId &&
    !detailQuery.isLoading
  ) {
    prevDetailId.current = pendingTemplateId;
    const t = detailQuery.data.template;
    try {
      const days = t.days.map((d) => ({
        dayNumber: d.dayNumber,
        title: d.title,
        description: d.description ?? "",
        activities: d.activities,
        meals: d.meals,
      }));
      setDays(mapTemplateDaysToWizard(days));
      setNightsWanted(Math.max(1, days.length - 1));
      setAutoBuild(false);
      setPlanChosen(true);
      setTemplateLoading(false);
      setStep(2);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load this itinerary plan.";
      setTemplateError(message);
      setTemplateLoading(false);
      toast.error(`Could not load this itinerary plan: ${message}`);
    }
  }
  if (detailQuery.isError && pendingTemplateId && !detailQuery.isLoading) {
    // API failed — fall back to local seed data
    const local = ITINERARY_CATALOG.find((c) => c.id === pendingTemplateId);
    if (local && prevDetailId.current !== pendingTemplateId) {
      prevDetailId.current = pendingTemplateId;
      try {
        const days = local.days.map((d) => ({
          dayNumber: d.dayNumber,
          title: d.title,
          description: d.description,
          activities: d.activities,
          meals: d.meals,
        }));
        setDays(mapTemplateDaysToWizard(days));
        setNightsWanted(Math.max(1, local.days.length - 1));
        setAutoBuild(false);
        setPlanChosen(true);
      } catch {
        setTemplateError("Could not load template days.");
      }
      setTemplateLoading(false);
      setStep(2);
    }
  }

  const chooseTemplate = (templateIdPicked: string) => {
    const summary = templateList.find((t) => t.id === templateIdPicked);
    if (!summary) return;
    setTemplateId(summary.id);
    setTpl(summary.name);
    setDest(summary.destination);
    setLocations(ROUTES[summary.destination] ?? `${summary.destination} circuit`);
    setAutoBuild(false);
    setPax(summary.travellers || 2);
    setPrice(Math.round(summary.pricePerPerson * (summary.travellers || 2)));
    setCostPrice(0);
    setPlanChosen(false);
    setTemplateError("");
    setTemplateLoading(true);
    prevDetailId.current = null;
    setPendingTemplateId(templateIdPicked);
  };

  const choosePackage = (pkg: TourPackage) => {
    setTemplateId(`pkg:${pkg.id}`);
    setTpl(pkg.name);
    setDest(pkg.destination);
    setLocations(ROUTES[pkg.destination] ?? `${pkg.destination} circuit`);
    setAutoBuild(false);
    setPax(pkg.pax || 2);
    setPrice(pkg.price || 0);
    setCostPrice(pkg.cost || 0);
    setPlanChosen(false);
    setTemplateError("");
    // Map TourPackage.itinerary → wizard DayPlan format
    const mapped: DayPlan[] = pkg.itinerary.map((d: PkgDay, idx: number) => ({
      id: idx + 1,
      title: d.title || `Day ${idx + 1}`,
      desc: d.description || "",
      hotel: d.hotel || "",
      meals: Array.isArray(d.meals) ? d.meals.join(", ") : "",
      transport: d.transport || "",
      activities: Array.isArray(d.activities) ? d.activities.join(", ") : "",
      supplier: "",
      rooming: "",
      dayCost: 0,
      inclusions: pkg.inclusions ?? [],
      exclusions: pkg.exclusions ?? [],
    }));
    setDays(mapped.length ? mapped : [{
      id: 1, title: "Day 1", desc: "", hotel: "", meals: "", transport: "",
      activities: "", supplier: "", rooming: "", dayCost: 0, inclusions: [], exclusions: [],
    }]);
    setNightsWanted(Math.max(1, (mapped.length || 1) - 1));
    setInclusions(pkg.inclusions ?? []);
    setExclusions(pkg.exclusions ?? []);
    setPlanChosen(true);
    setStep(2);
    toast.success(`"${pkg.name}" imported — review the day plan and customise for this client.`);
  };

  const startCustomPlan = () => {
    setTemplateId("");
    setTpl("Custom itinerary");
    setDest("");
    setLocations("");
    setPrice(0);
    setCostPrice(0);
    setPax(2);
    setDays([]);
    setNightsWanted(4);
    setAutoBuild(true);
    setTemplateError("");
    setPlanChosen(true);
    setStep(1);
  };

  const selectDesign = (id: ItineraryDesignId) => {
    setDesign(id);
    setPreviewReadyId(READY_ITINERARIES[0]!.id);
    setPreview({ design: id, live: false });
  };

  const setDestination = (next: string) => {
    const prevAuto =
      !locations.trim() ||
      locations === (ROUTES[dest] ?? "") ||
      (dest ? locations === `${dest} circuit` : false);
    setDest(next);
    if (prevAuto) setLocations(next.trim() ? (ROUTES[next.trim()] ?? `${next.trim()} circuit`) : "");
  };

  const previewDesign: ItineraryDesignId = preview ? preview.design : design;
  const activeReady = getReadyItinerary(previewReadyId);

  const useReadyItinerary = (item: ReadyItinerary) => {
    setDesign(previewDesign);
    setTemplateId(`ready:${item.id}`);
    setTpl(item.title);
    setDest(item.destination);
    setLocations(item.route);
    setCoverImage(item.coverImage);
    const nextPax = item.pax || 2;
    setPax(nextPax);
    setPrice(Math.round(item.pricePerPerson * nextPax));
    setCostPrice(Math.round(item.costPerPerson * nextPax));
    setSubject(`${item.title} — ${item.days.length} Days`);
    setDays(readyItineraryToDayPlans(item));
    setNightsWanted(Math.max(1, item.days.length - 1));
    setInclusions(item.inclusions);
    setExclusions(item.exclusions);
    setAutoBuild(false);
    setPlanChosen(true);
    setTemplateError("");
    setTemplateLoading(false);
    setPendingTemplateId(null);
    prevDetailId.current = null;
    setPreview(null);
    setStep(1);
    toast.success(`${item.title} loaded — check the start date, then continue to details.`);
  };

  const useDesignOnly = () => {
    setDesign(previewDesign);
    setPreview(null);
    setStep(1);
    toast.success(`${getDesignMeta(previewDesign).name} selected — enter the destination next.`);
  };

  const margin = calculateItineraryMargin(price, costPrice);
  const popularDests = Array.from(new Set([...DESTS, ...templateList.map((t) => t.destination)]))
    .filter(Boolean)
    .slice(0, 8);
  const linkedLead = leadOptions.find((lead) => lead.id === selectedLeadId);
  const liveDesignData = toDesignData({
    ref: initial?.ref ?? "ITN-DRAFT",
    subject: subject || `${dest || "Custom"} — ${Math.max(days.length, nightsWanted + 1)} Days`,
    client: client || linkedLead?.name || "Valued Traveller",
    dest: dest || "Destination on request",
    duration: `${days.length || nightsWanted + 1}D / ${nightsWanted}N`,
    nights: Math.max(0, (days.length || nightsWanted + 1) - 1),
    pax,
    startDate,
    price,
    costPrice,
    locations: locations || ROUTES[dest] || "",
    coverImage: coverImage.trim(),
    days: days.length ? days : mkDays(dest || "Custom", nightsWanted),
    inclusions,
    exclusions,
    email: linkedLead?.email ?? initial?.email ?? "",
    phone: linkedLead?.phone ?? initial?.phone ?? "",
    design,
  });

  const openFresh = () => {
    const firstLead = leadOptions[0];
    setDesign("classic");
    setPreview(null);
    setPreviewReadyId(READY_ITINERARIES[0]!.id);
    setTpl("");
    setTemplateId("");
    setTemplateError("");
    setTemplateLoading(false);
    setPendingTemplateId(null);
    prevDetailId.current = null;
    setPlanChosen(false);
    setDest("");
    setLocations("");
    setCoverImage("");
    setSubject("");
    setClient(firstLead?.name ?? "");
    setSelectedLeadId(firstLead?.id ?? "");
    setPax(2);
    setStartDate(dateInputValue());
    setPrice(0);
    setCostPrice(0);
    setDays([]);
    setNightsWanted(4);
    setAutoBuild(true);
    setInclusions(["Accommodation as per itinerary", "Daily breakfast", "All transfers", "Tour escort"]);
    setExclusions(["Airfare", "Personal expenses", "Tips & gratuities", "Travel insurance"]);
    setStep(0);
    setOpen(true);
  };

  const save = async () => {
    if (!dest.trim() || !client.trim() || !startDate || !Number.isInteger(pax) || pax < 1) {
      toast.error("Enter a destination, client name, travel date and at least one traveller.");
      return;
    }
    if (!days.length || days.some((day) => !day.title.trim())) {
      toast.error("Add a title for every day in the travel plan.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(costPrice) || costPrice < 0) {
      toast.error("Enter a valid selling price and a non-negative cost price.");
      return;
    }
    const selectedLead = leadOptions.find((lead) => lead.id === selectedLeadId);
    const end = new Date(`${startDate}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + Math.max(0, days.length - 1));
    const itn: Itinerary = {
      id: initial?.id ?? Date.now(),
      design,
      ...(templateId ? { templateId } : {}),
      ref: initial?.ref ?? `ITN-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      subject: subject || `${dest} — ${days.length} Days`,
      client,
      dest,
      duration: `${days.length}D / ${days.length - 1}N`,
      nights: days.length - 1,
      pax,
      startDate,
      endDate: end.toISOString().slice(0, 10),
      price,
      costPrice,
      template: tpl || `${dest} — Custom Plan`,
      locations: locations.trim() || (ROUTES[dest] ?? `${dest} circuit`),
      coverImage: coverImage.trim(),
      createdBy: initial?.createdBy ?? staffOptions[0] ?? "",
      createdAt: initial?.createdAt ?? new Date().toISOString(),
      status: initial?.status ?? "Draft",
      rating: initial?.rating ?? 4,
      days,
      inclusions,
      exclusions,
      ...(selectedLead
        ? { leadRecordId: selectedLead.id, email: selectedLead.email, phone: selectedLead.phone }
        : {}),
    };
    setSaving(true);
    try {
      await onSave(itn);
      setOpen(false);
      setStep(0);
      toast.success(`Itinerary ${initial ? "updated" : "created"}`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Trigger wiring — only needed for "new" mode (edit/preset open automatically) */}
      {!initial && !preset && (
        <span
          onClick={openFresh}
          style={{ display: "contents" }}
          role="presentation"
        >
          {trigger}
        </span>
      )}
      {/* edit / preset: trigger is a <span /> placeholder, open=true by default */}
      {(initial || preset) && <span style={{ display: "none" }}>{trigger}</span>}

      {/* ── Step 0: Design picker — centred Dialog ── */}
      <Dialog
        open={open && step === 0 && preview === null}
        onOpenChange={(o) => {
          if (!o) {
            setOpen(false);
            setStep(0);
            setPreview(null);
          }
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Choose a Design</DialogTitle>
            <DialogDescription>
              Choose a design, preview ready-made itineraries for popular destinations, pick one, then fill in the client and trip details.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {/* Design gallery */}
            <div className="grid gap-4 sm:grid-cols-2">
              {ITINERARY_DESIGNS.map((d) => {
                const isSelected = design === d.id;
                return (
                  <div
                    key={d.id}
                    className={cn(
                      "overflow-hidden rounded-[18px] border bg-card shadow-[0_2px_10px_rgba(0,0,0,0.06)] transition-all duration-200",
                      isSelected
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-border/70 hover:shadow-[0_6px_20px_rgba(0,0,0,0.10)]",
                    )}
                  >
                    {/* mini cover preview */}
                    <div className="relative max-h-[290px] overflow-hidden border-b border-border/60 bg-slate-200">
                      <div className="pointer-events-none select-none">
                        <ItineraryDesignDocument data={DUMMY_DESIGN_DATA[d.id]} coverOnly />
                      </div>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {d.pages}
                      </span>
                      <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold text-amber-950 shadow">
                        {d.badge}
                      </span>
                      <span className="absolute bottom-3 left-3 text-[11px] font-semibold text-white/90">{d.style}</span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold leading-tight text-foreground">{d.name}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Ready-made trips · Goa, Manali, Kerala &amp; more
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 pt-1">
                          {d.swatches.map((c) => (
                            <span
                              key={c}
                              className="h-3.5 w-3.5 rounded-full border border-black/10"
                              style={{ background: c }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{d.description}</p>
                      <div className="mt-3.5 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 gap-1.5"
                          onClick={() => setPreview({ design: d.id, live: false })}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 gap-1.5 bg-foreground text-background hover:bg-foreground/90"
                          onClick={() => selectDesign(d.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Select Design
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Existing sources: agency packages + catalog templates */}
            {(agencyPackages.length > 0 || templateList.length > 0) && (
              <div className="border-t pt-4">
                <div className="mb-1 flex items-center gap-2">
                  <LayoutTemplate className="h-4 w-4 text-muted-foreground" />
                  <p className="text-[13px] font-semibold text-foreground">
                    Or start from a saved package or catalog plan
                  </p>
                </div>
                <p className="mb-3 text-[12px] text-muted-foreground">
                  Loads a ready-made day plan into the {getDesignMeta(design).name} design. You can change the design
                  anytime.
                </p>
                {agencyPackages.length > 0 && (
                  <>
                    <input
                      className="mb-3 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
                      placeholder="Search agency packages…"
                      value={pkgSearch}
                      onChange={(e) => setPkgSearch(e.target.value)}
                    />
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {agencyPackages
                        .filter(
                          (p) =>
                            !pkgSearch ||
                            `${p.name} ${p.destination} ${p.type}`.toLowerCase().includes(pkgSearch.toLowerCase()),
                        )
                        .slice(0, 4)
                        .map((p) => (
                          <div
                            key={p.id}
                            className={cn(
                              "flex items-center gap-3 rounded-[14px] border bg-card p-3 transition-all",
                              templateId === `pkg:${p.id}`
                                ? "border-primary ring-2 ring-primary/20"
                                : "border-border/70 hover:border-border",
                            )}
                          >
                            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-primary/10 text-[11px] font-bold text-primary">
                              {p.code}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-bold text-foreground">{p.name}</p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {p.destination} · {p.duration} · {inr(p.price)}
                              </p>
                            </div>
                            <Button size="sm" variant="outline" disabled={templateLoading} onClick={() => choosePackage(p)}>
                              Use
                            </Button>
                          </div>
                        ))}
                    </div>
                  </>
                )}
                {templateList.length > 0 && (
                  <div className={cn(agencyPackages.length > 0 && "mt-4")}>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Catalog plans
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {templateList.slice(0, 6).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          disabled={templateLoading}
                          onClick={() => void chooseTemplate(t.id)}
                          className={cn(
                            "flex items-center gap-3 rounded-[12px] border bg-card p-2.5 text-left transition-colors hover:border-primary/60 hover:bg-primary/[0.03] disabled:opacity-60",
                            templateId === t.id ? "border-primary ring-2 ring-primary/20" : "border-border/70",
                          )}
                        >
                          <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <img
                              src={DEST_COVER_IMAGES[t.destination] ?? DEST_COVER_IMAGES["default"]!}
                              alt={t.destination}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = "none";
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-foreground">{t.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {t.destination} · {t.totalDays} days · {t.category || "Contemporary"}
                            </p>
                          </div>
                          <span className="shrink-0 text-[11px] font-semibold text-primary">Use plan →</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {templateError && (
              <p role="alert" className="text-sm text-destructive">
                {templateError}
              </p>
            )}
            {templateLoading && <p className="text-sm text-muted-foreground">Loading the selected plan…</p>}
          </div>

          <div className="flex justify-between gap-2 border-t pt-4">
            <Button variant="outline" disabled={templateLoading} onClick={startCustomPlan}>
              Start with blank itinerary
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setOpen(false);
                setStep(0);
              }}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Design preview — right-side Sheet ── */}
      <Sheet
        open={preview !== null}
        onOpenChange={(o) => {
          if (!o) setPreview(null);
        }}
      >
        <SheetContent className="flex w-full flex-col overflow-hidden p-0 sm:max-w-[1180px]">
          {preview && (
            <>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-card px-5 py-3.5 pr-14">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[15px] font-bold leading-tight text-foreground">
                      {getDesignMeta(previewDesign).name}
                    </p>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                      {preview.live ? "Your itinerary" : "Ready-made itinerary"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {preview.live
                      ? "Preview of this itinerary with the details entered so far."
                      : `${activeReady.title} · ${activeReady.days.length} Days · ${activeReady.destination} — pick a trip on the left, then select it to continue.`}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {!preview.live && (
                    <>
                      <Button size="sm" variant="outline" onClick={useDesignOnly}>
                        Use design only
                      </Button>
                      <Button
                        size="sm"
                        className="bg-foreground text-background hover:bg-foreground/90"
                        onClick={() => useReadyItinerary(activeReady)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Select this Itinerary
                      </Button>
                    </>
                  )}
                  {preview.live && (
                    <Button size="sm" variant="outline" onClick={() => setPreview(null)}>
                      Close
                    </Button>
                  )}
                </div>
              </div>

              {preview.live ? (
                <div className="min-h-0 flex-1 overflow-y-auto bg-muted/30 p-4 sm:p-6">
                  <ItineraryDesignDocument
                    data={liveDesignData}
                    className="mx-auto max-w-[794px] overflow-hidden rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.14)]"
                  />
                </div>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[310px_minmax(0,1fr)] lg:overflow-hidden">
                  <aside className="border-b border-border/60 bg-card lg:flex lg:min-h-0 lg:flex-col lg:border-b-0 lg:border-r">
                    <div className="px-4 pb-2 pt-4">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        Ready-made itineraries
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                        Pick a destination trip to preview it in {getDesignMeta(previewDesign).name}.
                      </p>
                    </div>
                    <div className="max-h-[260px] space-y-2 overflow-y-auto px-4 pb-4 lg:min-h-0 lg:max-h-none lg:flex-1">
                      {READY_ITINERARIES.map((item) => {
                        const isCurrent = item.id === activeReady.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setPreviewReadyId(item.id)}
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-[12px] border bg-card p-2 text-left transition-all",
                              isCurrent
                                ? "border-primary bg-primary/[0.04] ring-2 ring-primary/20"
                                : "border-border/70 hover:border-primary/50",
                            )}
                          >
                            <img
                              src={item.coverImage}
                              alt={item.destination}
                              className="h-12 w-14 shrink-0 rounded-lg object-cover"
                              loading="lazy"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12.5px] font-bold text-foreground">{item.title}</p>
                              <p className="truncate text-[10.5px] text-muted-foreground">
                                {item.destination} · {item.days.length - 1}N / {item.days.length}D
                              </p>
                              <p className="truncate text-[10.5px] font-semibold text-primary">
                                {inr(item.pricePerPerson)} per person
                              </p>
                            </div>
                            {isCurrent && <Check className="h-4 w-4 shrink-0 text-primary" />}
                          </button>
                        );
                      })}
                    </div>
                  </aside>
                  <div className="min-h-0 overflow-y-auto bg-muted/30 p-4 sm:p-6">
                    <ItineraryDesignDocument
                      data={readyItineraryToDesignData(activeReady, previewDesign)}
                      className="mx-auto max-w-[794px] overflow-hidden rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.14)]"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ── Steps 1-4: detail wizard — right Sheet ── */}
      <Sheet
        open={open && step > 0 && preview === null}
        onOpenChange={(o) => {
          if (!o) {
            setOpen(false);
            setStep(0);
          }
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>{initial ? "Edit Itinerary" : "New Itinerary"}</SheetTitle>
          </SheetHeader>
          {/* Step progress — steps 1-4 shown as 1/4 .. 4/4 */}
          <div className="mt-4 flex items-center gap-2">
            {STEPS.slice(1).map((s, i) => {
              const stepIdx = i + 1; // actual step number (1-4)
              const isActive = step === stepIdx;
              const isDone = step > stepIdx;
              return (
                <div key={s} className="flex flex-1 items-center gap-2">
                  <div
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : isDone
                          ? "bg-success text-white"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {isDone ? "✓" : i + 1}
                  </div>
                  <span
                    className={cn(
                      "hidden text-xs sm:block",
                      isActive ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {s}
                  </span>
                  {i < STEPS.length - 2 && (
                    <div className={cn("h-px flex-1", isDone ? "bg-success" : "bg-border")} />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5">
            {/* ── Step 1: Destination / Location ── */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border/70 bg-muted/20 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <LayoutTemplate className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {getDesignMeta(design).name} design
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {getDesignMeta(design).style} ·{" "}
                        {designPageCount(design, Math.max(days.length, nightsWanted + 1))} pages
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPreview({ design, live: true })}>
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPreview(null);
                        setStep(0);
                      }}
                    >
                      Change
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    Where is the traveller going?
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Lbl label="Destination" full>
                      <input
                        className={inp}
                        value={dest}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="Choose or enter a destination"
                        autoComplete="off"
                        list="itinerary-destination-options"
                      />
                    </Lbl>
                    <datalist id="itinerary-destination-options">
                      {[...new Set([...DESTS, ...templateList.map((t) => t.destination)])]
                        .filter(Boolean)
                        .sort((a, b) => a.localeCompare(b))
                        .map((d) => (
                          <option key={d} value={d} />
                        ))}
                    </datalist>
                    <Lbl label="Route / key locations" full>
                      <input
                        className={inp}
                        value={locations}
                        onChange={(e) => setLocations(e.target.value)}
                        placeholder={
                          ROUTES[dest] ?? "e.g. Delhi → Jaipur → Jodhpur → Udaipur → Delhi"
                        }
                      />
                    </Lbl>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {popularDests.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDestination(d)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                          dest === d
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
                        )}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Lbl label="Travel start date">
                    <input
                      type="date"
                      className={inp}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Trip length">
                    <select
                      className={inp}
                      value={nightsWanted}
                      onChange={(e) => setNightsWanted(Number(e.target.value))}
                    >
                      {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} Night{n > 1 ? "s" : ""} / {n + 1} Days
                        </option>
                      ))}
                    </select>
                  </Lbl>
                </div>

                {destinationDiffersFromTemplate && selectedTemplate && (
                  <p className="rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning">
                    This day plan is based on the {selectedTemplate.destination} template. Review routing, hotels and
                    activities for {dest} before sharing.
                  </p>
                )}

                <div
                  className={cn(
                    "rounded-[14px] border p-3.5",
                    autoBuild ? "border-primary/30 bg-primary/[0.03]" : "border-border/70 bg-muted/20",
                  )}
                >
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={autoBuild}
                      onChange={(e) => setAutoBuild(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <div>
                      <p className="text-[13px] font-semibold text-foreground">
                        Auto-build day-wise plan for {dest.trim() || "this destination"}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                        {autoBuild
                          ? `Creates ${nightsWanted + 1} days (${nightsWanted} night${nightsWanted > 1 ? "s" : ""}) with arrival, sightseeing, activities and departure. You can edit every day in step 4.`
                          : days.length > 0
                            ? `Keep the loaded plan (${days.length} days). Change the trip length above to add or remove days.`
                            : "No plan loaded yet. Enable auto-build or pick a package from the Design step."}
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* ── Step 2: Basic Details ── */}
            {step === 2 && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl label="Subject" full>
                  <input
                    className={inp}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={dest ? `e.g. ${dest} Heritage — ${Math.max(days.length, nightsWanted + 1)} Days` : "e.g. Manali Honeymoon — 6 Days"}
                  />
                </Lbl>
                <Lbl label="Cover photo (optional, printed on the proposal)" full>
                  <PdfImageField
                    value={coverImage}
                    onChange={setCoverImage}
                    placeholder="https://…/destination-cover.jpg"
                  />
                </Lbl>
                <Lbl label="Client name">
                  <input
                    className={inp}
                    value={client}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setClient(nextName);
                      const linked = leadOptions.find((l) => l.id === selectedLeadId);
                      if (linked && linked.name !== nextName) setSelectedLeadId("");
                    }}
                    placeholder="e.g. Aditi Sharma"
                    autoComplete="name"
                  />
                </Lbl>
                <Lbl label="Link existing lead (optional)">
                  <select
                    className={inp}
                    value={selectedLeadId}
                    onChange={(e) => {
                      const lead = leadOptions.find((l) => l.id === e.target.value);
                      setSelectedLeadId(e.target.value);
                      if (lead) {
                        setClient(lead.name);
                        if (lead.destination && lead.destination !== "—" && !dest.trim()) {
                          setDestination(lead.destination);
                        }
                      }
                    }}
                  >
                    <option value="">No linked lead</option>
                    {leadOptions.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </Lbl>
                <Lbl label="No. of Pax">
                  <input
                    type="number"
                    min={1}
                    className={inp}
                    value={pax}
                    onChange={(e) => setPax(e.target.value === "" ? 0 : Number(e.target.value))}
                  />
                </Lbl>
                <div className="flex items-end">
                  <div className="w-full rounded-[10px] border border-border/70 bg-muted/25 px-3 py-2">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Destination
                    </p>
                    <p className="truncate text-sm font-semibold text-foreground">{dest || "Not set"}</p>
                  </div>
                </div>
              </div>
            )}

            {/* ── Step 3: Day-wise Plan ── */}
            {step === 3 &&
              (days.length > 0 ? (
                <DayEditor days={days} onChange={setDays} />
              ) : (
                <div className="rounded-xl border border-dashed p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    No day-wise plan yet. Go back to Destination and click Next to auto-build the plan.
                  </p>
                  <Button size="sm" variant="outline" className="mt-3" onClick={() => setStep(1)}>
                    Back to Destination
                  </Button>
                </div>
              ))}

            {/* ── Step 4: Review & Price ── */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border/70 bg-muted/25 p-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <LayoutTemplate className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {getDesignMeta(design).name} design
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {getDesignMeta(design).style} · {designPageCount(design, days.length)} pages
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setPreview({ design, live: true })}>
                    <Eye className="h-3.5 w-3.5" />
                    Preview document
                  </Button>
                </div>
                <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                  <h4 className="mb-3 text-sm font-semibold">Review</h4>
                  <DescriptionList
                    cols={2}
                    items={[
                      { label: "Subject", value: subject || `${dest} Package` },
                      { label: "Destination", value: dest },
                      { label: "Route", value: locations || ROUTES[dest] || `${dest} circuit` },
                      { label: "Client", value: client },
                      { label: "Pax", value: `${pax} travellers` },
                      { label: "Duration", value: `${days.length}D / ${Math.max(0, days.length - 1)}N` },
                      { label: "Design", value: getDesignMeta(design).name },
                      { label: "Plan source", value: tpl || "Custom itinerary" },
                    ]}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[16px] border border-success/30 bg-success-soft/40 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-success" />
                      <h4 className="text-sm font-semibold text-success">Package Inclusions</h4>
                    </div>
                    <LineItemsEditor
                      label="Inclusions"
                      items={inclusions}
                      onChange={setInclusions}
                      placeholder="e.g. Accommodation as per itinerary"
                    />
                  </div>
                  <div className="rounded-[16px] border border-destructive/30 bg-danger-soft/40 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-destructive" />
                      <h4 className="text-sm font-semibold text-destructive">Package Exclusions</h4>
                    </div>
                    <LineItemsEditor
                      label="Exclusions"
                      items={exclusions}
                      onChange={setExclusions}
                      placeholder="e.g. Airfare not included"
                    />
                  </div>
                </div>
                <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                  <h4 className="mb-3 text-sm font-semibold">Pricing</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Lbl label="Selling Price (₹)">
                      <input
                        type="number"
                        min={0}
                        className={inp}
                        value={price}
                        onChange={(e) => setPrice(e.target.value === "" ? 0 : Number(e.target.value))}
                      />
                    </Lbl>
                    <Lbl label="Cost Price (₹)">
                      <input
                        type="number"
                        min={0}
                        className={inp}
                        value={costPrice}
                        onChange={(e) => setCostPrice(e.target.value === "" ? 0 : Number(e.target.value))}
                      />
                    </Lbl>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-warning-soft p-3">
                      <p className="text-xs text-muted-foreground">Cost</p>
                      <p className="text-lg font-bold text-warning">
                        {costPrice > 0 ? inr(costPrice) : "Not entered"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-success-soft p-3">
                      <p className="text-xs text-muted-foreground">Margin</p>
                      <p className="text-lg font-bold text-success">{margin ? inr(margin.amount) : "—"}</p>
                    </div>
                    <div className="rounded-lg bg-info-soft p-3">
                      <p className="text-xs text-muted-foreground">Margin %</p>
                      <p className="text-lg font-bold text-primary">
                        {margin ? `${margin.percentage.toFixed(1)}%` : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="sticky bottom-0 mt-5 flex justify-between gap-2 border-t bg-card pt-3">
            <Button variant="outline" onClick={() => (step > 1 ? setStep(step - 1) : setStep(0))}>
              {step > 1 ? "Back" : "← Designs"}
            </Button>
            {step < STEPS.length - 1 ? (
              <Button
                disabled={templateLoading}
                onClick={() => {
                  if (step === 1) {
                    if (!dest.trim() || !startDate || nightsWanted < 1) {
                      toast.error("Enter a destination, travel date and trip length first.");
                      return;
                    }
                    if (autoBuild) {
                      setDays(mkDays(dest.trim(), nightsWanted));
                      if (!locations.trim()) {
                        setLocations(ROUTES[dest.trim()] ?? `${dest.trim()} circuit`);
                      }
                      if (!tpl.trim()) setTpl(`${dest.trim()} — Custom Plan`);
                      setPlanChosen(true);
                    } else {
                      const targetLen = nightsWanted + 1;
                      setDays((prev) => {
                        if (prev.length === targetLen) return prev;
                        if (prev.length > targetLen) return prev.slice(0, targetLen);
                        const startId = prev.at(-1)?.id ?? 0;
                        const extra: DayPlan[] = Array.from(
                          { length: targetLen - prev.length },
                          (_, i) => ({
                            id: startId + i + 1,
                            title: `Day ${prev.length + i + 1}`,
                            desc: "",
                            hotel: "",
                            meals: "Breakfast & Dinner",
                            transport: "Private Innova Crysta",
                            activities: "",
                            supplier: "",
                            rooming: "",
                            dayCost: 0,
                            inclusions: [],
                            exclusions: [],
                          }),
                        );
                        return [...prev, ...extra];
                      });
                    }
                    setStep(2);
                    return;
                  }
                  if (step === 2) {
                    if (!client.trim() || !Number.isInteger(pax) || pax < 1) {
                      toast.error("Enter the client name and at least one traveller.");
                      return;
                    }
                    setStep(3);
                    return;
                  }
                  if (step === 3) {
                    if (days.length === 0) {
                      toast.error("Add at least one day to the itinerary.");
                      return;
                    }
                    if (days.some((day) => !day.title.trim())) {
                      toast.error("Add a title for every day in the travel plan.");
                      return;
                    }
                    setStep(4);
                    return;
                  }
                  setStep(step + 1);
                }}
              >
                Next
              </Button>
            ) : (
              <Button disabled={saving} onClick={() => void save()}>
                <Save className="h-4 w-4" />
                {saving ? "Saving…" : initial ? "Update" : "Create Itinerary"}
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

/* ---------- Detail drawer ---------- */
const DTABS = ["Document Preview", "Details & Breakdown"];

function DetailDrawer({
  itn,
  open,
  onClose,
  onEdit,
  onCreateQuote,
  linkedQuotes,
  createdQuote,
  onOpenQuote,
}: {
  itn: Itinerary;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onCreateQuote: () => void;
  linkedQuotes: Array<{ recordId: string; reference: string; status: string }>;
  createdQuote: { recordId: string; reference: string } | null;
  onOpenQuote: (recordId: string) => void;
}) {
  const [tab, setTab] = useState("Document Preview");
  const margin = calculateItineraryMargin(itn.price, itn.costPrice);
  const designId = normalizeDesignId(itn.design);
  const designData = useMemo(() => toDesignData(itn), [itn]);
  const pages = Array.from({ length: designPageCount(designId, itn.days.length) }, (_, i) => ({
    label: `Page ${i + 1}`,
  }));

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-5xl p-0">
        {/* ── Top header bar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-card px-5 py-3.5 pr-14">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10">
              <Map className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-bold text-foreground leading-tight truncate max-w-[260px]">{itn.subject}</p>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{itn.duration}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{pages.length} Pages</span>
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                Client: {itn.client} · <span className="text-foreground/70">Personalized Travel Plan</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              disabled={!itn.recordId}
              onClick={() => {
                if (!itn.recordId) { toast.error("Save this itinerary before downloading its PDF."); return; }
                void api
                  .download(`/itineraries/pdf/${encodeURIComponent(itn.recordId)}`, `${itn.ref}.pdf`)
                  .then(() => toast.success("Itinerary PDF downloaded"))
                  .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not generate itinerary PDF"));
              }}
            >
              <Download className="h-3.5 w-3.5" />
              PDF
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!itn.recordId}
              onClick={() => {
                if (!itn.recordId) { toast.error("Save this itinerary before sharing."); return; }
                void api
                  .post<{ url: string }>(`/itineraries/${encodeURIComponent(itn.recordId)}/share-link`, {})
                  .then(async ({ url }) => {
                    await navigator.clipboard.writeText(url);
                    toast.success("Secure itinerary link copied");
                  })
                  .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not create itinerary link"));
              }}
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
            <Button size="sm" onClick={onCreateQuote} className="bg-emerald-600 hover:bg-emerald-700 text-white border-0">
              <Share2 className="h-3.5 w-3.5" />
              Create Quotation
            </Button>
          </div>
        </div>

        {(createdQuote || linkedQuotes.length > 0) && (
          <div className="border-b border-border/60 bg-muted/20 px-5 py-3 space-y-2">
            {createdQuote && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-success/40 bg-success-soft px-3 py-2 text-sm text-success">
                <span>
                  Quotation <span className="font-semibold">{createdQuote.reference}</span> created
                </span>
                <Button size="sm" variant="outline" onClick={() => onOpenQuote(createdQuote.recordId)}>
                  Open Quotation
                </Button>
              </div>
            )}
            {linkedQuotes.map((quote) => (
              <div key={quote.recordId} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border/70 bg-card px-3 py-2 text-sm">
                <span className="flex items-center gap-2">
                  Quotation <span className="font-semibold">{quote.reference}</span>
                  <StatusPill v={quote.status} />
                </span>
                <Button size="sm" variant="outline" onClick={() => onOpenQuote(quote.recordId)}>
                  Open Quotation
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* ── Tab bar ── */}
        <div className="flex items-center gap-3 border-b border-border/60 bg-card px-5 py-2">
          {DTABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors",
                tab === t
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <SendChoice
              name={itn.client}
              phone={itn.phone}
              email={itn.email}
              recordId={itn.leadRecordId ?? itn.recordId}
              subject={`Itinerary ${itn.ref}`}
              message={`Hello ${itn.client}, your ${itn.dest} itinerary (${itn.ref}) is ready for review.`}
              trigger={
                <Button size="sm" variant="outline" disabled={!itn.phone}>
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </Button>
              }
            />
            <Button
              size="sm"
              variant="outline"
              disabled={!itn.email}
              onClick={() => {
                if (!itn.email) { toast.error("This itinerary has no linked customer email."); return; }
                const body = `${itn.subject}\n${itn.locations}\n${itn.duration} · ${itn.pax} travellers\n${inr(itn.price)}\n\n${itn.days.map((day) => `${day.title}: ${day.desc}`).join("\n")}`;
                void api
                  .post("/mailbox/send", { to: itn.email, subject: `Your ${itn.dest} travel itinerary`, body })
                  .then(() => toast.success("Itinerary email queued"))
                  .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not send itinerary email"));
              }}
            >
              <Mail className="h-3.5 w-3.5" />
              Email
            </Button>
          </div>
        </div>

        {/* ── Body ── */}
        {tab === "Document Preview" && (
          <div className="h-[calc(100vh-130px)] overflow-y-auto bg-muted/30 p-4 sm:p-6">
            <div className="mx-auto mb-3 flex max-w-[794px] flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <LayoutTemplate className="h-3.5 w-3.5" />
                {getDesignMeta(designId).name} · {designPageCount(designId, itn.days.length)} A4 pages
              </span>
              <span>Saved design preview · share or download the PDF from the top bar.</span>
            </div>
            <ItineraryDesignDocument
              data={designData}
              className="mx-auto max-w-[794px] overflow-hidden rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.14)]"
            />
          </div>
        )}

        {tab === "Details & Breakdown" && (
          <div className="overflow-y-auto px-5 py-5 space-y-5">
            {/* Info grid */}
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: "Reference", value: itn.ref },
                { label: "Client", value: itn.client },
                { label: "Destination", value: itn.dest },
                { label: "Duration", value: itn.duration },
                { label: "Travellers", value: `${itn.pax} pax` },
                { label: "Template", value: itn.template },
                { label: "Design", value: getDesignMeta(designId).name },
                { label: "Start Date", value: itn.startDate },
                { label: "End Date", value: itn.endDate },
                { label: "Created By", value: itn.createdBy },
              ].map((item) => (
                <div key={item.label} className="rounded-[14px] border border-border/60 bg-card px-3.5 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">{item.label}</p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground truncate">{item.value}</p>
                </div>
              ))}
            </div>

            {/* Status + pricing */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] border border-border/60 bg-card p-4">
                <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status & Rating</p>
                <div className="flex items-center gap-3">
                  <StatusPill v={itn.status} />
                  <span className="text-sm">{"⭐".repeat(itn.rating)}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Route: {itn.locations}</p>
              </div>
              <div className="rounded-[14px] border border-border/60 bg-card p-4">
                <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Pricing</p>
                <p className="text-xl font-black text-primary">{inr(itn.price)}</p>
                {margin ? (
                  <div className="mt-1.5 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Cost</span>
                      <span>{inr(itn.costPrice)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Margin</span>
                      <span className="font-semibold text-success">{inr(margin.amount)} · {margin.percentage.toFixed(1)}%</span>
                    </div>
                    <Progress value={margin.amount} max={itn.price} tone="green" showLabel className="mt-2" />
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">Add cost price to see margin.</p>
                )}
              </div>
            </div>

            {/* Day-wise plan */}
            <div>
              <p className="mb-3 text-[13px] font-bold text-foreground">Day-wise Plan ({itn.days.length} days)</p>
              <div className="space-y-2.5">
                {itn.days.map((d) => (
                  <div key={d.id} className="rounded-[14px] border border-border/60 bg-card p-3.5">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-black text-primary">
                        D{d.id}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{d.title}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{d.hotel || "Hotel not set"}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-2.5">{d.desc}</p>
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2 py-1.5">
                        <BedDouble className="h-3 w-3 shrink-0 text-muted-foreground" />
                        <span className="truncate">{d.meals}</span>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2 py-1.5">
                        <Bus className="h-3 w-3 shrink-0 text-muted-foreground" />
                        <span className="truncate">{d.transport}</span>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2 py-1.5">
                        <Star className="h-3 w-3 shrink-0 text-muted-foreground" />
                        <span className="truncate">{d.activities}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Inclusions / Exclusions */}
            {(itn.inclusions?.length > 0 || itn.exclusions?.length > 0) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {itn.inclusions?.length > 0 && (
                  <div className="rounded-[14px] border border-success/30 bg-success-soft/30 p-4">
                    <div className="flex items-center gap-2 mb-2.5">
                      <CheckCircle2 className="h-4 w-4 text-success" />
                      <p className="text-sm font-semibold text-success">Inclusions</p>
                    </div>
                    <ul className="space-y-1.5">
                      {itn.inclusions.map((inc, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                          <span className="mt-0.5 font-bold text-success">✓</span>{inc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {itn.exclusions?.length > 0 && (
                  <div className="rounded-[14px] border border-destructive/30 bg-danger-soft/30 p-4">
                    <div className="flex items-center gap-2 mb-2.5">
                      <XCircle className="h-4 w-4 text-destructive" />
                      <p className="text-sm font-semibold text-destructive">Exclusions</p>
                    </div>
                    <ul className="space-y-1.5">
                      {itn.exclusions.map((exc, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                          <span className="mt-0.5 font-bold text-destructive">✕</span>{exc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Documents */}
            <div>
              <p className="mb-3 text-[13px] font-bold text-foreground">Documents</p>
              <div className="space-y-2">
                {["Itinerary PDF", "Hotel Voucher", "Transport Voucher", "Quote PDF"].map((d) => (
                  <div
                    key={d}
                    className="flex items-center gap-3 rounded-[14px] border border-border/60 bg-card px-4 py-3 text-sm hover:bg-muted/30 transition-colors"
                  >
                    <Map className="h-4 w-4 shrink-0 text-primary" />
                    <span className="flex-1 font-medium">{d}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (d === "Itinerary PDF") {
                          if (!itn.recordId) { toast.error("Save this itinerary before downloading its PDF."); return; }
                          void api
                            .download(`/itineraries/pdf/${encodeURIComponent(itn.recordId)}`, `${itn.ref}.pdf`)
                            .then(() => toast.success("Itinerary PDF downloaded"))
                            .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not download itinerary PDF"));
                        } else {
                          toast.info(`${d} is created from a confirmed booking.`);
                        }
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(event) => {
                        if (!itn.phone) { toast.error("Add a valid customer phone number before sharing"); return; }
                        askWhatsApp({ name: itn.client, phone: itn.phone, message: `Hello ${itn.client}, your ${d.toLowerCase()} for ${itn.dest} (${itn.ref}) is ready.` }, event.currentTarget);
                      }}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Backend ↔ screen adapter ---------- */
function recordToItinerary(record: RecordDto): Itinerary {
  const extra = record.extra ?? {};
      const days = Array.isArray(extra["itineraryDays"])
      ? (extra["itineraryDays"] as Array<Record<string, unknown>>).map((d) => ({
          id: Number(d["id"] ?? 0),
          title: String(d["title"] ?? ""),
          desc: String(d["desc"] ?? d["detail"] ?? ""),
          hotel: String(d["hotel"] ?? ""),
          meals: String(d["meals"] ?? ""),
          transport: String(d["transport"] ?? ""),
          activities: String(d["activities"] ?? ""),
          hotelMasterId: typeof d["hotelMasterId"] === "string" ? d["hotelMasterId"] : undefined,
          transportMasterId: typeof d["transportMasterId"] === "string" ? d["transportMasterId"] : undefined,
          sightseeingMasterId: typeof d["sightseeingMasterId"] === "string" ? d["sightseeingMasterId"] : undefined,
          supplier: String(d["supplier"] ?? ""),
          rooming: String(d["rooming"] ?? ""),
          dayCost: Number(d["dayCost"] ?? 0),
          inclusions: Array.isArray(d["inclusions"]) ? (d["inclusions"] as string[]) : [],
          exclusions: Array.isArray(d["exclusions"]) ? (d["exclusions"] as string[]) : [],
          image: typeof d["image"] === "string" ? d["image"] : "",
        }))
      : [];
  const nights = extraNumber(record, "nights", days.length > 1 ? days.length - 1 : 0);
  const price = typeof record.amount === "number" ? record.amount : extraNumber(record, "price", 0);
  const costPrice = extraNumber(record, "costPrice", 0);
  return {
    id: numericId(record.id),
    recordId: record.id,
    templateId: extraString(record, "templateId", undefined),
    ref: record.reference || `ITN-${record.id.slice(-4).toUpperCase()}`,
    subject: record.detail || record.name || record.reference || `Itinerary ${record.id.slice(-4).toUpperCase()}`,
    client: record.name || "Unknown Client",
    dest: record.destination || extraString(record, "dest", "—"),
    duration: extraString(record, "duration", nights ? `${nights + 1}D / ${nights}N` : "—"),
    nights,
    pax: typeof record.pax === "number" ? record.pax : extraNumber(record, "pax", 1),
    startDate: extraString(record, "startDate", record.date?.slice(0, 10) ?? "—"),
    endDate: extraString(record, "endDate", "—"),
    price,
    costPrice,
    template: extraString(record, "template", "Custom"),
    design: normalizeDesignId(extraString(record, "design", "classic")),
    locations: extraString(record, "locations", "—"),
    coverImage: extraString(record, "coverImage", "") || DEST_COVER_IMAGES[record.destination ?? ""] || DEST_COVER_IMAGES["default"] || "",
    createdBy: record.owner || "—",
    createdAt: formatDateTime(record.createdAt),
    status: (record.status as ItnStatus) || "Draft",
    rating: extraNumber(record, "rating", 4),
    days,
    inclusions: Array.isArray(extra["inclusions"]) ? (extra["inclusions"] as string[]) : [],
    exclusions: Array.isArray(extra["exclusions"]) ? (extra["exclusions"] as string[]) : [],
    leadRecordId: extraString(record, "sourceLeadId", undefined),
    email: record.email,
    phone: record.phone,
  };
}

function itineraryToInput(itn: Itinerary) {
  return {
    name: itn.client,
    detail: itn.subject,
    destination: itn.dest,
    owner: itn.createdBy,
    date: itn.startDate ? new Date(itn.startDate).toISOString() : new Date().toISOString(),
    amount: itn.price,
    currency: "INR",
    status: itn.status,
    pax: itn.pax,
    email: itn.email ?? "",
    phone: itn.phone ?? "",
    extra: {
      nights: itn.nights,
      duration: itn.duration,
      startDate: itn.startDate,
      endDate: itn.endDate,
      price: itn.price,
      costPrice: itn.costPrice,
      template: itn.template,
      design: normalizeDesignId(itn.design),
      templateId: itn.templateId ?? "",
      locations: itn.locations,
      rating: itn.rating,
      dest: itn.dest,
      itineraryDays: itn.days,
      inclusions: itn.inclusions ?? [],
      exclusions: itn.exclusions ?? [],
      coverImage: itn.coverImage ?? "",
      sourceLeadId: itn.leadRecordId ?? "",
    },
  };
}

/* ---------- Main page ---------- */
const STATUS_TABS = ["All", "Draft", "Sent", "Quoted", "Approved", "Booked"];
const VIEW_OPTS = [
  { value: "table" as const, label: "Table", icon: <LayoutList className="h-3.5 w-3.5" /> },
  { value: "cards" as const, label: "Cards", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
];
const QUICK_NONE = "All itineraries";
const QUICK_VIEWS = [
  "Drafts to finish",
  "Sent — awaiting client",
  "Approved & booked",
  "Upcoming departures",
  "High margin (30%+)",
  "Missing contact",
] as const;

function Itineraries() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const staffOptions = useStaffOptions();
  const itnQuery = useModuleRecords("itineraries", { pageSize: 500 });
  const createItn = useCreateRecord("itineraries");
  const updateItn = useUpdateRecord("itineraries");
  const deleteItn = useDeleteRecord("itineraries");
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const customersQuery = useModuleRecords("customers", { pageSize: 500 });
  const createQuote = useCreateRecord("quotations");
  const quotesQuery = useAllModuleRecords("quotations");
  const { items: masterItems } = useMasterListingsCatalog();
  const [createdQuote, setCreatedQuote] = useState<{ recordId: string; reference: string } | null>(null);

  const items = useMemo<Itinerary[]>(
    () => (itnQuery.data?.items ?? []).map(recordToItinerary),
    [itnQuery.data],
  );

  useEffect(() => {
    if (!search.open || itnQuery.isLoading || itnQuery.isFetching) return;
    const target = items.find((itn) => itn.recordId === search.open || itn.ref === search.open);
    if (target) {
      setActiveId(target.id);
      return;
    }
    if (itnQuery.isSuccess) {
      toast.error("Itinerary not found or was deleted");
      void navigate({ to: "/itineraries", search: {}, replace: true });
    }
  }, [search.open, items, itnQuery.isLoading, itnQuery.isFetching, itnQuery.isSuccess, navigate]);

  const leadOptions = (leadsQuery.data?.items ?? []).map((lead) => ({
    id: lead.id,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    destination: lead.destination,
  }));
  const customerOptions = (customersQuery.data?.items ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    destination: c.destination || "",
  }));
  const [view, setView] = useState<"table" | "cards">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [fDest, setFDest] = useState("All destinations");
  const [fStaff, setFStaff] = useState("All staff");
  const [fFrom, setFFrom] = useState("");
  const [fTo, setFTo] = useState("");
  const [fMinPrice, setFMinPrice] = useState("");
  const [quickFilter, setQuickFilter] = useState<string>(QUICK_NONE);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [leadPreset, setLeadPreset] = useState<ItineraryPreset | null>(null);

  /* Restore the last saved view on this device. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("crm:itineraries:saved-view");
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["fDest"] === "string" && saved["fDest"]) setFDest(saved["fDest"]);
      if (typeof saved["fStaff"] === "string" && saved["fStaff"]) setFStaff(saved["fStaff"]);
      if (typeof saved["fFrom"] === "string") setFFrom(saved["fFrom"]);
      if (typeof saved["fTo"] === "string") setFTo(saved["fTo"]);
      if (typeof saved["fMinPrice"] === "string") setFMinPrice(saved["fMinPrice"]);
      if (typeof saved["tab"] === "string" && STATUS_TABS.includes(saved["tab"])) setTab(saved["tab"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (saved["view"] === "table" || saved["view"] === "cards") setView(saved["view"]);
      if (Array.isArray(saved["hiddenCols"])) {
        setHiddenCols(
          new Set(saved["hiddenCols"].filter((v): v is string => typeof v === "string")),
        );
      }
    } catch { /* ignore a malformed saved view */ }
  }, []);

  const saveView = () => {
    localStorage.setItem(
      "crm:itineraries:saved-view",
      JSON.stringify({
        q,
        fDest,
        fStaff,
        fFrom,
        fTo,
        fMinPrice,
        tab,
        quickFilter,
        view,
        hiddenCols: [...hiddenCols],
      }),
    );
    toast.success("Itinerary view saved on this device");
  };

  const clearFilters = () => {
    setQ("");
    setFDest("All destinations");
    setFStaff("All staff");
    setFFrom("");
    setFTo("");
    setFMinPrice("");
    setQuickFilter(QUICK_NONE);
    setTab("All");
  };

  /* A lead handed over from Lead 360° opens the wizard pre-filled with its details. */
  useEffect(() => {
    const raw = window.sessionStorage.getItem("crm.leadDraft");
    if (!raw) return;
    window.sessionStorage.removeItem("crm.leadDraft");
    try {
      const draft = JSON.parse(raw) as {
        id?: string;
        name?: string;
        email?: string;
        phone?: string;
        destination?: string;
        pax?: number;
      };
      if (!draft.id) return;
      setLeadPreset({
        id: draft.id,
        name: draft.name ?? "",
        email: draft.email ?? "",
        phone: draft.phone ?? "",
        destination: draft.destination ?? "",
        pax: Number(draft.pax) > 0 ? Number(draft.pax) : 2,
      });
    } catch {
      /* ignore a malformed draft */
    }
  }, []);

  const todayIso = new Date().toISOString().slice(0, 10);
  const deferredQ = q.trim().toLowerCase();
  const minPriceNum = fMinPrice.trim() ? Number(fMinPrice) : null;

  const filtered = items.filter((it) => {
    if (tab !== "All" && it.status !== tab) return false;
    if (fDest !== "All destinations" && it.dest !== fDest) return false;
    if (fStaff !== "All staff" && it.createdBy !== fStaff) return false;
    if (fFrom && it.startDate < fFrom) return false;
    if (fTo && it.startDate > fTo) return false;
    if (minPriceNum !== null && Number.isFinite(minPriceNum) && it.price < minPriceNum) return false;
    if (
      deferredQ &&
      !(it.subject + it.client + it.dest + it.ref + it.template + it.locations)
        .toLowerCase()
        .includes(deferredQ)
    ) {
      return false;
    }
    if (quickFilter === "Drafts to finish") return it.status === "Draft";
    if (quickFilter === "Sent — awaiting client") return it.status === "Sent";
    if (quickFilter === "Approved & booked") return it.status === "Approved" || it.status === "Booked";
    if (quickFilter === "Upcoming departures") return Boolean(it.startDate) && it.startDate >= todayIso;
    if (quickFilter === "High margin (30%+)") {
      const margin = calculateItineraryMargin(it.price, it.costPrice);
      return !!margin && margin.percentage >= 30;
    }
    if (quickFilter === "Missing contact") return !it.phone && !it.email;
    return true;
  });

  const tabDefs = STATUS_TABS.map((s) => ({
    key: s,
    label: `${s} (${s === "All" ? items.length : items.filter((it) => it.status === s).length})`,
  }));
  const activeQuick = [tab !== "All" ? tab : "", quickFilter !== QUICK_NONE ? quickFilter : ""]
    .filter(Boolean)
    .join(" · ");

  const saveItem = async (itn: Itinerary) => {
    const input = itineraryToInput(itn);
    if (itn.recordId) {
      await updateItn.mutateAsync({ id: itn.recordId, input });
    } else {
      await createItn.mutateAsync(input);
    }
  };

  const duplicate = async (itn: Itinerary) => {
    try {
      const input = {
        ...itineraryToInput(itn),
        status: "Draft" as ItnStatus,
        extra: {
          ...itineraryToInput(itn).extra,
          duplicatedFrom: itn.ref,
        },
      };
      const created = await createItn.mutateAsync(input);
      toast.success(`Itinerary duplicated as ${created.reference}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async (itn: Itinerary) => {
    if (!window.confirm(`Delete itinerary ${itn.ref}? This cannot be undone.`)) return;
    if (!itn.recordId) {
      toast.error("Cannot delete — this itinerary has no backend record.");
      return;
    }
    try {
      await deleteItn.mutateAsync(itn.recordId);
      if (activeId === itn.id) setActiveId(null);
      toast.success("Itinerary deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  const exportItineraries = (picked: Itinerary[]) => {
    downloadCsv(
      "itineraries.csv",
      [
        { key: "ref", label: "Reference" },
        { key: "subject", label: "Subject" },
        { key: "client", label: "Client" },
        { key: "dest", label: "Destination" },
        { key: "startDate", label: "Start date" },
        { key: "endDate", label: "End date" },
        { key: "duration", label: "Duration" },
        { key: "pax", label: "Travellers" },
        { key: "price", label: "Price" },
        { key: "costPrice", label: "Cost" },
        { key: "status", label: "Status" },
        { key: "createdBy", label: "Created by" },
      ],
      picked,
    );
    toast.success(`${picked.length} itineraries exported`);
  };
  const createQuoteFromItinerary = async (itn: Itinerary) => {
    if (!itn.recordId) {
      toast.error("Save this itinerary to the workspace before creating a quotation.");
      return;
    }
    try {
      const quoteItems = buildQuoteItemsFromItinerary(
        {
          subject: itn.subject,
          duration: itn.duration,
          pax: itn.pax,
          price: itn.price,
          days: itn.days,
        },
        masterItems,
      );
      const quoteSubtotal = quoteItems.reduce((sum, item) => sum + item.qty * item.rate, 0);
      const result = await api.post<{
        type: string;
        source: RecordDto;
        target: RecordDto;
        relationKinds: string[];
        alreadyProcessed: boolean;
      }>("/conversions", {
        type: "itinerary-to-quotation",
        sourceId: itn.recordId,
        idempotencyKey: crypto.randomUUID(),
        target: {
          name: itn.client,
          detail: itn.subject,
          destination: itn.dest,
          owner: itn.createdBy,
          date: new Date().toISOString().slice(0, 10),
          amount: itn.price > 0 ? itn.price : quoteSubtotal,
          currency: "INR",
          status: "Draft",
          pax: itn.pax,
          email: itn.email ?? "",
          phone: itn.phone ?? "",
          extra: {
            sourceItineraryId: itn.recordId,
            sourceItineraryRef: itn.ref,
            sourceLeadId: itn.leadRecordId,
            items: quoteItems,
            itineraryDays: itn.days,
            inclusions: itn.inclusions ?? [],
            exclusions: itn.exclusions ?? [],
            coverImage: itn.coverImage ?? "",
            advancePct: 30,
            terms:
              "Price subject to supplier availability. Booking is confirmed after payment and supplier confirmation.",
          },
        },
      });
      const quote = result.target;
      setCreatedQuote({ recordId: quote.id, reference: quote.reference });
      if (itn.status !== "Quoted" && itn.status !== "Booked") {
        await updateItn.mutateAsync({ id: itn.recordId, input: { status: "Quoted" } });
      }
      await Promise.allSettled([itnQuery.refetch(), quotesQuery.refetch()]);
      toast.success(
        result.alreadyProcessed
          ? `Existing quotation ${quote.reference} is linked to ${itn.client}`
          : `Quotation ${quote.reference} created and linked to ${itn.client}`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create a quotation");
    }
  };

  const activeItem = items.find((i) => i.id === activeId) ?? null;
  const editingItem = items.find((i) => i.id === editingId) ?? null;
  const linkedQuotes = useMemo(() => {
    if (!activeItem?.recordId) return [];
    return (quotesQuery.data?.items ?? [])
      .filter((quote) => quote.extra?.["sourceItineraryId"] === activeItem.recordId)
      .map((quote) => ({ recordId: quote.id, reference: quote.reference, status: quote.status }));
  }, [quotesQuery.data, activeItem]);
  const openQuotation = (recordId: string) => {
    void navigate({ to: "/quotations", search: { open: recordId } });
  };

  const cols: ProCol<Itinerary>[] = [
    {
      key: "ref",
      label: "Itinerary / Subject",
      render: (it) => {
        const img = it.coverImage || DEST_COVER_IMAGES[it.dest] || DEST_COVER_IMAGES["default"];
        return (
          <div className="flex items-center gap-3 min-w-0">
            {/* thumbnail */}
            <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-[8px] bg-muted">
              <img
                src={img}
                alt={it.dest}
                className="h-full w-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate max-w-[200px] text-[13px] font-semibold text-foreground leading-snug">{it.subject || it.ref}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{it.ref}</p>
            </div>
          </div>
        );
      },
      sortValue: (it) => it.ref,
    },
    {
      key: "client",
      label: "Client & Company",
      render: (it) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={it.client} size={30} tone="blue" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold truncate max-w-[140px]">{it.client}</p>
            <p className="text-[11px] text-muted-foreground truncate max-w-[140px]">{it.dest}</p>
          </div>
        </div>
      ),
      sortValue: (it) => it.client,
    },
    {
      key: "duration",
      label: "Duration",
      render: (it) => (
        <div className="text-center">
          <p className="text-[13px] font-semibold">{it.duration}</p>
          <p className="text-[11px] text-muted-foreground">{it.pax} pax</p>
        </div>
      ),
      sortValue: (it) => it.nights,
    },
    {
      key: "price",
      label: "Total Price",
      align: "right",
      render: (it) => (
        <div className="text-right">
          <p className="text-[13px] font-bold text-foreground">{inr(it.price)}</p>
          {(() => {
            const margin = calculateItineraryMargin(it.price, it.costPrice);
            return margin ? (
              <p className="text-[11px] font-medium text-success">{Math.round(margin.percentage)}% margin</p>
            ) : null;
          })()}
        </div>
      ),
      sortValue: (it) => it.price,
    },
    {
      key: "template",
      label: "Template",
      render: (it) => (
        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400 whitespace-nowrap">
          {it.template}
        </span>
      ),
      sortValue: (it) => it.template,
    },
    {
      key: "locations",
      label: "Key Locations",
      render: (it) => (
        <p className="max-w-[180px] truncate text-[12px] text-muted-foreground" title={it.locations}>
          {it.locations}
        </p>
      ),
      sortValue: (it) => it.locations,
    },
    {
      key: "createdAt",
      label: "Created Date",
      render: (it) => <span className="text-[12px] text-muted-foreground whitespace-nowrap">{it.createdAt}</span>,
      sortValue: (it) => it.createdAt,
    },
    {
      key: "status",
      label: "Status",
      render: (it) => <StatusPill v={it.status} />,
      sortValue: (it) => it.status,
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (it) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            title="View"
            onClick={() => setActiveId(it.id)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            title="Edit"
            onClick={() => setEditingId(it.id)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            title="Duplicate"
            onClick={() => void duplicate(it)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            title="WhatsApp"
            disabled={!it.phone}
            onClick={(event) =>
              askWhatsApp(
                {
                  name: it.client,
                  phone: it.phone,
                  message: `Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.`,
                },
                event.currentTarget,
              )
            }
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-success hover:bg-success-soft disabled:opacity-40"
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </button>
          <button
            title="Delete"
            onClick={() => void remove(it)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-destructive hover:bg-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));
  const toggleColumn = (key: string) =>
    setHiddenCols((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  /* Shared toolbar for table and cards, in the same pattern as Leads / Follow Ups. */
  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search itineraries, clients, refs, destinations..."
          value={q}
          onChange={setQ}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <SegmentedControl options={VIEW_OPTS} value={view} onChange={setView} />

        {view === "table" && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <Columns3 className="h-4 w-4" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Show columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {cols
                .filter((c) => c.hideable !== false)
                .map((c) => (
                  <DropdownMenuItem key={c.key} onClick={() => toggleColumn(c.key)}>
                    <span
                      className={
                        "mr-2 grid h-4 w-4 place-items-center rounded border " +
                        (!hiddenCols.has(c.key) ? "bg-primary text-primary-foreground" : "")
                      }
                    >
                      {!hiddenCols.has(c.key) && <Check className="h-3 w-3" />}
                    </span>
                    {c.label}
                  </DropdownMenuItem>
                ))}
              {hiddenCols.size > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setHiddenCols(new Set())}>
                    Show all columns
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Zap className="h-3.5 w-3.5" />
              Quick{activeQuick ? ` · ${activeQuick}` : ""}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-96 w-60 overflow-y-auto">
            <DropdownMenuLabel>Status</DropdownMenuLabel>
            {tabDefs.map((t) => (
              <DropdownMenuItem
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setQuickFilter(QUICK_NONE);
                }}
              >
                {t.key === "All" ? "All statuses" : <StatusPill v={t.key} />}
                <span className="ml-auto pl-2 text-[11px] text-muted-foreground">
                  {t.label.match(/\((\d+)\)$/)?.[1] ?? ""}
                </span>
                {tab === t.key && quickFilter === QUICK_NONE && (
                  <Check className="ml-1 h-3.5 w-3.5 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Quick views</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => {
                setQuickFilter(QUICK_NONE);
                setTab("All");
              }}
            >
              All itineraries
              {quickFilter === QUICK_NONE && tab === "All" && (
                <Check className="ml-auto h-3.5 w-3.5 text-primary" />
              )}
            </DropdownMenuItem>
            {QUICK_VIEWS.map((f) => (
              <DropdownMenuItem
                key={f}
                onClick={() => {
                  setQuickFilter(f);
                  setTab("All");
                }}
              >
                {f}
                {quickFilter === f && <Check className="ml-auto h-3.5 w-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <FormDrawer
          title="Advanced Filters"
          submit="Apply Filters"
          trigger={
            <Button size="sm" variant="outline">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          }
          onSubmit={(values) => {
            const nextStatus = values["Status"] ?? "All";
            setTab(nextStatus === "All" ? "All" : nextStatus);
            setQuickFilter(QUICK_NONE);
            const nextDest = values["Destination"] ?? "All";
            setFDest(nextDest === "All" ? "All destinations" : nextDest);
            const nextStaff = values["Created By"] ?? "All";
            setFStaff(nextStaff === "All" ? "All staff" : nextStaff);
            setFFrom(values["Departure From"] ?? "");
            setFTo(values["Departure To"] ?? "");
            setFMinPrice(values["Min Value"] ?? "");
          }}
          sections={[
            {
              title: "Itinerary Filters",
              fields: [
                {
                  label: "Status",
                  type: "select",
                  options: ["All", ...STATUS_TABS.filter((s) => s !== "All")],
                  value: tab,
                },
                {
                  label: "Destination",
                  type: "select",
                  options: ["All", ...DESTS],
                  value: fDest === "All destinations" ? "All" : fDest,
                },
                {
                  label: "Created By",
                  type: "select",
                  options: ["All", ...staffOptions],
                  value: fStaff === "All staff" ? "All" : fStaff,
                },
                { label: "Departure From", type: "date", value: fFrom },
                { label: "Departure To", type: "date", value: fTo },
                {
                  label: "Min Value",
                  type: "number",
                  placeholder: "e.g. 50000",
                  value: fMinPrice,
                },
              ],
            },
          ]}
        />

        <Button size="sm" variant="outline" onClick={clearFilters}>
          <RotateCcw className="h-4 w-4" />
          Reset
        </Button>
      </div>
    </div>
  );

  return (
    <div>
      <Breadcrumbs items={[{ label: "Sales" }, { label: "Itineraries" }]} />
      {itnQuery.isError && (
        <div role="alert" className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load itineraries:{" "}
          {itnQuery.error instanceof Error ? itnQuery.error.message : "Please try again."}
        </div>
      )}
      <PageHeader
        title="Itineraries"
        subtitle="Create, send and track client travel proposals — from first draft to confirmed booking."
        tutorials={[
          { title: "Create an itinerary", body: "Click 'Create Itinerary', preview and select a design, enter the destination, fill client details, edit the day-wise plan, then set pricing and save." },
          { title: "Generate from package", body: "In the Design step you can also load an agency package or catalog plan, or let the Destination step auto-build the day-wise plan." },
          { title: "Add inclusions & exclusions", body: "In Step 4 (Review & Price), add what's included and excluded in the package so customers see it in the portal." },
          { title: "Share with customer", body: "Open any itinerary, then use WhatsApp or Email button to send a preview link. PDF download is also available." },
          { title: "Convert to quotation", body: "Open an itinerary and click 'Create Quote' — it auto-fills client details, pricing, and day plan into a new quotation." },
        ]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void itnQuery.refetch()}
              title="Refresh itineraries"
              aria-label="Refresh itineraries"
            >
              <RefreshCw className={itnQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </Button>
            <Button variant="outline" size="sm" onClick={saveView} title="Save current view" aria-label="Save current view">
              <Save className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportItineraries(filtered)}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <ItineraryWizard
              leadOptions={leadOptions}
              customerOptions={customerOptions}
              onSave={saveItem}
              trigger={
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Create Itinerary
                </Button>
              }
            />
          </>
        }
      />

      <TabBar
        tabs={tabDefs.map((t) => t.label)}
        value={tabDefs.find((t) => t.key === tab)?.label ?? ""}
        onChange={(value) => {
          const picked = tabDefs.find((t) => t.label === value);
          if (picked) {
            setTab(picked.key);
            setQuickFilter(QUICK_NONE);
          }
        }}
        className="mb-4"
      />

      {itnQuery.isLoading ? (
        <SkeletonTable rows={8} cols={6} />
      ) : view === "table" ? (
        <DataTablePro<Itinerary>
          cols={visibleCols}
          rows={filtered}
          getRowId={(it) => it.id}
          onRowClick={(it) => setActiveId(it.id)}
          label="itineraries"
          empty="No itineraries match your filters."
          toolbar={toolbar}
          bulkActions={(ids, clear) => (
            <>
              <Button size="sm" variant="outline" onClick={(event) => { const picked = filtered.filter((it) => ids.includes(it.id)); if (picked.length !== 1 || !picked[0]?.phone) { toast.error("Open WhatsApp for one linked itinerary at a time."); return; } const it = picked[0]; askWhatsApp({ name: it.client, phone: it.phone, message: `Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.` }, event.currentTarget); clear(); }}>
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </Button>
              <Button size="sm" variant="outline" onClick={() => { exportItineraries(filtered.filter((it) => ids.includes(it.id))); clear(); }}>
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
              <Button size="sm" variant="outline" onClick={async () => { await Promise.allSettled(filtered.filter((it) => ids.includes(it.id)).map((it) => duplicate(it))); clear(); }}>
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </Button>
              <ConfirmDialog
                trigger={<Button size="sm" variant="outline" className="text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete ({ids.length})</Button>}
                title={`Delete ${ids.length} itinerary${ids.length > 1 ? "s" : ""}?`}
                description="This action cannot be undone. All day plans and pricing will be permanently removed."
                confirmLabel="Delete"
                onConfirm={async () => {
                  const toDelete = filtered.filter((it) => ids.includes(it.id));
                  await Promise.allSettled(toDelete.map((it) => it.recordId ? deleteItn.mutateAsync(it.recordId) : Promise.resolve()));
                  toast.success(`${toDelete.length} itineraries deleted`);
                  clear();
                }}
              />
            </>
          )}
        />
      ) : (
        <div>
          <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {toolbar}
          </div>
          <div className="mb-3 text-xs text-muted-foreground">
            Showing {filtered.length} itinerary{filtered.length === 1 ? "" : "s"}
            {activeQuick ? ` · ${activeQuick}` : ""}
          </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((it) => {
            const margin = calculateItineraryMargin(it.price, it.costPrice);
            const coverImg = it.coverImage || DEST_COVER_IMAGES[it.dest] || DEST_COVER_IMAGES["default"]!;
            return (
              <div
                key={it.id}
                className="group overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition-all hover:shadow-[0_6px_24px_rgba(0,0,0,0.10)] cursor-pointer"
                onClick={() => setActiveId(it.id)}
              >
                {/* Cover image */}
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={coverImg}
                    alt={it.dest}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEST_COVER_IMAGES["default"]!; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  {/* Top badges */}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <StatusPill v={it.status} />
                    <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">{it.duration}</span>
                  </div>
                  {/* Bottom overlay */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/70">{it.dest}</p>
                    <p className="mt-0.5 truncate text-[14px] font-bold text-white leading-tight">{it.subject}</p>
                  </div>
                </div>

                {/* Card body */}
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={it.client} size={26} tone="blue" />
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-semibold text-foreground">{it.client}</p>
                        <p className="text-[11px] text-muted-foreground">{it.pax} pax · {it.ref}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[14px] font-black text-primary">{inr(it.price)}</p>
                      {margin && <p className="text-[10px] font-medium text-success">{Math.round(margin.percentage)}% margin</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
                      {it.template}
                    </span>
                    <span className="text-[11px] text-muted-foreground">· {it.startDate}</span>
                  </div>

                  {margin && <Progress value={margin.amount} max={it.price} tone="green" className="mb-3" />}

                  <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" className="flex-1 h-9" variant="outline" onClick={() => setActiveId(it.id)}>
                      <Eye className="h-3.5 w-3.5" /> View
                    </Button>
                    <Button size="sm" variant="outline" className="h-9 w-9 p-0" title="Edit" onClick={() => setEditingId(it.id)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="outline" className="h-9 w-9 p-0" disabled={!it.phone} title="WhatsApp" onClick={(event) => askWhatsApp({ name: it.client, phone: it.phone, message: `Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.` }, event.currentTarget)}>
                      <MessageCircle className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="outline" className="h-9 w-9 p-0" title="Duplicate" onClick={() => void duplicate(it)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full grid place-items-center rounded-[20px] border border-dashed border-border bg-card py-16 text-sm text-muted-foreground">
              <Map className="mb-2 h-7 w-7 opacity-30" />
              <p>No itineraries match your filters.</p>
            </div>
          )}
        </div>
        </div>
      )}

      {activeItem && (
        <DetailDrawer itn={activeItem} open={!!activeId} onClose={() => { setActiveId(null); setCreatedQuote(null); }}
          onEdit={() => { setEditingId(activeId); setActiveId(null); }}
          onCreateQuote={() => { void createQuoteFromItinerary(activeItem); }}
          linkedQuotes={linkedQuotes.filter((quote) => quote.recordId !== createdQuote?.recordId)}
          createdQuote={createdQuote}
          onOpenQuote={openQuotation}
        />
      )}
      {editingItem && (
        <ItineraryWizard initial={editingItem} leadOptions={leadOptions} customerOptions={customerOptions}
          onSave={async (itn) => { await saveItem(itn); setEditingId(null); }}
          trigger={<span />}
        />
      )}
      {leadPreset && (
        <ItineraryWizard
          key={`preset-${leadPreset.id}`}
          preset={leadPreset}
          leadOptions={leadOptions}
          customerOptions={customerOptions}
          onSave={async (itn) => { await saveItem(itn); setLeadPreset(null); }}
          trigger={<span />}
        />
      )}
    </div>
  );
}
