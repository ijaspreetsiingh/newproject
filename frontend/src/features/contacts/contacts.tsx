/**
 * Contacts — unified traveller & customer list.
 *
 * Modeled directly on the Leads & Follow Ups workspace rhythm:
 * single full-width DataTablePro, crisp toolbar (Search, switcher, Columns,
 * Quick views with live counts, Filters drawer, Reset), inline EditableCell,
 * bulk actions, shared WaCall + MoreHorizontal menu, and focused detail Sheet.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  Columns3,
  Download,
  ExternalLink,
  Filter,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { WaCall } from "@/components/crm/wa-call";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  ConfirmDialog,
  DataTablePro,
  DescriptionList,
  ErrorState,
  FormDrawer,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  StatusPill,
  TabBar,
  type ProCol,
} from "@/components/crm/kit";
import { GoldenRecordDrawer } from "./golden-record";
import { inr } from "@/lib/crm-data";
import { TAG_NAMES, SOURCES } from "./data";
import {
  CONTACT_STATUSES,
  CHANNELS,
  TRAVELLER_TYPES,
  type Contact,
  type ContactStatus,
  type Channel,
  type TravellerType,
  type Activity,
} from "./types";
import {
  inputCls,
  Field,
  FieldRow,
  FormSheet,
  ChipPicker,
  Card as FCard,
  validateEmail,
  validateGstin,
  validatePhone,
} from "./shared";
import { ActivityTimeline } from "./activity-timeline";
import {
  useAddTimelineEvent,
  useAllModuleRecords,
  useBulkRecordAction,
  useCreateRecord,
  useDeleteRecord,
  useModuleRecords,
  useTags,
  useTimeline,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import { extraNumber, formatDate, numericId } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import type { RecordDto, RecordInput } from "@/lib/api/types";

type QuickView =
  | "All Contacts"
  | "VIP & Repeat"
  | "Passport Expiring"
  | "Upcoming Occasions"
  | "Individuals (B2C)"
  | "Corporate (B2B)";

const QUICK_VIEWS: QuickView[] = [
  "All Contacts",
  "VIP & Repeat",
  "Passport Expiring",
  "Upcoming Occasions",
  "Individuals (B2C)",
  "Corporate (B2B)",
];

function emptyContact(): Contact {
  return {
    id: 0,
    name: "",
    phone: "",
    email: "",
    companyId: 0,
    company: "—",
    designation: "",
    city: "",
    country: "India",
    tags: [],
    source: "Manual",
    status: "Active",
    preferred: "WhatsApp",
    birthday: "",
    anniversary: "",
    lastContact: new Date().toISOString().slice(0, 10),
    notes: "",
    leads: 0,
    bookings: 0,
    revenue: 0,
    gstin: "",
    passportNumber: "",
    passportExpiry: "",
    nationality: "Indian",
    travellerType: "Adult",
  };
}

function daysUntil(value: string): number | null {
  if (!value) return null;
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((parsed.getTime() - today.getTime()) / 86_400_000);
}

function isPassportExpiring(value: string): boolean {
  const days = daysUntil(value);
  return days !== null && days <= 180;
}

function daysToNextAnnual(value: string): number | null {
  if (!value || value.length < 10) return null;
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (!month || !day) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const next = new Date(today.getFullYear(), month - 1, day);
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return Math.ceil((next.getTime() - today.getTime()) / 86_400_000);
}

const isIndividual = (c: Contact) => !c.company || c.company === "—";
const isVipOrRepeat = (c: Contact) =>
  c.tags.some((t) => /vip|repeat|high budget/i.test(t)) || c.bookings >= 2;
const hasUpcomingOccasion = (c: Contact) => {
  const b = daysToNextAnnual(c.birthday);
  const a = daysToNextAnnual(c.anniversary);
  return (b !== null && b <= 30) || (a !== null && a <= 30);
};

function recordToContact(record: RecordDto): Contact {
  const extra = record.extra ?? {};
  const tags = Array.isArray(extra["tags"]) ? extra["tags"].map(String) : [];
  const status: ContactStatus =
    record.status === "Active" || record.status === "Inactive" ? record.status : "Prospect";
  const preferred =
    extra["preferred"] === "Call" || extra["preferred"] === "Email"
      ? extra["preferred"]
      : "WhatsApp";
  return {
    id: numericId(record.reference || record.id),
    backendId: record.id,
    name: record.name,
    phone: record.phone,
    email: record.email,
    companyId: Number(extra["companyId"]) || 0,
    company: String(extra["companyName"] ?? "").trim() || "—",
    designation: String(extra["designation"] ?? ""),
    city: String(extra["city"] ?? ""),
    country: String(extra["country"] ?? "India"),
    tags,
    source: record.source || "Manual",
    status,
    preferred,
    birthday: String(extra["birthday"] ?? ""),
    anniversary: String(extra["anniversary"] ?? ""),
    lastContact: String(extra["lastContact"] ?? record.updatedAt.slice(0, 10)),
    notes: record.notes,
    leads: extraNumber(record, "leads"),
    bookings: extraNumber(record, "bookings"),
    revenue: record.amount || extraNumber(record, "revenue"),
    gstin: String(extra["gstin"] ?? ""),
    passportNumber: String(extra["passportNumber"] ?? ""),
    passportExpiry: String(extra["passportExpiry"] ?? ""),
    nationality: String(extra["nationality"] ?? ""),
    travellerType: TRAVELLER_TYPES.includes(extra["travellerType"] as TravellerType)
      ? (extra["travellerType"] as TravellerType)
      : "Adult",
  };
}

function contactToInput(contact: Contact, companyBackendId?: string): RecordInput {
  return {
    name: contact.name.trim(),
    phone: contact.phone.trim(),
    email: contact.email.trim(),
    source: contact.source,
    status: contact.status,
    notes: contact.notes,
    amount: contact.revenue,
    extra: {
      companyId: companyBackendId ?? (contact.companyId || ""),
      companyName: contact.company,
      designation: contact.designation,
      city: contact.city,
      country: contact.country,
      tags: contact.tags,
      preferred: contact.preferred,
      birthday: contact.birthday,
      anniversary: contact.anniversary,
      lastContact: contact.lastContact,
      leads: contact.leads,
      bookings: contact.bookings,
      gstin: contact.gstin,
      passportNumber: contact.passportNumber ?? "",
      passportExpiry: contact.passportExpiry ?? "",
      nationality: contact.nationality ?? "",
      travellerType: contact.travellerType ?? "Adult",
    },
  };
}

/* Inline editable pill — identical rhythm to Leads & Follow Ups */
function EditableCell({
  title,
  children,
  options,
  onPick,
  renderOption,
}: {
  title: string;
  children: ReactNode;
  options: readonly string[];
  onPick: (value: string) => void;
  renderOption?: (value: string) => ReactNode;
}) {
  return (
    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      {children}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={title}
            aria-label={title}
            className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground"
          >
            <Pencil className="h-3 w-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuLabel>{title}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {options.map((o) => (
            <DropdownMenuItem key={o} onClick={() => onPick(o)}>
              {renderOption ? renderOption(o) : o}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function ContactsTab({ switcher }: { switcher?: ReactNode } = {}) {
  const [quickView, setQuickView] = useState<QuickView>("All Contacts");
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All companies");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [tagFilter, setTagFilter] = useState("All tags");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => new Set(["source"]));
  const [selected, setSelected] = useState<Contact | null>(null);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Contact>(emptyContact());
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [goldenRecordId, setGoldenRecordId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const companiesQuery = useAllModuleRecords("companies");
  const contactsAllQuery = useAllModuleRecords("customers");
  const tagsQuery = useTags();

  const needsClientFiltering =
    quickView !== "All Contacts" || companyFilter !== "All companies" || tagFilter !== "All tags";

  const contactsQuery = useModuleRecords("customers", {
    page,
    pageSize,
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(statusFilter !== "All statuses" ? { status: statusFilter } : {}),
    ...(sortKey ? { sort: sortKey, order: sortDir } : {}),
  });

  const createContact = useCreateRecord("customers");
  const createLead = useCreateRecord("leads");
  const updateContact = useUpdateRecord("customers");
  const deleteContact = useDeleteRecord("customers");
  const bulk = useBulkRecordAction("customers");
  const timelineQuery = useTimeline(selected?.backendId);
  const addTimelineEvent = useAddTimelineEvent();

  const companyOptions = useMemo(() => {
    const byName = new Map<string, { id: number; backendId: string; name: string; gstin: string }>();
    for (const record of companiesQuery.data?.items ?? []) {
      const name = record.name?.trim();
      if (!name || byName.has(name)) continue;
      byName.set(name, {
        id: numericId(record.reference || record.id),
        backendId: record.id,
        name,
        gstin: String((record.extra ?? {})["gstin"] ?? ""),
      });
    }
    return [...byName.values()];
  }, [companiesQuery.data]);

  const companyNames = useMemo(() => companyOptions.map((c) => c.name), [companyOptions]);
  const draftCompanyOptions = useMemo(
    () =>
      draft.company && draft.company !== "—" && !companyNames.includes(draft.company)
        ? ["—", draft.company, ...companyNames]
        : ["—", ...companyNames],
    [companyNames, draft.company],
  );

  const allContacts = useMemo(
    () => (contactsAllQuery.data?.items ?? []).map(recordToContact),
    [contactsAllQuery.data],
  );
  const pageContacts = useMemo(
    () => (contactsQuery.data?.items ?? []).map(recordToContact),
    [contactsQuery.data],
  );

  const availableTags = useMemo(() => {
    const set = new Set<string>(TAG_NAMES);
    for (const t of tagsQuery.data ?? []) if (t.name) set.add(t.name);
    for (const c of allContacts) for (const t of c.tags) if (t) set.add(t);
    return [...set].sort();
  }, [tagsQuery.data, allContacts]);

  /* Deep link support: /contacts?contact=<recordId> */
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("contact");
    if (!wanted || allContacts.length === 0) return;
    const match = allContacts.find((row) => row.backendId === wanted || String(row.id) === wanted);
    if (!match) return;
    setSelected(match);
    window.history.replaceState({}, "", "/contacts");
  }, [allContacts]);

  useEffect(() => {
    if (!selected?.backendId) return;
    const latest = allContacts.find((c) => c.backendId === selected.backendId);
    if (latest && latest !== selected) setSelected(latest);
  }, [allContacts, selected]);

  const quickCounts = useMemo<Record<QuickView, number>>(
    () => ({
      "All Contacts": allContacts.length,
      "VIP & Repeat": allContacts.filter(isVipOrRepeat).length,
      "Passport Expiring": allContacts.filter((c) => isPassportExpiring(c.passportExpiry ?? "")).length,
      "Upcoming Occasions": allContacts.filter(hasUpcomingOccasion).length,
      "Individuals (B2C)": allContacts.filter(isIndividual).length,
      "Corporate (B2B)": allContacts.filter((c) => !isIndividual(c)).length,
    }),
    [allContacts],
  );

  const filtered = useMemo(() => {
    const source = needsClientFiltering ? allContacts : pageContacts;
    const q = search.trim().toLowerCase();
    return source.filter((c) => {
      if (needsClientFiltering && statusFilter !== "All statuses" && c.status !== statusFilter) return false;
      if (
        needsClientFiltering &&
        q &&
        !`${c.name} ${c.phone} ${c.email} ${c.company} ${c.city} ${c.passportNumber ?? ""} ${c.tags.join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (quickView === "VIP & Repeat" && !isVipOrRepeat(c)) return false;
      if (quickView === "Passport Expiring" && !isPassportExpiring(c.passportExpiry ?? "")) return false;
      if (quickView === "Upcoming Occasions" && !hasUpcomingOccasion(c)) return false;
      if (quickView === "Individuals (B2C)" && !isIndividual(c)) return false;
      if (quickView === "Corporate (B2B)" && isIndividual(c)) return false;
      if (companyFilter !== "All companies" && c.company !== companyFilter) return false;
      if (tagFilter !== "All tags" && !c.tags.includes(tagFilter)) return false;
      return true;
    });
  }, [needsClientFiltering, allContacts, pageContacts, search, statusFilter, quickView, companyFilter, tagFilter]);

  const activities: Activity[] = (timelineQuery.data?.events ?? []).map((event, index) => {
    const meta = event.meta ?? {};
    const kind = ["Call", "WhatsApp", "Email", "Meeting", "Note"].includes(String(meta["activityType"]))
      ? (String(meta["activityType"]) as Activity["type"])
      : "Note";
    return {
      id: numericId(event.id) || index + 1,
      contactId: selected?.id ?? 0,
      type: kind,
      title: String(meta["title"] ?? event.type),
      description: String(meta["description"] ?? event.body),
      date: event.createdAt.slice(0, 10),
      time: new Date(event.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      by: event.actorName ?? "Team member",
      outcome: String(meta["outcome"] ?? ""),
    };
  });

  function openCreate() {
    setEditing(null);
    setDraft(emptyContact());
    setCreating(true);
  }
  function openEdit(c: Contact) {
    setEditing(c);
    setDraft({ ...c, tags: [...c.tags] });
    setCreating(true);
  }

  async function updateStatusInline(c: Contact, status: ContactStatus) {
    if (!c.backendId) return;
    try {
      await updateContact.mutateAsync({ id: c.backendId, input: { status } });
      toast.success(`${c.name} marked ${status}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function save() {
    if (!draft.name.trim() || !draft.phone.trim()) {
      toast.error("Name and phone are required");
      return;
    }
    const validationError =
      validatePhone(draft.phone, true) ?? validateEmail(draft.email) ?? validateGstin(draft.gstin);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    const phoneTail = draft.phone.replace(/\D/g, "").slice(-10);
    const emailKey = draft.email.trim().toLowerCase();
    const duplicate = allContacts.find(
      (row) =>
        (!editing || row.backendId !== editing.backendId) &&
        ((phoneTail.length === 10 && row.phone.replace(/\D/g, "").slice(-10) === phoneTail) ||
          (emailKey.length > 0 && row.email.trim().toLowerCase() === emailKey)),
    );
    if (duplicate) {
      toast.error(`This phone or email already belongs to "${duplicate.name}".`);
      return;
    }
    const matchedCompany = companyOptions.find((c) => c.name === draft.company);
    const payload = contactToInput(draft, matchedCompany?.backendId);
    try {
      if (editing) {
        if (!editing.backendId) return;
        await updateContact.mutateAsync({ id: editing.backendId, input: payload });
        toast.success(`Contact "${draft.name}" updated`);
      } else {
        await createContact.mutateAsync(payload);
        toast.success(`Contact "${draft.name}" created`);
      }
      setCreating(false);
      setEditing(null);
      setDraft(emptyContact());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function remove(c: Contact) {
    if (!c.backendId) return;
    try {
      await deleteContact.mutateAsync(c.backendId);
      if (selected?.backendId === c.backendId) setSelected(null);
      toast.success(`Contact "${c.name}" deleted`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function addActivity(a: Activity) {
    if (!selected?.backendId) throw new Error("Save this contact before logging activity");
    await addTimelineEvent.mutateAsync({
      recordId: selected.backendId,
      type: "communication",
      body: a.description || a.title,
      meta: {
        activityType: a.type,
        title: a.title,
        description: a.description,
        outcome: a.outcome,
        happenedAt: `${a.date}T${a.time || "00:00"}:00`,
      },
    });
  }

  async function createLeadFromContact(contact: Contact) {
    if (!contact.backendId) return;
    const matchedCompany = companyOptions.find((c) => c.name === contact.company);
    try {
      const lead = await createLead.mutateAsync({
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        destination: "",
        source: "Repeat Customer",
        status: "New",
        notes: contact.notes,
        amount: 0,
        extra: {
          customerRecordId: contact.backendId,
          companyId: matchedCompany?.backendId ?? null,
          companyName: isIndividual(contact) ? "" : contact.company,
        },
      });
      await api.post("/relations", { fromId: contact.backendId, toId: lead.id, kind: "related" });
      await updateContact.mutateAsync({
        id: contact.backendId,
        input: { extra: { ...contactToInput(contact, matchedCompany?.backendId).extra, leads: contact.leads + 1 } },
      });
      toast.success(`Lead ${lead.reference || lead.name} created for ${contact.name}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  const exportList = (list: Contact[]) => {
    downloadCsv(
      "contacts.csv",
      [
        { key: "name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "company", label: "Company" },
        { key: "city", label: "City" },
        { key: "status", label: "Status" },
        { key: "passportNumber", label: "Passport" },
        { key: "passportExpiry", label: "Passport Expiry" },
        { key: "tags", label: "Tags" },
        { key: "revenue", label: "Revenue" },
      ],
      list.map((c) => ({
        name: c.name,
        phone: c.phone,
        email: c.email,
        company: isIndividual(c) ? "" : c.company,
        city: c.city,
        status: c.status,
        passportNumber: c.passportNumber ?? "",
        passportExpiry: c.passportExpiry ?? "",
        tags: c.tags.join("; "),
        revenue: c.revenue,
      })),
    );
    toast.success(`${list.length} contacts exported`);
  };

  const importContacts = async () => {
    if (!importFile) {
      toast.error("Choose a CSV or Excel file first");
      return;
    }
    setImportBusy(true);
    try {
      const buffer = await importFile.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000)
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      const isCsv = importFile.name.toLowerCase().endsWith(".csv");
      const result = await api.post<{ created: number; skipped: number }>("/workspace/customers/import", {
        filename: importFile.name,
        ...(isCsv ? { csv: new TextDecoder().decode(buffer) } : { base64: btoa(binary) }),
      });
      await Promise.all([contactsQuery.refetch(), contactsAllQuery.refetch()]);
      setImportOpen(false);
      setImportFile(null);
      toast.success(`Imported ${result.created} contacts${result.skipped ? `; skipped ${result.skipped}` : ""}`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImportBusy(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setQuickView("All Contacts");
    setCompanyFilter("All companies");
    setStatusFilter("All statuses");
    setTagFilter("All tags");
    setPage(1);
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const cols: ProCol<Contact>[] = [
    {
      key: "name",
      label: "Customer",
      hideable: false,
      sortValue: (c) => c.name,
      render: (c) => (
        <div className="flex min-w-[200px] items-center gap-2.5">
          <Avatar name={c.name} size={32} tone={isPassportExpiring(c.passportExpiry ?? "") ? "orange" : "blue"} />
          <div className="min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelected(c);
              }}
              className="block max-w-[220px] truncate text-left text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
            >
              {c.name}
            </button>
            <p className="max-w-[220px] truncate text-[11.5px] text-muted-foreground">
              {isIndividual(c) ? [c.city, "B2C"].filter(Boolean).join(" · ") : `${c.company}${c.designation ? ` · ${c.designation}` : ""}`}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Phone & Email",
      sortValue: (c) => c.phone,
      render: (c) => (
        <div className="min-w-[150px]">
          <p className="text-[13px] tabular-nums text-foreground">{c.phone || "—"}</p>
          <p className="max-w-[190px] truncate text-[11.5px] text-muted-foreground">{c.email || "—"}</p>
        </div>
      ),
    },
    {
      key: "passport",
      label: "Passport",
      sortValue: (c) => c.passportExpiry || "9999-12-31",
      render: (c) => {
        if (!c.passportExpiry) return <span className="text-xs text-muted-foreground">—</span>;
        const d = daysUntil(c.passportExpiry) ?? 0;
        return (
          <div className="text-[12px]">
            <p className="tabular-nums text-foreground">{formatDate(c.passportExpiry)}</p>
            {d < 0 ? (
              <Pill tone="red">Expired</Pill>
            ) : d <= 180 ? (
              <Pill tone="orange">{d}d left</Pill>
            ) : (
              <span className="text-[11px] text-muted-foreground">Valid</span>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      sortValue: (c) => c.status,
      render: (c) => (
        <EditableCell
          title="Change status"
          options={CONTACT_STATUSES}
          onPick={(v) => void updateStatusInline(c, v as ContactStatus)}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={c.status} />
        </EditableCell>
      ),
    },
    {
      key: "source",
      label: "Source",
      sortValue: (c) => c.source,
      render: (c) => <span className="text-[13px] text-foreground">{c.source}</span>,
    },
    {
      key: "tags",
      label: "Tags",
      render: (c) =>
        c.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {c.tags.slice(0, 2).map((t) => (
              <Pill key={t} tone="gray">{t}</Pill>
            ))}
            {c.tags.length > 2 && (
              <span className="text-[11px] text-muted-foreground">+{c.tags.length - 2}</span>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "value",
      label: "Business",
      align: "right",
      sortValue: (c) => c.revenue,
      render: (c) => (
        <div className="text-right text-[12px]">
          <p className="font-semibold tabular-nums">{inr(c.revenue)}</p>
          <p className="text-muted-foreground">
            {c.bookings} trip{c.bookings === 1 ? "" : "s"} · {c.leads} lead{c.leads === 1 ? "" : "s"}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      hideable: false,
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <WaCall phone={c.phone} name={c.name} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Actions for ${c.name}`}>
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Customer</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSelected(c)}>Open details</DropdownMenuItem>
              <DropdownMenuItem onClick={() => c.backendId && setGoldenRecordId(c.backendId)}>
                360° Record
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void createLeadFromContact(c)}>
                Create new lead
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openEdit(c)}>Edit contact</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={() => void remove(c)}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));

  const bulkActions = (ids: (string | number)[], clear: () => void) => {
    const picked = ids.map(String);
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <UserCheck className="h-3.5 w-3.5" /> Status
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Update status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {CONTACT_STATUSES.map((s) => (
              <DropdownMenuItem
                key={s}
                onClick={() => {
                  bulk.mutate(
                    { action: "status", value: s, ids: picked },
                    {
                      onSuccess: () => toast.success(`${picked.length} contact(s) → ${s}`),
                      onError: (e) => toast.error(errorMessage(e)),
                    },
                  );
                  clear();
                }}
              >
                <StatusPill v={s} />
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            exportList(filtered.filter((c) => picked.includes(c.backendId ?? String(c.id))));
            clear();
          }}
        >
          <Download className="h-3.5 w-3.5" /> Export
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="text-destructive"
          onClick={() => {
            bulk.mutate(
              { action: "delete", ids: picked },
              {
                onSuccess: () => toast.success(`${picked.length} contact(s) deleted`),
                onError: (e) => toast.error(errorMessage(e)),
              },
            );
            clear();
          }}
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </Button>
      </>
    );
  };

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-sm">
        <SearchBox
          placeholder="Search name, phone, email, passport, company…"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        {switcher}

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
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Zap className="h-3.5 w-3.5" />
              {quickView === "All Contacts" ? "Quick" : quickView}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Quick views</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {QUICK_VIEWS.map((qv) => (
              <DropdownMenuItem
                key={qv}
                onClick={() => {
                  setQuickView(qv);
                  setPage(1);
                }}
              >
                <span className="flex-1">{qv}</span>
                <span className="text-[11px] text-muted-foreground">{quickCounts[qv]}</span>
                {quickView === qv && <Check className="ml-1.5 h-3.5 w-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <FormDrawer
          title="Filter Contacts"
          submit="Apply Filters"
          trigger={
            <Button size="sm" variant="outline">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          }
          onSubmit={(values) => {
            setStatusFilter(values["Status"] ?? "All statuses");
            setCompanyFilter(values["Company"] ?? "All companies");
            setTagFilter(values["Tag"] ?? "All tags");
            setPage(1);
          }}
          sections={[
            {
              title: "Contact Filters",
              fields: [
                { label: "Status", type: "select", options: ["All statuses", ...CONTACT_STATUSES], value: statusFilter },
                { label: "Company", type: "select", options: ["All companies", ...companyNames], value: companyFilter },
                { label: "Tag", type: "select", options: ["All tags", ...availableTags], value: tagFilter },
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

  const expiringCount = quickCounts["Passport Expiring"];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        subtitle={`${allContacts.length.toLocaleString("en-IN")} contacts${
          expiringCount > 0 ? ` · ${expiringCount} passport${expiringCount === 1 ? "" : "s"} expiring soon` : ""
        } — travellers, repeat clients and corporate contacts in one place.`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void contactsQuery.refetch();
                void contactsAllQuery.refetch();
              }}
              aria-label="Refresh contacts"
            >
              <RefreshCw className={contactsQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportList(filtered)}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Import</span>
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Contact
            </Button>
          </>
        }
      />

      {contactsQuery.isError && (
        <ErrorState
          message={errorMessage(contactsQuery.error)}
          onRetry={() => {
            void contactsQuery.refetch();
            void contactsAllQuery.refetch();
          }}
        />
      )}

      <DataTablePro<Contact>
        cols={visibleCols}
        rows={filtered}
        getRowId={(c) => c.backendId ?? c.id}
        toolbar={toolbar}
        bulkActions={bulkActions}
        onRowClick={(c) => setSelected(c)}
        label="contacts"
        total={needsClientFiltering ? filtered.length : (contactsQuery.data?.meta?.total ?? filtered.length)}
        empty="No contacts match your filters."
        {...(!needsClientFiltering
          ? {
              server: {
                page: page - 1,
                perPage: pageSize,
                total: contactsQuery.data?.meta?.total ?? allContacts.length,
                loading: contactsQuery.isLoading,
                onPageChange: (p: number) => setPage(p + 1),
                onPerPageChange: (next: number) => {
                  setPageSize(next);
                  setPage(1);
                },
                onSortChange: (key: string, dir: "asc" | "desc") => {
                  setSortKey(key);
                  setSortDir(dir);
                  setPage(1);
                },
              },
            }
          : {})}
      />

      {/* Streamlined Create / Edit drawer */}
      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit — ${editing.name}` : "New Contact"}
        onSave={() => void save()}
        saveLabel={createContact.isPending || updateContact.isPending ? "Saving…" : "Save Contact"}
      >
        <FCard title="Basic Info">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Full Name *">
                <input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Rohan Sharma" />
              </Field>
              <Field label="Phone *">
                <input className={inputCls} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+91 98xxxxxxxx" />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Email">
                <input className={inputCls} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="name@example.com" />
              </Field>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Delhi" />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Status">
                <NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ContactStatus })} options={CONTACT_STATUSES} />
              </Field>
              <Field label="Preferred Channel">
                <NativeSelect value={draft.preferred} onChange={(v) => setDraft({ ...draft, preferred: v as Channel })} options={CHANNELS} />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        <FCard title="Company (Optional — for B2B clients)">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Company">
                <NativeSelect
                  value={draft.company || "—"}
                  onChange={(v) => {
                    const comp = companyOptions.find((c) => c.name === v);
                    setDraft({
                      ...draft,
                      companyId: comp?.id ?? 0,
                      company: comp ? comp.name : "—",
                      gstin: comp?.gstin ?? draft.gstin,
                    });
                  }}
                  options={draftCompanyOptions}
                />
              </Field>
              <Field label="Designation">
                <input className={inputCls} value={draft.designation} onChange={(e) => setDraft({ ...draft, designation: e.target.value })} placeholder="e.g. HR Manager" />
              </Field>
            </FieldRow>
            <Field label="GSTIN (optional)">
              <input className={inputCls} value={draft.gstin} onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })} placeholder="07AABCA1234A1Z5" />
            </Field>
          </div>
        </FCard>

        <FCard title="Passport & Occasions">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Passport Number">
                <input className={inputCls} value={draft.passportNumber ?? ""} onChange={(e) => setDraft({ ...draft, passportNumber: e.target.value.toUpperCase() })} placeholder="M1234567" />
              </Field>
              <Field label="Passport Expiry">
                <input type="date" className={inputCls} value={draft.passportExpiry ?? ""} onChange={(e) => setDraft({ ...draft, passportExpiry: e.target.value })} />
                {isPassportExpiring(draft.passportExpiry ?? "") && (
                  <p className="mt-1 text-[11px] font-medium text-warning">Expires within 6 months.</p>
                )}
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Birthday">
                <input type="date" className={inputCls} value={draft.birthday} onChange={(e) => setDraft({ ...draft, birthday: e.target.value })} />
              </Field>
              <Field label="Anniversary">
                <input type="date" className={inputCls} value={draft.anniversary} onChange={(e) => setDraft({ ...draft, anniversary: e.target.value })} />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        <FCard title="Tags & Preferences">
          <div className="grid gap-3">
            <Field label="Tags">
              <ChipPicker
                options={availableTags}
                selected={draft.tags}
                onToggle={(v) =>
                  setDraft({
                    ...draft,
                    tags: draft.tags.includes(v) ? draft.tags.filter((x) => x !== v) : [...draft.tags, v],
                  })
                }
              />
            </Field>
            <Field label="Source">
              <NativeSelect value={draft.source} onChange={(v) => setDraft({ ...draft, source: v })} options={SOURCES} />
            </Field>
            <Field label="Notes (meal, seat, hotel preferences)">
              <textarea className={inputCls + " min-h-[72px]"} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Veg meals, window seat, prefers 4-star stays…" />
            </Field>
          </div>
        </FCard>
      </FormSheet>

      <ContactDetailSheet
        contact={selected}
        activities={activities}
        onClose={() => setSelected(null)}
        onEdit={() => {
          if (selected) {
            openEdit(selected);
            setSelected(null);
          }
        }}
        onDelete={() => selected && void remove(selected)}
        onOpenGoldenRecord={() => selected?.backendId && setGoldenRecordId(selected.backendId)}
        onAddActivity={addActivity}
        onCreateLead={() => selected && void createLeadFromContact(selected)}
      />

      <GoldenRecordDrawer
        open={Boolean(goldenRecordId)}
        onOpenChange={(open) => !open && setGoldenRecordId(null)}
        type="contact"
        recordId={goldenRecordId}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader><DialogTitle>Import Contacts</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <label className="block cursor-pointer rounded-[14px] border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground hover:border-primary/50">
              {importFile?.name ?? "Choose a CSV or Excel file"}
              <input className="sr-only" type="file" accept=".csv,.xlsx,.xls" onChange={(e) => setImportFile(e.target.files?.[0] ?? null)} />
            </label>
            <p className="text-xs text-muted-foreground">Supported: .csv, .xlsx up to 10 MB. Duplicates are skipped automatically.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
              <Button disabled={importBusy} onClick={() => void importContacts()}>{importBusy ? "Importing…" : "Import"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ========================================================================= */
/* Focused Contact Detail Sheet (Overview | Activity)                        */
/* ========================================================================= */
function ContactDetailSheet({
  contact,
  activities,
  onClose,
  onEdit,
  onDelete,
  onOpenGoldenRecord,
  onAddActivity,
  onCreateLead,
}: {
  contact: Contact | null;
  activities: Activity[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpenGoldenRecord: () => void;
  onAddActivity: (a: Activity) => Promise<void>;
  onCreateLead: () => void;
}) {
  const [tab, setTab] = useState<"Overview" | "Activity">("Overview");

  useEffect(() => {
    setTab("Overview");
  }, [contact?.backendId]);

  return (
    <Sheet open={Boolean(contact)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[520px]">
        {contact && (
          <>
            <SheetHeader className="border-b border-border/60 px-5 py-4">
              <div className="flex items-center gap-3 pr-6">
                <Avatar name={contact.name} size={40} tone="blue" />
                <div className="min-w-0">
                  <SheetTitle className="truncate text-base">{contact.name}</SheetTitle>
                  <p className="truncate text-xs text-muted-foreground">
                    {isIndividual(contact) ? "Individual traveller" : `${contact.company}${contact.designation ? ` · ${contact.designation}` : ""}`}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => contact.phone ? (window.location.href = `tel:${contact.phone.replace(/[^+\d*#]/g, "")}`) : toast.error("No phone saved")}>
                  <Phone className="h-3.5 w-3.5" /> Call
                </Button>
                <Button size="sm" variant="outline" onClick={(e) => askWhatsApp({ name: contact.name, phone: contact.phone }, e.currentTarget)}>
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </Button>
                <Button size="sm" variant="outline" onClick={() => contact.email ? (window.location.href = `mailto:${contact.email}`) : toast.error("No email saved")}>
                  <Mail className="h-3.5 w-3.5" /> Email
                </Button>
                <Button size="sm" onClick={onCreateLead} disabled={!contact.backendId}>
                  <Plus className="h-3.5 w-3.5" /> New Lead
                </Button>
              </div>
            </SheetHeader>

            <div className="border-b border-border/60 px-5 py-2">
              <TabBar tabs={["Overview", "Activity"]} value={tab} onChange={(v) => setTab(v as typeof tab)} className="mb-0" />
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {tab === "Overview" ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusPill v={contact.status} />
                    <Pill tone="violet">Prefers {contact.preferred}</Pill>
                    {contact.tags.map((t) => <Pill key={t} tone="blue">{t}</Pill>)}
                  </div>

                  {isPassportExpiring(contact.passportExpiry ?? "") && (
                    <p className="flex items-center gap-2 rounded-[12px] bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      Passport expires {formatDate(contact.passportExpiry)} — check before international booking.
                    </p>
                  )}

                  <DescriptionList
                    items={[
                      { label: "Phone", value: contact.phone },
                      { label: "Email", value: contact.email || "—" },
                      { label: "Company", value: contact.company },
                      { label: "City", value: [contact.city, contact.country].filter(Boolean).join(", ") || "—" },
                      { label: "Passport", value: contact.passportNumber || "—" },
                      { label: "Passport Expiry", value: contact.passportExpiry ? formatDate(contact.passportExpiry) : "—" },
                      { label: "Birthday", value: contact.birthday ? formatDate(contact.birthday) : "—" },
                      { label: "Anniversary", value: contact.anniversary ? formatDate(contact.anniversary) : "—" },
                      { label: "Business Value", value: `${inr(contact.revenue)} (${contact.bookings} trips · ${contact.leads} leads)` },
                      { label: "GSTIN", value: contact.gstin || "—" },
                    ]}
                  />

                  {contact.notes && (
                    <FCard title="Notes">
                      <p className="text-sm text-muted-foreground">{contact.notes}</p>
                    </FCard>
                  )}
                </>
              ) : (
                <ActivityTimeline activities={activities} onAdd={onAddActivity} />
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-card px-5 py-3">
              <Button variant="outline" size="sm" onClick={onOpenGoldenRecord} disabled={!contact.backendId}>
                <ExternalLink className="h-3.5 w-3.5" /> 360° Record
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <ConfirmDialog
                  title={`Delete "${contact.name}"?`}
                  description="Linked leads, bookings and invoices stay intact."
                  confirmLabel="Delete"
                  onConfirm={onDelete}
                  trigger={
                    <Button variant="outline" size="sm">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </Button>
                  }
                />
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
