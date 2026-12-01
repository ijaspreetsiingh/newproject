import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  Building2,
  Car,
  Download,
  ListChecks,
  Pencil,
  Plus,
  Power,
  Trash2,
  UploadCloud,
  X,
  Users,
  IndianRupee,
  TrendingUp,
  FileText,
  CreditCard,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Breadcrumbs,
  Card,
  ConfirmDialog,
  DataTable,
  DescriptionList,
  FormDrawer,
  IconBtn,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SkeletonTable,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  Toolbar,
  meta,
  type Col,
  type Section,
} from "@/components/crm/kit";
import { DESTS, inr } from "@/lib/crm-data";
import { usePersistentValue, useModuleRecords, useCreateRecord } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import {
  bulkListingHeaders,
  bulkListingSample,
  parseListingCsv,
  type BulkListingTab,
} from "@/lib/master-listing-import";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RecordDto } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/master-listings")({
  head: () =>
    meta(
      "Master Listings",
      "Maintain reusable hotel, transport and activity master data for fast itinerary building.",
    ),
  component: MasterListings,
});

type HotelRow = {
  id: number;
  name: string;
  city: string;
  category: string;
  roomType: string;
  price: number;
  status: string;
};
type TransportRow = {
  id: number;
  vehicle: string;
  seats: number;
  ac: string;
  perKm: number;
  city: string;
  status: string;
};
type ActivityRow = {
  id: number;
  name: string;
  city: string;
  duration: string;
  price: number;
  status: string;
};
type ListingVals = {
  name?: string;
  city?: string;
  category?: string;
  roomType?: string;
  price?: string;
  vehicle?: string;
  seats?: string;
  ac?: string;
  perKm?: string;
  duration?: string;
  status?: string;
};

const HOTELS: HotelRow[] = [
  {
    id: 1,
    name: "Manali Grand Resort",
    city: "Manali",
    category: "5 Star",
    roomType: "Deluxe Room",
    price: 4500,
    status: "Active",
  },
  {
    id: 2,
    name: "River View Cottages",
    city: "Manali",
    category: "Resort",
    roomType: "Cottage",
    price: 3200,
    status: "Active",
  },
  {
    id: 3,
    name: "Himalayan Inn",
    city: "Shimla",
    category: "3 Star",
    roomType: "Super Deluxe",
    price: 2600,
    status: "Inactive",
  },
  {
    id: 4,
    name: "Backwater Retreat",
    city: "Kerala",
    category: "4 Star",
    roomType: "Houseboat",
    price: 6800,
    status: "Active",
  },
];

const TRANSPORTS: TransportRow[] = [
  {
    id: 1,
    vehicle: "Innova Crysta",
    seats: 7,
    ac: "AC",
    perKm: 18,
    city: "Manali",
    status: "Active",
  },
  {
    id: 2,
    vehicle: "Tempo Traveller",
    seats: 17,
    ac: "AC",
    perKm: 26,
    city: "Delhi",
    status: "Active",
  },
  { id: 3, vehicle: "Swift Dzire", seats: 4, ac: "AC", perKm: 12, city: "Goa", status: "Inactive" },
  { id: 4, vehicle: "Volvo Bus", seats: 45, ac: "AC", perKm: 32, city: "Shimla", status: "Active" },
];

const ACTIVITIES: ActivityRow[] = [
  {
    id: 1,
    name: "Solang Valley Paragliding",
    city: "Manali",
    duration: "2 Hours",
    price: 2500,
    status: "Active",
  },
  {
    id: 2,
    name: "River Rafting",
    city: "Kullu",
    duration: "3 Hours",
    price: 1200,
    status: "Active",
  },
  {
    id: 3,
    name: "Scuba Diving",
    city: "Andaman",
    duration: "4 Hours",
    price: 4500,
    status: "Active",
  },
  {
    id: 4,
    name: "Houseboat Sunset Cruise",
    city: "Kerala",
    duration: "90 Mins",
    price: 1800,
    status: "Inactive",
  },
];

const TYPE_DEFAULT: Record<string, string[]> = {
  Hotels: ["Budget", "3 Star", "4 Star", "5 Star", "Resort", "Homestay"],
  Transports: ["Sedan", "SUV", "Tempo Traveller", "Volvo Bus", "Luxury"],
  Activities: ["Adventure", "Sightseeing", "Water Sports", "Cultural", "Trekking"],
};

const iconCls =
  "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground";

function listingSections(tab: string, v: ListingVals): Section[] {
  if (tab === "Hotels")
    return [
      {
        title: "Hotel Details",
        fields: [
          { label: "Hotel Name", full: true, ...(v.name !== undefined ? { value: v.name } : {}) },
          {
            label: "City",
            type: "select",
            options: DESTS,
            ...(v.city !== undefined ? { value: v.city } : {}),
          },
          {
            label: "Category",
            type: "select",
            options: TYPE_DEFAULT["Hotels"] ?? [],
            ...(v.category !== undefined ? { value: v.category } : {}),
          },
          { label: "Room Type", ...(v.roomType !== undefined ? { value: v.roomType } : {}) },
          {
            label: "Price / Night (₹)",
            type: "number",
            ...(v.price !== undefined ? { value: v.price } : {}),
          },
          {
            label: "Status",
            type: "select",
            options: ["Active", "Inactive"],
            ...(v.status !== undefined ? { value: v.status } : {}),
          },
          { label: "Amenities", type: "textarea", full: true },
        ],
      },
    ];
  if (tab === "Transports")
    return [
      {
        title: "Transport Details",
        fields: [
          { label: "Vehicle Type", ...(v.vehicle !== undefined ? { value: v.vehicle } : {}) },
          {
            label: "City",
            type: "select",
            options: DESTS,
            ...(v.city !== undefined ? { value: v.city } : {}),
          },
          { label: "Seats", type: "number", ...(v.seats !== undefined ? { value: v.seats } : {}) },
          {
            label: "AC",
            type: "select",
            options: ["AC", "Non-AC"],
            ...(v.ac !== undefined ? { value: v.ac } : {}),
          },
          {
            label: "Per KM Rate (₹)",
            type: "number",
            ...(v.perKm !== undefined ? { value: v.perKm } : {}),
          },
          {
            label: "Status",
            type: "select",
            options: ["Active", "Inactive"],
            ...(v.status !== undefined ? { value: v.status } : {}),
          },
          { label: "Notes", type: "textarea", full: true },
        ],
      },
    ];
  return [
    {
      title: "Activity Details",
      fields: [
        { label: "Activity Name", full: true, ...(v.name !== undefined ? { value: v.name } : {}) },
        {
          label: "City",
          type: "select",
          options: DESTS,
          ...(v.city !== undefined ? { value: v.city } : {}),
        },
        { label: "Duration", ...(v.duration !== undefined ? { value: v.duration } : {}) },
        {
          label: "Price / Person (₹)",
          type: "number",
          ...(v.price !== undefined ? { value: v.price } : {}),
        },
        {
          label: "Status",
          type: "select",
          options: ["Active", "Inactive"],
          ...(v.status !== undefined ? { value: v.status } : {}),
        },
        { label: "Description", type: "textarea", full: true },
      ],
    },
  ];
}

type RowHandlers<T> = {
  update: (row: T, values: Record<string, string>) => void;
  toggle: (row: T) => void;
  remove: (row: T) => void;
};

function textOr(values: Record<string, string>, key: string, fallback: string): string {
  const value = (values[key] ?? "").trim();
  return value || fallback;
}

function numberOr(values: Record<string, string>, key: string, fallback: number): number {
  const raw = (values[key] ?? "").trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function rowActions(
  tab: string,
  v: ListingVals,
  handlers: {
    onUpdate: (values: Record<string, string>) => void;
    onToggle: () => void;
    onDelete: () => void;
  },
) {
  return (
    <div className="flex gap-1">
      <FormDrawer
        title="Edit Listing"
        submit="Update Listing"
        sections={listingSections(tab, v)}
        onSubmit={handlers.onUpdate}
        trigger={
          <button className={iconCls} title="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </button>
        }
      />
      <IconBtn title="Toggle listing status" onClick={handlers.onToggle}>
        <Power className="h-3.5 w-3.5" />
      </IconBtn>
      <IconBtn title="Delete listing" onClick={handlers.onDelete}>
        <Trash2 className="h-3.5 w-3.5" />
      </IconBtn>
    </div>
  );
}

function hotelCols(handlers: RowHandlers<HotelRow>): Col<HotelRow>[] {
  return [
    {
      key: "name",
      label: "Hotel Name",
      render: (r) => <span className="font-medium text-foreground">{r.name}</span>,
    },
    { key: "city", label: "City", render: (r) => <Pill tone="blue">{r.city}</Pill> },
    { key: "category", label: "Category", render: (r) => r.category },
    { key: "roomType", label: "Room Type", render: (r) => r.roomType },
    {
      key: "price",
      label: "Price / Night",
      render: (r) => <span className="font-semibold">{inr(r.price)}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    {
      key: "act",
      label: "Actions",
      render: (r) =>
        rowActions(
          "Hotels",
          {
            name: r.name,
            city: r.city,
            category: r.category,
            roomType: r.roomType,
            price: String(r.price),
            status: r.status,
          },
          {
            onUpdate: (values) =>
              handlers.update(r, {
                ...values,
                name: textOr(values, "Hotel Name", r.name),
                city: textOr(values, "City", r.city),
                category: textOr(values, "Category", r.category),
                roomType: textOr(values, "Room Type", r.roomType),
                price: String(numberOr(values, "Price / Night (₹)", r.price)),
                status: textOr(values, "Status", r.status),
              }),
            onToggle: () => handlers.toggle(r),
            onDelete: () => handlers.remove(r),
          },
        ),
    },
  ];
}

function transportCols(handlers: RowHandlers<TransportRow>): Col<TransportRow>[] {
  return [
    {
      key: "vehicle",
      label: "Vehicle Type",
      render: (r) => <span className="font-medium text-foreground">{r.vehicle}</span>,
    },
    { key: "city", label: "City", render: (r) => <Pill tone="blue">{r.city}</Pill> },
    { key: "seats", label: "Seats", render: (r) => r.seats },
    {
      key: "ac",
      label: "AC",
      render: (r) => <Pill tone={r.ac === "AC" ? "green" : "gray"}>{r.ac}</Pill>,
    },
    {
      key: "perKm",
      label: "Per KM Rate",
      render: (r) => <span className="font-semibold">{inr(r.perKm)}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    {
      key: "act",
      label: "Actions",
      render: (r) =>
        rowActions(
          "Transports",
          {
            vehicle: r.vehicle,
            city: r.city,
            seats: String(r.seats),
            ac: r.ac,
            perKm: String(r.perKm),
            status: r.status,
          },
          {
            onUpdate: (values) => handlers.update(r, values),
            onToggle: () => handlers.toggle(r),
            onDelete: () => handlers.remove(r),
          },
        ),
    },
  ];
}

function activityCols(handlers: RowHandlers<ActivityRow>): Col<ActivityRow>[] {
  return [
    {
      key: "name",
      label: "Activity & Tour",
      render: (r) => <span className="font-medium text-foreground">{r.name}</span>,
    },
    { key: "city", label: "City", render: (r) => <Pill tone="blue">{r.city}</Pill> },
    { key: "duration", label: "Duration", render: (r) => r.duration },
    {
      key: "price",
      label: "Price / Person",
      render: (r) => <span className="font-semibold">{inr(r.price)}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    {
      key: "act",
      label: "Actions",
      render: (r) =>
        rowActions(
          "Activities",
          {
            name: r.name,
            city: r.city,
            duration: r.duration,
            price: String(r.price),
            status: r.status,
          },
          {
            onUpdate: (values) => handlers.update(r, values),
            onToggle: () => handlers.toggle(r),
            onDelete: () => handlers.remove(r),
          },
        ),
    },
  ];
}

function MasterListings() {
  const [tab, setTab] = useState("Hotels");
  const [q, setQ] = useState("");
  const [hotels, setHotels] = usePersistentValue<HotelRow[]>("master-listings", "hotels", HOTELS);
  const [transports, setTransports] = usePersistentValue<TransportRow[]>(
    "master-listings",
    "transports",
    TRANSPORTS,
  );
  const [activities, setActivities] = usePersistentValue<ActivityRow[]>(
    "master-listings",
    "activities",
    ACTIVITIES,
  );

  const nextId = (rows: { id: number }[]) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const hot = hotels.filter((r) =>
    (r.name + r.city + r.category).toLowerCase().includes(q.toLowerCase()),
  );
  const trn = transports.filter((r) =>
    (r.vehicle + r.city).toLowerCase().includes(q.toLowerCase()),
  );
  const act = activities.filter((r) => (r.name + r.city).toLowerCase().includes(q.toLowerCase()));
  const totalItems = hotels.length + transports.length + activities.length;

  const addListing = (values: Record<string, string>) => {
    if (tab === "Hotels") {
      const name = textOr(values, "Hotel Name", "");
      if (!name) {
        toast.error("Hotel name is required");
        return;
      }
      setHotels((prev) => [
        {
          id: nextId(prev),
          name,
          city: textOr(values, "City", DESTS[0] ?? "Manali"),
          category: textOr(values, "Category", "3 Star"),
          roomType: textOr(values, "Room Type", "Deluxe Room"),
          price: numberOr(values, "Price / Night (₹)", 0),
          status: textOr(values, "Status", "Active"),
        },
        ...prev,
      ]);
    } else if (tab === "Transports") {
      const vehicle = textOr(values, "Vehicle Type", "");
      if (!vehicle) {
        toast.error("Vehicle type is required");
        return;
      }
      setTransports((prev) => [
        {
          id: nextId(prev),
          vehicle,
          city: textOr(values, "City", DESTS[0] ?? "Manali"),
          seats: numberOr(values, "Seats", 4),
          ac: textOr(values, "AC", "AC"),
          perKm: numberOr(values, "Per KM Rate (₹)", 0),
          status: textOr(values, "Status", "Active"),
        },
        ...prev,
      ]);
    } else {
      const name = textOr(values, "Activity Name", "");
      if (!name) {
        toast.error("Activity name is required");
        return;
      }
      setActivities((prev) => [
        {
          id: nextId(prev),
          name,
          city: textOr(values, "City", DESTS[0] ?? "Manali"),
          duration: textOr(values, "Duration", "2 Hours"),
          price: numberOr(values, "Price / Person (₹)", 0),
          status: textOr(values, "Status", "Active"),
        },
        ...prev,
      ]);
    }
    toast.success("Listing created");
  };

  return (
    <div>
      <Breadcrumbs items={[{ label: "Manage" }, { label: "Master Listings" }]} />
      <PageHeader
        title="Master Listings"
        subtitle="Reusable inventory for hotels, transports and activities."
        tutorials={[
          { title: "Add a hotel", body: "Click 'Add Listing' under Hotels tab, fill name, city, room type and rate. It will be selectable when building itineraries." },
          { title: "Manage transport options", body: "Switch to Transports tab and add vehicles with per-km rates. These auto-populate in the day editor." },
          { title: "Supplier rate cards", body: "Scroll to the Supplier Panel below — add suppliers, set rate cards and allotments, raise POs against bookings." },
          { title: "Bulk upload", body: "Use the Bulk Upload button to import multiple listings from a CSV file at once." },
        ]}
      />
      <Stats>
        <Stat
          label="Hotels Inventory"
          value={String(hotels.length)}
          icon={<Building2 className="h-5 w-5" />}
        />
        <Stat
          label="Transport Options"
          value={String(transports.length)}
          tone="violet"
          icon={<Car className="h-5 w-5" />}
        />
        <Stat
          label="Activities & Tours"
          value={String(activities.length)}
          tone="orange"
          icon={<Activity className="h-5 w-5" />}
        />
        <Stat
          label="Total Master Items"
          value={String(totalItems)}
          tone="green"
          icon={<ListChecks className="h-5 w-5" />}
        />
      </Stats>
      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar
            className="mb-0"
            tabs={["Hotels", "Transports", "Activities"]}
            value={tab}
            onChange={setTab}
          />
        </div>
        <Toolbar flush>
          <SearchBox
            placeholder={`Search ${tab.toLowerCase()} by name or city...`}
            value={q}
            onChange={setQ}
          />
          <ManageTypesModal
            key={tab}
            tab={tab}
            trigger={
              <Button variant="outline" size="sm">
                <ListChecks className="h-4 w-4" />
                Manage Types
              </Button>
            }
          />
          <BulkUploadModal
            tab={tab}
            trigger={
              <Button variant="outline" size="sm">
                <UploadCloud className="h-4 w-4" />
                Bulk Upload
              </Button>
            }
          />
          <FormDrawer
            title="Add Listing"
            submit="Create Listing"
            sections={listingSections(tab, {})}
            onSubmit={addListing}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Add Listing
              </Button>
            }
          />
        </Toolbar>
      </div>
      {tab === "Hotels" && (
        <DataTable<HotelRow>
          cols={hotelCols({
            update: (row, values) =>
              setHotels((prev) =>
                prev.map((item) =>
                  item.id === row.id
                    ? {
                        ...item,
                        name: textOr(values, "Hotel Name", item.name),
                        city: textOr(values, "City", item.city),
                        category: textOr(values, "Category", item.category),
                        roomType: textOr(values, "Room Type", item.roomType),
                        price: numberOr(values, "Price / Night (₹)", item.price),
                        status: textOr(values, "Status", item.status),
                      }
                    : item,
                ),
              ),
            toggle: (row) =>
              setHotels((prev) =>
                prev.map((item) =>
                  item.id === row.id
                    ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" }
                    : item,
                ),
              ),
            remove: (row) => setHotels((prev) => prev.filter((item) => item.id !== row.id)),
          })}
          rows={hot}
          label="hotel listings"
        />
      )}
      {tab === "Transports" && (
        <DataTable<TransportRow>
          cols={transportCols({
            update: (row, values) =>
              setTransports((prev) =>
                prev.map((item) =>
                  item.id === row.id
                    ? {
                        ...item,
                        vehicle: textOr(values, "Vehicle Type", item.vehicle),
                        city: textOr(values, "City", item.city),
                        seats: numberOr(values, "Seats", item.seats),
                        ac: textOr(values, "AC", item.ac),
                        perKm: numberOr(values, "Per KM Rate (₹)", item.perKm),
                        status: textOr(values, "Status", item.status),
                      }
                    : item,
                ),
              ),
            toggle: (row) =>
              setTransports((prev) =>
                prev.map((item) =>
                  item.id === row.id
                    ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" }
                    : item,
                ),
              ),
            remove: (row) => setTransports((prev) => prev.filter((item) => item.id !== row.id)),
          })}
          rows={trn}
          label="transport listings"
        />
      )}
      {tab === "Activities" && (
        <DataTable<ActivityRow>
          cols={activityCols({
            update: (row, values) =>
              setActivities((prev) =>
                prev.map((item) =>
                  item.id === row.id
                    ? {
                        ...item,
                        name: textOr(values, "Activity Name", item.name),
                        city: textOr(values, "City", item.city),
                        duration: textOr(values, "Duration", item.duration),
                        price: numberOr(values, "Price / Person (₹)", item.price),
                        status: textOr(values, "Status", item.status),
                      }
                    : item,
                ),
              ),
            toggle: (row) =>
              setActivities((prev) =>
                prev.map((item) =>
                  item.id === row.id
                    ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" }
                    : item,
                ),
              ),
            remove: (row) => setActivities((prev) => prev.filter((item) => item.id !== row.id)),
          })}
          rows={act}
          label="activity listings"
        />
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Note: these master listings can be picked directly while building an itinerary.
      </p>
      {/* Supplier detail panel */}
      <SupplierPanel />
    </div>
  );
}

/* ---------------- Manage Types ---------------- */
function ManageTypesModal({ tab, trigger }: { tab: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = usePersistentValue<string[]>(
    "master-listings",
    `types-${tab.toLowerCase()}`,
    TYPE_DEFAULT[tab] ?? [],
  );
  const [val, setVal] = useState("");
  const add = () => {
    if (!val.trim()) return;
    setItems((p) => [...p, val.trim()]);
    setVal("");
    toast.success("Type added");
  };
  const remove = (t: string) => {
    setItems((p) => p.filter((x) => x !== t));
    toast("Type removed");
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage {tab} Types</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              value={val}
              onChange={(e) => setVal(e.target.value)}
              placeholder="Add new type"
              className="h-9 flex-1 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            />
            <Button size="sm" onClick={add}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="space-y-2">
            {items.map((t) => (
              <div
                key={t}
                className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
              >
                <span>{t}</span>
                <button onClick={() => remove(t)} title="Remove type" className={iconCls}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {items.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">No types yet.</p>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button
            onClick={() => {
              setOpen(false);
              toast.success("Types saved");
            }}
          >
            Save Types
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Bulk Upload ---------------- */
function BulkUploadModal({ tab, trigger }: { tab: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const listingTab = tab as BulkListingTab;

  const downloadTemplate = () => {
    downloadCsv(
      `${tab.toLowerCase()}-upload-template.csv`,
      bulkListingHeaders(listingTab).map((header) => ({ key: header, label: header })),
      [bulkListingSample(listingTab)],
    );
    toast.success(`${tab} upload template downloaded`);
  };

  const importFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please choose a .csv file exported from the template.");
      return;
    }
    setFileName(file.name);
    setBusy(true);
    try {
      const text = await file.text();
      const { collection, rows, skipped } = parseListingCsv(listingTab, text);
      if (rows.length === 0) {
        toast.error(
          skipped > 0
            ? `No rows imported — ${skipped} row(s) were missing the required name column.`
            : "No data rows found. Download the template and check the column headers.",
        );
        return;
      }
      let created = 0;
      for (const item of rows) {
        try {
          await api.post(`/master-listings/${collection}`, { item });
          created += 1;
        } catch {
          /* keep going: report the count that did make it */
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["dataset", "master-listings", collection] });
      const failed = rows.length - created;
      if (created === 0) {
        toast.error("No listings were imported. Please retry.");
      } else {
        toast.success(
          `${created} ${tab.toLowerCase()} imported${failed > 0 ? `; ${failed} failed` : ""}${skipped > 0 ? `; ${skipped} skipped` : ""}`,
        );
        setOpen(false);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read this file");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setFileName(""); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Upload {tab}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-10 text-center hover:bg-accent">
            <UploadCloud className="h-8 w-8 text-muted-foreground" />
            <span className="text-sm font-medium">
              Click to select your CSV file
            </span>
            <span className="text-xs text-muted-foreground">
              {fileName || "Use the template below · Supported: .csv (max 5 MB)"}
            </span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importFile(file);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
            onClick={downloadTemplate}
          >
            <Download className="h-3.5 w-3.5" />
            Download {tab} upload template
          </button>
          <p className="text-xs text-muted-foreground">
            The template lists the exact column headers. Keep the header row and add one listing per line.
          </p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Supplier Panel (partners, POs, payments, ledger) ---------------- */

type SupplierPo = {
  id: string;
  reference: string;
  supplierId: string;
  supplierName: string;
  description: string;
  amount: number;
  currency: string;
  settled: number;
  balance: number;
  dueDate: string | null;
  status: string;
  notes: string;
  createdAt: string;
};

type SupplierSettlement = {
  poId: string;
  poReference: string;
  supplierName: string;
  amount: number;
  method: string;
  referenceNo: string | null;
  paidOn: string;
  by: string;
};

type SupplierContract = {
  id: string;
  reference: string;
  supplierId: string;
  supplierName: string;
  contractType: string;
  validFrom: string;
  validTo: string;
  value: number;
  currency: string;
  status: string;
  terms: string;
  createdAt: string;
};

type SettleInput = { id: string; amount: number; method: string; referenceNo?: string };

const SUPPLIER_TYPES = ["Hotel", "Transport", "Airline", "Activity", "DMC", "Insurance", "Other"];

const panelInputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

/** Reads a string-valued key off the record's `extra` bag without tripping index-signature rules. */
function supplierField(record: RecordDto, key: string): string {
  const value = record.extra?.[key];
  return typeof value === "string" ? value.trim() : "";
}

const SUPPLIER_FORM: Section[] = [
  {
    title: "Supplier",
    fields: [
      { label: "Supplier Name", required: true, placeholder: "e.g. Himalayan Holidays DMC" },
      { label: "Type", type: "select", options: SUPPLIER_TYPES },
      { label: "Contact Person" },
      { label: "Phone" },
      { label: "Email", type: "email" },
      { label: "GSTIN" },
    ],
  },
  {
    title: "Commercials",
    fields: [
      { label: "City" },
      { label: "Credit Terms", placeholder: "e.g. 30 days" },
      { label: "Status", type: "select", options: ["Active", "Pending", "Confirmed"] },
      { label: "Notes", type: "textarea", full: true },
    ],
  },
];

function SupplierPanel() {
  const queryClient = useQueryClient();
  const suppliersQ = useModuleRecords("suppliers", { pageSize: 200 });
  const posQ = useQuery({
    queryKey: ["suppliers-ext", "purchase-orders"],
    queryFn: () => api.get<SupplierPo[]>("/suppliers-ext/purchase-orders"),
  });
  const settlementsQ = useQuery({
    queryKey: ["suppliers-ext", "settlements"],
    queryFn: () =>
      api.get<{ total: number; items: SupplierSettlement[] }>("/suppliers-ext/settlements"),
  });
  const contractsQ = useQuery({
    queryKey: ["suppliers-ext", "contracts"],
    queryFn: () => api.get<SupplierContract[]>("/suppliers-ext/contracts"),
  });
  const create = useCreateRecord("suppliers");

  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [selected, setSelected] = useState<RecordDto | null>(null);

  const suppliers = suppliersQ.data?.items ?? [];
  const pos = posQ.data ?? [];
  const settlements = settlementsQ.data?.items ?? [];
  const contracts = contractsQ.data ?? [];

  const outstandingFor = useCallback(
    (supplierId: string) =>
      pos
        .filter((po) => po.supplierId === supplierId && po.status !== "Cancelled")
        .reduce((sum, po) => sum + Math.max(0, po.balance), 0),
    [pos],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (type !== "All" && supplierField(s, "type") !== type) return false;
      if (!term) return true;
      return (
        s.name.toLowerCase().includes(term) ||
        supplierField(s, "city").toLowerCase().includes(term) ||
        supplierField(s, "contact").toLowerCase().includes(term)
      );
    });
  }, [suppliers, query, type]);

  const totalOutstanding = pos
    .filter((po) => po.status !== "Cancelled")
    .reduce((sum, po) => sum + Math.max(0, po.balance), 0);
  const openPos = pos.filter((po) => po.status === "Pending" || po.status === "Partial").length;
  const activeSuppliers = suppliers.filter((s) => s.status.toLowerCase() === "active").length;

  const handleCreate = async (values: Record<string, string>) => {
    const name = (values["Supplier Name"] ?? "").trim();
    if (!name) {
      toast.error("Supplier name is required");
      return;
    }
    try {
      await create.mutateAsync({
        name,
        tab: "Suppliers",
        status: values["Status"]?.trim() || "Active",
        email: values["Email"]?.trim() ?? "",
        phone: values["Phone"]?.trim() ?? "",
        destination: values["City"]?.trim() ?? "",
        detail: values["Notes"]?.trim() ?? "",
        notes: values["Notes"]?.trim() ?? "",
        extra: {
          type: values["Type"] ?? "Other",
          contact: values["Contact Person"]?.trim() ?? "",
          gstin: values["GSTIN"]?.trim() ?? "",
          city: values["City"]?.trim() ?? "",
          creditTerms: values["Credit Terms"]?.trim() ?? "",
        },
      });
      toast.success(`${name} added`);
      void suppliersQ.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add supplier");
    }
  };

  const settle = useMutation({
    mutationFn: ({ id, amount, method, referenceNo }: SettleInput) =>
      api.post(`/suppliers-ext/purchase-orders/${id}/settle`, {
        amount,
        method,
        ...(referenceNo ? { referenceNo } : {}),
      }),
    onSuccess: () => {
      toast.success("Payment recorded");
      void queryClient.invalidateQueries({ queryKey: ["suppliers-ext"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not record payment"),
  });

  const loading = suppliersQ.isLoading || posQ.isLoading;

  return (
    <section className="mt-10 border-t border-border/60 pt-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
            Supplier Panel
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Partners, purchase orders, payments and ledger in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox placeholder="Search suppliers…" value={query} onChange={setQuery} />
          <FormDrawer
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Add Supplier
              </Button>
            }
            title="Add Supplier"
            sections={SUPPLIER_FORM}
            submit="Add Supplier"
            onSubmit={handleCreate}
          />
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : suppliersQ.isError ? (
        <Card>
          <p className="text-sm text-muted-foreground">
            Supplier data is not available for this workspace yet.
          </p>
        </Card>
      ) : (
        <>
          <Stats>
            <Stat
              label="Suppliers"
              value={suppliers.length}
              sub={`${filtered.length} shown`}
              icon={<Users className="h-4 w-4" />}
            />
            <Stat
              label="Active"
              value={activeSuppliers}
              tone="green"
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <Stat
              label="Open POs"
              value={openPos}
              tone="orange"
              icon={<FileText className="h-4 w-4" />}
            />
            <Stat
              label="Outstanding"
              value={inr(totalOutstanding)}
              tone="red"
              icon={<IndianRupee className="h-4 w-4" />}
            />
          </Stats>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {["All", ...SUPPLIER_TYPES].map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors",
                  type === t
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <Card>
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {suppliers.length === 0
                  ? "No suppliers yet. Use “Add Supplier” to create your first one."
                  : "No suppliers match this filter."}
              </p>
            ) : (
              <div className="divide-y divide-border/60">
                {filtered.map((s) => {
                  const due = outstandingFor(s.id);
                  const contactLine = [supplierField(s, "contact"), s.phone, s.email]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelected(s)}
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-accent/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-foreground">
                            {s.name}
                          </span>
                          {supplierField(s, "type") && (
                            <Pill tone="gray">{supplierField(s, "type")}</Pill>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {contactLine || "No contact on record"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        {due > 0 && (
                          <span className="text-xs font-semibold text-destructive">
                            {inr(due)} due
                          </span>
                        )}
                        <StatusPill v={s.status} />
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </>
      )}

      <SupplierDetailSheet
        supplier={selected}
        pos={pos}
        settlements={settlements}
        contracts={contracts}
        onClose={() => setSelected(null)}
        onSettle={(variables) => settle.mutate(variables)}
        settling={settle.isPending}
      />
    </section>
  );
}

function SettlePoDialog({
  po,
  onSettle,
  settling,
}: {
  po: SupplierPo;
  onSettle: (input: SettleInput) => void;
  settling: boolean;
}) {
  const [open, setOpen] = useState(false);
  const balance = Math.max(0, po.balance);
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState("Bank transfer");
  const [referenceNo, setReferenceNo] = useState("");

  const parsed = Number(amount);
  const valid = Number.isFinite(parsed) && parsed > 0 && parsed <= balance + 0.01;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <CreditCard className="h-3.5 w-3.5" />
          Record payment
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment — {po.reference}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Outstanding {inr(balance)} of {inr(po.amount)}.
          </p>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Amount (₹)</span>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={panelInputCls}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Method</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className={panelInputCls}
            >
              {["Bank transfer", "UPI", "Cheque", "Cash", "Card"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Reference no (optional)
            </span>
            <input
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className={panelInputCls}
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={!valid || settling}
            onClick={() => {
              onSettle({
                id: po.id,
                amount: parsed,
                method,
                ...(referenceNo.trim() ? { referenceNo: referenceNo.trim() } : {}),
              });
              setOpen(false);
            }}
          >
            Save payment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SupplierDetailSheet({
  supplier,
  pos,
  settlements,
  contracts,
  onClose,
  onSettle,
  settling,
}: {
  supplier: RecordDto | null;
  pos: SupplierPo[];
  settlements: SupplierSettlement[];
  contracts: SupplierContract[];
  onClose: () => void;
  onSettle: (input: SettleInput) => void;
  settling: boolean;
}) {
  const queryClient = useQueryClient();
  const supplierPos = supplier ? pos.filter((p) => p.supplierId === supplier.id) : [];
  const poIds = new Set(supplierPos.map((p) => p.id));
  const supplierSettlements = settlements.filter((s) => poIds.has(s.poId));
  const supplierContracts = supplier ? contracts.filter((c) => c.supplierId === supplier.id) : [];
  const outstanding = supplierPos.reduce((sum, p) => sum + Math.max(0, p.balance), 0);

  return (
    <Sheet
      open={Boolean(supplier)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {supplier && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                {supplier.name}
                <StatusPill v={supplier.status} />
              </SheetTitle>
            </SheetHeader>

            <div className="mt-5 space-y-5">
              <Card>
                <DescriptionList
                  cols={2}
                  items={[
                    { label: "Type", value: supplierField(supplier, "type") || "—" },
                    { label: "Contact", value: supplierField(supplier, "contact") || "—" },
                    { label: "Phone", value: supplier.phone || "—" },
                    { label: "Email", value: supplier.email || "—" },
                    { label: "GSTIN", value: supplierField(supplier, "gstin") || "—" },
                    { label: "City", value: supplierField(supplier, "city") || supplier.destination || "—" },
                    { label: "Credit terms", value: supplierField(supplier, "creditTerms") || "—" },
                    { label: "Outstanding", value: outstanding > 0 ? inr(outstanding) : "Settled" },
                  ]}
                />
              </Card>

              <Card
                title={`Purchase orders (${supplierPos.length})`}
                actions={
                  outstanding > 0 ? <Pill tone="red">{inr(outstanding)} due</Pill> : null
                }
              >
                {supplierPos.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No purchase orders raised for this supplier yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60">
                    {supplierPos.map((po) => (
                      <div key={po.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground">{po.reference}</span>
                            <StatusPill v={po.status} />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {po.description || "—"}
                            {po.dueDate ? ` · due ${po.dueDate}` : ""}
                          </p>
                          <div className="mt-2 max-w-[220px]">
                            <Progress
                              value={Math.min(po.settled, po.amount)}
                              max={po.amount || 1}
                              tone="green"
                              showLabel
                            />
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="text-right">
                            <p className="text-sm font-semibold text-foreground">{inr(po.amount)}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {inr(Math.max(0, po.balance))} balance
                            </p>
                          </div>
                          {po.balance > 0.01 && po.status !== "Cancelled" && (
                            <SettlePoDialog po={po} onSettle={onSettle} settling={settling} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title={`Payments / ledger (${supplierSettlements.length})`}>
                {supplierSettlements.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No payments recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60">
                    {supplierSettlements.map((s, i) => (
                      <div
                        key={`${s.poId}-${i}`}
                        className="flex items-center justify-between gap-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{s.poReference}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.method}
                            {s.referenceNo ? ` · ${s.referenceNo}` : ""} · {s.paidOn}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold text-success">{inr(s.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title={`Contracts (${supplierContracts.length})`}>
                {supplierContracts.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No contracts on record.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60">
                    {supplierContracts.map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {c.reference} · {c.contractType}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {c.validFrom} → {c.validTo}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-semibold text-foreground">{inr(c.value)}</span>
                          <StatusPill v={c.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <div className="flex justify-end">
                <ConfirmDialog
                  trigger={
                    <Button size="sm" variant="outline" className="text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                      Archive supplier
                    </Button>
                  }
                  title="Archive supplier?"
                  description={`${supplier.name} will be removed from your supplier list. Existing purchase orders and payments are kept.`}
                  confirmLabel="Archive"
                  onConfirm={async () => {
                    try {
                      await api.delete(`/workspace/suppliers/records/${supplier.id}`);
                      toast.success("Supplier archived");
                      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
                      onClose();
                    } catch (error) {
                      toast.error(
                        error instanceof Error ? error.message : "Could not archive supplier",
                      );
                    }
                  }}
                />
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
