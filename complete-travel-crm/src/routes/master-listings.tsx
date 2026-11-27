import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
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
import {
  DataTable,
  FormDrawer,
  IconBtn,
  PageHeader,
  Pill,
  SearchBox,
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
import { usePersistentValue } from "@/lib/api/hooks";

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
      <PageHeader
        title="Master Listings"
        subtitle="Reusable inventory for hotels, transports and activities."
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
  const [file, setFile] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Upload {tab}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-10 text-center hover:bg-accent">
            <UploadCloud className="h-8 w-8 text-muted-foreground" />
            <span className="text-sm font-medium">
              Click to select or drop your CSV / XLSX file
            </span>
            <span className="text-xs text-muted-foreground">
              {file || "Supported: .csv, .xlsx (max 5 MB)"}
            </span>
            <input
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")}
            />
          </label>
          <button
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
            onClick={() => toast("Template downloaded")}
          >
            <Download className="h-3.5 w-3.5" />
            Download {tab} upload template
          </button>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setOpen(false);
              toast.success("Bulk upload started");
            }}
          >
            Upload
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
