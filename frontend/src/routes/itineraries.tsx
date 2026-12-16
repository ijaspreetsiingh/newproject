import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useRef, type ReactNode } from "react";
import {
  BedDouble,
  Bus,
  Clock,
  Copy,
  Download,
  Eye,
  IndianRupee,
  Mail,
  Map,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Avatar,
  Breadcrumbs,
  Card,
  ConfirmDialog,
  DataTablePro,
  DescriptionList,
  FilterBar,
  LineItemsEditor,
  NativeSelect,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SegmentedControl,
  SkeletonStats,
  SkeletonTable,
  Stat,
  Stats,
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
import { extraNumber, extraString, numericId, formatDateTime } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import type { RecordDto } from "@/lib/api/types";
import { errorMessage } from "@/lib/api/auth";
export const Route = createFileRoute("/itineraries")({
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
  inclusions: string[];
  exclusions: string[];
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
type ItnStatus = "Draft" | "Sent" | "Approved" | "Booked";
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
  createdBy: string;
  createdAt: string;
  status: ItnStatus;
  rating: number;
  days: DayPlan[];
  inclusions: string[];
  exclusions: string[];
  leadRecordId?: string;
  email?: string;
  phone?: string;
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

/* ---------- Day editor ---------- */
function DayEditor({ days, onChange }: { days: DayPlan[]; onChange: (d: DayPlan[]) => void }) {
  const [open, setOpen] = useState<number | null>(1);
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
        meals: "Breakfast & Dinner",
        transport: "Private Innova Crysta",
        activities: "",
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
                <Lbl label="Hotel">
                  <input
                    className={inp}
                    value={d.hotel}
                    onChange={(e) => upd(d.id, { hotel: e.target.value })}
                  />
                </Lbl>
                <Lbl label="Meals">
                  <select
                    className={inp}
                    value={d.meals}
                    onChange={(e) => upd(d.id, { meals: e.target.value })}
                  >
                    {MEALS_OPTIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </Lbl>
                <Lbl label="Transport">
                  <select
                    className={inp}
                    value={d.transport}
                    onChange={(e) => upd(d.id, { transport: e.target.value })}
                  >
                    {TRANSPORT_OPTIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </Lbl>
                <Lbl label="Activities" full>
                  <input
                    className={inp}
                    value={d.activities}
                    onChange={(e) => upd(d.id, { activities: e.target.value })}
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
const STEPS = ["Template", "Basic Details", "Day-wise Plan", "Review & Price"];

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
function ItineraryWizard({
  trigger,
  initial,
  onSave,
  leadOptions,
  customerOptions = [],
}: {
  trigger: ReactNode;
  initial?: Itinerary;
  onSave: (i: Itinerary) => void | Promise<void>;
  leadOptions: ItineraryLeadOption[];
  customerOptions?: ItineraryCustomerOption[];
}) {
  const staffOptions = useStaffOptions();
  const [open, setOpen] = useState(Boolean(initial));
  const [step, setStep] = useState(0);
  const [tpl, setTpl] = useState(initial?.template ?? "");
  const [templateId, setTemplateId] = useState(initial?.templateId ?? "");
  const [templateLoading, setTemplateLoading] = useState(false);
  const [templateError, setTemplateError] = useState("");
  const [planChosen, setPlanChosen] = useState(Boolean(initial));
  const [saving, setSaving] = useState(false);
  const [dest, setDest] = useState(initial?.dest ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [client, setClient] = useState(initial?.client ?? leadOptions[0]?.name ?? "");
  const [selectedLeadId, setSelectedLeadId] = useState(
    initial?.leadRecordId ?? leadOptions[0]?.id ?? "",
  );
  const [pax, setPax] = useState(initial?.pax ?? 2);
  const [startDate, setStartDate] = useState(() => dateInputValue(initial?.startDate));
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [costPrice, setCostPrice] = useState(initial?.costPrice ?? 0);
  const [days, setDays] = useState<DayPlan[]>(initial?.days ?? []);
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
      setPlanChosen(true);
      setTemplateLoading(false);
      setStep(1);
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
        setPlanChosen(true);
      } catch {
        setTemplateError("Could not load template days.");
      }
      setTemplateLoading(false);
      setStep(1);
    }
  }

  const chooseTemplate = (templateIdPicked: string) => {
    const summary = templateList.find((t) => t.id === templateIdPicked);
    if (!summary) return;
    setTemplateId(summary.id);
    setTpl(summary.name);
    setDest(summary.destination);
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
      inclusions: pkg.inclusions ?? [],
      exclusions: pkg.exclusions ?? [],
    }));
    setDays(mapped.length ? mapped : [{
      id: 1, title: "Day 1", desc: "", hotel: "", meals: "", transport: "",
      activities: "", inclusions: [], exclusions: [],
    }]);
    setInclusions(pkg.inclusions ?? []);
    setExclusions(pkg.exclusions ?? []);
    setPlanChosen(true);
    setStep(1);
    toast.success(`"${pkg.name}" imported — review the day plan and customise for this client.`);
  };

  const startCustomPlan = () => {
    setTemplateId("");
    setTpl("Custom itinerary");
    setDest("");
    setPrice(0);
    setCostPrice(0);
    setPax(2);
    setDays([
      {
        id: 1,
        title: "Day 1",
        desc: "",
        hotel: "",
        meals: "",
        transport: "",
        activities: "",
        inclusions: [],
        exclusions: [],
      },
    ]);
    setTemplateError("");
    setPlanChosen(true);
    setStep(1);
  };

  const margin = calculateItineraryMargin(price, costPrice);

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
      template: tpl,
      locations: ROUTES[dest] ?? `${dest} circuit`,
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
    <Sheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setStep(0);
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>{initial ? "Edit Itinerary" : "Create Itinerary"}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <div
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                  step === i
                    ? "bg-primary text-primary-foreground"
                    : step > i
                      ? "bg-success text-white"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {i + 1}
              </div>
              <span
                className={cn(
                  "hidden text-xs sm:block",
                  step === i ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {s}
              </span>
              {i < STEPS.length - 1 && (
                <div className={cn("h-px flex-1", step > i ? "bg-success" : "bg-border")} />
              )}
            </div>
          ))}
        </div>
        <div className="mt-5">
          {step === 0 && (
            <div className="space-y-5">
              {/* ── Agency packages ── */}
              {agencyPackages.length > 0 && (
                <div>
                  <p className="mb-2 text-[13px] font-semibold text-foreground">
                    Start from your agency package
                  </p>
                  <input
                    className="mb-3 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
                    placeholder="Search packages…"
                    value={pkgSearch}
                    onChange={(e) => setPkgSearch(e.target.value)}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    {agencyPackages
                      .filter((p) =>
                        !pkgSearch ||
                        `${p.name} ${p.destination} ${p.type}`.toLowerCase().includes(pkgSearch.toLowerCase()),
                      )
                      .slice(0, 6)
                      .map((p) => (
                        <button
                          key={p.id}
                          onClick={() => choosePackage(p)}
                          className={cn(
                            "rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left transition-colors hover:bg-accent",
                            templateId === `pkg:${p.id}` && "border-primary ring-2 ring-ring/30",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold">{p.name}</p>
                            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                              {p.code}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {p.destination} · {p.duration} · {p.itinerary.length} days
                          </p>
                        </button>
                      ))}
                  </div>
                  <div className="my-4 flex items-center gap-3">
                    <div className="h-px flex-1 bg-border/60" />
                    <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">or choose a catalog template</span>
                    <div className="h-px flex-1 bg-border/60" />
                  </div>
                </div>
              )}

              {/* ── Catalog templates ── */}
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {templateList.map((t) => (
                    <button
                      key={t.id}
                      disabled={templateLoading}
                      onClick={() => void chooseTemplate(t.id)}
                      className={cn(
                        "rounded-[16px] border border-border/70 bg-muted/25 p-4 text-left transition-colors disabled:cursor-wait disabled:opacity-60",
                        templateId === t.id ? "border-primary ring-2 ring-ring/30" : "hover:bg-accent",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold">{t.name}</p>
                        <Pill tone="blue">{t.category || "Template"}</Pill>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">{t.destination}</p>
                      <p className="mt-1 text-xs font-medium text-muted-foreground">
                        {t.totalDays} days suggested
                      </p>
                    </button>
                  ))}
                </div>
                {templateError && <p role="alert" className="text-sm text-destructive">{templateError}</p>}
                {!templateLoading && templateList.length === 0 && (
                  <p className="text-sm text-muted-foreground">No saved plans yet. Start with a custom itinerary.</p>
                )}
                <Button variant="outline" disabled={templateLoading} onClick={startCustomPlan}>
                  Start with a blank itinerary
                </Button>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Lbl label="Subject" full>
                <input
                  className={inp}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Manali Honeymoon — 6 Days"
                />
              </Lbl>
              <Lbl label="Destination">
                <>
                  <input
                    className={inp}
                    value={dest}
                    onChange={(e) => setDest(e.target.value)}
                    placeholder="Choose or enter a destination"
                    autoComplete="off"
                    list="itinerary-destination-options"
                  />
                  <datalist id="itinerary-destination-options">
                    {[...new Set([
                      ...DESTS,
                      ...templateList.map((template) => template.destination),
                    ])]
                      .filter(Boolean)
                      .sort((a, b) => a.localeCompare(b))
                      .map((destination) => (
                        <option key={destination} value={destination} />
                      ))}
                  </datalist>
                </>
              </Lbl>
              {destinationDiffersFromTemplate && selectedTemplate && (
                <p className="rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning sm:col-span-2">
                  This day plan is based on the {selectedTemplate.destination} template. Review
                  routing, hotels and activities for {dest} before sharing.
                </p>
              )}
              <Lbl label="Travel start date">
                <input
                  type="date"
                  className={inp}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Lbl>
              <Lbl label="Client name">
                <input
                  className={inp}
                  value={client}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setClient(nextName);
                    const linkedLead = leadOptions.find((item) => item.id === selectedLeadId);
                    if (linkedLead && linkedLead.name !== nextName) setSelectedLeadId("");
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
                    const lead = leadOptions.find((item) => item.id === e.target.value);
                    setSelectedLeadId(e.target.value);
                    if (lead) {
                      setClient(lead.name);
                      if (lead.destination && lead.destination !== "—") setDest(lead.destination);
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
                {leadOptions.length === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No saved leads yet. You can still create this itinerary for a client.
                  </p>
                )}
              </Lbl>
              <Lbl label="Link existing customer (optional)">
                <select
                  className={inp}
                  onChange={(e) => {
                    const c = customerOptions.find((item) => item.id === e.target.value);
                    if (c) {
                      setClient(c.name);
                      if (c.destination) setDest(c.destination);
                    }
                  }}
                >
                  <option value="">No linked customer</option>
                  {customerOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {customerOptions.length === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No saved customers yet.
                  </p>
                )}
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
            </div>
          )}
          {step === 2 && (
            days.length > 0 ? (
              <DayEditor days={days} onChange={setDays} />
            ) : (
              <p className="text-sm text-muted-foreground">Choose a plan or add a blank itinerary first.</p>
            )
          )}
          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                <h4 className="mb-3 text-sm font-semibold">Review</h4>
                <DescriptionList
                  cols={2}
                  items={[
                    { label: "Subject", value: subject || `${dest} Package` },
                    { label: "Destination", value: dest },
                    { label: "Client", value: client },
                    { label: "Pax", value: `${pax} travellers` },
                    { label: "Duration", value: `${days.length}D / ${days.length - 1}N` },
                    { label: "Template", value: tpl || "Custom itinerary" },
                  ]}
                />
              </div>
              {/* Package-level inclusions / exclusions */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[16px] border border-border/70 bg-success-soft/40 p-4">
                  <div className="flex items-center gap-2 mb-3">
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
                <div className="rounded-[16px] border border-border/70 bg-danger-soft/40 p-4">
                  <div className="flex items-center gap-2 mb-3">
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
                    <p className="text-lg font-bold text-warning">{costPrice > 0 ? inr(costPrice) : "Not entered"}</p>
                  </div>
                  <div className="rounded-lg bg-success-soft p-3">
                    <p className="text-xs text-muted-foreground">Margin</p>
                    <p className="text-lg font-bold text-success">{margin ? inr(margin.amount) : "—"}</p>
                  </div>
                  <div className="rounded-lg bg-info-soft p-3">
                    <p className="text-xs text-muted-foreground">Margin %</p>
                    <p className="text-lg font-bold text-primary">{margin ? `${margin.percentage.toFixed(1)}%` : "—"}</p>
                  </div>
                </div>
                {costPrice <= 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Add the supplier cost to calculate a meaningful margin.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-between gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => (step > 0 ? setStep(step - 1) : setOpen(false))}>
            {step > 0 ? "Back" : "Cancel"}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              disabled={templateLoading || (step === 0 && !planChosen)}
              onClick={() => {
                if (step === 1 && (!dest.trim() || !client.trim() || !startDate || pax < 1)) {
                  toast.error("Complete the destination, client, travel date and traveller count first.");
                  return;
                }
                if (step === 2 && days.length === 0) {
                  toast.error("Add at least one day to the itinerary.");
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
  );
}

/* ---------- Detail drawer ---------- */
const DTABS = ["Overview", "Day-wise Plan", "Pricing", "Documents"];

function DetailDrawer({
  itn,
  open,
  onClose,
  onEdit,
  onCreateQuote,
}: {
  itn: Itinerary;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onCreateQuote: () => void;
}) {
  const [tab, setTab] = useState("Overview");
  const margin = calculateItineraryMargin(itn.price, itn.costPrice);
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="flex flex-wrap items-center gap-2">
            {itn.ref} <StatusPill v={itn.status} /> <Pill tone="blue">{itn.dest}</Pill>
          </SheetTitle>
        </SheetHeader>
        <p className="mt-1 text-sm text-muted-foreground">
          {itn.subject} · {itn.client} · {inr(itn.price)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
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
              if (!itn.email) {
                toast.error("This itinerary has no linked customer email.");
                return;
              }
              const body = `${itn.subject}\n${itn.locations}\n${itn.duration} · ${itn.pax} travellers\n${inr(itn.price)}\n\n${itn.days.map((day) => `${day.title}: ${day.desc}`).join("\n")}`;
              void api
                .post("/mailbox/send", {
                  to: itn.email,
                  subject: `Your ${itn.dest} travel itinerary`,
                  body,
                })
                .then(() => toast.success("Itinerary email queued"))
                .catch((e: unknown) =>
                  toast.error(e instanceof Error ? e.message : "Could not send itinerary email"),
                );
            }}
          >
            <Mail className="h-3.5 w-3.5" />
            Email
          </Button>
          <Button
            size="sm"
            variant="outline"
              disabled={!itn.recordId}
            onClick={() => {
                if (!itn.recordId) {
                  toast.error("Save this itinerary before downloading its PDF.");
                  return;
                }
              void api
                  .download(`/itineraries/pdf/${encodeURIComponent(itn.recordId)}`, `${itn.ref}.pdf`)
                .then(() => toast.success("Itinerary PDF downloaded"))
                .catch((e: unknown) =>
                  toast.error(e instanceof Error ? e.message : "Could not generate itinerary PDF"),
                );
            }}
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </Button>
          <Button size="sm" onClick={onCreateQuote}>
            <Share2 className="h-3.5 w-3.5" />
            Create Quote
          </Button>
        </div>
        <div className="mt-4">
          <TabBar tabs={DTABS} value={tab} onChange={setTab} />
        </div>
        {tab === "Overview" && (
          <DescriptionList
            items={[
              { label: "Ref", value: itn.ref },
              { label: "Client", value: itn.client },
              { label: "Destination", value: itn.dest },
              { label: "Duration", value: itn.duration },
              { label: "Pax", value: `${itn.pax} travellers` },
              { label: "Template", value: itn.template },
              { label: "Dates", value: `${itn.startDate} → ${itn.endDate}` },
              { label: "Route", value: itn.locations },
              { label: "Created By", value: itn.createdBy },
              { label: "Status", value: <StatusPill v={itn.status} /> },
              { label: "Rating", value: "⭐".repeat(itn.rating) },
            ]}
          />
        )}
        {tab === "Day-wise Plan" && (
          <div className="space-y-3">
            {/* Package-level inclusions / exclusions */}
            {(itn.inclusions?.length > 0 || itn.exclusions?.length > 0) && (
              <div className="grid gap-3 sm:grid-cols-2 mb-4">
                {itn.inclusions?.length > 0 && (
                  <div className="rounded-[14px] border border-success/30 bg-success-soft/40 p-3">
                    <div className="flex items-center gap-1.5 mb-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      <p className="text-xs font-semibold text-success">Inclusions</p>
                    </div>
                    <ul className="space-y-1">
                      {itn.inclusions.map((inc, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-foreground">
                          <span className="mt-0.5 text-success">✓</span>{inc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {itn.exclusions?.length > 0 && (
                  <div className="rounded-[14px] border border-destructive/30 bg-danger-soft/40 p-3">
                    <div className="flex items-center gap-1.5 mb-2">
                      <XCircle className="h-3.5 w-3.5 text-destructive" />
                      <p className="text-xs font-semibold text-destructive">Exclusions</p>
                    </div>
                    <ul className="space-y-1">
                      {itn.exclusions.map((exc, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-foreground">
                          <span className="mt-0.5 text-destructive">✕</span>{exc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {itn.days.map((d) => (
              <div key={d.id} className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                    D{d.id}
                  </div>
                  <p className="text-sm font-semibold">{d.title}</p>
                </div>
                <p className="mb-2 text-xs text-muted-foreground">{d.desc}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 rounded bg-muted px-2 py-1.5">
                    <BedDouble className="h-3.5 w-3.5 text-muted-foreground" />
                    {d.hotel}
                  </div>
                  <div className="flex items-center gap-1.5 rounded bg-muted px-2 py-1.5">
                    <Bus className="h-3.5 w-3.5 text-muted-foreground" />
                    {d.transport}
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 rounded bg-muted px-2 py-1.5">
                    <Star className="h-3.5 w-3.5 text-muted-foreground" />
                    {d.activities}
                  </div>
                </div>
                {/* Per-day inclusions / exclusions */}
                {((d.inclusions?.length ?? 0) > 0 || (d.exclusions?.length ?? 0) > 0) && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {(d.inclusions?.length ?? 0) > 0 && (
                      <div className="rounded bg-success-soft/40 px-2 py-1.5">
                        <p className="mb-1 text-[10px] font-semibold uppercase text-success">Included</p>
                        {d.inclusions!.filter(Boolean).map((inc, i) => (
                          <p key={i} className="text-[11px] text-foreground">✓ {inc}</p>
                        ))}
                      </div>
                    )}
                    {(d.exclusions?.length ?? 0) > 0 && (
                      <div className="rounded bg-danger-soft/40 px-2 py-1.5">
                        <p className="mb-1 text-[10px] font-semibold uppercase text-destructive">Excluded</p>
                        {d.exclusions!.filter(Boolean).map((exc, i) => (
                          <p key={i} className="text-[11px] text-foreground">✕ {exc}</p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {tab === "Pricing" && (
          <div className="space-y-4">
            <DescriptionList
              items={[
                {
                  label: "Selling Price",
                  value: <span className="font-bold text-primary">{inr(itn.price)}</span>,
                },
                { label: "Cost Price", value: margin ? inr(itn.costPrice) : "Not entered" },
                { label: "Gross Margin", value: margin ? inr(margin.amount) : "—" },
                { label: "Margin %", value: margin ? `${margin.percentage.toFixed(1)}%` : "—" },
              ]}
            />
            {margin ? (
              <Progress value={margin.amount} max={itn.price} tone="green" showLabel />
            ) : (
              <p className="text-sm text-muted-foreground">
                Enter supplier cost to calculate the itinerary margin.
              </p>
            )}
          </div>
        )}
        {tab === "Documents" && (
          <div className="space-y-2">
            {["Itinerary PDF", "Hotel Voucher", "Transport Voucher", "Quote PDF"].map((d) => (
              <div
                key={d}
                className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm hover:bg-muted/40"
              >
                <Map className="h-4 w-4 text-primary" />
                <span className="flex-1">{d}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (d === "Itinerary PDF") {
                      if (!itn.recordId) {
                        toast.error("Save this itinerary before downloading its PDF.");
                        return;
                      }
                      void api
                        .download(
                          `/itineraries/pdf/${encodeURIComponent(itn.recordId)}`,
                          `${itn.ref}.pdf`,
                        )
                        .then(() => toast.success("Itinerary PDF downloaded"))
                        .catch((error: unknown) =>
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Could not download itinerary PDF",
                          ),
                        );
                    } else {
                      toast.info(
                        `${d} is created from a confirmed booking. No such document is attached to this itinerary yet.`,
                      );
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(event) => {
                    if (!itn.phone) {
                      toast.error("Add a valid customer phone number before sharing");
                      return;
                    }
                    askWhatsApp(
                      {
                        name: itn.client,
                        phone: itn.phone,
                        message: `Hello ${itn.client}, your ${d.toLowerCase()} for ${itn.dest} (${itn.ref}) is ready. Please review the itinerary in your email or CRM link.`,
                      },
                      event.currentTarget,
                    );
                  }}
                >
                  <Share2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Backend ↔ screen adapter ---------- */
function recordToItinerary(record: RecordDto): Itinerary {
  const extra = record.extra ?? {};
  const days = Array.isArray(extra["itineraryDays"]) ? (extra["itineraryDays"] as DayPlan[]) : [];
  const nights = extraNumber(record, "nights", days.length > 1 ? days.length - 1 : 0);
  const price = typeof record.amount === "number" ? record.amount : extraNumber(record, "price", 0);
  const costPrice = extraNumber(record, "costPrice", 0);
  return {
    id: numericId(record.id),
    recordId: record.id,
    templateId: extraString(record, "templateId", undefined),
    ref: record.reference || `ITN-${record.id.slice(-4).toUpperCase()}`,
    subject: record.detail || record.name,
    client: record.name,
    dest: record.destination || extraString(record, "dest", "—"),
    duration: extraString(record, "duration", nights ? `${nights + 1}D / ${nights}N` : "—"),
    nights,
    pax: typeof record.pax === "number" ? record.pax : extraNumber(record, "pax", 1),
    startDate: extraString(record, "startDate", record.date?.slice(0, 10) ?? "—"),
    endDate: extraString(record, "endDate", "—"),
    price,
    costPrice,
    template: extraString(record, "template", "Custom"),
    locations: extraString(record, "locations", "—"),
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
      templateId: itn.templateId ?? "",
      locations: itn.locations,
      rating: itn.rating,
      dest: itn.dest,
      itineraryDays: itn.days,
      inclusions: itn.inclusions ?? [],
      exclusions: itn.exclusions ?? [],
      sourceLeadId: itn.leadRecordId ?? "",
    },
  };
}

/* ---------- Main page ---------- */
const STATUS_TABS = ["All", "Draft", "Sent", "Approved", "Booked"];
const VIEW_OPTS = [
  { value: "table" as const, label: "Table" },
  { value: "cards" as const, label: "Cards" },
];

function Itineraries() {
  const staffOptions = useStaffOptions();
  const itnQuery = useModuleRecords("itineraries", { pageSize: 500 });
  const createItn = useCreateRecord("itineraries");
  const updateItn = useUpdateRecord("itineraries");
  const deleteItn = useDeleteRecord("itineraries");
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const customersQuery = useModuleRecords("customers", { pageSize: 500 });
  const createQuote = useCreateRecord("quotations");

  const items = useMemo<Itinerary[]>(
    () => (itnQuery.data?.items ?? []).map(recordToItinerary),
    [itnQuery.data],
  );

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
  const [activeId, setActiveId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const filtered = items.filter(
    (it) =>
      (tab === "All" || it.status === tab) &&
      (fDest === "All destinations" || it.dest === fDest) &&
      (fStaff === "All staff" || it.createdBy === fStaff) &&
      (!q || (it.subject + it.client + it.dest + it.ref).toLowerCase().includes(q.toLowerCase())),
  );

  const totalValue = items.reduce((s, i) => s + i.price, 0);
  const costedItems = items.filter((item) => calculateItineraryMargin(item.price, item.costPrice));
  const totalMargin = costedItems.reduce(
    (sum, item) => sum + calculateItineraryMargin(item.price, item.costPrice)!.amount,
    0,
  );
  const costedValue = costedItems.reduce((sum, item) => sum + item.price, 0);
  const booked = items.filter((i) => i.status === "Booked").length;
  const approved = items.filter((i) => i.status === "Approved").length;
  const avgMarginPct = costedValue > 0 ? Math.round((totalMargin / costedValue) * 100) : null;
  const marginSummary = avgMarginPct === null ? "Margin pending" : `${avgMarginPct}% avg margin`;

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
          amount: itn.price,
          currency: "INR",
          status: "Draft",
          pax: itn.pax,
          email: itn.email ?? "",
          phone: itn.phone ?? "",
          extra: {
            sourceItineraryId: itn.recordId,
            sourceItineraryRef: itn.ref,
            sourceLeadId: itn.leadRecordId,
            items: [
              {
                id: 1,
                desc: `${itn.subject} · ${itn.duration}`,
                hsn: "",
                qty: 1,
                unit: "Package",
                rate: itn.price,
                discount: 0,
                tax: 0,
              },
            ],
            itineraryDays: itn.days,
            inclusions: [],
            exclusions: [],
            advancePct: 50,
            terms:
              "Price subject to supplier availability. Booking is confirmed after payment and supplier confirmation.",
          },
        },
      });
      const quote = result.target;
      await Promise.allSettled([itnQuery.refetch()]);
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

  const cols: ProCol<Itinerary>[] = [
    {
      key: "ref",
      label: "Ref / Subject",
      render: (it) => (
        <div>
          <p className="font-semibold text-primary">{it.ref}</p>
          <p className="max-w-[200px] truncate text-xs text-muted-foreground">{it.subject}</p>
        </div>
      ),
      sortValue: (it) => it.ref,
    },
    {
      key: "client",
      label: "Client",
      render: (it) => (
        <div className="flex items-center gap-2">
          <Avatar name={it.client} size={28} tone="blue" />
          <p className="font-medium">{it.client}</p>
        </div>
      ),
      sortValue: (it) => it.client,
    },
    {
      key: "dest",
      label: "Destination",
      render: (it) => <Pill tone="blue">{it.dest}</Pill>,
      sortValue: (it) => it.dest,
    },
    {
      key: "duration",
      label: "Duration",
      render: (it) => (
        <div>
          <p className="text-sm font-medium">{it.duration}</p>
          <p className="text-xs text-muted-foreground">{it.pax} pax</p>
        </div>
      ),
      sortValue: (it) => it.nights,
    },
    {
      key: "price",
      label: "Price",
      align: "right",
      render: (it) => <span className="font-semibold">{inr(it.price)}</span>,
      sortValue: (it) => it.price,
    },
    {
      key: "margin",
      label: "Margin",
      align: "right",
      render: (it) => {
        const margin = calculateItineraryMargin(it.price, it.costPrice);
        return (
          <span className={cn("font-medium", margin ? "text-success" : "text-muted-foreground")}>
            {margin ? `${Math.round(margin.percentage)}%` : "Not entered"}
          </span>
        );
      },
      sortValue: (it) =>
        calculateItineraryMargin(it.price, it.costPrice)?.amount ?? Number.NEGATIVE_INFINITY,
    },
    {
      key: "template",
      label: "Template",
      render: (it) => <Pill tone="violet">{it.template}</Pill>,
      sortValue: (it) => it.template,
    },
    {
      key: "createdAt",
      label: "Created",
      render: (it) => <span className="text-xs text-muted-foreground">{it.createdAt}</span>,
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
      label: "",
      hideable: false,
      render: (it) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            title="View"
            onClick={() => setActiveId(it.id)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            title="Duplicate"
            onClick={() => void duplicate(it)}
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

  return (
    <div>
      <Breadcrumbs items={[{ label: "Travel Desk" }, { label: "Itineraries" }]} />
      {itnQuery.isLoading && <SkeletonStats count={4} />}
      {itnQuery.isError && (
        <div role="alert" className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load itineraries:{" "}
          {itnQuery.error instanceof Error ? itnQuery.error.message : "Please try again."}
        </div>
      )}
      <PageHeader
        title="Itineraries"
        subtitle={`${items.length} itineraries · ${inr(totalValue)} portfolio value · ${marginSummary}`}
        tutorials={[
          { title: "Create an itinerary", body: "Click 'Create Itinerary', pick a template, fill client details, edit day-wise plan, then set pricing and save." },
          { title: "Generate from package", body: "In Step 1 (Template), select a template to auto-fill the number of days and activities for the destination." },
          { title: "Add inclusions & exclusions", body: "In Step 4 (Review & Price), add what's included and excluded in the package so customers see it in the portal." },
          { title: "Share with customer", body: "Open any itinerary, then use WhatsApp or Email button to send a preview link. PDF download is also available." },
          { title: "Convert to quotation", body: "Open an itinerary and click 'Create Quote' — it auto-fills client details, pricing, and day plan into a new quotation." },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportItineraries(filtered)}>
              <Download className="h-4 w-4" />
              Export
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

      {!itnQuery.isLoading && (
        <Stats cols={4}>
          <Stat label="Total Itineraries" value={items.length} sub="Across all statuses" icon={<Map className="h-5 w-5" />} tone="blue" />
          <Stat label="Approved" value={approved} sub="Awaiting booking" icon={<Users className="h-5 w-5" />} tone="green" />
          <Stat label="Booked" value={booked} sub="Converted to bookings" icon={<Users className="h-5 w-5" />} tone="violet" />
          <Stat label="Portfolio Value" value={inr(totalValue)} sub={marginSummary} icon={<IndianRupee className="h-5 w-5" />} tone="orange" />
        </Stats>
      )}

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5">
          <SegmentedControl options={VIEW_OPTS} value={view} onChange={setView} />
          <div className="flex flex-1 flex-wrap justify-end gap-1">
            {STATUS_TABS.map((s) => {
              const count = s === "All" ? items.length : items.filter((i) => i.status === s).length;
              return (
                <button
                  key={s}
                  onClick={() => setTab(s)}
                  aria-pressed={tab === s}
                  className={
                    "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors min-h-[36px] " +
                    (tab === s
                      ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  {s} ({count})
                </button>
              );
            })}
          </div>
        </div>
        <FilterBar
          flush
          right={
            <>
              <Button size="sm" variant="outline" onClick={() => { setQ(""); setFDest("All destinations"); setFStaff("All staff"); }}>
                <RotateCcw className="h-4 w-4" />
                Clear
              </Button>
              <Button size="sm" variant="outline" onClick={() => { localStorage.setItem("crm:itineraries:saved-view", JSON.stringify({ q, fDest, fStaff, tab })); toast.success("Itinerary view saved on this device"); }}>
                <Save className="h-4 w-4" />
                Save view
              </Button>
            </>
          }
        >
          <SearchBox placeholder="Search by ref, subject, client, destination..." value={q} onChange={setQ} />
          <NativeSelect value={fDest} onChange={setFDest} options={["All destinations", ...DESTS]} />
          <NativeSelect value={fStaff} onChange={setFStaff} options={["All staff", ...staffOptions]} />
        </FilterBar>
      </div>

      {itnQuery.isLoading ? (
        <SkeletonTable rows={8} cols={6} />
      ) : view === "table" ? (
        <DataTablePro<Itinerary>
          cols={cols}
          rows={filtered}
          getRowId={(it) => it.id}
          onRowClick={(it) => setActiveId(it.id)}
          label="itineraries"
          empty="No itineraries match your filters."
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((it) => {
            const margin = calculateItineraryMargin(it.price, it.costPrice);
            return (
              <Card key={it.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-primary">{it.ref}</p>
                    <p className="truncate text-sm font-medium">{it.subject}</p>
                  </div>
                  <StatusPill v={it.status} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Pill tone="blue">{it.dest}</Pill>
                  <Pill tone="violet">{it.duration}</Pill>
                  <Pill tone="gray">{it.pax} pax</Pill>
                </div>
                <p className="mt-2 text-xs text-muted-foreground truncate">{it.client}</p>
                <div className="mt-auto space-y-1 pt-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{margin ? `Margin ${Math.round(margin.percentage)}%` : "Margin not entered"}</span>
                    <span className="font-bold text-foreground">{inr(it.price)}</span>
                  </div>
                  {margin && <Progress value={margin.amount} max={it.price} tone="green" />}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" className="flex-1 min-h-[44px]" variant="outline" onClick={() => setActiveId(it.id)}>
                      <Eye className="h-3.5 w-3.5" /> View
                    </Button>
                    <Button size="sm" variant="outline" className="min-h-[44px]" disabled={!it.phone} aria-label="Share on WhatsApp" onClick={(event) => askWhatsApp({ name: it.client, phone: it.phone, message: `Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.` }, event.currentTarget)}>
                      <MessageCircle className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="outline" className="min-h-[44px]" aria-label="Duplicate itinerary" onClick={() => void duplicate(it)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {activeItem && (
        <DetailDrawer itn={activeItem} open={!!activeId} onClose={() => setActiveId(null)}
          onEdit={() => { setEditingId(activeId); setActiveId(null); }}
          onCreateQuote={() => { void createQuoteFromItinerary(activeItem); }}
        />
      )}
      {editingItem && (
        <ItineraryWizard initial={editingItem} leadOptions={leadOptions} customerOptions={customerOptions}
          onSave={async (itn) => { await saveItem(itn); setEditingId(null); }}
          trigger={<span />}
        />
      )}
    </div>
  );
}
