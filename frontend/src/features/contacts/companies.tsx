/**
 * Companies — unified B2B / corporate travel accounts view.
 *
 * Modeled directly on the Leads & Follow Ups workspace rhythm:
 * single full-width DataTablePro, crisp toolbar (Search, switcher, Columns,
 * Quick views with live counts, Filters drawer, Reset), inline EditableCell
 * for Status & Account Manager, bulk actions, and focused 3-tab detail Sheet.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Check,
  ChevronRight,
  Columns3,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  UserCheck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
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
import { INDUSTRIES, TAG_NAMES } from "./data";
import { useAuth, errorMessage } from "@/lib/api/auth";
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
  validateEmail,
  validateGstin,
  validatePan,
  validatePhone,
} from "./shared";
import {
  useAllModuleRecords,
  useBulkRecordAction,
  useCompanySummary,
  useCreateRecord,
  useDeleteRecord,
  useModuleRecords,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { extraBool, extraNumber, formatDate, numericId } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";
import type { RecordDto, RecordInput } from "@/lib/api/types";

type QuickView =
  | "All Companies"
  | "Active"
  | "Due Balance"
  | "Missing GSTIN"
  | "Prospects"
  | "Partners";

const QUICK_VIEWS: QuickView[] = [
  "All Companies",
  "Active",
  "Due Balance",
  "Missing GSTIN",
  "Prospects",
  "Partners",
];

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
    status: "Active",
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
    name: company.name.trim(),
    phone: company.phone.trim(),
    email: company.email.trim(),
    owner: company.accountManager,
    status: company.status,
    notes: company.notes,
    extra: {
      industry: company.industry,
      gstin: company.gstin.trim().toUpperCase(),
      pan: company.pan.trim().toUpperCase(),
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
        <DropdownMenuContent align="start" className="max-h-64 w-48 overflow-y-auto">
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

export function CompaniesTab({ switcher }: { switcher?: ReactNode } = {}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quickView, setQuickView] = useState<QuickView>("All Companies");
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("All industries");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => new Set(["contacts"]));
  const [selected, setSelected] = useState<Company | null>(null);
  const [editing, setEditing] = useState<Company | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Company>(() => emptyCompany());
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [goldenRecordId, setGoldenRecordId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const staffOptions = useStaffOptions([draft.accountManager]);
  const defaultManager = user?.name ?? staffOptions[0] ?? "";

  const companiesAllQuery = useAllModuleRecords("companies");
  const summaryQuery = useCompanySummary();
  const needsClientFiltering = quickView !== "All Companies" || industryFilter !== "All industries";

  const companiesQuery = useModuleRecords("companies", {
    page,
    pageSize,
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(statusFilter !== "All statuses" ? { status: statusFilter } : {}),
    ...(sortKey ? { sort: sortKey, order: sortDir } : {}),
  });

  const createCompany = useCreateRecord("companies");
  const updateCompany = useUpdateRecord("companies");
  const deleteCompany = useDeleteRecord("companies");
  const bulk = useBulkRecordAction("companies");

  const mergeSummary = (record: RecordDto): Company => {
    const company = recordToCompany(record);
    const entry = summaryQuery.data?.companies[record.id];
    return entry
      ? {
          ...company,
          contacts: entry.contacts,
          openLeads: entry.openLeads,
          bookings: entry.bookings,
          revenue: entry.revenue,
          outstanding: entry.outstanding,
        }
      : company;
  };

  const allCompanies = useMemo(
    () => (companiesAllQuery.data?.items ?? []).map(mergeSummary),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [companiesAllQuery.data, summaryQuery.data],
  );
  const pageCompanies = useMemo(
    () => (companiesQuery.data?.items ?? []).map(mergeSummary),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [companiesQuery.data, summaryQuery.data],
  );

  useEffect(() => {
    if (!selected?.backendId) return;
    const latest = allCompanies.find((c) => c.backendId === selected.backendId);
    if (latest && latest !== selected) setSelected(latest);
  }, [allCompanies, selected]);

  const quickCounts = useMemo<Record<QuickView, number>>(
    () => ({
      "All Companies": allCompanies.length,
      Active: allCompanies.filter((c) => c.status === "Active").length,
      "Due Balance": allCompanies.filter((c) => c.outstanding > 0).length,
      "Missing GSTIN": allCompanies.filter((c) => c.gstApplicable && !c.gstin.trim()).length,
      Prospects: allCompanies.filter((c) => c.status === "Prospect").length,
      Partners: allCompanies.filter((c) => c.tags.some((t) => /partner/i.test(t))).length,
    }),
    [allCompanies],
  );

  const filtered = useMemo(() => {
    const source = needsClientFiltering ? allCompanies : pageCompanies;
    const q = search.trim().toLowerCase();
    return source.filter((c) => {
      if (needsClientFiltering && statusFilter !== "All statuses" && c.status !== statusFilter) return false;
      if (
        needsClientFiltering &&
        q &&
        !`${c.name} ${c.city} ${c.gstin} ${c.industry} ${c.accountManager} ${c.tags.join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (quickView === "Active" && c.status !== "Active") return false;
      if (quickView === "Due Balance" && c.outstanding <= 0) return false;
      if (quickView === "Missing GSTIN" && !(c.gstApplicable && !c.gstin.trim())) return false;
      if (quickView === "Prospects" && c.status !== "Prospect") return false;
      if (quickView === "Partners" && !c.tags.some((t) => /partner/i.test(t))) return false;
      if (industryFilter !== "All industries" && c.industry !== industryFilter) return false;
      return true;
    });
  }, [needsClientFiltering, allCompanies, pageCompanies, search, statusFilter, quickView, industryFilter]);

  const totalOutstanding = useMemo(
    () => allCompanies.reduce((s, c) => s + c.outstanding, 0),
    [allCompanies],
  );

  const linkedContacts = useMemo<Contact[]>(() => {
    if (!selected?.backendId) return [];
    return (summaryQuery.data?.companies[selected.backendId]?.contactList ?? []).map((record) => ({
      id: numericId(record.reference || record.id),
      backendId: record.id,
      name: record.name,
      phone: record.phone,
      email: record.email,
      companyId: selected.id,
      company: selected.name,
      designation: record.designation,
      city: record.city,
      country: record.country,
      tags: record.tags,
      source: record.source,
      status: record.status,
      preferred: "Email",
      birthday: "",
      anniversary: "",
      lastContact: record.updatedAt.slice(0, 10),
      notes: record.notes,
      leads: 0,
      bookings: 0,
      revenue: record.amount,
      gstin: record.gstin,
    }));
  }, [summaryQuery.data, selected]);

  const companyInvoices = useMemo(
    () => (selected?.backendId ? (summaryQuery.data?.companies[selected.backendId]?.invoices ?? []) : []),
    [summaryQuery.data, selected],
  );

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

  async function updateFieldInline(c: Company, patch: Partial<RecordInput>, msg: string) {
    if (!c.backendId) return;
    try {
      await updateCompany.mutateAsync({ id: c.backendId, input: patch });
      toast.success(msg);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function save() {
    if (!draft.name.trim()) {
      toast.error("Company name is required");
      return;
    }
    const validationError =
      validatePhone(draft.phone) ??
      validateEmail(draft.email) ??
      validateGstin(draft.gstin) ??
      validatePan(draft.pan);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    const nameKey = draft.name.trim().toLowerCase();
    const gstinKey = draft.gstin.trim().toUpperCase();
    const emailKey = draft.email.trim().toLowerCase();
    const phoneTail = draft.phone.replace(/\D/g, "").slice(-10);
    const duplicate = allCompanies.find(
      (row) =>
        (!editing || row.backendId !== editing.backendId) &&
        (row.name.trim().toLowerCase() === nameKey ||
          (gstinKey.length > 0 && row.gstin.trim().toUpperCase() === gstinKey) ||
          (emailKey.length > 0 && row.email.trim().toLowerCase() === emailKey) ||
          (phoneTail.length === 10 && row.phone.replace(/\D/g, "").slice(-10) === phoneTail)),
    );
    if (duplicate) {
      toast.error(`"${duplicate.name}" already matches this company's name, GSTIN, email or phone.`);
      return;
    }
    try {
      if (editing) {
        if (!editing.backendId) return;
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

  async function remove(c: Company) {
    if (!c.backendId) return;
    try {
      await deleteCompany.mutateAsync(c.backendId);
      if (selected?.backendId === c.backendId) setSelected(null);
      toast.success(`Company "${c.name}" deleted`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  const exportList = (list: Company[]) => {
    downloadCsv(
      "companies.csv",
      [
        { key: "name", label: "Company" },
        { key: "industry", label: "Industry" },
        { key: "gstin", label: "GSTIN" },
        { key: "paymentTerms", label: "Terms" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "city", label: "City" },
        { key: "status", label: "Status" },
        { key: "accountManager", label: "Account Manager" },
        { key: "revenue", label: "Revenue" },
        { key: "outstanding", label: "Outstanding" },
      ],
      list.map((c) => ({ ...c })),
    );
    toast.success(`${list.length} companies exported`);
  };

  async function importCompanies() {
    if (!importFile) {
      toast.error("Choose a CSV or Excel file first");
      return;
    }
    setImportBusy(true);
    try {
      const bytes = new Uint8Array(await importFile.arrayBuffer());
      let binary = "";
      bytes.forEach((b) => {
        binary += String.fromCharCode(b);
      });
      const result = await api.post<{ created: number; skipped: number }>("/workspace/companies/import", {
        filename: importFile.name,
        base64: btoa(binary),
      });
      await Promise.all([companiesQuery.refetch(), companiesAllQuery.refetch(), summaryQuery.refetch()]);
      toast.success(`Imported ${result.created} companies${result.skipped ? `; skipped ${result.skipped}` : ""}`);
      setImportOpen(false);
      setImportFile(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImportBusy(false);
    }
  }

  const clearFilters = () => {
    setSearch("");
    setQuickView("All Companies");
    setIndustryFilter("All industries");
    setStatusFilter("All statuses");
    setPage(1);
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const cols: ProCol<Company>[] = [
    {
      key: "name",
      label: "Company",
      hideable: false,
      sortValue: (c) => c.name,
      render: (c) => (
        <div className="flex min-w-[200px] items-center gap-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-violet-soft text-violet">
            <Building2 className="h-4 w-4" />
          </div>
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
              {[c.industry, c.city].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "gstin",
      label: "GSTIN & Terms",
      sortValue: (c) => c.gstin,
      render: (c) => (
        <div className="text-[12px]">
          {c.gstin ? (
            <p className="font-mono font-medium text-foreground">{c.gstin}</p>
          ) : c.gstApplicable ? (
            <Pill tone="orange">GSTIN missing</Pill>
          ) : (
            <span className="text-muted-foreground">Non-GST</span>
          )}
          <p className="mt-0.5 text-[11px] text-muted-foreground">{c.paymentTerms}</p>
        </div>
      ),
    },
    {
      key: "contacts",
      label: "People",
      sortValue: (c) => c.contacts,
      render: (c) => (
        <div className="text-[12px]">
          <p className="font-medium">{c.contacts} contacts</p>
          <p className="text-muted-foreground">{c.openLeads} open leads</p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortValue: (c) => c.status,
      render: (c) => (
        <EditableCell
          title="Change status"
          options={COMPANY_STATUSES}
          onPick={(v) => void updateFieldInline(c, { status: v }, `${c.name} marked ${v}`)}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={c.status} />
        </EditableCell>
      ),
    },
    {
      key: "manager",
      label: "Owner",
      sortValue: (c) => c.accountManager,
      render: (c) => (
        <EditableCell
          title="Assign owner"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) => void updateFieldInline(c, { owner: v }, `${c.name} assigned to ${v}`)}
        >
          {c.accountManager === "Unassigned" ? (
            <Pill tone="gray">Unassigned</Pill>
          ) : (
            <Pill tone="violet">{c.accountManager}</Pill>
          )}
        </EditableCell>
      ),
    },
    {
      key: "revenue",
      label: "Billed",
      align: "right",
      sortValue: (c) => c.revenue,
      render: (c) => (
        <div className="text-right text-[12px]">
          <p className="font-semibold tabular-nums">{inr(c.revenue)}</p>
          <p className="text-muted-foreground">{c.bookings} booking{c.bookings === 1 ? "" : "s"}</p>
        </div>
      ),
    },
    {
      key: "outstanding",
      label: "Due",
      align: "right",
      sortValue: (c) => c.outstanding,
      render: (c) => (
        <span
          className={
            c.outstanding > 0
              ? "text-[13px] font-semibold tabular-nums text-destructive"
              : "text-[13px] tabular-nums text-muted-foreground"
          }
        >
          {inr(c.outstanding)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      hideable: false,
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Call"
            disabled={!c.phone}
            onClick={() => c.phone && (window.location.href = `tel:${c.phone.replace(/[^+\d*#]/g, "")}`)}
          >
            <Phone className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Email"
            disabled={!c.email}
            onClick={() => c.email && (window.location.href = `mailto:${c.email}`)}
          >
            <Mail className="h-3.5 w-3.5" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Actions for ${c.name}`}>
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Company</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSelected(c)}>Open details</DropdownMenuItem>
              <DropdownMenuItem onClick={() => c.backendId && setGoldenRecordId(c.backendId)}>
                360° Record
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void navigate({ to: "/invoices" })}>
                View invoices
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openEdit(c)}>Edit company</DropdownMenuItem>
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
    const pickedRows = filtered.filter((c) => picked.includes(c.backendId ?? String(c.id)));
    const dueEmails = pickedRows.filter((c) => c.email && c.outstanding > 0).map((c) => c.email);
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
            {COMPANY_STATUSES.map((s) => (
              <DropdownMenuItem
                key={s}
                onClick={() => {
                  bulk.mutate(
                    { action: "status", value: s, ids: picked },
                    {
                      onSuccess: () => toast.success(`${picked.length} company(s) → ${s}`),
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
        {dueEmails.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              window.location.href = `mailto:${encodeURIComponent(dueEmails.join(","))}?subject=${encodeURIComponent("Outstanding corporate travel invoice reminder")}`;
              clear();
            }}
          >
            <Mail className="h-3.5 w-3.5" /> Remind ({dueEmails.length})
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            exportList(pickedRows);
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
                onSuccess: () => toast.success(`${picked.length} company(s) deleted`),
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
          placeholder="Search company, city, GSTIN, owner…"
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
              {quickView === "All Companies" ? "Quick" : quickView}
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
          title="Filter Companies"
          submit="Apply Filters"
          trigger={
            <Button size="sm" variant="outline">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          }
          onSubmit={(values) => {
            setStatusFilter(values["Status"] ?? "All statuses");
            setIndustryFilter(values["Industry"] ?? "All industries");
            setPage(1);
          }}
          sections={[
            {
              title: "Company Filters",
              fields: [
                { label: "Status", type: "select", options: ["All statuses", ...COMPANY_STATUSES], value: statusFilter },
                { label: "Industry", type: "select", options: ["All industries", ...INDUSTRIES], value: industryFilter },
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
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        subtitle={`${allCompanies.length.toLocaleString("en-IN")} corporate accounts${
          totalOutstanding > 0 ? ` · ${inr(totalOutstanding)} outstanding` : ""
        } — B2B clients, GSTIN compliance, credit terms and linked contacts.`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void companiesQuery.refetch();
                void companiesAllQuery.refetch();
                void summaryQuery.refetch();
              }}
              aria-label="Refresh companies"
            >
              <RefreshCw className={companiesQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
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
              New Company
            </Button>
          </>
        }
      />

      {companiesQuery.isError && (
        <ErrorState
          message={errorMessage(companiesQuery.error)}
          onRetry={() => {
            void companiesQuery.refetch();
            void companiesAllQuery.refetch();
            void summaryQuery.refetch();
          }}
        />
      )}

      <DataTablePro<Company>
        cols={visibleCols}
        rows={filtered}
        getRowId={(c) => c.backendId ?? c.id}
        toolbar={toolbar}
        bulkActions={bulkActions}
        onRowClick={(c) => setSelected(c)}
        label="companies"
        total={needsClientFiltering ? filtered.length : (companiesQuery.data?.meta?.total ?? filtered.length)}
        empty="No companies match your filters."
        {...(!needsClientFiltering
          ? {
              server: {
                page: page - 1,
                perPage: pageSize,
                total: companiesQuery.data?.meta?.total ?? allCompanies.length,
                loading: companiesQuery.isLoading,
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
        title={editing ? `Edit — ${editing.name}` : "New Company"}
        onSave={() => void save()}
        saveLabel={createCompany.isPending || updateCompany.isPending ? "Saving…" : "Save Company"}
      >
        <FCard title="Company & Billing">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Company Name *">
                <input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Acme Corp" />
              </Field>
              <Field label="Industry">
                <NativeSelect value={draft.industry} onChange={(v) => setDraft({ ...draft, industry: v })} options={INDUSTRIES} />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="GSTIN">
                <input className={inputCls} value={draft.gstin} onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })} placeholder="07AABCA1234A1Z5" />
              </Field>
              <Field label="PAN">
                <input className={inputCls} value={draft.pan} onChange={(e) => setDraft({ ...draft, pan: e.target.value.toUpperCase() })} placeholder="AABCA1234A" />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Status">
                <NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as CompanyStatus })} options={COMPANY_STATUSES} />
              </Field>
              <Field label="Payment Terms">
                <NativeSelect value={draft.paymentTerms} onChange={(v) => setDraft({ ...draft, paymentTerms: v })} options={["Advance", "Net 15", "Net 30", "Net 45", "Net 60"]} />
              </Field>
              <Field label="Owner">
                <NativeSelect value={draft.accountManager} onChange={(v) => setDraft({ ...draft, accountManager: v })} options={staffOptions} />
              </Field>
            </FieldRow3>
          </div>
        </FCard>

        <FCard title="Contact & Address">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Phone">
                <input className={inputCls} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+91 22 4000 1111" />
              </Field>
              <Field label="Email">
                <input className={inputCls} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="travel@company.com" />
              </Field>
            </FieldRow>
            <Field label="Billing Address">
              <input className={inputCls} value={draft.billingAddress} onChange={(e) => setDraft({ ...draft, billingAddress: e.target.value })} placeholder="Street, area" />
            </Field>
            <FieldRow3>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
              </Field>
              <Field label="State">
                <input className={inputCls} value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value })} />
              </Field>
              <Field label="Pincode">
                <input className={inputCls} value={draft.pincode} onChange={(e) => setDraft({ ...draft, pincode: e.target.value })} />
              </Field>
            </FieldRow3>
          </div>
        </FCard>

        <FCard title="Policy & Notes">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Company Size">
                <NativeSelect value={draft.size} onChange={(v) => setDraft({ ...draft, size: v as CompanySize })} options={COMPANY_SIZES} />
              </Field>
              <Field label="GST Applicable">
                <label className="flex h-10 items-center gap-2 text-sm">
                  <input type="checkbox" checked={draft.gstApplicable} onChange={(e) => setDraft({ ...draft, gstApplicable: e.target.checked })} className="h-4 w-4 accent-primary" />
                  Charge GST on invoices
                </label>
              </Field>
            </FieldRow>
            <Field label="Travel Policy">
              <textarea className={inputCls + " min-h-[68px]"} value={draft.travelPolicy} onChange={(e) => setDraft({ ...draft, travelPolicy: e.target.value })} placeholder="Economy < 4 hrs, hotel cap ₹8,000/night…" />
            </Field>
            <Field label="Tags">
              <ChipPicker
                options={TAG_NAMES}
                selected={draft.tags}
                onToggle={(v) =>
                  setDraft({
                    ...draft,
                    tags: draft.tags.includes(v) ? draft.tags.filter((x) => x !== v) : [...draft.tags, v],
                  })
                }
              />
            </Field>
            <Field label="Notes">
              <textarea className={inputCls + " min-h-[60px]"} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Approval rules, billing preferences…" />
            </Field>
          </div>
        </FCard>
      </FormSheet>

      <CompanyDetailSheet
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
        onDelete={() => selected && void remove(selected)}
        onOpenGoldenRecord={() => selected?.backendId && setGoldenRecordId(selected.backendId)}
        onSelectContact={(c) => {
          const target = c.backendId ?? String(c.id);
          void navigate({ to: "/contacts", search: { contact: target } as never });
        }}
      />

      <GoldenRecordDrawer
        open={Boolean(goldenRecordId)}
        onOpenChange={(open) => !open && setGoldenRecordId(null)}
        type="company"
        recordId={goldenRecordId}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader><DialogTitle>Import Companies</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <label className="block cursor-pointer rounded-[14px] border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground hover:border-primary/50">
              {importFile?.name ?? "Drop CSV or Excel here or click to browse"}
              <input className="sr-only" type="file" accept=".csv,.xlsx,.xls" onChange={(e) => setImportFile(e.target.files?.[0] ?? null)} />
            </label>
            <p className="text-xs text-muted-foreground">Supported: .csv, .xlsx up to 10 MB.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
              <Button disabled={importBusy} onClick={() => void importCompanies()}>{importBusy ? "Importing…" : "Import"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ========================================================================= */
/* Focused Company Detail Sheet (Overview | Contacts | Dues)                 */
/* ========================================================================= */
function CompanyDetailSheet({
  company,
  linkedContacts,
  invoices,
  onClose,
  onEdit,
  onDelete,
  onOpenGoldenRecord,
  onSelectContact,
}: {
  company: Company | null;
  linkedContacts: Contact[];
  invoices: { id: string; invoiceNo: string; amount: number; dueDate: string; daysOverdue: number; bucket: string }[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpenGoldenRecord: () => void;
  onSelectContact: (c: Contact) => void;
}) {
  const [tab, setTab] = useState<"Overview" | "Contacts" | "Dues">("Overview");

  useEffect(() => {
    setTab("Overview");
  }, [company?.backendId]);

  return (
    <Sheet open={Boolean(company)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[540px]">
        {company && (
          <>
            <SheetHeader className="border-b border-border/60 px-5 py-4">
              <div className="flex items-center gap-3 pr-6">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-violet-soft text-violet">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <SheetTitle className="truncate text-base">{company.name}</SheetTitle>
                  <p className="truncate text-xs text-muted-foreground">
                    {[company.industry, company.city, company.paymentTerms].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Button asChild size="sm" variant="outline"><Link to="/leads"><Plus className="h-3.5 w-3.5" /> Lead</Link></Button>
                <Button asChild size="sm" variant="outline"><Link to="/quotations"><FileText className="h-3.5 w-3.5" /> Quote</Link></Button>
                <Button asChild size="sm" variant="outline"><Link to="/invoices"><Receipt className="h-3.5 w-3.5" /> Invoices</Link></Button>
                <Button size="sm" variant="outline" disabled={!company.email} onClick={() => company.email && (window.location.href = `mailto:${company.email}`)}>
                  <Mail className="h-3.5 w-3.5" /> Email
                </Button>
              </div>
            </SheetHeader>

            <div className="border-b border-border/60 px-5 py-2">
              <TabBar
                tabs={["Overview", `Contacts (${linkedContacts.length})`, `Dues (${invoices.length})`]}
                value={
                  tab === "Overview"
                    ? "Overview"
                    : tab === "Contacts"
                      ? `Contacts (${linkedContacts.length})`
                      : `Dues (${invoices.length})`
                }
                onChange={(v) => setTab(v.startsWith("Contacts") ? "Contacts" : v.startsWith("Dues") ? "Dues" : "Overview")}
                className="mb-0"
              />
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {tab === "Overview" && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusPill v={company.status} />
                    <Pill tone="violet">{company.size} staff</Pill>
                    {company.tags.map((t) => <Pill key={t} tone="blue">{t}</Pill>)}
                  </div>
                  <DescriptionList
                    items={[
                      { label: "GSTIN", value: company.gstin || "—" },
                      { label: "PAN", value: company.pan || "—" },
                      { label: "Terms", value: company.paymentTerms },
                      { label: "Owner", value: company.accountManager },
                      { label: "Phone", value: company.phone || "—" },
                      { label: "Email", value: company.email || "—" },
                      { label: "Billed", value: `${inr(company.revenue)} (${company.bookings} bookings)` },
                      { label: "Outstanding", value: inr(company.outstanding) },
                      {
                        label: "Address",
                        value: [company.billingAddress, company.city, company.state, company.pincode].filter(Boolean).join(", ") || "—",
                      },
                    ]}
                  />
                  {company.travelPolicy && (
                    <FCard title="Travel Policy">
                      <p className="text-sm text-muted-foreground">{company.travelPolicy}</p>
                    </FCard>
                  )}
                  {company.notes && (
                    <FCard title="Notes">
                      <p className="text-sm text-muted-foreground">{company.notes}</p>
                    </FCard>
                  )}
                </>
              )}

              {tab === "Contacts" && (
                linkedContacts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No contacts linked to this company yet.</p>
                ) : (
                  <div className="space-y-2">
                    {linkedContacts.map((c) => (
                      <button
                        key={c.backendId ?? c.id}
                        onClick={() => onSelectContact(c)}
                        className="flex w-full items-center gap-2.5 rounded-[12px] border border-border/70 p-2.5 text-left transition-colors hover:bg-muted/40"
                      >
                        <Avatar name={c.name} size={30} tone="blue" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{c.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{[c.designation, c.phone].filter(Boolean).join(" · ")}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                )
              )}

              {tab === "Dues" && (
                invoices.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No pending invoices — account is clear.</p>
                ) : (
                  <div className="space-y-2">
                    {invoices.map((inv) => (
                      <Link
                        key={inv.id}
                        to="/invoices"
                        className="flex items-center justify-between rounded-[12px] border border-border/70 p-3 transition-colors hover:bg-muted/40"
                      >
                        <div>
                          <p className="text-sm font-medium">{inv.invoiceNo}</p>
                          <p className="text-xs text-muted-foreground">
                            Due {inv.dueDate !== "—" ? formatDate(inv.dueDate) : "—"} · {inv.daysOverdue > 0 ? `${inv.daysOverdue}d overdue` : "not due"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold tabular-nums">{inr(inv.amount)}</p>
                          <Pill tone={inv.bucket === "60+" ? "red" : inv.bucket === "Current" ? "green" : "orange"}>{inv.bucket}</Pill>
                        </div>
                      </Link>
                    ))}
                    <div className="flex justify-between border-t border-border/60 pt-2.5 text-sm font-semibold">
                      <span>Total Due</span>
                      <span className="tabular-nums text-destructive">{inr(company.outstanding)}</span>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-card px-5 py-3">
              <Button variant="outline" size="sm" onClick={onOpenGoldenRecord} disabled={!company.backendId}>
                <ExternalLink className="h-3.5 w-3.5" /> 360° Record
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <ConfirmDialog
                  title={`Delete "${company.name}"?`}
                  description="Linked contacts, bookings and invoices stay intact."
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
