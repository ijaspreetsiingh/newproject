/**
 * Companies tab — full CRUD with linked contacts, travel policy, cost
 * centres, outstanding aging and consolidated billing. Cross-links to the
 * contacts that belong to each company.
 */
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Users,
  Download,
  Upload,
  Plus,
  Search,
  Trash2,
  Phone,
  Mail,
  ChevronRight,
  FileText,
  Wallet,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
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
import { inr } from "@/lib/crm-data";
import { INDUSTRIES, TAG_NAMES } from "./data";
import { useAuth } from "@/lib/api/auth";
import { useStaffOptions } from "@/lib/staff";
import {
  COMPANY_STATUSES,
  COMPANY_SIZES,
  type Company,
  type CompanyStatus,
  type CompanySize,
  type Contact,
} from "./types";
import {
  inputCls,
  Field,
  FieldRow,
  FieldRow3,
  FormSheet,
  ChipPicker,
  Card as FCard,
} from "./shared";
import {
  useCreateRecord,
  useDeleteRecord,
  useModuleRecords,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { extraBool, extraNumber, numericId } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import type { RecordDto, RecordInput } from "@/lib/api/types";

type CompanyTab = "All Companies" | "Active" | "Prospects" | "Partners";

function emptyCompany(accountManager = ""): Company {
  return {
    id: 0,
    name: "",
    industry: INDUSTRIES[0]!,
    gstin: "",
    pan: "",
    website: "",
    phone: "",
    email: "",
    billingAddress: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    size: "11-50",
    status: "Prospect",
    accountManager,
    contacts: 0,
    openLeads: 0,
    bookings: 0,
    revenue: 0,
    outstanding: 0,
    tags: [],
    notes: "",
    travelPolicy: "",
    costCentres: [],
    gstApplicable: true,
    paymentTerms: "Net 30",
  };
}

function recordToCompany(record: RecordDto): Company {
  const extra = record.extra ?? {};
  const tags = Array.isArray(extra["tags"]) ? extra["tags"].map(String) : [];
  const costCentres = Array.isArray(extra["costCentres"]) ? extra["costCentres"].map(String) : [];
  const size = ["1-10", "11-50", "51-200", "201-1000", "1000+"].includes(String(extra["size"]))
    ? (String(extra["size"]) as CompanySize)
    : "11-50";
  const status: CompanyStatus =
    record.status === "Inactive" || record.status === "Prospect"
      ? record.status
      : record.status === "Pending"
        ? "Prospect"
        : "Active";
  return {
    id: numericId(record.reference || record.id),
    backendId: record.id,
    name: record.name,
    industry: String(extra["industry"] ?? "Other"),
    gstin: String(extra["gstin"] ?? ""),
    pan: String(extra["pan"] ?? ""),
    website: String(extra["website"] ?? ""),
    phone: record.phone,
    email: record.email,
    billingAddress: String(extra["billingAddress"] ?? ""),
    city: String(extra["city"] ?? ""),
    state: String(extra["state"] ?? ""),
    country: String(extra["country"] ?? "India"),
    pincode: String(extra["pincode"] ?? ""),
    size,
    status,
    accountManager: record.owner || "Unassigned",
    contacts: extraNumber(record, "contacts"),
    openLeads: extraNumber(record, "openLeads"),
    bookings: extraNumber(record, "bookings"),
    revenue: record.amount || extraNumber(record, "revenue"),
    outstanding: extraNumber(record, "outstanding"),
    tags,
    notes: record.notes,
    travelPolicy: String(extra["travelPolicy"] ?? ""),
    costCentres,
    gstApplicable: extraBool(record, "gstApplicable", true),
    paymentTerms: String(extra["paymentTerms"] ?? "Net 30"),
  };
}

function companyToInput(company: Company): RecordInput {
  return {
    name: company.name,
    phone: company.phone,
    email: company.email,
    owner: company.accountManager,
    status: company.status,
    notes: company.notes,
    extra: {
      industry: company.industry,
      gstin: company.gstin,
      pan: company.pan,
      website: company.website,
      billingAddress: company.billingAddress,
      city: company.city,
      state: company.state,
      country: company.country,
      pincode: company.pincode,
      size: company.size,
      tags: company.tags,
      travelPolicy: company.travelPolicy,
      costCentres: company.costCentres,
      gstApplicable: company.gstApplicable,
      paymentTerms: company.paymentTerms,
    },
  };
}

export function CompaniesTab() {
  const [rows, setRows] = useState<Company[]>([]);
  const companiesQuery = useModuleRecords("companies", { pageSize: 500 });
  const contactsQuery = useModuleRecords("customers", { pageSize: 500 });
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const bookingsQuery = useModuleRecords("bookings", { pageSize: 500 });
  const invoicesQuery = useModuleRecords("finance", { pageSize: 500 });
  const createCompany = useCreateRecord("companies");
  const updateCompany = useUpdateRecord("companies");
  const deleteCompany = useDeleteRecord("companies");
  const [tab, setTab] = useState<CompanyTab>("All Companies");
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("All industries");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selected, setSelected] = useState<Company | null>(null);
  const [editing, setEditing] = useState<Company | null>(null);
  const [creating, setCreating] = useState(false);
  // Account managers are the organisation's own members, never a demo list.
  // The form mounts only after openCreate/openEdit, so the seed draft is blank;
  // a new company is then assigned to whoever is signed in, not to whoever
  // happens to sort first in the team list.
  const { user } = useAuth();
  const [draft, setDraft] = useState<Company>(() => emptyCompany());
  // Keep a company's current manager selectable even if they left the team.
  const staffOptions = useStaffOptions([draft.accountManager]);
  const defaultManager = user?.name ?? staffOptions[0] ?? "";
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  useEffect(() => {
    if (!companiesQuery.data) return;
    const contacts = contactsQuery.data?.items ?? [];
    const leads = leadsQuery.data?.items ?? [];
    const bookings = bookingsQuery.data?.items ?? [];
    const invoices = invoicesQuery.data?.items ?? [];
    const belongs = (record: RecordDto, company: Company) =>
      String(record.extra?.["companyId"] ?? "") === company.backendId ||
      String(record.extra?.["companyName"] ?? record.extra?.["company"] ?? "")
        .trim()
        .toLowerCase() === company.name.trim().toLowerCase();
    setRows(
      companiesQuery.data.items.map((record) => {
        const company = recordToCompany(record);
        const companyContacts = contacts.filter((item) => belongs(item, company));
        const companyLeads = leads.filter(
          (item) =>
            belongs(item, company) && !["Won", "Lost", "Closed", "Cancelled"].includes(item.status),
        );
        const companyBookings = bookings.filter(
          (item) => belongs(item, company) && !["Cancelled", "Refunded"].includes(item.status),
        );
        const companyInvoices = invoices.filter(
          (item) => (item.tab === "Invoices" || item.tab === null) && belongs(item, company),
        );
        const outstanding = companyInvoices.reduce((sum, invoice) => {
          if (["Paid", "Cancelled"].includes(invoice.status)) return sum;
          const payments = Array.isArray(invoice.extra?.["payments"])
            ? (invoice.extra["payments"] as Array<Record<string, unknown>>)
            : [];
          const collected = payments.reduce(
            (paid, payment) => paid + Number(payment["amount"] ?? 0),
            0,
          );
          return sum + Math.max(0, invoice.amount - collected);
        }, 0);
        const revenue = companyInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
        return {
          ...company,
          contacts: companyContacts.length,
          openLeads: companyLeads.length,
          bookings: companyBookings.length,
          revenue,
          outstanding,
        };
      }),
    );
  }, [
    companiesQuery.data,
    contactsQuery.data,
    leadsQuery.data,
    bookingsQuery.data,
    invoicesQuery.data,
  ]);

  const filtered = useMemo(
    () =>
      rows.filter((c) => {
        if (tab === "Active" && c.status !== "Active") return false;
        if (tab === "Prospects" && c.status !== "Prospect") return false;
        if (tab === "Partners" && !c.tags.includes("Partner")) return false;
        if (industryFilter !== "All industries" && c.industry !== industryFilter) return false;
        if (statusFilter !== "All statuses" && c.status !== statusFilter) return false;
        if (
          search &&
          !`${c.name} ${c.city} ${c.industry} ${c.gstin} ${c.tags.join(" ")}`
            .toLowerCase()
            .includes(search.toLowerCase())
        )
          return false;
        return true;
      }),
    [rows, tab, search, industryFilter, statusFilter],
  );

  const stats = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((c) => c.status === "Active").length,
      prospects: rows.filter((c) => c.status === "Prospect").length,
      revenue: rows.reduce((s, c) => s + c.revenue, 0),
      outstanding: rows.reduce((s, c) => s + c.outstanding, 0),
      contacts: rows.reduce((s, c) => s + c.contacts, 0),
    }),
    [rows],
  );

  // Contacts linked to the selected company
  const linkedContacts = useMemo(
    () =>
      (contactsQuery.data?.items ?? [])
        .filter(
          (record) =>
            selected &&
            (String(record.extra?.["companyId"] ?? "") === selected.backendId ||
              String(
                record.extra?.["companyName"] ?? record.extra?.["company"] ?? "",
              ).toLowerCase() === selected.name.toLowerCase()),
        )
        .map((record) => ({
          id: numericId(record.reference || record.id),
          backendId: record.id,
          name: record.name,
          phone: record.phone,
          email: record.email,
          companyId: selected ? selected.id : 0,
          company: selected?.name ?? "",
          designation: String(record.extra?.["designation"] ?? ""),
          city: String(record.extra?.["city"] ?? ""),
          country: String(record.extra?.["country"] ?? ""),
          tags: Array.isArray(record.extra?.["tags"])
            ? (record.extra["tags"] as unknown[]).map(String)
            : [],
          source: record.source,
          status:
            record.status === "Inactive"
              ? ("Inactive" as const)
              : record.status === "Active"
                ? ("Active" as const)
                : ("Prospect" as const),
          preferred: "Email" as const,
          birthday: "",
          anniversary: "",
          lastContact: record.updatedAt.slice(0, 10),
          notes: record.notes,
          leads: 0,
          bookings: 0,
          revenue: record.amount,
          gstin: String(record.extra?.["gstin"] ?? ""),
        })),
    [contactsQuery.data, selected],
  );
  const allOutstandingInvoices = useMemo(
    () =>
      (invoicesQuery.data?.items ?? [])
        .filter((record) => record.tab === "Invoices" || record.tab === null)
        .filter((record) => !["Paid", "Cancelled"].includes(record.status))
        .map((record) => {
          const dueDate = String(record.extra?.["dueISO"] ?? record.extra?.["dueDate"] ?? "").slice(
            0,
            10,
          );
          const daysOverdue = dueDate
            ? Math.max(
                0,
                Math.floor((Date.now() - new Date(`${dueDate}T00:00:00Z`).getTime()) / 86_400_000),
              )
            : 0;
          const payments = Array.isArray(record.extra?.["payments"])
            ? (record.extra["payments"] as Array<Record<string, unknown>>)
            : [];
          const collected = payments.reduce(
            (sum, payment) => sum + Number(payment["amount"] ?? 0),
            0,
          );
          return {
            id: numericId(record.reference || record.id),
            invoiceNo: record.reference || record.name,
            amount: Math.max(0, record.amount - collected),
            dueDate: dueDate || "—",
            daysOverdue,
            bucket:
              daysOverdue > 60
                ? "60+"
                : daysOverdue > 30
                  ? "31-60"
                  : daysOverdue > 0
                    ? "1-30"
                    : "Current",
            companyId: String(record.extra?.["companyId"] ?? ""),
            companyName: String(record.extra?.["companyName"] ?? record.extra?.["company"] ?? ""),
          };
        })
        .filter((invoice) => invoice.amount > 0),
    [invoicesQuery.data],
  );
  const companyInvoices = useMemo(
    () =>
      selected
        ? allOutstandingInvoices.filter(
            (invoice) =>
              invoice.companyId === selected.backendId ||
              invoice.companyName.trim().toLowerCase() === selected.name.trim().toLowerCase(),
          )
        : [],
    [allOutstandingInvoices, selected],
  );

  function exportCompanies() {
    const columns: Array<keyof Company> = [
      "name",
      "industry",
      "gstin",
      "pan",
      "website",
      "phone",
      "email",
      "billingAddress",
      "city",
      "state",
      "country",
      "pincode",
      "size",
      "status",
      "accountManager",
      "paymentTerms",
      "travelPolicy",
      "notes",
    ];
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [
      columns.join(","),
      ...rows.map((company) => columns.map((key) => escape(company[key])).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "companies.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importCompanies() {
    if (!importFile) {
      toast.error("Choose a CSV or Excel file first");
      return;
    }
    if (importFile.size > 10 * 1024 * 1024) {
      toast.error("The file must be 10 MB or smaller");
      return;
    }
    setImportBusy(true);
    try {
      const bytes = new Uint8Array(await importFile.arrayBuffer());
      let binary = "";
      bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
      });
      const result = await api.post<{
        created: number;
        skipped: number;
        issues?: Array<{ row: number; message: string }>;
      }>("/workspace/companies/import", { filename: importFile.name, base64: btoa(binary) });
      await companiesQuery.refetch();
      toast.success(
        `Imported ${result.created} companies${result.skipped ? `; ${result.skipped} rows skipped` : ""}`,
      );
      if (result.issues?.length)
        toast.warning(
          result.issues
            .slice(0, 3)
            .map((issue) => `Row ${issue.row}: ${issue.message}`)
            .join(" · "),
        );
      setImportOpen(false);
      setImportFile(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImportBusy(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setDraft(emptyCompany(defaultManager));
    setCreating(true);
  }
  function openEdit(c: Company) {
    setEditing(c);
    setDraft({ ...c, tags: [...c.tags], costCentres: [...c.costCentres] });
    setCreating(true);
  }
  async function save() {
    if (!draft.name.trim()) {
      toast.error("Company name is required");
      return;
    }
    try {
      if (editing) {
        if (!editing.backendId) throw new Error("This company is not linked to a workspace record");
        await updateCompany.mutateAsync({ id: editing.backendId, input: companyToInput(draft) });
        toast.success(`Company "${draft.name}" updated`);
      } else {
        await createCompany.mutateAsync(companyToInput(draft));
        toast.success(`Company "${draft.name}" created`);
      }
      setCreating(false);
      setEditing(null);
      setDraft(emptyCompany());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  function remove(c: Company) {
    if (!c.backendId) return;
    deleteCompany.mutate(c.backendId, {
      onSuccess: () => {
        if (selected?.id === c.id) setSelected(null);
        toast.success(`Company "${c.name}" deleted`);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  }

  const cols: ProCol<Company>[] = [
    {
      key: "name",
      label: "Company",
      render: (c) => (
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet">
            <Building2 className="h-4 w-4" />
          </div>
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
              {c.industry} · {c.city}
            </p>
          </div>
        </div>
      ),
      sortValue: (c) => c.name,
    },
    {
      key: "gstin",
      label: "GSTIN",
      render: (c) => <span className="font-mono text-xs">{c.gstin || "—"}</span>,
      sortValue: (c) => c.gstin,
    },
    {
      key: "contacts",
      label: "Contacts",
      render: (c) => (
        <div className="text-xs">
          <p>{c.contacts} contacts</p>
          <p className="text-muted-foreground">{c.openLeads} open leads</p>
        </div>
      ),
      sortValue: (c) => c.contacts,
    },
    {
      key: "business",
      label: "Business",
      render: (c) => (
        <div className="text-xs">
          <p>{c.bookings} bookings</p>
          <p className="text-muted-foreground">{inr(c.revenue)}</p>
        </div>
      ),
      sortValue: (c) => c.revenue,
      align: "right",
    },
    {
      key: "outstanding",
      label: "Outstanding",
      render: (c) => (
        <span
          className={
            c.outstanding > 0
              ? "text-sm font-semibold text-warning"
              : "text-sm text-muted-foreground"
          }
        >
          {inr(c.outstanding)}
        </span>
      ),
      sortValue: (c) => c.outstanding,
      align: "right",
    },
    {
      key: "status",
      label: "Status",
      render: (c) => <StatusPill v={c.status} />,
      sortValue: (c) => c.status,
    },
    {
      key: "manager",
      label: "Account Mgr",
      render: (c) => <span className="text-xs">{c.accountManager}</span>,
      sortValue: (c) => c.accountManager,
    },
    {
      key: "actions",
      label: "Actions",
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button asChild size="sm" variant="ghost" title="Call" disabled={!c.phone}>
            <a href={c.phone ? `tel:${c.phone}` : undefined}>
              <Phone className="h-3.5 w-3.5" />
            </a>
          </Button>
          <Button asChild size="sm" variant="ghost" title="Email" disabled={!c.email}>
            <a href={c.email ? `mailto:${c.email}` : undefined}>
              <Mail className="h-3.5 w-3.5" />
            </a>
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openEdit(c)} title="Edit">
            <Building2 className="h-3.5 w-3.5" />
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
        title="Companies"
        subtitle={`${rows.length} companies · ${stats.active} active · ${stats.contacts} contacts · ${inr(stats.revenue)} revenue · ${inr(stats.outstanding)} outstanding`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" />
              Import
            </Button>
            <Button variant="outline" size="sm" onClick={exportCompanies}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Company
            </Button>
          </>
        }
      />
      {companiesQuery.isLoading && (
        <p className="text-xs text-muted-foreground">Loading companies saved in your workspace…</p>
      )}
      {companiesQuery.isError && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load companies from the workspace API.
        </p>
      )}
      <Stats>
        <Stat
          label="Total Companies"
          value={stats.total}
          sub="All records"
          icon={<Building2 className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Active"
          value={stats.active}
          sub="Paying clients"
          icon={<Building2 className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Prospects"
          value={stats.prospects}
          sub="In pipeline"
          icon={<Users className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Outstanding"
          value={inr(stats.outstanding)}
          sub="To collect"
          icon={<Wallet className="h-5 w-5" />}
          tone="red"
        />
      </Stats>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar
            className="mb-0"
            tabs={["All Companies", "Active", "Prospects", "Partners"]}
            value={tab}
            onChange={(v) => setTab(v as CompanyTab)}
          />
        </div>
        <FilterBar
          flush
          right={
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect
                value={industryFilter}
                onChange={setIndustryFilter}
                options={["All industries", ...INDUSTRIES]}
                placeholder="Industry"
              />
              <NativeSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All statuses", ...COMPANY_STATUSES]}
                placeholder="Status"
              />
            </div>
          }
        >
          <SearchBox
            placeholder="Search company, city, GSTIN, tag…"
            value={search}
            onChange={setSearch}
          />
        </FilterBar>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <DataTablePro<Company>
          cols={cols}
          rows={filtered}
          getRowId={(c) => c.id}
          onRowClick={(c) => setSelected(c)}
          label="companies"
          total={filtered.length}
          empty="No companies match your filters."
        />
        <div className="space-y-4">
          <FCard title="Top Companies by Revenue">
            <div className="space-y-2">
              {[...rows]
                .sort((a, b) => b.revenue - a.revenue)
                .slice(0, 5)
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelected(c)}
                    className="flex w-full items-center justify-between rounded-lg border p-2 text-left hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.city} · {c.contacts} contacts
                      </p>
                    </div>
                    <span className="text-sm font-semibold">{inr(c.revenue)}</span>
                  </button>
                ))}
            </div>
          </FCard>
          <FCard title="Outstanding Aging">
            <div className="space-y-2 text-sm">
              {(["Current", "1-30", "31-60", "60+"] as const).map((bucket) => {
                const amt = allOutstandingInvoices
                  .filter((i) => i.bucket === bucket)
                  .reduce((s, i) => s + i.amount, 0);
                return (
                  <div key={bucket} className="flex justify-between">
                    <span className="text-muted-foreground">
                      {bucket === "Current" ? "Current (not due)" : `${bucket} days`}
                    </span>
                    <span
                      className={bucket === "60+" ? "font-medium text-destructive" : "font-medium"}
                    >
                      {inr(amt)}
                    </span>
                  </div>
                );
              })}
              <div className="flex justify-between border-t pt-2 font-bold">
                <span>Total Outstanding</span>
                <span>{inr(stats.outstanding)}</span>
              </div>
            </div>
          </FCard>
          <FCard title="Quick Actions">
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                size="sm"
                onClick={() => {
                  window.location.assign("/invoices");
                }}
              >
                <Download className="h-4 w-4" />
                Generate Consolidated Invoice
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                size="sm"
                disabled={!selected}
                onClick={() => {
                  if (selected) openEdit(selected);
                }}
              >
                <Building2 className="h-4 w-4" />
                Edit Travel Policy
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                size="sm"
                disabled={!rows.some((company) => company.email && company.outstanding > 0)}
                onClick={() => {
                  const recipients = rows
                    .filter((company) => company.email && company.outstanding > 0)
                    .map((company) => company.email)
                    .join(",");
                  window.location.href = `mailto:${encodeURIComponent(recipients)}?subject=${encodeURIComponent("Outstanding travel invoice reminder")}`;
                }}
              >
                <Wallet className="h-4 w-4" />
                Send Payment Reminders
              </Button>
            </div>
          </FCard>
        </div>
      </div>

      {/* Create / edit sheet */}
      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit Company — ${editing.name}` : "New Company"}
        onSave={save}
      >
        <FCard title="Company Identity">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Company Name *">
                <input
                  className={inputCls}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Acme Corp"
                />
              </Field>
              <Field label="Industry">
                <NativeSelect
                  value={draft.industry}
                  onChange={(v) => setDraft({ ...draft, industry: v })}
                  options={INDUSTRIES}
                />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="GSTIN">
                <input
                  className={inputCls}
                  value={draft.gstin}
                  onChange={(e) => setDraft({ ...draft, gstin: e.target.value })}
                  placeholder="07AABCA1234A1Z5"
                />
              </Field>
              <Field label="PAN">
                <input
                  className={inputCls}
                  value={draft.pan}
                  onChange={(e) => setDraft({ ...draft, pan: e.target.value })}
                  placeholder="AABCA1234A"
                />
              </Field>
            </FieldRow>
          </div>
        </FCard>
        <FCard title="Contact Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Website">
                <input
                  className={inputCls}
                  value={draft.website}
                  onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                  placeholder="www.acme.com"
                />
              </Field>
              <Field label="Phone">
                <input
                  className={inputCls}
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="+91 22 4000 1111"
                />
              </Field>
            </FieldRow>
            <Field label="Email">
              <input
                className={inputCls}
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                placeholder="travel@acme.com"
              />
            </Field>
            <Field label="Billing Address">
              <input
                className={inputCls}
                value={draft.billingAddress}
                onChange={(e) => setDraft({ ...draft, billingAddress: e.target.value })}
                placeholder="Street, area"
              />
            </Field>
            <FieldRow3>
              <Field label="City">
                <input
                  className={inputCls}
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                />
              </Field>
              <Field label="State">
                <input
                  className={inputCls}
                  value={draft.state}
                  onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                />
              </Field>
              <Field label="Pincode">
                <input
                  className={inputCls}
                  value={draft.pincode}
                  onChange={(e) => setDraft({ ...draft, pincode: e.target.value })}
                />
              </Field>
            </FieldRow3>
          </div>
        </FCard>
        <FCard title="Account & Billing">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Size">
                <NativeSelect
                  value={draft.size}
                  onChange={(v) => setDraft({ ...draft, size: v as CompanySize })}
                  options={COMPANY_SIZES}
                />
              </Field>
              <Field label="Status">
                <NativeSelect
                  value={draft.status}
                  onChange={(v) => setDraft({ ...draft, status: v as CompanyStatus })}
                  options={COMPANY_STATUSES}
                />
              </Field>
              <Field label="Account Manager">
                <NativeSelect
                  value={draft.accountManager}
                  onChange={(v) => setDraft({ ...draft, accountManager: v })}
                  options={staffOptions}
                />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Payment Terms">
                <NativeSelect
                  value={draft.paymentTerms}
                  onChange={(v) => setDraft({ ...draft, paymentTerms: v })}
                  options={["Advance", "Net 15", "Net 30", "Net 45", "Net 60"]}
                />
              </Field>
              <Field label="GST Applicable">
                <label className="flex h-9 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.gstApplicable}
                    onChange={(e) => setDraft({ ...draft, gstApplicable: e.target.checked })}
                    className="h-4 w-4 accent-primary"
                  />
                  Charge GST
                </label>
              </Field>
            </FieldRow>
          </div>
        </FCard>
        <FCard title="Travel Policy & Cost Centres">
          <div className="grid gap-3">
            <Field label="Travel Policy">
              <textarea
                className={inputCls + " min-h-[70px]"}
                value={draft.travelPolicy}
                onChange={(e) => setDraft({ ...draft, travelPolicy: e.target.value })}
                placeholder="Economy class for < 4 hrs, hotel cap ₹8,000/night…"
              />
            </Field>
            <Field label="Cost Centres (comma separated)">
              <input
                className={inputCls}
                value={draft.costCentres.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    costCentres: e.target.value
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Sales, Engineering, HR"
              />
            </Field>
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
                className={inputCls + " min-h-[60px]"}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Procurement notes, preferences…"
              />
            </Field>
          </div>
        </FCard>
      </FormSheet>

      {/* Detail drawer */}
      <CompanyDetail
        company={selected}
        linkedContacts={linkedContacts}
        invoices={companyInvoices}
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
        onSelectContact={() => {
          window.location.assign("/contacts");
        }}
      />

      {/* Import dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Import Companies</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block cursor-pointer rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
              {importFile?.name ?? "Drop CSV / Excel here or click to browse"}
              <input
                className="sr-only"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(event) => setImportFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <p className="text-xs text-muted-foreground">Supported: .csv, .xlsx up to 10 MB.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>
                Cancel
              </Button>
              <Button disabled={importBusy} onClick={() => void importCompanies()}>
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
/* Company detail drawer                                                       */
/* ========================================================================= */
function CompanyDetail({
  company,
  linkedContacts,
  invoices,
  onClose,
  onEdit,
  onDelete,
  onSelectContact,
}: {
  company: Company | null;
  linkedContacts: Contact[];
  invoices: {
    id: number;
    invoiceNo: string;
    amount: number;
    dueDate: string;
    daysOverdue: number;
    bucket: string;
  }[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSelectContact: (c: Contact) => void;
}) {
  if (!company) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-foreground/20" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-[640px] flex-col border-l bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">{company.name}</p>
              <p className="text-xs text-muted-foreground">
                {company.industry} · {company.city}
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
            {company.tags.map((t) => (
              <Pill key={t} tone="blue">
                {t}
              </Pill>
            ))}
            <StatusPill v={company.status} />
            <Pill tone="violet">{company.size} employees</Pill>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Contacts</p>
              <p className="text-lg font-bold">{company.contacts}</p>
            </div>
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Leads</p>
              <p className="text-lg font-bold">{company.openLeads}</p>
            </div>
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Bookings</p>
              <p className="text-lg font-bold">{company.bookings}</p>
            </div>
            <div className="rounded-lg border p-2 text-center">
              <p className="text-[11px] text-muted-foreground">Revenue</p>
              <p className="text-sm font-bold">{inr(company.revenue)}</p>
            </div>
          </div>

          {/* Profile */}
          <DescriptionList
            items={[
              { label: "Industry", value: company.industry },
              { label: "GSTIN", value: company.gstin || "—" },
              { label: "PAN", value: company.pan || "—" },
              { label: "Website", value: company.website || "—" },
              { label: "Phone", value: company.phone || "—" },
              { label: "Email", value: company.email || "—" },
              {
                label: "Billing Address",
                value: `${company.billingAddress}, ${company.city}, ${company.state} ${company.pincode}`,
              },
              { label: "Account Manager", value: company.accountManager },
              { label: "Payment Terms", value: company.paymentTerms },
              { label: "GST Applicable", value: company.gstApplicable ? "Yes" : "No" },
              { label: "Cost Centres", value: company.costCentres.join(", ") || "—" },
            ]}
          />

          {/* Linked contacts */}
          <FCard title={`Linked Contacts (${linkedContacts.length})`}>
            {linkedContacts.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No contacts linked to this company.
              </p>
            ) : (
              <div className="space-y-2">
                {linkedContacts.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onSelectContact(c)}
                    className="flex w-full items-center gap-2 rounded-lg border p-2 text-left hover:bg-muted/40"
                  >
                    <Avatar name={c.name} size={30} tone="blue" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.designation} · {c.phone}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </FCard>

          {/* Travel policy */}
          <FCard title="Travel Policy">
            <p className="text-sm text-muted-foreground">
              {company.travelPolicy || "No travel policy defined."}
            </p>
          </FCard>

          {/* Outstanding aging */}
          {company.outstanding > 0 && (
            <FCard title="Outstanding Invoices">
              <div className="space-y-2">
                {invoices.length === 0 && (
                  <p className="text-sm text-muted-foreground">No detailed invoice data.</p>
                )}
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-lg border p-2"
                  >
                    <div>
                      <p className="text-sm font-medium">{inv.invoiceNo}</p>
                      <p className="text-xs text-muted-foreground">
                        Due {inv.dueDate} ·{" "}
                        {inv.daysOverdue > 0 ? `${inv.daysOverdue}d overdue` : "not due"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{inr(inv.amount)}</p>
                      <Pill
                        tone={
                          inv.bucket === "60+"
                            ? "red"
                            : inv.bucket === "31-60"
                              ? "orange"
                              : inv.bucket === "1-30"
                                ? "orange"
                                : "green"
                        }
                      >
                        {inv.bucket}
                      </Pill>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t pt-2">
                  <span className="text-sm font-semibold">Total Outstanding</span>
                  <span className="text-sm font-bold text-warning">{inr(company.outstanding)}</span>
                </div>
              </div>
            </FCard>
          )}

          {/* Notes */}
          <FCard title="Notes">
            <p className="text-sm text-muted-foreground">{company.notes || "No notes yet."}</p>
          </FCard>

          {/* Quick actions */}
          <FCard title="Quick Actions">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => window.location.assign("/leads")}>
                <Plus className="h-4 w-4" />
                New Lead
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.assign("/quotations")}
              >
                <FileText className="h-4 w-4" />
                New Quotation
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.assign("/invoices")}
              >
                <Download className="h-4 w-4" />
                Consolidated Invoice
              </Button>
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Building2 className="h-4 w-4" />
                Edit Policy
              </Button>
            </div>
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
