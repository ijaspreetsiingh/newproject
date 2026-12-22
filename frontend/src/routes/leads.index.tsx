import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Check,
  Columns3,
  Copy,
  Download,
  Filter,
  KanbanSquare,
  LayoutList,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings2,
  Share2,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  DataTablePro,
  FormDrawer,
  KanbanBoard,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  StatusPill,
  meta,
  toneFor,
  type KanbanCol,
  type ProCol,
} from "@/components/crm/kit";
import {
  AddLeadWizard,
  ImportLeadsModal,
  type NewLeadInput,
} from "@/components/crm/lead-modals";
import { ModuleStatusSettings } from "@/components/crm/module-status-settings";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { SOURCES, inr, type Lead } from "@/lib/crm-data";
import { useLeadStatuses } from "@/lib/lead-statuses";
import { useStaffOptions } from "@/lib/staff";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useAddTimelineEvent,
  useBulkRecordAction,
  useCreateRecord,
  useCreateCampaign,
  useCreateTask,
  useModuleFacets,
  useModuleRecords,
  useSendCampaign,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { formatDateTime, recordToLead, timeAgo } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";
import type { RecordDto, RecordInput } from "@/lib/api/types";
import { downloadCsv } from "@/lib/api/export";

export const Route = createFileRoute("/leads/")({
  head: () =>
    meta(
      "Manage Leads",
      "Manage your leads — capture, assign, call and follow up from one clean list.",
    ),
  component: Leads,
});

/* Shared WhatsApp + Call row action. Kept exported from here because many
   pages already import it from this module; the implementation lives next to
   the global WhatsApp chooser. */
import { WaCall } from "@/components/crm/wa-call";
export { WaCall };

/* ------------------------------------------------------------------ */
/* Constants                                                            */
/* ------------------------------------------------------------------ */
const QUICK_FILTERS = [
  "All Leads",
  "Fresh / Untouched",
  "My Leads",
  "My Team Leads",
  "Today's Meetings",
  "Overdue Follow-ups",
  "Unread WhatsApp",
  "Unassigned",
  "Hot Leads",
];

/* Table column key → records API sort field (the API sorts on its own columns). */
const SORT_FIELDS: Record<string, string> = {
  name: "name",
  status: "status",
  budget: "amount",
  source: "source",
  created: "createdAt",
};

type DuplicateGroup = {
  key: string;
  reasons: string[];
  records: Array<{
    id: string;
    reference: string;
    name: string;
    phone: string;
    email: string;
    status: string;
    date: string;
  }>;
};

/* ------------------------------------------------------------------ */
/* Inline editable cell — pill + pencil menu                            */
/* ------------------------------------------------------------------ */
function EditableCell({
  title,
  children,
  options,
  onPick,
  renderOption,
}: {
  title: string;
  children: ReactNode;
  options: string[];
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
        <DropdownMenuContent align="start" className="max-h-72 w-48 overflow-y-auto">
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

/* ------------------------------------------------------------------ */
/* Main component                                                       */
/* ------------------------------------------------------------------ */
export function Leads({ initialLeadId }: { initialLeadId?: string } = {}) {
  const { user } = useAuth();
  const { openLead: openLeadDetails } = useLeadDetails();
  const me = user?.name ?? "Unassigned";
  const staffOptions = useStaffOptions();
  const { statuses } = useLeadStatuses();
  const [statusOpen, setStatusOpen] = useState(false);

  const bulk = useBulkRecordAction("leads");
  const createLead = useCreateRecord("leads");
  const createTask = useCreateTask();
  const createCampaign = useCreateCampaign();
  const sendCampaign = useSendCampaign();
  const updateLead = useUpdateRecord("leads");
  const addTimelineEvent = useAddTimelineEvent();
  const queryClient = useQueryClient();

  const customersQuery = useModuleRecords("customers", { pageSize: 500 });

  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState("All Leads");
  const [fSource, setFSource] = useState("All sources");
  const [fStage, setFStage] = useState("All stages");
  const [fAssigned, setFAssigned] = useState("All staff");
  const [fDest, setFDest] = useState("All");
  const [fBudgetMin, setFBudgetMin] = useState("");
  const [fBudgetMax, setFBudgetMax] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0); // zero-based, as DataTablePro counts
  const [perPage, setPerPage] = useState(15);
  const [sortField, setSortField] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [dupOpen, setDupOpen] = useState(false);
  const deferredQ = useDeferredValue(q);

  /* Deep links (/leads/:id) open the same details panel over the list. */
  useEffect(() => {
    if (initialLeadId) openLeadDetails(initialLeadId);
  }, [initialLeadId, openLeadDetails]);

  /* Restore the last saved view on this device. */
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:leads:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (typeof saved["tab"] === "string") setTab(saved["tab"]);
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["fSource"] === "string") setFSource(saved["fSource"]);
      if (typeof saved["fStage"] === "string") setFStage(saved["fStage"]);
      if (typeof saved["fAssigned"] === "string") setFAssigned(saved["fAssigned"]);
      if (typeof saved["from"] === "string") setFrom(saved["from"]);
      if (typeof saved["to"] === "string") setTo(saved["to"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (Array.isArray(saved["hiddenCols"])) {
        setHiddenCols(new Set(saved["hiddenCols"].filter((v): v is string => typeof v === "string")));
      }
    } catch {
      /* ignore a malformed saved view */
    }
  }, []);

  /* Filters the records API understands, so it can page the real result set
     instead of the browser filtering one 500-row snapshot. */
  const serverFilters = useMemo<Record<string, string | undefined>>(() => {
    const quickStatus = quickFilter === "Fresh / Untouched" ? statuses[0] : undefined;
    const quickStage =
      quickFilter === "Hot Leads" ? "Hot" : fStage !== "All stages" ? fStage : undefined;
    const quickOwner = quickFilter === "My Leads" ? me : undefined;
    return {
      search: deferredQ.trim() || undefined,
      // The tab label is the stored status: one vocabulary for board and API.
      status: tab !== "All" ? tab : quickStatus,
      stage: quickStage,
      source: fSource === "All sources" ? undefined : fSource,
      owner: quickOwner ?? (fAssigned === "All staff" ? undefined : fAssigned),
      unassigned: quickFilter === "Unassigned" ? "1" : undefined,
      from: from || undefined,
      to: to || undefined,
      destination: fDest !== "All" ? fDest : undefined,
    };
  }, [deferredQ, tab, quickFilter, fStage, fSource, fAssigned, me, from, to, fDest, statuses]);

  /* Quick filters that span other modules have no single query param, and the
     kanban board needs its whole board, so those keep the wide fetch; the
     table pages on the server. */
  const wideFetch =
    view === "kanban" ||
    quickFilter === "My Team Leads" ||
    quickFilter === "Today's Meetings" ||
    quickFilter === "Overdue Follow-ups" ||
    quickFilter === "Unread WhatsApp" ||
    Boolean(fBudgetMin) ||
    Boolean(fBudgetMax);

  const recordsQuery = useModuleRecords(
    "leads",
    wideFetch
      ? { pageSize: 500, sort: "createdAt", order: "desc" }
      : {
          page: page + 1,
          pageSize: perPage,
          sort: sortField,
          order: sortOrder,
          ...serverFilters,
        },
  );
  const rows = useMemo<Lead[]>(
    () => (recordsQuery.data?.items ?? []).map(recordToLead),
    [recordsQuery.data],
  );
  const recordById = useMemo(() => {
    const map = new Map<string, RecordDto>();
    for (const item of recordsQuery.data?.items ?? []) map.set(item.id, item);
    return map;
  }, [recordsQuery.data]);
  const listTotal = recordsQuery.data?.meta.total ?? 0;

  const statusTabs = useMemo(() => ["All", ...statuses], [statuses]);

  /*
   * Board columns are the saved pipeline, in the order set in Settings.
   * A record can still carry a retired name (an old import, an admin who
   * removed an unused status); give it a real column instead of hiding it.
   */
  const kanbanColumns = useMemo<KanbanCol[]>(() => {
    const known = new Set(statuses);
    const extras = [...new Set(rows.map((row) => row.status))]
      .filter((status) => status && !known.has(status))
      .sort((a, b) => a.localeCompare(b));
    return [...statuses, ...extras].map((status) => ({
      key: status,
      title: status,
      tone: toneFor(status),
    }));
  }, [statuses, rows]);

  // A saved view may point at a status this workspace no longer has.
  useEffect(() => {
    if (tab !== "All" && !statuses.includes(tab)) setTab("All");
  }, [statuses, tab]);

  const facetsQuery = useModuleFacets("leads");

  // A new filter means a new result set: start again at the first page.
  useEffect(() => {
    setPage(0);
  }, [deferredQ, tab, quickFilter, fSource, fStage, fAssigned, fDest, fBudgetMin, fBudgetMax, from, to, perPage, wideFetch]);

  /* ---- filter pipeline ---- */
  const filtered = useMemo(() => {
    if (!wideFetch) return rows; // the server already filtered this page
    return rows.filter((l) => {
      if (tab !== "All" && l.status !== tab) return false;
      if (fSource !== "All sources" && l.source !== fSource) return false;
      if (fStage !== "All stages" && l.stage !== fStage) return false;
      if (fAssigned !== "All staff" && l.assigned !== fAssigned) return false;
      if (fDest !== "All" && l.dest !== fDest) return false;
      if (fBudgetMin && l.budget < Number(fBudgetMin)) return false;
      if (fBudgetMax && l.budget > Number(fBudgetMax)) return false;
      if (quickFilter === "Fresh / Untouched" && l.status !== statuses[0]) return false;
      if (quickFilter === "My Leads" && l.assigned !== me) return false;
      if (quickFilter === "Unassigned" && l.assigned !== "Unassigned") return false;
      if (quickFilter === "Hot Leads" && l.stage !== "Hot") return false;
      if (q && !(l.name + l.phone + l.email + l.dest).toLowerCase().includes(q.toLowerCase()))
        return false;
      return true;
    });
  }, [rows, tab, fSource, fStage, fAssigned, fDest, fBudgetMin, fBudgetMax, quickFilter, q, me, wideFetch, statuses]);

  const statusCounts = facetsQuery.data?.statusCounts;
  const totalAll = statusCounts
    ? Object.values(statusCounts).reduce((sum, n) => sum + n, 0)
    : listTotal;
  const tabCounts = statusTabs.map((s) => ({
    key: s,
    count:
      s === "All"
        ? totalAll
        : (statusCounts?.[s] ?? rows.filter((l) => l.status === s).length),
  }));

  /* ---- duplicates dialog ---- */
  const dupQuery = useQuery({
    queryKey: ["leads", "duplicates"],
    queryFn: () =>
      api.get<{ groups: DuplicateGroup[]; scanned: number }>("/workspace/leads/duplicates"),
    enabled: dupOpen,
    staleTime: 30_000,
  });

  const mergeDuplicates = async (keep: string, merge: string[]) => {
    try {
      await api.post("/workspace/leads/merge", { keep, merge });
      toast.success(`Merged ${merge.join(", ")} into ${keep}`);
      void dupQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- open the right-side details panel ---- */
  const openLead = (l: Lead) => {
    if (!l.recordId) {
      toast.error("This lead has not been saved to the workspace yet");
      return;
    }
    openLeadDetails(l.recordId);
  };

  /* ---- mutations (written to the API, then re-read) ---- */
  const refsFor = (ids: (string | number)[]) => {
    const numeric = new Set(ids.map(Number));
    return rows.filter((l) => numeric.has(l.id) && l.reference).map((l) => l.reference as string);
  };

  const updateStatus = async (ids: (string | number)[], status: string) => {
    const references = refsFor(ids);
    if (references.length === 0) throw new Error("Select saved leads before changing status");
    await bulk.mutateAsync({ action: "status", value: status, references });
  };

  const reassign = (ids: (string | number)[], staff: string) => {
    const references = refsFor(ids);
    if (references.length === 0) return;
    bulk.mutate(
      { action: "assign", value: staff, references },
      {
        onSuccess: () => toast.success(`${ids.length} lead(s) reassigned to ${staff}`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  /* Inline edit from the table rows: status / stage / assigned. */
  const updateField = async (
    lead: Lead,
    patch: { status?: string; stage?: Lead["stage"]; assigned?: string },
  ) => {
    if (!lead.recordId) {
      toast.error("This lead has not been saved to the workspace yet");
      return;
    }
    const input: Partial<RecordInput> = {};
    if (patch.status !== undefined) input.status = patch.status;
    if (patch.stage !== undefined) input.stage = patch.stage;
    if (patch.assigned !== undefined) input.owner = patch.assigned === "Unassigned" ? "" : patch.assigned;
    const body = patch.status
      ? `Status updated to ${patch.status}`
      : patch.stage
        ? `Stage updated to ${patch.stage}`
        : patch.assigned
          ? patch.assigned === "Unassigned"
            ? "Lead unassigned"
            : `Assigned to ${patch.assigned}`
          : "Lead updated";
    try {
      await updateLead.mutateAsync({ id: lead.recordId, input });
      void addTimelineEvent.mutateAsync({
        recordId: lead.recordId,
        type: patch.assigned !== undefined ? "field_change" : "status_change",
        body,
      });
      toast.success(body);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const moveKanban = async (id: string | number, toStatus: string) => {
    try {
      await updateStatus([id], toStatus);
      toast.success(`Lead moved to ${toStatus}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const exportLeads = async (ids?: (string | number)[]) => {
    let selected: Lead[];
    if (ids) {
      selected = rows.filter((row) => ids.includes(row.id));
    } else if (wideFetch) {
      selected = filtered;
    } else {
      /* Export every lead that matches the current filters, not only this page. */
      const all: RecordDto[] = [];
      try {
        for (let p = 1; p <= 200; p += 1) {
          const res = await api.get<{ items: RecordDto[]; meta?: { total?: number } }>("/workspace/leads/records", {
            query: { page: p, pageSize: 500, sort: sortField, order: sortOrder, ...serverFilters },
          });
          all.push(...res.items);
          const total = res.meta?.total ?? all.length;
          if (all.length >= total || res.items.length < 500) break;
        }
      } catch (error) {
        toast.error(errorMessage(error));
        return;
      }
      selected = all.map(recordToLead);
    }
    downloadCsv(
      "leads.csv",
      [
        { key: "reference", label: "Lead reference" },
        { key: "name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "dest", label: "Destination" },
        { key: "status", label: "Status" },
        { key: "stage", label: "Stage" },
        { key: "assigned", label: "Assigned to" },
        { key: "source", label: "Source" },
        { key: "budget", label: "Budget" },
        { key: "created", label: "Created" },
      ],
      selected,
    );
    toast.success(`${selected.length} lead${selected.length === 1 ? "" : "s"} exported`);
  };

  const sendWhatsAppCampaign = async (ids: (string | number)[], clear: () => void) => {
    const selected = rows.filter((row) => ids.includes(row.id) && row.recordId);
    if (!selected.length) {
      toast.error("Only saved leads can be included in a campaign");
      return;
    }
    try {
      const campaign = await createCampaign.mutateAsync({
        name: `Lead follow-up · ${new Date().toLocaleString("en-IN")}`,
        channel: "whatsapp",
        audienceModule: "leads",
        statuses: [],
        recordIds: selected.map((row) => row.recordId!),
        body: "Hello {{name}}, thanks for your travel enquiry. Our team is ready to help with your trip. Please reply with your preferred dates and number of travellers.",
      });
      const result = (await sendCampaign.mutateAsync(campaign.id)) as { queued?: number };
      toast.success(
        `WhatsApp campaign queued for ${result.queued ?? selected.length} eligible lead(s). Delivery status is available in Marketing.`,
      );
      clear();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const duplicateLeads = async (ids: (string | number)[], clear: () => void) => {
    const selected = rows.filter((row) => ids.includes(row.id));
    try {
      await Promise.all(
        selected.map((row) =>
          createLead.mutateAsync({
            name: `${row.name} (Copy)`,
            phone: row.phone,
            email: row.email,
            source: row.source,
            destination: row.dest,
            pax: row.pax,
            amount: row.budget,
            status: statuses[0] ?? "New",
            stage: row.stage,
            ...(row.assigned !== "Unassigned" ? { owner: row.assigned } : {}),
            notes: row.notes ?? "",
            detail: row.detail ?? "",
            extra: { duplicatedFrom: row.reference ?? row.recordId ?? "" },
          }),
        ),
      );
      toast.success(
        `${selected.length} lead${selected.length === 1 ? "" : "s"} duplicated as new leads`,
      );
      clear();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const addLead = async (input: NewLeadInput) => {
    const owner = input.assigned && input.assigned !== "Unassigned" ? input.assigned : undefined;
    let contact: RecordDto | undefined;
    let contactSaved = false;
    let contactCreated = false;
    try {
      const refreshedCustomers = await customersQuery.refetch();
      if (refreshedCustomers.isError) throw refreshedCustomers.error;
      const normalizedEmail = input.email.trim().toLocaleLowerCase();
      const normalizedPhone = input.phone.replace(/\D/g, "");
      contact = (refreshedCustomers.data?.items ?? []).find((candidate) =>
        (normalizedEmail && candidate.email?.trim().toLocaleLowerCase() === normalizedEmail) ||
        (normalizedPhone && candidate.phone?.replace(/\D/g, "") === normalizedPhone),
      );
      contactSaved = Boolean(contact);
      const created = await createLead.mutateAsync({
        name: input.name,
        phone: input.phone,
        email: input.email,
        source: input.source,
        destination: input.dest,
        pax: input.pax,
        amount: input.budget,
        status: statuses[0] ?? "New",
        ...(owner ? { owner } : {}),
        notes: input.notes,
        ...(input.travelDate ? { date: input.travelDate } : {}),
        detail: `${input.tripType} · ${input.pax} travellers · ${input.hotel}`,
        extra: {
          tripType: input.tripType,
          travelDate: input.travelDate,
          hotel: input.hotel,
          meals: input.meals,
          transfers: input.transfers,
          flight: input.flight,
          visa: input.visa,
        },
      });

      // Reuse an existing customer by email or phone to avoid duplicate profiles.
      // Done through the transactional conversion endpoint so the lead is patched
      // (convertedCustomerId) and the relation is created in the same transaction.
      if (!contact) {
        try {
          const conv = await api.post<{
            type: string;
            source: RecordDto;
            target: RecordDto;
            relationKinds: string[];
            alreadyProcessed: boolean;
          }>("/conversions", {
            type: "lead-to-customer",
            sourceId: created.id,
            idempotencyKey: crypto.randomUUID(),
            target: {
              name: input.name,
              phone: input.phone,
              email: input.email,
              source: input.source,
              status: "Prospect",
              amount: input.budget,
              notes: `Auto-converted from Lead ${created.reference ?? created.id}`,
              extra: {
                leadReference: created.reference ?? String(created.id),
                companyName: "",
                designation: "",
                city: "",
                country: "India",
                tags: [],
                preferred: "WhatsApp",
                birthday: "",
                anniversary: "",
                lastContact: new Date().toISOString().slice(0, 10),
                leads: 1,
                bookings: 0,
                gstin: "",
              },
            },
          });
          contact = conv.target;
          contactSaved = true;
          contactCreated = !conv.alreadyProcessed;
        } catch {
          contactSaved = false;
        }
      }
      let relationSaved = true;
      if (contact) {
        relationSaved = await api.post("/relations", { fromId: created.id, toId: contact.id, kind: "related" })
          .then(() => true)
          .catch(() => false);
      }

      // Link the follow-up to the saved lead so it is safe to retry from the lead record.
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      let followUpSaved = true;
      try {
        await createTask.mutateAsync({
          title: `Follow up with ${input.name}`,
          date: tomorrow.toISOString(),
          type: "followup",
          priority: "Normal",
          owner: input.assigned ?? "Unassigned",
          contactPhone: input.phone,
          relatedModule: "leads",
          relatedRecordId: created.id,
          notes: `Auto-created from Lead ${created.reference ?? created.id}`,
        });
      } catch {
        followUpSaved = false;
      }

      // Invalidate all related queries so other pages see the new data
      void queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });

      toast.success(`Lead saved${contactSaved ? contactCreated ? " · customer profile created" : " · existing customer found" : " · customer profile could not be saved"}${followUpSaved ? " · follow-up scheduled" : " · follow-up could not be saved"}`);
      if (contactSaved && !relationSaved) toast.error("The lead and customer were saved, but their related-record link could not be created. You can retry from the lead workflow.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the lead and customer information");
    }
  };

  const clearFilters = () => {
    setQ("");
    setFSource("All sources");
    setFStage("All stages");
    setFAssigned("All staff");
    setFDest("All");
    setFBudgetMin("");
    setFBudgetMax("");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter("All Leads");
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:leads:saved-view",
      JSON.stringify({
        tab,
        view,
        quickFilter,
        fSource,
        fStage,
        fAssigned,
        from,
        to,
        q,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("Lead view saved on this device");
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  /* ---- columns ---- */
  const cols: ProCol<Lead>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r: Lead, i: number) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "name",
      label: "Name",
      hideable: false,
      sortValue: (l) => l.name,
      render: (l) => (
        <div className="flex min-w-[190px] items-center gap-2.5">
          <Avatar name={l.name} size={32} tone="blue" />
          <div className="min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openLead(l);
              }}
              className="block max-w-[220px] truncate text-left text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
            >
              {l.name}
            </button>
            <p className="max-w-[220px] truncate text-[11.5px] text-muted-foreground">
              {l.detail || `${l.source} — ${l.dest}`}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      sortValue: (l) => l.phone,
      render: (l) => (
        <div className="min-w-[150px]">
          <p className="text-[13px] text-foreground">{l.phone || "—"}</p>
          <p className="text-[11.5px] text-muted-foreground">{l.email || "—"}</p>
        </div>
      ),
    },
    {
      key: "source",
      label: "Source",
      sortValue: (l) => l.source,
      render: (l) => <span className="text-[13px] text-foreground">{l.source}</span>,
    },
    {
      key: "status",
      label: "Status",
      sortValue: (l) => l.status,
      render: (l) => (
        <EditableCell
          title="Change status"
          options={statuses}
          onPick={(v) => void updateField(l, { status: v })}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={l.status} />
        </EditableCell>
      ),
    },
    {
      key: "stage",
      label: "Lead Stage",
      sortValue: (l) => l.stage,
      render: (l) => (
        <EditableCell
          title="Change stage"
          options={["Hot", "Warm", "Cold"]}
          onPick={(v) => void updateField(l, { stage: v as Lead["stage"] })}
          renderOption={(v) => <Pill tone={toneFor(v)}>{v}</Pill>}
        >
          <Pill tone={toneFor(l.stage)}>{l.stage}</Pill>
        </EditableCell>
      ),
    },
    {
      key: "assigned",
      label: "Assigned To",
      sortValue: (l) => l.assigned,
      render: (l) => (
        <EditableCell
          title="Assign lead"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) => void updateField(l, { assigned: v })}
        >
          {l.assigned === "Unassigned" ? (
            <Pill tone="gray">Unassigned</Pill>
          ) : (
            <Pill tone="violet">{l.assigned}</Pill>
          )}
        </EditableCell>
      ),
    },
    {
      key: "timeline",
      label: "Timeline",
      render: (l) => {
        const record = l.recordId ? recordById.get(l.recordId) : undefined;
        const lastUpdated = l.updatedAt ?? record?.updatedAt;
        return (
          <div className="min-w-[150px] text-[11.5px] leading-5">
            <p className="text-foreground">
              <span className="text-muted-foreground">Last Updated: </span>
              {timeAgo(lastUpdated)}
            </p>
            <p className="text-muted-foreground">
              Created: {record?.createdAt ? formatDateTime(record.createdAt) : l.created}
            </p>
          </div>
        );
      },
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (l) => (
        <span onClick={(e) => e.stopPropagation()}>
          <WaCall phone={l.phone} name={l.name} />
        </span>
      ),
    },
  ];

  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));

  /* ---- bulk actions ---- */
  const bulkActions = (ids: (string | number)[], clear: () => void) => (
    <>
      {/* Assign */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline">
            <UserPlus className="h-3.5 w-3.5" />
            Assign
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 overflow-y-auto">
          <DropdownMenuLabel>Assign to</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {staffOptions.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => {
                reassign(ids, s);
                clear();
              }}
            >
              {s}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Update status */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline">
            <UserCheck className="h-3.5 w-3.5" />
            Status
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 overflow-y-auto">
          <DropdownMenuLabel>Update status</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {statuses.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => {
                void updateStatus(ids, s)
                  .then(() => toast.success(`${ids.length} lead(s) → ${s}`))
                  .catch((error: unknown) => toast.error(errorMessage(error)));
                clear();
              }}
            >
              <StatusPill v={s} />
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* WhatsApp */}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void sendWhatsAppCampaign(ids, clear);
        }}
      >
        <MessageCircle className="h-3.5 w-3.5" />
        WhatsApp
      </Button>

      {/* Share itinerary */}
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          toast.error("Choose a saved itinerary first, then share it from the Itineraries page.")
        }
      >
        <Share2 className="h-3.5 w-3.5" />
        Share
      </Button>

      {/* Export */}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void exportLeads(ids);
          clear();
        }}
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>

      {/* Duplicate */}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void duplicateLeads(ids, clear);
        }}
      >
        <Copy className="h-3.5 w-3.5" />
        Duplicate
      </Button>

      {/* Delete */}
      <Button
        size="sm"
        variant="outline"
        className="text-destructive"
        onClick={() => {
          const references = refsFor(ids);
          if (references.length === 0) return;
          bulk.mutate(
            { action: "delete", references },
            {
              onSuccess: () => toast.success(`${ids.length} lead(s) deleted`),
              onError: (error) => toast.error(errorMessage(error)),
            },
          );
          clear();
        }}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </Button>
    </>
  );

  const activeQuick =
    quickFilter !== "All Leads" ? quickFilter : tab !== "All" ? tab : "";

  /* ---- shared toolbar (table + kanban) ---- */
  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search leads IDs, Name, Email, Phone..."
          value={q}
          onChange={setQ}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <SegmentedControl
          options={[
            {
              value: "table" as const,
              label: "Table",
              icon: <LayoutList className="h-3.5 w-3.5" />,
            },
            {
              value: "kanban" as const,
              label: "Kanban",
              icon: <KanbanSquare className="h-3.5 w-3.5" />,
            },
          ]}
          value={view}
          onChange={setView}
        />

        {/* Columns */}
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

        {/* Quick views */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Zap className="h-3.5 w-3.5" />
              Quick{activeQuick ? ` · ${activeQuick}` : ""}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-96 w-56 overflow-y-auto">
            <DropdownMenuLabel>Status</DropdownMenuLabel>
            {tabCounts.map((t) => (
              <DropdownMenuItem
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  if (quickFilter !== "All Leads") setQuickFilter("All Leads");
                }}
              >
                {t.key === "All" ? "All statuses" : <StatusPill v={t.key} />}
                <span className="ml-auto pl-2 text-[11px] text-muted-foreground">{t.count}</span>
                {tab === t.key && quickFilter === "All Leads" && (
                  <Check className="ml-1 h-3.5 w-3.5 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Quick views</DropdownMenuLabel>
            {QUICK_FILTERS.map((f) => (
              <DropdownMenuItem
                key={f}
                onClick={() => {
                  setQuickFilter(f);
                  if (f !== "All Leads") setTab("All");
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
            const status = values["Status"] ?? "All";
            setTab(status !== "All" ? status : "All");
            const stage = values["Lead Stage"] ?? "All";
            setFStage(stage === "All" ? "All stages" : stage);
            const source = values["Source"] ?? "All";
            setFSource(source === "All" ? "All sources" : source);
            const assigned = values["Assigned To"] ?? "All";
            setFAssigned(assigned === "All" ? "All staff" : assigned);
            setFDest(values["Destination"] ?? "All");
            setFBudgetMin(values["Min Budget (₹)"] ?? "");
            setFBudgetMax(values["Max Budget (₹)"] ?? "");
            setFrom(values["From Date"] ?? "");
            setTo(values["To Date"] ?? "");
            setPage(0);
          }}
          sections={[
            {
              title: "Lead Filters",
              fields: [
                { label: "Status", type: "select", options: ["All", ...statuses], value: tab !== "All" ? tab : "All" },
                {
                  label: "Lead Stage",
                  type: "select",
                  options: ["All", "Hot", "Warm", "Cold"],
                  value: fStage === "All stages" ? "All" : fStage,
                },
                { label: "Source", type: "select", options: ["All", ...SOURCES], value: fSource === "All sources" ? "All" : fSource },
                { label: "Assigned To", type: "select", options: ["All", ...staffOptions], value: fAssigned === "All staff" ? "All" : fAssigned },
                {
                  label: "Destination",
                  type: "select",
                  options: ["All", "Manali", "Goa", "Kashmir", "Kerala", "Dubai", "Bali", "Thailand", "Ladakh", "Shimla", "Andaman", "Singapore", "Rajasthan"],
                  value: fDest,
                },
                { label: "Min Budget (₹)", type: "number", value: fBudgetMin },
                { label: "Max Budget (₹)", type: "number", value: fBudgetMax },
                { label: "From Date", type: "date", value: from },
                { label: "To Date", type: "date", value: to },
              ],
            },
          ]}
        />

        <Button size="sm" variant="outline" onClick={clearFilters}>
          <RotateCcw className="h-4 w-4" />
          Reset
        </Button>
        <Button size="sm" variant="outline" onClick={() => setDupOpen(true)}>
          <Copy className="h-4 w-4" />
          View Duplicates
        </Button>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Manage Leads"
        subtitle="Manage your leads in a better way."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void recordsQuery.refetch()}
              title="Refresh leads"
              aria-label="Refresh leads"
            >
              <RefreshCw className={recordsQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </Button>
            <Button variant="outline" size="sm" onClick={saveView} title="Save current view" aria-label="Save current view">
              <Save className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setStatusOpen(true)} title="Lead status settings">
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Status</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => void exportLeads()}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <ImportLeadsModal
              trigger={
                <Button variant="outline" size="sm">
                  <Upload className="h-4 w-4" />
                  <span className="hidden sm:inline">Import</span>
                </Button>
              }
            />
            <AddLeadWizard
              onCreated={addLead}
              trigger={
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  New Lead
                </Button>
              }
            />
          </>
        }
      />

      {/* Table view */}
      {view === "table" && (
        <DataTablePro<Lead>
          cols={visibleCols}
          rows={filtered}
          getRowId={(l) => l.id}
          onRowClick={(l) => openLead(l)}
          bulkActions={bulkActions}
          label="leads"
          total={wideFetch ? filtered.length : listTotal}
          server={
            wideFetch
              ? undefined
              : {
                  page,
                  perPage,
                  total: listTotal,
                  loading: recordsQuery.isFetching,
                  onPageChange: setPage,
                  onPerPageChange: (n) => {
                    setPerPage(n);
                    setPage(0);
                  },
                  onSortChange: (key, dir) => {
                    const field = SORT_FIELDS[key];
                    if (!field) return;
                    setSortField(field);
                    setSortOrder(dir);
                    setPage(0);
                  },
                }
          }
          empty="No leads match your current filters."
          toolbar={toolbar}
        />
      )}

      {/* Kanban view */}
      {view === "kanban" && (
        <div>
          <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {toolbar}
          </div>
          <div className="mb-3 text-xs text-muted-foreground">
            Drag cards across columns to change lead status. Showing {filtered.length} leads.
            {wideFetch && (recordsQuery.data?.meta?.total ?? 0) > rows.length && (
              <span className="ml-1 font-medium text-warning">
                The board loads the first {rows.length} of {recordsQuery.data?.meta?.total} leads — narrow the filters or use the table view to see the rest.
              </span>
            )}
          </div>
          <KanbanBoard<Lead>
            columns={kanbanColumns}
            items={filtered}
            getColumn={(l) =>
              kanbanColumns.some((column) => column.key === l.status)
                ? l.status
                : (kanbanColumns[0]?.key ?? l.status)
            }
            getKey={(l) => l.id}
            onMove={moveKanban}
            onCardClick={(l) => openLead(l)}
            renderCard={(l) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Avatar name={l.name} size={26} tone="blue" />
                    <span className="truncate text-xs font-semibold text-foreground">{l.name}</span>
                  </div>
                  <Pill tone={toneFor(l.stage)}>{l.stage}</Pill>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {l.dest} · {l.pax} pax · {l.phone}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{inr(l.budget)}</span>
                  <Pill tone="violet">
                    {l.assigned === "Unassigned" ? "—" : l.assigned.split(" ")[0]}
                  </Pill>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">{l.source}</p>
              </div>
            )}
          />
        </div>
      )}

      {/* View duplicates dialog */}
      <Dialog open={dupOpen} onOpenChange={setDupOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Duplicate Leads</DialogTitle>
            <DialogDescription>
              Leads that share the same phone, email or name. Open a lead to review it, or merge a duplicate into the primary lead.
            </DialogDescription>
          </DialogHeader>
          {dupQuery.isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Scanning leads…</p>
          ) : (dupQuery.data?.groups?.length ?? 0) === 0 ? (
            <p className="rounded-[14px] border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No duplicate leads found.
            </p>
          ) : (
            <div className="space-y-3">
              {(dupQuery.data?.groups ?? []).map((group) => {
                const primary = group.records[0];
                if (!primary) return null;
                return (
                  <div key={group.key} className="rounded-[14px] border border-border/70 bg-muted/20 p-3">
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <p className="text-[12px] font-semibold text-foreground">
                        {group.records.length} leads share a contact
                      </p>
                      {group.reasons.map((reason) => (
                        <Pill key={reason} tone="orange">
                          {reason}
                        </Pill>
                      ))}
                    </div>
                    <div className="space-y-2">
                      {group.records.map((rec, index) => (
                        <div
                          key={rec.id || rec.reference}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-border/70 bg-card px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-[12.5px] font-semibold text-foreground">
                              {rec.name}
                              {index === 0 && <Pill tone="green">Primary</Pill>}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {rec.reference} · {rec.status} · {rec.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => {
                                setDupOpen(false);
                                if (rec.id) openLeadDetails(rec.id);
                              }}
                            >
                              Open
                            </Button>
                            {index > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px]"
                                onClick={() => void mergeDuplicates(primary.reference, [rec.reference])}
                              >
                                Merge into {primary.reference}
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ModuleStatusSettings
        moduleId="leads"
        title="Lead statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
    </div>
  );
}
