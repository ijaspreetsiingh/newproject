import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Check,
  Columns3,
  Download,
  Filter,
  KanbanSquare,
  LayoutList,
  MoreHorizontal,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  DataTablePro,
  DescriptionList,
  FormDrawer,
  KanbanBoard,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  StatusPill,
  TabBar,
  Timeline,
  meta,
  toneFor,
  type KanbanCol,
  type ProCol,
  type TimelineItem,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { WaCall } from "@/components/crm/wa-call";
import { ConfirmModal } from "@/components/crm/confirm-modal";
import { EditableCell } from "@/components/crm/editable-cell";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useAddTimelineEvent,
  useAllModuleRecords,
  useCreateDialerCampaign,
  useCreateRecord,
  useCreateTask,
  useDeleteRecord,
  useTimeline,
  useUpdateDialerCampaign,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import type { RecordDto, RecordInput, TaskInput } from "@/lib/api/types";
import { api } from "@/lib/api/client";
import { SOURCES } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import {
  activityLabel,
  activityTone,
  buildLeadIndex,
  leadFromRecord,
  leadOptionLabel,
  type LeadInfo,
} from "@/lib/lead-index";

export const Route = createFileRoute("/cold-data")({
  head: () =>
    meta(
      "Cold Data",
      "Bulk upload cold contacts, convert them to CRM leads in 1 click, or dial them from the dialpad.",
    ),
  component: ColdData,
});

/* ------------------------------------------------------------------ */
/* Row model & constants                                               */
/* ------------------------------------------------------------------ */

const COLD_STATUSES = ["Not Called", "Called", "No Answer", "Interested", "Converted"] as const;
type ColdStatus = (typeof COLD_STATUSES)[number];
const STATUS_TONE: Record<ColdStatus, "gray" | "blue" | "orange" | "violet" | "green"> = {
  "Not Called": "gray",
  Called: "blue",
  "No Answer": "orange",
  Interested: "violet",
  Converted: "green",
};

const QUICK_VIEWS = [
  "My contacts",
  "Not called yet",
  "No answer — retry",
  "Interested",
  "Converted leads",
  "Unassigned",
];
const QUICK_NONE = "None";

type ColdRow = {
  id: string;
  recordId: string;
  record: RecordDto;
  name: string;
  phone: string;
  email: string;
  dest: string;
  source: string;
  assigned: string;
  status: ColdStatus;
  notes: string;
  createdIso: string;
  createdLabel: string;
  convertedLeadId: string;
  convertedAt: string;
};

function normalizeColdStatus(raw: string): ColdStatus {
  if (raw === "Contacted") return "Called";
  if (raw === "Converted") return "Converted";
  if (raw === "Called" || raw === "No Answer" || raw === "Interested") return raw;
  return "Not Called";
}

function recordToCold(record: RecordDto): ColdRow {
  const extra = record.extra ?? {};
  const createdIso = record.createdAt || record.updatedAt || new Date().toISOString();
  return {
    id: record.id,
    recordId: record.id,
    record,
    name: record.name || "Unnamed contact",
    phone: record.phone || "",
    email: record.email || "",
    dest: record.destination || "",
    source: record.source || "Manual Upload",
    assigned: record.owner || "Unassigned",
    status: normalizeColdStatus(record.status || ""),
    notes: record.notes || (typeof extra["notes"] === "string" ? extra["notes"] : ""),
    createdIso,
    createdLabel: formatDateTime(createdIso),
    convertedLeadId:
      typeof extra["convertedLeadId"] === "string" ? extra["convertedLeadId"] : "",
    convertedAt: typeof extra["convertedAt"] === "string" ? extra["convertedAt"] : "",
  };
}

function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d*#]/g, "")}`;
}

/* ------------------------------------------------------------------ */
/* Dialpad                                                             */
/* ------------------------------------------------------------------ */

function Dialpad({ onCall }: { onCall: (n: string) => void }) {
  const [open, setOpen] = useState(false);
  const [num, setNum] = useState("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  const dial = () => {
    if (!num.trim()) {
      toast.error("Enter a number to dial");
      return;
    }
    onCall(num.trim());
    setNum("");
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <PhoneCall className="h-4 w-4" />
          Dialpad
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Dialpad</DialogTitle>
          <DialogDescription>
            Opens your device phone app with this number.
          </DialogDescription>
        </DialogHeader>
        <input
          value={num}
          onChange={(e) => setNum(e.target.value)}
          placeholder="+91 98765 43210"
          className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-center text-lg tracking-wider outline-none focus:ring-2 focus:ring-ring/30"
        />
        <div className="grid grid-cols-3 gap-2">
          {keys.map((k) => (
            <Button key={k} variant="outline" onClick={() => setNum((v) => v + k)}>
              {k}
            </Button>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setNum((v) => v.slice(0, -1))}>
            Backspace
          </Button>
          <Button onClick={dial}>Call</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function ColdData() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions([me]);
  const coldQuery = useAllModuleRecords("cold-data");
  const leadsQuery = useAllModuleRecords("leads");
  const updateCold = useUpdateRecord("cold-data");
  const createCold = useCreateRecord("cold-data");
  const deleteCold = useDeleteRecord("cold-data");
  const createLead = useCreateRecord("leads");
  const createCustomer = useCreateRecord("customers");
  const createTask = useCreateTask();
  const addTimelineEvent = useAddTimelineEvent();
  const createDialer = useCreateDialerCampaign();
  const updateDialer = useUpdateDialerCampaign();

  const items = useMemo(
    () => (coldQuery.data?.items ?? []).map(recordToCold),
    [coldQuery.data],
  );
  const leads = useMemo<LeadInfo[]>(
    () => (leadsQuery.data?.items ?? []).map(leadFromRecord),
    [leadsQuery.data],
  );
  const leadIndex = useMemo(() => buildLeadIndex(leads), [leads]);

  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [sourceFilter, setSourceFilter] = useState("All sources");
  const [ownerFilter, setOwnerFilter] = useState("All assignees");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [formState, setFormState] = useState<{ open: boolean; row: ColdRow | null }>({
    open: false,
    row: null,
  });
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:cold-data:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["tab"] === "string") setTab(saved["tab"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["sourceFilter"] === "string") setSourceFilter(saved["sourceFilter"]);
      if (typeof saved["ownerFilter"] === "string") setOwnerFilter(saved["ownerFilter"]);
      if (typeof saved["from"] === "string") setFrom(saved["from"]);
      if (typeof saved["to"] === "string") setTo(saved["to"]);
      if (Array.isArray(saved["hiddenCols"])) {
        setHiddenCols(
          new Set(saved["hiddenCols"].filter((v): v is string => typeof v === "string")),
        );
      }
    } catch {
      /* ignore a malformed saved view */
    }
  }, []);

  const tabDefs = useMemo(() => {
    const defs: { key: string; label: string; fn: (r: ColdRow) => boolean }[] = [
      { key: "All", label: "All contacts", fn: () => true },
      ...COLD_STATUSES.map((status) => ({
        key: status,
        label: status,
        fn: (r: ColdRow) => r.status === status,
      })),
    ];
    return defs.map((def) => ({ ...def, count: items.filter(def.fn).length }));
  }, [items]);

  const activeTab = tabDefs.find((t) => t.key === tab) ?? tabDefs[0]!;

  const sourceOptions = useMemo(
    () =>
      Array.from(
        new Set([...items.map((i) => i.source).filter(Boolean), ...SOURCES].filter(Boolean)),
      ).sort(),
    [items],
  );

  const rows = useMemo(() => {
    const query = deferredQ.trim().toLowerCase();
    return items
      .filter(activeTab.fn)
      .filter((r) => sourceFilter === "All sources" || r.source === sourceFilter)
      .filter((r) => ownerFilter === "All assignees" || r.assigned === ownerFilter)
      .filter((r) => !from || r.createdIso.slice(0, 10) >= from)
      .filter((r) => !to || r.createdIso.slice(0, 10) <= to)
      .filter((r) => {
        if (quickFilter === "My contacts") return r.assigned === me;
        if (quickFilter === "Not called yet") return r.status === "Not Called";
        if (quickFilter === "No answer — retry") return r.status === "No Answer";
        if (quickFilter === "Interested") return r.status === "Interested";
        if (quickFilter === "Converted leads") return r.status === "Converted";
        if (quickFilter === "Unassigned") return r.assigned === "Unassigned";
        return true;
      })
      .filter((r) => {
        if (!query) return true;
        return [r.name, r.phone, r.email, r.source, r.assigned, r.notes, r.dest]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
  }, [
    items,
    activeTab,
    sourceFilter,
    ownerFilter,
    from,
    to,
    quickFilter,
    me,
    deferredQ,
  ]);

  /* ---- mutations ---- */
  const patchCold = async (
    row: ColdRow,
    input: Partial<RecordInput>,
    message: string,
    quiet = false,
  ) => {
    try {
      await updateCold.mutateAsync({ id: row.recordId, input });
      if (!quiet) toast.success(message);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const setStatus = async (row: ColdRow, status: ColdStatus) =>
    patchCold(row, { status }, `Status changed to ${status}`);

  const reassign = async (ids: string[], staff: string) => {
    const targets = items.filter((r) => ids.includes(r.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((r) => updateCold.mutateAsync({ id: r.recordId, input: { owner: staff } })),
      );
      toast.success(
        staff === "Unassigned"
          ? `${targets.length} contact${targets.length > 1 ? "s" : ""} unassigned`
          : `${targets.length} contact${targets.length > 1 ? "s" : ""} assigned to ${staff}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const setStatusBulk = async (ids: string[], status: ColdStatus) => {
    const targets = items.filter((r) => ids.includes(r.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((r) =>
          updateCold.mutateAsync({ id: r.recordId, input: { status } }),
        ),
      );
      toast.success(`${targets.length} contact${targets.length > 1 ? "s" : ""} marked ${status}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeContacts = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteCold.mutateAsync(id)));
      toast.success(`${ids.length} contact${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDelete = (ids: string[], label: string) => {
    if (!ids.length) return;
    setConfirmDelete({
      title: `Delete ${ids.length > 1 ? `${ids.length} contacts` : "contact"}?`,
      description: `"${label}" will be removed from Cold Data permanently. This cannot be undone.`,
      run: () => removeContacts(ids),
    });
  };

  const convertRow = async (row: ColdRow, quiet = false): Promise<boolean> => {
    if (row.status === "Converted" && row.convertedLeadId) {
      if (!quiet) openLead(row.convertedLeadId);
      return true;
    }
    try {
      const leadInput: RecordInput = {
        name: row.name,
        phone: row.phone,
        source: row.source,
        notes: row.notes,
        status: "New",
      };
      if (row.assigned !== "Unassigned") leadInput.owner = row.assigned;
      if (row.email) leadInput.email = row.email;
      if (row.dest) leadInput.destination = row.dest;
      const lead = await createLead.mutateAsync(leadInput);

      await updateCold.mutateAsync({
        id: row.recordId,
        input: {
          status: "Converted",
          extra: {
            ...row.record.extra,
            convertedLeadId: lead.id,
            convertedAt: new Date().toISOString(),
          },
        },
      });

      try {
        await createCustomer.mutateAsync({
          name: row.name,
          phone: row.phone,
          source: row.source,
          status: "Prospect",
          notes: `Auto-converted from Cold Data ${row.recordId}`,
          extra: { leadReference: lead.reference ?? lead.id, coldRecordId: row.recordId },
        });
      } catch {
        /* customer is best effort; lead and conversion are saved */
      }

      try {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(10, 0, 0, 0);
        const taskInput: TaskInput = {
          title: `Follow up with ${row.name}`,
          date: tomorrow.toISOString(),
          type: "Sales follow-up",
          priority: "Normal",
          contactPhone: row.phone,
          notes: `Auto-created from Cold Data conversion ${row.recordId}`,
          relatedModule: "leads",
          relatedRecordId: lead.id,
        };
        if (row.assigned !== "Unassigned") taskInput.owner = row.assigned;
        await createTask.mutateAsync(taskInput);
      } catch {
        /* follow-up is best effort; lead and conversion are saved */
      }

      try {
        await addTimelineEvent.mutateAsync({
          recordId: lead.id,
          type: "status",
          body: "Converted from Cold Data",
        });
      } catch {
        /* timeline is best effort */
      }

      if (!quiet) {
        toast.success(
          `${row.name} converted to CRM Lead · Contact created · Follow-up scheduled`,
        );
      }
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const convertMany = async (ids: string[]) => {
    const targets = items.filter((r) => ids.includes(r.recordId) && r.status !== "Converted");
    if (!targets.length) {
      toast.info("Selected contacts are already converted");
      return;
    }
    let done = 0;
    for (const row of targets) {
      const ok = await convertRow(row, true);
      if (ok) done += 1;
    }
    if (done > 0) {
      toast.success(`${done} contact${done > 1 ? "s" : ""} converted to CRM leads`);
    }
  };

  const dialRow = async (row: ColdRow) => {
    if (!row.phone.replace(/[^\d+]/g, "")) {
      toast.error("Add a phone number before calling");
      return;
    }
    window.location.assign(telHref(row.phone));
    if (row.status === "Not Called") {
      await patchCold(row, { status: "Called" }, "Call opened · marked Called", true);
    } else {
      toast.success(`Call opened for ${row.name}`);
    }
  };

  const startDialing = async () => {
    if (!rows.length) {
      toast.error("No cold contacts match the current view");
      return;
    }
    const filter: Record<string, unknown> = {};
    if (tab !== "All" && tab !== "Converted") filter["status"] = tab;
    if (sourceFilter !== "All sources") filter["source"] = sourceFilter;
    if (ownerFilter !== "All assignees") filter["owner"] = ownerFilter;
    const limit = Math.min(Math.max(rows.length, 1), 2000);
    try {
      const campaign = await createDialer.mutateAsync({
        name: `Cold Data — ${new Date().toLocaleDateString("en-IN")}`,
        sourceModule: "cold-data",
        filter,
        limit,
      });
      await updateDialer.mutateAsync({ id: campaign.id, input: { status: "Running" } });
      toast.success(
        `Dialer campaign started with ${campaign.total} cold contacts. Open AutoDialer to call.`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const exportRows = (list: ColdRow[]) => {
    if (!list.length) {
      toast.error("No cold contacts to export");
      return;
    }
    downloadCsv(
      "cold-data.csv",
      [
        { key: "name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "dest", label: "Destination" },
        { key: "source", label: "Source" },
        { key: "status", label: "Status" },
        { key: "assigned", label: "Assigned to" },
        { key: "notes", label: "Notes" },
        { key: "createdLabel", label: "Uploaded on" },
      ],
      list.map((r) => ({
        name: r.name,
        phone: r.phone,
        email: r.email,
        dest: r.dest,
        source: r.source,
        status: r.status,
        assigned: r.assigned,
        notes: r.notes,
        createdLabel: r.createdLabel,
      })),
    );
    toast.success(`${list.length} contact${list.length === 1 ? "" : "s"} exported`);
  };

  const uploadFile = async (file: File, reset: () => void) => {
    try {
      const isCsv = file.name.toLowerCase().endsWith(".csv");
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      const base64 = isCsv ? undefined : btoa(binary);
      const csv = isCsv ? new TextDecoder().decode(bytes) : undefined;
      const result = await api.post<{
        created: number;
        skipped: number;
        issues: Array<{ row: number; message: string }>;
      }>("/workspace/cold-data/import", {
        filename: file.name,
        ...(csv !== undefined ? { csv } : { base64 }),
      });
      await coldQuery.refetch();
      toast.success(
        `${result.created} contacts imported${result.skipped ? `, ${result.skipped} skipped` : ""}`,
      );
      if (result.issues.length) toast.warning(`${result.issues.length} rows need review`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      reset();
    }
  };

  /* ---- columns ---- */
  const cols: ProCol<ColdRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "name",
      label: "Name",
      hideable: false,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex min-w-[170px] items-center gap-2.5">
          <Avatar name={r.name} size={32} tone="blue" />
          <div className="min-w-0">
            <p className="max-w-[190px] truncate text-[13px] font-semibold text-foreground">
              {r.name}
            </p>
            <p className="max-w-[190px] truncate text-[11.5px] text-muted-foreground">
              {r.dest || r.email || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      sortValue: (r) => r.phone,
      render: (r) => (
        <div className="min-w-[135px]">
          <p className="text-[13px] text-foreground">{r.phone || "—"}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">{r.email || "No email"}</p>
        </div>
      ),
    },
    {
      key: "source",
      label: "Source",
      sortValue: (r) => r.source,
      render: (r) => <Pill tone="blue">{r.source}</Pill>,
    },
    {
      key: "status",
      label: "Status",
      sortValue: (r) => r.status,
      render: (r) => (
        <EditableCell
          title="Change status"
          options={COLD_STATUSES}
          onPick={(v) => void setStatus(r, v as ColdStatus)}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={r.status} />
        </EditableCell>
      ),
    },
    {
      key: "assigned",
      label: "Assigned To",
      sortValue: (r) => r.assigned,
      render: (r) => (
        <EditableCell
          title="Reassign contact"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) => void reassign([r.recordId], v)}
        >
          {r.assigned === "Unassigned" ? (
            <Pill tone="gray">Unassigned</Pill>
          ) : (
            <Pill tone="violet">{r.assigned}</Pill>
          )}
        </EditableCell>
      ),
    },
    {
      key: "notes",
      label: "Notes",
      sortValue: (r) => r.notes,
      render: (r) => (
        <span className="line-clamp-2 max-w-[220px] text-[12px] text-muted-foreground">
          {r.notes || "—"}
        </span>
      ),
    },
    {
      key: "created",
      label: "Uploaded",
      sortValue: (r) => r.createdIso,
      render: (r) => (
        <div className="min-w-[110px]">
          <p className="text-[12.5px] text-foreground">{r.createdLabel.split(",")[0] ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{timeAgo(r.createdIso)}</p>
        </div>
      ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <WaCall phone={r.phone} name={r.name} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label={`Actions for ${r.name}`}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Cold contact</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: r.recordId, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void dialRow(r)}>Call now</DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setFormState({ open: true, row: r })}
              >
                Edit contact
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setOpenState({ id: r.recordId, tab: "Notes" })}
              >
                Status &amp; notes
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {r.status === "Converted" && r.convertedLeadId ? (
                <DropdownMenuItem onClick={() => openLead(r.convertedLeadId)}>
                  Open converted lead
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => void convertRow(r)}>
                  Convert to CRM Lead
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => askDelete([r.recordId], r.name)}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));

  const kanbanColumns: KanbanCol[] = COLD_STATUSES.map((status) => ({
    key: status,
    title: status,
    tone: STATUS_TONE[status],
  }));

  /* ---- bulk actions ---- */
  const bulkActions = (ids: (string | number)[], clear: () => void) => {
    const idList = ids.map(String);
    return (
      <>
        <Button
          size="sm"
          onClick={() => {
            void convertMany(idList);
            clear();
          }}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Convert to Leads
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Users className="h-3.5 w-3.5" />
              Assign
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Assign to</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {["Unassigned", ...staffOptions].map((staff) => (
              <DropdownMenuItem
                key={staff}
                onClick={() => {
                  void reassign(idList, staff);
                  clear();
                }}
              >
                {staff}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              Set status
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Mark contacts as</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {COLD_STATUSES.filter((s) => s !== "Converted").map((status) => (
              <DropdownMenuItem
                key={status}
                onClick={() => {
                  void setStatusBulk(idList, status);
                  clear();
                }}
              >
                {status}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            exportRows(items.filter((r) => idList.includes(r.recordId)));
            clear();
          }}
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="text-destructive"
          onClick={() => {
            clear();
            askDelete(idList, `${idList.length} selected contacts`);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </>
    );
  };

  const clearFilters = () => {
    setQ("");
    setSourceFilter("All sources");
    setOwnerFilter("All assignees");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:cold-data:saved-view",
      JSON.stringify({
        view,
        tab,
        q,
        quickFilter,
        sourceFilter,
        ownerFilter,
        from,
        to,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("Cold data view saved on this device");
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const activeQuick =
    quickFilter !== QUICK_NONE ? quickFilter : activeTab.key !== "All" ? activeTab.label : "";
  const exporting = coldQuery.isFetching || leadsQuery.isFetching;

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search name, phone, source, notes..."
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Zap className="h-3.5 w-3.5" />
              Quick{activeQuick ? ` · ${activeQuick}` : ""}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-96 w-56 overflow-y-auto">
            <DropdownMenuLabel>State</DropdownMenuLabel>
            {tabDefs.map((t) => (
              <DropdownMenuItem
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  if (quickFilter !== QUICK_NONE) setQuickFilter(QUICK_NONE);
                }}
              >
                {t.label}
                <span className="ml-auto pl-2 text-[11px] text-muted-foreground">{t.count}</span>
                {tab === t.key && quickFilter === QUICK_NONE && (
                  <Check className="ml-1 h-3.5 w-3.5 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Quick views</DropdownMenuLabel>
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
            setTab(values["State"] ?? "All");
            const nextSource = values["Source"] ?? "All";
            setSourceFilter(nextSource === "All" ? "All sources" : nextSource);
            const nextOwner = values["Assigned To"] ?? "All";
            setOwnerFilter(nextOwner === "All" ? "All assignees" : nextOwner);
            setFrom(values["From"] ?? "");
            setTo(values["To"] ?? "");
          }}
          sections={[
            {
              title: "Cold Data Filters",
              fields: [
                {
                  label: "State",
                  type: "select",
                  options: tabDefs.map((t) => t.key),
                  value: activeTab.key,
                },
                {
                  label: "Source",
                  type: "select",
                  options: ["All", ...sourceOptions],
                  value: sourceFilter === "All sources" ? "All" : sourceFilter,
                },
                {
                  label: "Assigned To",
                  type: "select",
                  options: ["All", "Unassigned", ...staffOptions],
                  value: ownerFilter === "All assignees" ? "All" : ownerFilter,
                },
                { label: "From", type: "date", value: from },
                { label: "To", type: "date", value: to },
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

  const drawerItem = openState ? (items.find((r) => r.recordId === openState.id) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="Cold Data"
        subtitle="Upload cold contacts, call them, and convert the right ones into CRM leads."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void coldQuery.refetch();
                void leadsQuery.refetch();
              }}
              title="Refresh cold data"
              aria-label="Refresh cold data"
            >
              <RefreshCw className={exporting ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={saveView}
              title="Save current view"
              aria-label="Save current view"
            >
              <Save className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportRows(rows)}
              title="Export current list"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Dialpad
              onCall={(n) => {
                window.location.assign(telHref(n));
                toast.success(`Dialing ${n}`);
              }}
            />
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border/80 bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-accent">
              <Upload className="h-3.5 w-3.5" />
              Bulk Upload
              <input
                className="sr-only"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const input = event.currentTarget;
                  void uploadFile(file, () => {
                    input.value = "";
                  });
                }}
              />
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFormState({ open: true, row: null })}
            >
              <Plus className="h-4 w-4" />
              Add Contact
            </Button>
            <Button
              size="sm"
              disabled={createDialer.isPending || updateDialer.isPending || rows.length === 0}
              onClick={() => void startDialing()}
              title="Create a dialer campaign from the current list"
            >
              <PhoneCall className="h-4 w-4" />
              Start Dialing ({rows.length.toLocaleString("en-IN")})
            </Button>
          </>
        }
      />

      {coldQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading cold contacts…</p>
      )}
      {coldQuery.isError && (
        <p
          role="alert"
          className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Could not load cold contacts from the workspace API.
        </p>
      )}

      <TabBar
        tabs={tabDefs.map((t) => `${t.label} (${t.count})`)}
        value={`${activeTab.label} (${activeTab.count})`}
        onChange={(value) => {
          const label = value.replace(/ \(\d+\)$/, "");
          const picked = tabDefs.find((t) => t.label === label);
          if (picked) setTab(picked.key);
        }}
        className="mb-4"
      />

      {view === "table" ? (
        <DataTablePro<ColdRow>
          cols={visibleCols}
          rows={rows}
          getRowId={(r) => r.recordId}
          bulkActions={bulkActions}
          onRowClick={(r) => setOpenState({ id: r.recordId, tab: "Overview" })}
          label="cold contacts"
          empty="No cold contacts match your filters. Upload a CSV or Excel file to start."
          toolbar={toolbar}
        />
      ) : (
        <div>
          <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {toolbar}
          </div>
          <div className="mb-3 text-xs text-muted-foreground">
            Drag a card to change its status. Showing {rows.length} contact
            {rows.length === 1 ? "" : "s"}.
          </div>
          <KanbanBoard<ColdRow>
            columns={kanbanColumns}
            items={rows}
            getColumn={(r) => r.status}
            getKey={(r) => r.recordId}
            onMove={(key, to) => {
              const row = items.find((r) => r.recordId === String(key));
              if (row && row.status !== to) void setStatus(row, to as ColdStatus);
            }}
            onCardClick={(r) => setOpenState({ id: r.recordId, tab: "Overview" })}
            renderCard={(r) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-foreground">{r.name}</p>
                  <Pill tone="blue">{r.source}</Pill>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Avatar name={r.name} size={20} tone="blue" />
                  <span className="truncate text-[11.5px] text-muted-foreground">
                    {r.phone || "No phone"}
                  </span>
                </div>
                {r.notes && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{r.notes}</p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Pill tone="violet">{r.assigned}</Pill>
                  <span className="truncate text-[10.5px] text-muted-foreground">
                    {r.dest || timeAgo(r.createdIso)}
                  </span>
                </div>
              </div>
            )}
          />
        </div>
      )}

      {formState.open && (
        <ColdFormModal
          row={formState.row}
          staffOptions={staffOptions}
          onClose={() => setFormState({ open: false, row: null })}
          onSave={async (values) => {
            if (formState.row) {
              await updateCold.mutateAsync({
                id: formState.row.recordId,
                input: {
                  name: values.name,
                  phone: values.phone,
                  email: values.email,
                  destination: values.dest,
                  source: values.source,
                  owner: values.assigned,
                  status: values.status,
                  notes: values.notes,
                },
              });
              toast.success("Cold contact updated");
            } else {
              await createColdContact(values);
              toast.success(`${values.name} added to Cold Data`);
            }
            setFormState({ open: false, row: null });
          }}
        />
      )}

      {drawerItem && openState && (
        <ColdDrawer
          key={`${drawerItem.recordId}:${openState.tab}`}
          item={drawerItem}
          initialTab={openState.tab}
          lead={drawerItem.convertedLeadId ? (leadIndex.byId.get(drawerItem.convertedLeadId) ?? null) : null}
          leads={leads}
          onClose={() => setOpenState(null)}
          onOpenLead={(recordId) => openLead(recordId)}
          onEdit={() => setFormState({ open: true, row: drawerItem })}
          onConvert={() => void convertRow(drawerItem)}
          onDial={() => void dialRow(drawerItem)}
          onDelete={() => {
            setOpenState(null);
            askDelete([drawerItem.recordId], drawerItem.name);
          }}
          onSaved={() => void coldQuery.refetch()}
        />
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title={confirmDelete?.title ?? "Delete"}
        description={confirmDelete?.description ?? ""}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await confirmDelete.run();
        }}
      />
    </div>
  );

  async function createColdContact(values: ColdFormValues) {
    const input: RecordInput = {
      name: values.name,
      phone: values.phone,
      source: values.source,
      status: values.status,
      notes: values.notes,
      owner: values.assigned,
    };
    if (values.email) input.email = values.email;
    if (values.dest) input.destination = values.dest;
    await createCold.mutateAsync(input);
  }
}

/* ------------------------------------------------------------------ */
/* Add / edit contact dialog                                           */
/* ------------------------------------------------------------------ */

type ColdFormValues = {
  name: string;
  phone: string;
  email: string;
  dest: string;
  source: string;
  assigned: string;
  status: ColdStatus;
  notes: string;
};

function ColdFormModal({
  row,
  staffOptions,
  onClose,
  onSave,
}: {
  row: ColdRow | null;
  staffOptions: string[];
  onClose: () => void;
  onSave: (values: ColdFormValues) => Promise<void>;
}) {
  const [name, setName] = useState(row?.name ?? "");
  const [phone, setPhone] = useState(row?.phone ?? "");
  const [email, setEmail] = useState(row?.email ?? "");
  const [dest, setDest] = useState(row?.dest ?? "");
  const [source, setSource] = useState(row?.source ?? "Manual Upload");
  const [assigned, setAssigned] = useState(
    row && staffOptions.includes(row.assigned)
      ? row.assigned
      : (staffOptions[0] ?? "Unassigned"),
  );
  const [status, setStatus] = useState<ColdStatus>(row?.status ?? "Not Called");
  const [notes, setNotes] = useState(row?.notes ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (name.trim().length < 2) {
      toast.error("Enter the contact name");
      return;
    }
    if (!phone.trim()) {
      toast.error("Enter a phone number");
      return;
    }
    setBusy(true);
    try {
      await onSave({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        dest: dest.trim(),
        source,
        assigned,
        status,
        notes: notes.trim(),
      });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{row ? `Edit Contact — ${row.name}` : "Add Cold Contact"}</DialogTitle>
          <DialogDescription>
            Cold contacts stay separate from leads until you convert them.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            Name *
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block space-y-1.5 text-sm">
            Phone *
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Email
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Destination
            <Input
              value={dest}
              onChange={(e) => setDest(e.target.value)}
              placeholder="e.g. Manali, Bali"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Source
            <select
              className={SELECT_CLS}
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              {Array.from(new Set([source, ...SOURCES])).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            Assigned To
            <select
              className={SELECT_CLS}
              value={assigned}
              onChange={(e) => setAssigned(e.target.value)}
            >
              {(staffOptions.length > 0 ? staffOptions : ["Unassigned"]).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            Status
            <select
              className={SELECT_CLS}
              value={status}
              onChange={(e) => setStatus(e.target.value as ColdStatus)}
            >
              {COLD_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            Notes
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Where did this number come from, any context…"
              className={TEXTAREA_CLS}
            />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? "Saving…" : row ? "Save Changes" : "Add Contact"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Cold contact drawer                                                 */
/* ------------------------------------------------------------------ */

type DrawerTab = "Overview" | "Notes" | "Activity" | "Lead";

function ColdDrawer({
  item,
  initialTab,
  lead,
  leads,
  onClose,
  onOpenLead,
  onEdit,
  onConvert,
  onDial,
  onDelete,
  onSaved,
}: {
  item: ColdRow;
  initialTab: DrawerTab;
  lead: LeadInfo | null;
  leads: LeadInfo[];
  onClose: () => void;
  onOpenLead: (recordId: string) => void;
  onEdit: () => void;
  onConvert: () => void;
  onDial: () => void;
  onDelete: () => void;
  onSaved: () => void;
}) {
  const updateCold = useUpdateRecord("cold-data");
  const addTimelineEvent = useAddTimelineEvent();
  const timelineQuery = useTimeline(item.convertedLeadId || item.recordId);
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [status, setStatus] = useState<ColdStatus>(item.status);
  const [notes, setNotes] = useState(item.notes);
  const [busy, setBusy] = useState(false);

  const saveNotes = async () => {
    setBusy(true);
    try {
      await updateCold.mutateAsync({
        id: item.recordId,
        input: { status, notes: notes.trim() },
      });
      try {
        await addTimelineEvent.mutateAsync({
          recordId: item.convertedLeadId || item.recordId,
          type: "note",
          body: `Cold contact updated to ${status}${notes.trim() ? ` — ${notes.trim()}` : ""}`,
        });
      } catch {
        /* saved; timeline is best effort */
      }
      toast.success("Cold contact saved");
      onSaved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const overviewItems: { label: string; value: ReactNode }[] = [
    { label: "Name", value: item.name },
    { label: "Phone", value: item.phone || "—" },
    { label: "Email", value: item.email || "—" },
    { label: "Destination", value: item.dest || "—" },
    { label: "Source", value: <Pill tone="blue">{item.source}</Pill> },
    { label: "Status", value: <Pill tone={STATUS_TONE[item.status]}>{item.status}</Pill> },
    { label: "Assigned To", value: item.assigned },
    { label: "Uploaded", value: `${item.createdLabel} (${timeAgo(item.createdIso)})` },
  ];
  if (item.convertedAt) {
    overviewItems.push({
      label: "Converted",
      value: `${formatDateTime(item.convertedAt)} (${timeAgo(item.convertedAt)})`,
    });
  }
  if (lead) {
    overviewItems.push({ label: "Converted Lead", value: leadOptionLabel(lead) });
  }

  const leadItems: { label: string; value: ReactNode }[] = lead
    ? [
        { label: "Name", value: lead.name },
        { label: "Reference", value: lead.reference || "—" },
        { label: "Phone", value: lead.phone || "—" },
        { label: "Email", value: lead.email || "—" },
        { label: "Lead Status", value: <StatusPill v={lead.status} /> },
        { label: "Stage", value: <Pill tone={toneFor(lead.stage)}>{lead.stage}</Pill> },
        { label: "Source", value: lead.source },
        { label: "Destination", value: lead.dest || "—" },
        { label: "Owner", value: lead.owner },
      ]
    : [];

  const activityItems: TimelineItem[] = useMemo(() => {
    const list: TimelineItem[] = [
      {
        title: "Contact added to Cold Data",
        description: `${item.name} · ${item.phone || "No phone"}${item.source ? ` · ${item.source}` : ""}`,
        time: formatDateTime(item.createdIso),
        tone: "blue",
      },
    ];
    if (item.convertedAt) {
      list.push({
        title: "Converted to CRM Lead",
        ...(lead ? { description: `${lead.name} · ${lead.reference || lead.status}` } : {}),
        time: formatDateTime(item.convertedAt),
        tone: "green",
      });
    }
    for (const event of timelineQuery.data?.events ?? []) {
      list.push({
        title: activityLabel(event.type),
        ...(event.body ? { description: event.body } : {}),
        time: formatDateTime(event.createdAt),
        tone: activityTone(event.type),
      });
    }
    return list;
  }, [item, lead, timelineQuery.data]);

  const converted = item.status === "Converted";

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-[720px]">
        <SheetHeader>
          <div className="flex items-start gap-3 pr-6">
            <Avatar name={item.name} size={44} tone="blue" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{item.name}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.phone || "No phone"}
                {item.dest ? ` · ${item.dest}` : ""}
                {item.source ? ` · ${item.source}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              <Pill tone={STATUS_TONE[item.status]}>{item.status}</Pill>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WaCall phone={item.phone} name={item.name} />
          <Button
            size="sm"
            variant="outline"
            disabled={!item.phone.replace(/[^\d+]/g, "")}
            onClick={onDial}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </Button>
          {converted && item.convertedLeadId ? (
            <Button size="sm" onClick={() => onOpenLead(item.convertedLeadId)}>
              <Users className="h-3.5 w-3.5" />
              Open Converted Lead
            </Button>
          ) : (
            <Button size="sm" onClick={onConvert}>
              <UserPlus className="h-3.5 w-3.5" />
              Convert to CRM Lead
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto text-destructive hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Uploaded {item.createdLabel} · Assigned to {item.assigned}
          {converted && lead ? ` · Converted lead: ${lead.name}` : ""}
        </p>

        <div className="mt-4">
          <TabBar
            tabs={["Overview", "Notes", "Activity", "Lead"]}
            value={tab}
            onChange={(value) => {
              if (
                value === "Overview" ||
                value === "Notes" ||
                value === "Activity" ||
                value === "Lead"
              ) {
                setTab(value);
              }
            }}
          />
        </div>

        {tab === "Overview" && (
          <div className="space-y-4">
            <DescriptionList items={overviewItems} />
            <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Notes
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {item.notes || "No notes added for this contact."}
              </p>
            </div>
            {converted && !lead && item.convertedLeadId && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (item.convertedLeadId) onOpenLead(item.convertedLeadId);
                }}
              >
                <Users className="h-3.5 w-3.5" />
                Open converted lead record
              </Button>
            )}
          </div>
        )}

        {tab === "Notes" && (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Status</span>
              <select
                className={SELECT_CLS}
                value={status}
                onChange={(e) => setStatus(e.target.value as ColdStatus)}
              >
                {COLD_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Notes</span>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Call result, best time to call, interest level…"
                className={TEXTAREA_CLS}
              />
            </label>
            <Button className="w-full" disabled={busy} onClick={() => void saveNotes()}>
              {busy ? "Saving…" : "Save Status & Notes"}
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Status and notes are saved on the cold contact and logged in its activity.
            </p>
          </div>
        )}

        {tab === "Activity" && (
          <div className="space-y-3">
            {timelineQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Loading activity…</p>
            )}
            <Timeline items={activityItems} />
          </div>
        )}

        {tab === "Lead" && (
          <div className="space-y-4">
            {lead ? (
              <>
                <DescriptionList items={leadItems} />
                <div className="flex flex-wrap items-center gap-2">
                  <WaCall phone={lead.phone || item.phone} name={lead.name} />
                  <Button size="sm" onClick={() => onOpenLead(lead.recordId)}>
                    <Users className="h-3.5 w-3.5" />
                    Open lead details
                  </Button>
                </div>
              </>
            ) : converted && item.convertedLeadId ? (
              <>
                <p className="text-sm text-muted-foreground">
                  This contact is converted, but the converted lead is not in the loaded lead
                  list.
                </p>
                <Button size="sm" onClick={() => onOpenLead(item.convertedLeadId)}>
                  <Users className="h-3.5 w-3.5" />
                  Open converted lead record
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  This cold contact is not a lead yet. Convert it to create a CRM lead, a
                  customer contact and a follow-up task for tomorrow.
                </p>
                <Button size="sm" onClick={onConvert}>
                  <UserPlus className="h-3.5 w-3.5" />
                  Convert to CRM Lead
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  {leads.length} saved lead{leads.length === 1 ? "" : "s"} exist in this workspace.
                </p>
              </>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

const TEXTAREA_CLS =
  "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const SELECT_CLS =
  "h-9 w-full rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";
