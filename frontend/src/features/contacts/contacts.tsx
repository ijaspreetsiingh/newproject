/**
 * Contacts tab — full CRUD with company linkage, communication timeline,
 * tag filters, birthday/anniversary tabs and a rich detail drawer.
 */
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserRound,
  Building2,
  Tag,
  Plus,
  Search,
  Trash2,
  Phone,
  Mail,
  MessageCircle,
  Calendar,
  Download,
  Upload,
  ChevronRight,
  Phone as PhoneIcon,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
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
  FieldRow3,
  FormSheet,
  ChipPicker,
  nextId,
  Card as FCard,
} from "./shared";
import { validateEmail, validateGstin, validatePhone } from "./shared";
import { ActivityTimeline } from "./activity-timeline";
import {
  useAllModuleRecords,
  useCreateRecord,
  useDeleteRecord,
  useModuleRecords,
  useModuleStats,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { useAddTimelineEvent, useTimeline } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { extraNumber, numericId } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import type { RecordDto, RecordInput } from "@/lib/api/types";

type ContactTab = "All Contacts" | "Birthdays" | "Anniversaries" | "No Company";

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
    status: "Prospect",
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

/** True when a passport expires inside six months — the usual visa/airline floor. */
function passportExpiryWarning(value: string): boolean {
  if (!value) return false;
  const expiry = new Date(value);
  if (Number.isNaN(expiry.getTime())) return false;
  const sixMonths = new Date();
  sixMonths.setMonth(sixMonths.getMonth() + 6);
  return expiry < sixMonths;
}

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
    company: String(extra["companyName"] ?? "—"),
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

function contactToInput(contact: Contact): RecordInput {
  return {
    name: contact.name,
    phone: contact.phone,
    email: contact.email,
    source: contact.source,
    status: contact.status,
    notes: contact.notes,
    amount: contact.revenue,
    extra: {
      companyId: contact.companyId,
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

export function ContactsTab() {
  const [rows, setRows] = useState<Contact[]>([]);
  /* Company names feed the picker and the filter, which must list every company.
   * The contacts table uses server-side paging so it stays fast at any size.
   * A separate all-records query feeds the birthday card, tag cloud and deep links. */
  const companiesQuery = useAllModuleRecords("companies");
  const contactsAllQuery = useAllModuleRecords("customers");
  const contactsQuery = useModuleRecords("customers", {
    page: 1,
    pageSize: 25,
    q: "",
    status: "all",
  });
  const createContact = useCreateRecord("customers");
  const createLead = useCreateRecord("leads");
  const updateContact = useUpdateRecord("customers");
  const deleteContact = useDeleteRecord("customers");
  const [tab, setTab] = useState<ContactTab>("All Contacts");
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All companies");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [tagFilter, setTagFilter] = useState("All tags");
  const [selected, setSelected] = useState<Contact | null>(null);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Contact>(emptyContact());
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [goldenRecordOpen, setGoldenRecordOpen] = useState(false);
  const [goldenRecordId, setGoldenRecordId] = useState<string | null>(null);
  const timelineQuery = useTimeline(selected?.backendId);
  const addTimelineEvent = useAddTimelineEvent();

  /* Companies come from the workspace, never from the demo fixtures: picking
   * one from a fixture list would stamp an invented name and GSTIN on the
   * contact. One option per name, because the select matches on the name: a
   * duplicate would add the same <option> twice and could resolve the pick to
   * the wrong company record. */
  const companyOptions = useMemo(() => {
    const byName = new Map<string, { id: number; name: string; gstin: string }>();
    for (const record of companiesQuery.data?.items ?? []) {
      const name = record.name?.trim();
      if (!name || byName.has(name)) continue;
      byName.set(name, {
        id: numericId(record.reference || record.id),
        name,
        gstin: String((record.extra ?? {})["gstin"] ?? ""),
      });
    }
    return [...byName.values()];
  }, [companiesQuery.data]);
  const companyNames = useMemo(() => companyOptions.map((c) => c.name), [companyOptions]);
  /* A saved contact can point at a company that is no longer in the module
   * (deleted or renamed). Keep that name as an option so the select shows the
   * real value instead of rendering blank while the draft still holds it. */
  const draftCompanyOptions = useMemo(
    () =>
      draft.company && draft.company !== "—" && !companyNames.includes(draft.company)
        ? ["—", draft.company, ...companyNames]
        : ["—", ...companyNames],
    [companyNames, draft.company],
  );

  useEffect(() => {
    if (contactsQuery.data) setRows(contactsQuery.data.items.map(recordToContact));
  }, [contactsQuery.data]);

  /* Deep link from Companies → a specific contact: /contacts?contact=<recordId> */
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("contact");
    const allContacts = contactsAllQuery.data?.items.map(recordToContact) ?? [];
    if (!wanted || allContacts.length === 0) return;
    const match = allContacts.find((row) => row.backendId === wanted || String(row.id) === wanted);
    if (!match) return;
    setSelected(match);
    window.history.replaceState({}, "", "/contacts");
  }, [contactsAllQuery.data]);

  const activities: Activity[] = (timelineQuery.data?.events ?? []).map((event, index) => {
    const meta = event.meta ?? {};
    const kind = ["Call", "WhatsApp", "Email", "Meeting", "Note"].includes(
      String(meta["activityType"]),
    )
      ? (String(meta["activityType"]) as Activity["type"])
      : "Note";
    return {
      id: numericId(event.id) || index + 1,
      contactId: selected?.id ?? 0,
      type: kind,
      title: String(meta["title"] ?? event.type),
      description: String(meta["description"] ?? event.body),
      date: event.createdAt.slice(0, 10),
      time: new Date(event.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      by: event.actorName ?? "Team member",
      outcome: String(meta["outcome"] ?? ""),
    };
  });

  const selectedActivities = activities;

  // Server-side paging state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Update the contacts query when filters change
  useEffect(() => {
    const query: Record<string, unknown> = {
      page,
      pageSize,
    };
    if (search) query["q"] = search;
    if (statusFilter !== "All statuses") query["status"] = statusFilter;
    if (sortKey) {
      query["sort"] = sortKey;
      query["order"] = sortDir;
    }
    contactsQuery.refetch(query);
  }, [page, pageSize, search, statusFilter, sortKey, sortDir, contactsQuery]);

  // Stats from server - use useModuleStats for total counts
  const statsQuery = useModuleStats("customers", {
    q: search,
    status: statusFilter !== "All statuses" ? statusFilter : undefined,
  });

  // Client-side filtered rows for tabs, company, tag filters
  const filtered = useMemo(
    () =>
      rows.filter((c) => {
        if (tab === "Birthdays" && !c.birthday) return false;
        if (tab === "Anniversaries" && !c.anniversary) return false;
        if (tab === "No Company" && c.companyId !== 0) return false;
        if (companyFilter !== "All companies" && c.company !== companyFilter) return false;
        if (tagFilter !== "All tags" && !c.tags.includes(tagFilter)) return false;
        return true;
      }),
    [rows, tab, companyFilter, tagFilter],
  );

  const stats = useMemo(
    () => ({
      total: statsQuery.data?.total ?? rows.length,
      active: statsQuery.data?.active ?? rows.filter((c) => c.status === "Active").length,
      companies: new Set(rows.filter((c) => c.companyId !== 0).map((c) => c.companyId)).size,
      revenue: statsQuery.data?.contractValue ?? rows.reduce((s, c) => s + c.revenue, 0),
      noCompany: rows.filter((c) => c.companyId === 0).length,
    }),
    [rows, statsQuery.data],
  );

  const upcomingBirthdays = useMemo(
    () => {
      const allContacts = contactsAllQuery.data?.items.map(recordToContact) ?? [];
      return allContacts
        .filter((c) => c.birthday)
        .map((c) => ({ c, d: c.birthday.slice(5) }))
        .sort((a, b) => a.d.localeCompare(b.d))
        .slice(0, 5);
    },
    [contactsAllQuery.data],
  );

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
    /* Block a duplicate customer before a second copy is saved. */
    const phoneTail = draft.phone.replace(/\D/g, "").slice(-10);
    const emailKey = draft.email.trim().toLowerCase();
    const duplicate = rows.find(
      (row) =>
        (!editing || row.backendId !== editing.backendId) &&
        ((phoneTail.length === 10 && row.phone.replace(/\D/g, "").slice(-10) === phoneTail) ||
          (emailKey.length > 0 && row.email.trim().toLowerCase() === emailKey)),
    );
    if (duplicate) {
      toast.error(
        `This phone or email already belongs to contact "${duplicate.name}". Open that contact instead of saving a duplicate.`,
      );
      return;
    }
    try {
      if (editing) {
        if (!editing.backendId) return;
        await updateContact.mutateAsync({ id: editing.backendId, input: contactToInput(draft) });
        toast.success(`Contact "${draft.name}" updated`);
      } else {
        await createContact.mutateAsync(contactToInput(draft));
        toast.success(`Contact "${draft.name}" created`);
      }
      /* Close only after the server confirms the save, so a failed save keeps
         the filled form open instead of throwing the details away. */
      setCreating(false);
      setEditing(null);
      setDraft(emptyContact());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  function remove(c: Contact) {
    if (!c.backendId) return;
    deleteContact.mutate(c.backendId, {
      onSuccess: () => {
        if (selected?.id === c.id) setSelected(null);
        toast.success(`Contact "${c.name}" deleted`);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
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
    await contactsQuery.refetch();
  }

  async function createLeadFromContact(contact: Contact) {
    if (!contact.backendId) {
      toast.error("Save this contact before creating a linked lead");
      return;
    }
    try {
      const lead = await createLead.mutateAsync({
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        destination: contact.city,
        source: "Contact",
        status: "New",
        notes: contact.notes,
        amount: 0,
        extra: {
          customerRecordId: contact.backendId,
          companyId: contact.companyId || null,
          companyName: contact.company,
        },
      });
      await api.post("/relations", { fromId: contact.backendId, toId: lead.id, kind: "related" });
      if (contact.backendId) {
        await updateContact.mutateAsync({
          id: contact.backendId,
          input: { extra: { ...contactToInput(contact).extra, leads: contact.leads + 1 } },
        });
        await addTimelineEvent.mutateAsync({
          recordId: contact.backendId,
          type: "lead_created",
          body: `Lead ${lead.reference || lead.name} created from this contact`,
        });
      }
      toast.success(`Lead ${lead.reference || lead.name} created and linked to ${contact.name}`);
      await contactsQuery.refetch();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  const exportContacts = () => {
    const columns = [
      "Name",
      "Phone",
      "Email",
      "Company",
      "Designation",
      "City",
      "Country",
      "Status",
      "Tags",
      "Birthday",
      "Anniversary",
    ];
    const quote = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = [
      columns,
      ...filtered.map((contact) => [
        contact.name,
        contact.phone,
        contact.email,
        contact.company,
        contact.designation,
        contact.city,
        contact.country,
        contact.status,
        contact.tags.join("; "),
        contact.birthday,
        contact.anniversary,
      ]),
    ];
    const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "contacts.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`${filtered.length} contacts exported to CSV`);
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
      const result = await api.post<{
        created: number;
        skipped: number;
        issues?: Array<{ row: number; message: string }>;
      }>("/workspace/customers/import", {
        filename: importFile.name,
        ...(isCsv ? { csv: new TextDecoder().decode(buffer) } : { base64: btoa(binary) }),
      });
      await contactsQuery.refetch();
      setImportOpen(false);
      setImportFile(null);
      toast.success(
        `Imported ${result.created} contacts${result.skipped ? `; skipped ${result.skipped}` : ""}`,
      );
      if (result.issues?.length) toast.warning(`${result.issues.length} rows need review`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not import contacts");
    } finally {
      setImportBusy(false);
    }
  };

  const cols: ProCol<Contact>[] = [
    {
      key: "name",
      label: "Contact",
      render: (c) => (
        <div className="flex items-center gap-2">
          <Avatar name={c.name} size={30} tone="blue" />
          <div className="min-w-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelected(c);
              }}
              className="truncate font-semibold text-primary hover:underline"
            >
              {c.name}
            </button>
            <p className="truncate text-xs text-muted-foreground">
              {c.designation} · {c.city}
            </p>
          </div>
        </div>
      ),
      sortValue: (c) => c.name,
    },
    {
      key: "contact",
      label: "Contact Info",
      render: (c) => (
        <div>
          <p className="text-sm">{c.phone}</p>
          <p className="text-xs text-muted-foreground">{c.email || "—"}</p>
        </div>
      ),
      sortValue: (c) => c.phone,
    },
    {
      key: "company",
      label: "Company",
      render: (c) => (
        <div>
          <p className="text-sm font-medium">{c.company}</p>
          <p className="text-xs text-muted-foreground">{c.tags.slice(0, 2).join(", ") || "—"}</p>
        </div>
      ),
      sortValue: (c) => c.company,
    },
    {
      key: "status",
      label: "Status",
      render: (c) => <StatusPill v={c.status} />,
      sortValue: (c) => c.status,
    },
    {
      key: "activity",
      label: "Activity",
      render: (c) => (
        <div className="text-xs">
          <p>
            {c.leads} leads · {c.bookings} bookings
          </p>
          <p className="text-muted-foreground">{inr(c.revenue)} revenue</p>
        </div>
      ),
      sortValue: (c) => c.revenue,
      align: "right",
    },
    {
      key: "last",
      label: "Last Contact",
      render: (c) => <span className="text-xs text-muted-foreground">{c.lastContact}</span>,
      sortValue: (c) => c.lastContact,
    },
    {
      key: "actions",
      label: "Actions",
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (!c.phone) {
                toast.error("This contact has no phone number");
                return;
              }
              window.location.href = `tel:${c.phone.replace(/[^+\d*#]/g, "")}`;
            }}
            title="Call"
          >
            <Phone className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={(event) => askWhatsApp({ name: c.name, phone: c.phone }, event.currentTarget)}
            title="Open WhatsApp"
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openEdit(c)} title="Edit">
            <UserRound className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => remove(c)} title="Delete">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contacts"
        subtitle={`${stats.total} contacts · ${stats.active} active · ${stats.companies} companies · ${inr(stats.revenue)} revenue`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" />
              Import
            </Button>
            <Button variant="outline" size="sm" onClick={exportContacts}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Contact
            </Button>
          </>
        }
      />
      {contactsQuery.isLoading && (
        <p className="text-xs text-muted-foreground">Loading contacts saved in your workspace…</p>
      )}
      {contactsQuery.isError && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load contacts from the workspace API.
        </p>
      )}
      <Stats>
        <Stat
          label="Total Contacts"
          value={stats.total}
          sub="All records"
          icon={<Users className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Active"
          value={stats.active}
          sub="Reachable"
          icon={<UserRound className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Companies"
          value={stats.companies}
          sub="Linked"
          icon={<Building2 className="h-5 w-5" />}
          tone="violet"
        />
        <Stat
          label="No Company"
          value={stats.noCompany}
          sub="Individuals"
          icon={<Tag className="h-5 w-5" />}
          tone="orange"
        />
      </Stats>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar
            className="mb-0"
            tabs={["All Contacts", "Birthdays", "Anniversaries", "No Company"]}
            value={tab}
            onChange={(v) => setTab(v as ContactTab)}
          />
        </div>
        <FilterBar
          flush
          right={
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect
                value={companyFilter}
                onChange={setCompanyFilter}
                options={["All companies", ...companyNames]}
                placeholder="Company"
              />
              <NativeSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All statuses", ...CONTACT_STATUSES]}
                placeholder="Status"
              />
              <NativeSelect
                value={tagFilter}
                onChange={setTagFilter}
                options={["All tags", ...TAG_NAMES]}
                placeholder="Tag"
              />
            </div>
          }
        >
          <SearchBox
            placeholder="Search name, phone, email, company, tag…"
            value={search}
            onChange={setSearch}
          />
        </FilterBar>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <DataTablePro<Contact>
          cols={cols}
          rows={rows}
          getRowId={(c) => c.id}
          selectable={false}
          onRowClick={(c) => setSelected(c)}
          label="contacts"
          total={stats.total}
          empty="No contacts match your filters."
          toolbar={
            <div className="flex items-center justify-between border-b px-3 py-2 text-xs text-muted-foreground">
              <span>{rows.length} contacts in view</span>
              <Button size="sm" variant="outline" onClick={() => { if (selected?.backendId) { setGoldenRecordId(selected.backendId); setGoldenRecordOpen(true); } }} disabled={!selected}>
                <Users className="h-3.5 w-3.5" />
                Golden Record
              </Button>
            </div>
          }
          server={{
            page: page - 1,
            perPage: pageSize,
            total: contactsQuery.data?.meta?.total ?? stats.total,
            loading: contactsQuery.isLoading,
            onPageChange: (p) => setPage(p + 1),
            onPerPageChange: setPageSize,
            onSortChange: (key, dir) => {
              setSortKey(key);
              setSortDir(dir);
              setPage(1);
            },
          }}
        />
        <div className="space-y-4">
          <FCard title="Upcoming Birthdays">
            <div className="space-y-2">
              {upcomingBirthdays.length === 0 && (
                <p className="text-sm text-muted-foreground">No birthdays recorded.</p>
              )}
              {upcomingBirthdays.map(({ c }) => (
                <button
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="flex w-full items-center justify-between rounded-lg border p-2 text-left hover:bg-muted/40"
                >
                  <div className="flex items-center gap-2">
                    <Avatar name={c.name} size={28} tone="orange" />
                    <div>
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{c.birthday}</p>
                    </div>
                  </div>
                  <Pill tone="orange">Birthday</Pill>
                </button>
              ))}
            </div>
          </FCard>
          <FCard title="Tag Cloud">
            <div className="flex flex-wrap gap-1.5">
              {TAG_NAMES.map((t) => {
                const allContacts = contactsAllQuery.data?.items.map(recordToContact) ?? [];
                const count = allContacts.filter((c) => c.tags.includes(t)).length;
                return (
                  <button
                    key={t}
                    onClick={() => setTagFilter(t)}
                    className="rounded-full bg-muted px-2.5 py-1 text-xs hover:bg-accent"
                  >
                    {t}{" "}
                    <span className="text-muted-foreground">({count})</span>
                  </button>
                );
              })}
            </div>
          </FCard>
          <FCard title="Quick Actions">
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                size="sm"
                onClick={() =>
                  toast.error(
                    "Birthday wishes require an approved WhatsApp or email campaign; create one from Marketing.",
                  )
                }
              >
                <Calendar className="h-4 w-4" />
                Send Birthday Wishes
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                size="sm"
                onClick={exportContacts}
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </FCard>
        </div>
      </div>

      {/* Create / edit sheet */}
      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit Contact — ${editing.name}` : "New Contact"}
        onSave={save}
      >
        <FCard title="Personal Information">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Full Name *">
                <input
                  className={inputCls}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Tushar Mohan"
                />
              </Field>
              <Field label="Phone *">
                <input
                  className={inputCls}
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="+91 98xxxxxxxx"
                />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Email">
                <input
                  className={inputCls}
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  placeholder="name@gmail.com"
                />
              </Field>
              <Field label="Designation">
                <input
                  className={inputCls}
                  value={draft.designation}
                  onChange={(e) => setDraft({ ...draft, designation: e.target.value })}
                  placeholder="e.g. Director"
                />
              </Field>
            </FieldRow>
          </div>
        </FCard>
        <FCard title="Company & Location">
          <div className="grid gap-3">
            <Field label="Company">
              <NativeSelect
                value={draft.company || "—"}
                onChange={(v) => {
                  const comp = companyOptions.find((c) => c.name === v);
                  setDraft({
                    ...draft,
                    companyId: comp?.id ?? 0,
                    company: comp ? comp.name : "—",
                    gstin: comp?.gstin ?? "",
                  });
                }}
                options={draftCompanyOptions}
              />
            </Field>
            <FieldRow>
              <Field label="City">
                <input
                  className={inputCls}
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  placeholder="Delhi"
                />
              </Field>
              <Field label="Country">
                <input
                  className={inputCls}
                  value={draft.country}
                  onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                />
              </Field>
            </FieldRow>
            <Field label="GSTIN (for billing)">
              <input
                className={inputCls}
                value={draft.gstin}
                onChange={(e) => setDraft({ ...draft, gstin: e.target.value })}
                placeholder="07AABCA1234A1Z5"
              />
            </Field>
          </div>
        </FCard>
        <FCard title="Traveller profile">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Passport number">
                <input
                  className={inputCls}
                  value={draft.passportNumber ?? ""}
                  onChange={(e) => setDraft({ ...draft, passportNumber: e.target.value })}
                  placeholder="e.g. M1234567"
                />
              </Field>
              <Field label="Passport expiry">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.passportExpiry ?? ""}
                  onChange={(e) => setDraft({ ...draft, passportExpiry: e.target.value })}
                />
                {passportExpiryWarning(draft.passportExpiry ?? "") && (
                  <p className="mt-1 text-[11px] text-warning">
                    Expires within 6 months — most visas and airlines need longer validity.
                  </p>
                )}
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Nationality">
                <input
                  className={inputCls}
                  value={draft.nationality ?? ""}
                  onChange={(e) => setDraft({ ...draft, nationality: e.target.value })}
                  placeholder="Indian"
                />
              </Field>
              <Field label="Traveller type">
                <NativeSelect
                  value={draft.travellerType ?? "Adult"}
                  onChange={(v) => setDraft({ ...draft, travellerType: v as TravellerType })}
                  options={[...TRAVELLER_TYPES]}
                />
              </Field>
            </FieldRow>
          </div>
        </FCard>
        <FCard title="Source & Preferences">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Source">
                <NativeSelect
                  value={draft.source}
                  onChange={(v) => setDraft({ ...draft, source: v })}
                  options={SOURCES}
                />
              </Field>
              <Field label="Status">
                <NativeSelect
                  value={draft.status}
                  onChange={(v) => setDraft({ ...draft, status: v as ContactStatus })}
                  options={CONTACT_STATUSES}
                />
              </Field>
              <Field label="Preferred Channel">
                <NativeSelect
                  value={draft.preferred}
                  onChange={(v) => setDraft({ ...draft, preferred: v as Channel })}
                  options={CHANNELS}
                />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Birthday">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.birthday}
                  onChange={(e) => setDraft({ ...draft, birthday: e.target.value })}
                />
              </Field>
              <Field label="Anniversary">
                <input
                  type="date"
                  className={inputCls}
                  value={draft.anniversary}
                  onChange={(e) => setDraft({ ...draft, anniversary: e.target.value })}
                />
              </Field>
            </FieldRow>
            <Field label="Tags">
              <ChipPicker
                options={TAG_NAMES}
                selected={draft.tags}
                onToggle={(v) =>
                  setDraft({
                    ...draft,
                    tags: draft.tags.includes(v)
                      ? draft.tags.filter((x) => x !== v)
                      : [...draft.tags, v],
                  })
                }
              />
            </Field>
            <Field label="Notes">
              <textarea
                className={inputCls + " min-h-[80px]"}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Preferences, allergies, special requests…"
              />
            </Field>
          </div>
        </FCard>
      </FormSheet>

      {/* Detail drawer */}
      <ContactDetail
        contact={selected}
        activities={selectedActivities}
        onClose={() => setSelected(null)}
        onEdit={() => {
          if (selected) {
            openEdit(selected);
            setSelected(null);
          }
        }}
        onDelete={() => {
          if (selected) remove(selected);
        }}
        onAddActivity={addActivity}
        onCreateLead={() => selected && void createLeadFromContact(selected)}
      />

      {/* Import dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Import Contacts</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block cursor-pointer rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
              {importFile?.name ?? "Choose a CSV / Excel file"}
              <input
                className="sr-only"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(event) => setImportFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              Supported: .csv, .xlsx up to 10 MB. Map columns after upload.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>
                Cancel
              </Button>
              <Button disabled={importBusy} onClick={() => void importContacts()}>
                {importBusy ? "Importing…" : "Import"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ========================================================================= */
/* Contact detail drawer                                                      */
/* ========================================================================= */
function ContactDetail({
  contact,
  activities,
  onClose,
  onEdit,
  onDelete,
  onAddActivity,
  onCreateLead,
}: {
  contact: Contact | null;
  activities: Activity[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddActivity: (a: Activity) => void;
  onCreateLead: () => void;
}) {
  if (!contact) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-foreground/20" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-[560px] flex-col border-l bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <Avatar name={contact.name} size={36} tone="blue" />
            <div>
              <p className="text-sm font-semibold">{contact.name}</p>
              <p className="text-xs text-muted-foreground">
                {contact.designation} · {contact.company}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-lg hover:bg-accent"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Pills */}
          <div className="flex flex-wrap gap-1.5">
            {contact.tags.map((t) => (
              <Pill key={t} tone="blue">
                {t}
              </Pill>
            ))}
            <StatusPill v={contact.status} />
            <Pill tone="violet">{contact.preferred}</Pill>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Leads</p>
              <p className="text-lg font-bold">{contact.leads}</p>
            </div>
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Bookings</p>
              <p className="text-lg font-bold">{contact.bookings}</p>
            </div>
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Revenue</p>
              <p className="text-sm font-bold">{inr(contact.revenue)}</p>
            </div>
          </div>

          {/* Profile */}
          <DescriptionList
            items={[
              { label: "Phone", value: contact.phone },
              { label: "Email", value: contact.email || "—" },
              { label: "Company", value: contact.company },
              { label: "Designation", value: contact.designation || "—" },
              { label: "City", value: `${contact.city}, ${contact.country}` },
              { label: "Source", value: contact.source },
              { label: "Birthday", value: contact.birthday || "—" },
              { label: "Anniversary", value: contact.anniversary || "—" },
              { label: "Last Contact", value: contact.lastContact },
              { label: "GSTIN", value: contact.gstin || "—" },
            ]}
          />

          {/* Traveller profile */}
          <FCard title="Traveller profile">
            <DescriptionList
              items={[
                { label: "Passport number", value: contact.passportNumber || "—" },
                { label: "Passport expiry", value: contact.passportExpiry || "—" },
                { label: "Nationality", value: contact.nationality || "—" },
                { label: "Traveller type", value: contact.travellerType || "Adult" },
              ]}
            />
            {passportExpiryWarning(contact.passportExpiry ?? "") && (
              <p className="mt-2 text-xs font-medium text-amber-600">
                Passport expires within six months — airlines and visa desks usually require a longer
                validity.
              </p>
            )}
          </FCard>

          {/* Quick actions */}
          <FCard title="Quick Actions">
            <div className="grid grid-cols-4 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (contact.phone)
                    window.location.href = `tel:${contact.phone.replace(/[^+\d*#]/g, "")}`;
                  else toast.error("This contact has no phone number");
                }}
              >
                <PhoneIcon className="h-4 w-4" />
                Call
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={(event) =>
                  askWhatsApp({ name: contact.name, phone: contact.phone }, event.currentTarget)
                }
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (contact.email) window.location.href = `mailto:${contact.email}`;
                  else toast.error("This contact has no email address");
                }}
              >
                <Mail className="h-4 w-4" />
                Email
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onCreateLead}
                disabled={!contact.backendId}
              >
                <Plus className="h-4 w-4" />
                Lead
              </Button>
            </div>
          </FCard>

          {/* Communication timeline */}
          <ActivityTimeline activities={activities} onAdd={onAddActivity} />

          {/* Notes */}
          <FCard title="Notes">
            <p className="text-sm text-muted-foreground">{contact.notes || "No notes yet."}</p>
          </FCard>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t p-3">
          <Button variant="outline" size="sm" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
