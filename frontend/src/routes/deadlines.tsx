import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Columns3,
  Download,
  Filter,
  KanbanSquare,
  LayoutList,
  MoreHorizontal,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings2,
  Trash2,
  Undo2,
  UserPlus,
  Users,
  XCircle,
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
  NativeSelect,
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
  useCreateRecord,
  useDeleteRecord,
  useTimeline,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { extraString, formatDate, formatDateTime, timeAgo } from "@/lib/api/adapters";
import type { RecordDto } from "@/lib/api/types";
import { useStaffOptions } from "@/lib/staff";
import {
  activityLabel,
  activityTone,
  buildLeadIndex,
  daysFromToday,
  defaultDueInput,
  findLead,
  formatTime,
  leadFromRecord,
  leadOptionLabel,
  parseDue,
  relativeDueLabel,
  toLocalInput,
  type LeadIndex,
  type LeadInfo,
} from "@/lib/lead-index";

export const Route = createFileRoute("/deadlines")({
  validateSearch: (search: Record<string, unknown>): { open?: string } => {
    const open = typeof search["open"] === "string" && search["open"] ? search["open"] : undefined;
    return open ? { open } : {};
  },
  head: () =>
    meta("Deadline Management", "Track lead deadlines, reasons and reminders."),
  component: Deadlines,
});

/* ------------------------------------------------------------------ */
/* Constants & row model                                               */
/* ------------------------------------------------------------------ */

type DeadlineState = "Pending" | "Completed" | "Overdue" | "Cancelled";
const DEADLINE_STATES: readonly DeadlineState[] = ["Pending", "Overdue", "Completed", "Cancelled"];
const STATE_ORDER: Record<DeadlineState, number> = {
  Overdue: 0,
  Pending: 1,
  Completed: 2,
  Cancelled: 3,
};

const DEFAULT_REASONS = [
  "Client requested",
  "No response",
  "Documents pending",
  "Appointment scheduled",
  "Invoice overdue",
  "Price change",
  "Cancelled by client",
];

const QUICK_VIEWS = ["My deadlines", "Due today", "Due this week", "Unassigned"];
const QUICK_NONE = "None";
const REASONS_KEY = "crm:deadline-reasons";

type DeadlineRow = {
  id: string;
  recordId: string;
  leadRecordId: string | null;
  lead: string;
  title: string;
  dueIso: string;
  due: string;
  dueDay: string;
  dueTime: string;
  reason: string;
  status: DeadlineState;
  storedStatus: string;
  assigned: string;
  notes: string;
  phone: string;
  email: string;
  dest: string;
  leadInfo: LeadInfo | null;
  extra: Record<string, unknown>;
  created: string;
  createdAt: string;
  updatedAt: string;
};

function toLocalDue(record: RecordDto): string {
  const stored = extraString(record, "due", "");
  if (stored && /^\d{4}-\d{2}-\d{2}/.test(stored)) {
    const [date = "", time = "10:00"] = stored.replace(" ", "T").split("T");
    return `${date}T${time.slice(0, 5)}`;
  }
  if (record.date) {
    const date = new Date(record.date);
    if (!Number.isNaN(date.getTime())) return toLocalInput(date);
  }
  return "";
}

function computeDeadlineState(storedStatus: string, dueInput: string): DeadlineState {
  if (storedStatus === "Completed" || storedStatus === "Cancelled") return storedStatus;
  if (!dueInput) return "Pending";
  const due = parseDue(dueInput);
  if (Number.isNaN(due.getTime())) return "Pending";
  return due.getTime() < Date.now() ? "Overdue" : "Pending";
}

function recordToDeadline(record: RecordDto, index: LeadIndex): DeadlineRow {
  const extra = record.extra ?? {};
  const dueInput = toLocalDue(record);
  const dueDay = dueInput.slice(0, 10);
  const storedStatus = record.status || "Pending";
  const rawLeadId = typeof extra["leadRecordId"] === "string" ? extra["leadRecordId"] : null;
  const leadInfo = findLead(index, {
    recordId: rawLeadId,
    phone: record.phone,
    name: record.name,
  });
  return {
    id: record.id,
    recordId: record.id,
    leadRecordId: leadInfo?.recordId ?? rawLeadId,
    lead: record.name || "Unnamed client",
    title: record.detail || record.name || "Deadline",
    dueIso: dueInput,
    due: dueInput
      ? `${formatDate(dueDay)}${formatTime(dueInput) ? ` · ${formatTime(dueInput)}` : ""}`
      : "No due date",
    dueDay,
    dueTime: formatTime(dueInput),
    reason: record.source || extraString(record, "reason", "") || "No reason",
    status: computeDeadlineState(storedStatus, dueInput),
    storedStatus,
    assigned: record.owner || "Unassigned",
    notes: record.notes || "",
    phone: record.phone || leadInfo?.phone || "",
    email: leadInfo?.email ?? "",
    dest: leadInfo?.dest ?? "",
    leadInfo,
    extra,
    created: formatDate(record.createdAt),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

type DeadlineForm = {
  recordId: string | null;
  leadRecordId: string;
  leadName: string;
  title: string;
  due: string;
  reason: string;
  assigned: string;
  notes: string;
};

function emptyForm(owner: string, reason: string): DeadlineForm {
  return {
    recordId: null,
    leadRecordId: "",
    leadName: "",
    title: "",
    due: defaultDueInput(2, 10),
    reason,
    assigned: owner,
    notes: "",
  };
}

function formFromRow(row: DeadlineRow): DeadlineForm {
  return {
    recordId: row.recordId,
    leadRecordId: row.leadRecordId ?? "",
    leadName: row.lead,
    title: row.title,
    due: row.dueIso || defaultDueInput(1, 10),
    reason: row.reason === "No reason" ? (DEFAULT_REASONS[0] ?? "Client requested") : row.reason,
    assigned: row.assigned,
    notes: row.notes,
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function Deadlines() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions([me]);
  const deadlinesQuery = useAllModuleRecords("deadlines");
  const leadsQuery = useAllModuleRecords("leads");
  const createDeadline = useCreateRecord("deadlines");
  const updateDeadline = useUpdateRecord("deadlines");
  const deleteDeadline = useDeleteRecord("deadlines");
  const addTimelineEvent = useAddTimelineEvent();

  const leadRecords = useMemo(() => leadsQuery.data?.items ?? [], [leadsQuery.data]);
  const leads = useMemo<LeadInfo[]>(() => leadRecords.map(leadFromRecord), [leadRecords]);
  const leadChoices = useMemo(
    () => [...leads].sort((a, b) => a.name.localeCompare(b.name)),
    [leads],
  );
  const leadIndex = useMemo(() => buildLeadIndex(leads), [leads]);

  const rows = useMemo(
    () => (deadlinesQuery.data?.items ?? []).map((record) => recordToDeadline(record, leadIndex)),
    [deadlinesQuery.data, leadIndex],
  );

  /* Live status: a Pending row past its due time is shown as Overdue. */
  const liveRows = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        status: computeDeadlineState(row.storedStatus, row.dueIso),
      })),
    [rows],
  );

  useEffect(() => {
    if (!search.open || deadlinesQuery.isLoading || deadlinesQuery.isFetching) return;
    const target = liveRows.find((deadline) => deadline.recordId === search.open);
    if (target) {
      setOpenState({ id: target.recordId, tab: "Overview" });
      return;
    }
    if (deadlinesQuery.isSuccess) {
      toast.error("Deadline not found or was deleted");
      void navigate({ to: "/deadlines", search: {}, replace: true });
    }
  }, [search.open, liveRows, deadlinesQuery.isLoading, deadlinesQuery.isFetching, deadlinesQuery.isSuccess, navigate]);

  /* ---- reasons (defaults + existing records + custom on this device) ---- */
  const [customReasons, setCustomReasons] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(REASONS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((r): r is string => typeof r === "string") : [];
    } catch {
      return [];
    }
  });
  const reasonOptions = useMemo(() => {
    const found = new Set<string>([...DEFAULT_REASONS, ...customReasons]);
    for (const row of liveRows) {
      if (row.reason && row.reason !== "No reason") found.add(row.reason);
    }
    return Array.from(found);
  }, [customReasons, liveRows]);
  const persistCustomReasons = (next: string[]) => {
    setCustomReasons(next);
    try {
      localStorage.setItem(REASONS_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };
  const [reasonsOpen, setReasonsOpen] = useState(false);
  const [newReason, setNewReason] = useState("");

  /* ---- view / filter state ---- */
  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState<"All" | DeadlineState>("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [reasonFilter, setReasonFilter] = useState("All reasons");
  const [assignee, setAssignee] = useState("All assignees");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  /* ---- dialogs / drawers ---- */
  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DeadlineForm>(() =>
    emptyForm(me, DEFAULT_REASONS[0] ?? "Client requested"),
  );
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  /* Restore the last saved view on this device (same convention as Follow Ups). */
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:deadlines:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["tab"] === "string" && ["All", ...DEADLINE_STATES].includes(saved["tab"])) {
        setTab(saved["tab"] as "All" | DeadlineState);
      }
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["reasonFilter"] === "string") setReasonFilter(saved["reasonFilter"]);
      if (typeof saved["assignee"] === "string") setAssignee(saved["assignee"]);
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

  /* ---- tab counts ---- */
  const tabDefs = useMemo(() => {
    const counts: Record<DeadlineState, number> = {
      Pending: 0,
      Overdue: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const row of liveRows) counts[row.status] += 1;
    return [
      { key: "All" as const, label: `All (${liveRows.length})` },
      ...DEADLINE_STATES.map((state) => ({ key: state, label: `${state} (${counts[state]})` })),
    ];
  }, [liveRows]);

  /* ---- filter pipeline ---- */
  const filtered = useMemo(() => {
    const query = deferredQ.trim().toLowerCase();
    return liveRows
      .filter((d) => (tab === "All" ? true : d.status === tab))
      .filter((d) => reasonFilter === "All reasons" || d.reason === reasonFilter)
      .filter((d) => assignee === "All assignees" || d.assigned === assignee)
      .filter((d) => !from || d.dueDay >= from)
      .filter((d) => !to || d.dueDay <= to)
      .filter((d) => {
        if (quickFilter === "My deadlines") return d.assigned === me;
        if (quickFilter === "Due today") {
          return (
            d.status !== "Completed" &&
            d.status !== "Cancelled" &&
            daysFromToday(d.dueDay) === 0
          );
        }
        if (quickFilter === "Due this week") {
          const diff = daysFromToday(d.dueDay);
          return d.status !== "Completed" && d.status !== "Cancelled" && diff >= 0 && diff <= 7;
        }
        if (quickFilter === "Unassigned") return d.assigned === "Unassigned";
        return true;
      })
      .filter((d) => {
        if (!query) return true;
        return [
          d.title,
          d.lead,
          d.phone,
          d.email,
          d.reason,
          d.assigned,
          d.notes,
          d.leadInfo?.status ?? "",
          d.leadInfo?.reference ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => {
        const diff = STATE_ORDER[a.status] - STATE_ORDER[b.status];
        return diff !== 0 ? diff : a.dueDay.localeCompare(b.dueDay);
      });
  }, [liveRows, tab, reasonFilter, assignee, from, to, quickFilter, me, deferredQ]);

  /* ---- mutations (written to the records API, then re-read) ---- */
  const patchRecord = async (
    row: DeadlineRow,
    input: Parameters<typeof updateDeadline.mutateAsync>[0]["input"],
    message: string,
  ) => {
    try {
      await updateDeadline.mutateAsync({ id: row.recordId, input });
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const setState = async (row: DeadlineRow, status: DeadlineState) => {
    const message =
      status === "Completed"
        ? "Deadline marked complete"
        : status === "Cancelled"
          ? "Deadline cancelled"
          : status === "Pending"
            ? "Deadline reopened"
            : "Deadline updated";
    await patchRecord(row, { status }, message);
  };

  const complete = async (ids: string[]) => {
    const targets = liveRows.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) =>
          updateDeadline.mutateAsync({ id: row.recordId, input: { status: "Completed" } }),
        ),
      );
      toast.success(`${targets.length} deadline${targets.length > 1 ? "s" : ""} completed`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reopen = async (ids: string[]) => {
    const targets = liveRows.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) =>
          updateDeadline.mutateAsync({ id: row.recordId, input: { status: "Pending" } }),
        ),
      );
      toast.success(`${targets.length} deadline${targets.length > 1 ? "s" : ""} reopened`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reassign = async (ids: string[], staff: string) => {
    const targets = liveRows.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) =>
          updateDeadline.mutateAsync({ id: row.recordId, input: { owner: staff } }),
        ),
      );
      toast.success(
        staff === "Unassigned"
          ? `${targets.length} deadline${targets.length > 1 ? "s" : ""} unassigned`
          : `${targets.length} deadline${targets.length > 1 ? "s" : ""} reassigned to ${staff}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const dueInputForDays = (row: DeadlineRow, days: number): string => {
    const target = new Date();
    target.setDate(target.getDate() + days);
    const current = parseDue(row.dueIso);
    if (!Number.isNaN(current.getTime())) {
      target.setHours(current.getHours(), current.getMinutes(), 0, 0);
    } else {
      target.setHours(10, 0, 0, 0);
    }
    return toLocalInput(target);
  };

  const moveToDays = async (ids: string[], days: number) => {
    const targets = liveRows.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) => {
          const dueInput = dueInputForDays(row, days);
          return updateDeadline.mutateAsync({
            id: row.recordId,
            input: {
              status:
                row.storedStatus === "Completed" || row.storedStatus === "Cancelled"
                  ? "Pending"
                  : row.storedStatus,
              date: parseDue(dueInput).toISOString(),
              extra: { ...row.extra, due: dueInput, reason: row.reason },
            },
          });
        }),
      );
      const when = days === 1 ? "tomorrow" : days === 7 ? "next week" : `in ${days} days`;
      toast.success(`${targets.length} deadline${targets.length > 1 ? "s" : ""} moved to ${when}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteDeadline.mutateAsync(id)));
      toast.success(`${ids.length} deadline${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDelete = (ids: string[], label: string) => {
    if (!ids.length) return;
    setConfirmDelete({
      title: `Delete ${ids.length > 1 ? `${ids.length} deadlines` : "deadline"}?`,
      description: `"${label}" will be removed permanently. This cannot be undone.`,
      run: () => remove(ids),
    });
  };

  const exportRows = (list: DeadlineRow[]) => {
    if (!list.length) {
      toast.error("No deadlines to export");
      return;
    }
    downloadCsv(
      "deadlines.csv",
      [
        { key: "title", label: "Deadline" },
        { key: "lead", label: "Lead" },
        { key: "phone", label: "Phone" },
        { key: "due", label: "Due" },
        { key: "reason", label: "Reason" },
        { key: "status", label: "Status" },
        { key: "assigned", label: "Assigned To" },
        { key: "notes", label: "Notes" },
      ],
      list.map((d) => ({
        title: d.title,
        lead: d.lead,
        phone: d.phone,
        due: d.dueIso,
        reason: d.reason,
        status: d.status,
        assigned: d.assigned,
        notes: d.notes,
      })),
    );
    toast.success(`${list.length} deadline${list.length === 1 ? "" : "s"} exported`);
  };

  const updateKanban = async (id: string, target: string) => {
    const row = liveRows.find((item) => item.recordId === id);
    if (!row) return;
    try {
      if (target === "Completed" || target === "Cancelled") {
        await updateDeadline.mutateAsync({ id: row.recordId, input: { status: target } });
        toast.success(target === "Completed" ? "Deadline marked complete" : "Deadline cancelled");
        return;
      }
      const dueInput = target === "Overdue" ? dueInputForDays(row, -1) : dueInputForDays(row, 1);
      await updateDeadline.mutateAsync({
        id: row.recordId,
        input: {
          status: "Pending",
          date: parseDue(dueInput).toISOString(),
          extra: { ...row.extra, due: dueInput, reason: row.reason },
        },
      });
      toast.success(target === "Overdue" ? "Moved to Overdue" : "Moved to Pending");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- create / edit ---- */
  const openCreateForm = () => {
    const owner = staffOptions.includes(me) ? me : (staffOptions[0] ?? me);
    setForm(emptyForm(owner, reasonOptions[0] ?? "Client requested"));
    setFormOpen(true);
  };

  const openEditForm = (row: DeadlineRow) => {
    setForm(formFromRow(row));
    setFormOpen(true);
  };

  const saveForm = async () => {
    const linkedLead = leadChoices.find((lead) => lead.recordId === form.leadRecordId);
    const leadName = (linkedLead?.name ?? form.leadName).trim();
    const title = form.title.trim();
    if (!leadName || !title || !form.due) {
      toast.error("Lead, title and due date are required");
      return;
    }
    const dueDate = parseDue(form.due);
    if (Number.isNaN(dueDate.getTime())) {
      toast.error("Choose a valid due date and time");
      return;
    }
    const phone = linkedLead?.phone ?? "";
    const extra = {
      due: form.due,
      reason: form.reason,
      ...(linkedLead ? { leadRecordId: linkedLead.recordId } : {}),
    };
    try {
      if (form.recordId) {
        await updateDeadline.mutateAsync({
          id: form.recordId,
          input: {
            name: leadName,
            detail: title,
            source: form.reason,
            owner: form.assigned,
            date: dueDate.toISOString(),
            notes: form.notes.trim(),
            phone,
            extra,
          },
        });
        toast.success(`Deadline "${title}" updated`);
      } else {
        await createDeadline.mutateAsync({
          name: leadName,
          detail: title,
          source: form.reason,
          owner: form.assigned,
          date: dueDate.toISOString(),
          status: "Pending",
          notes: form.notes.trim(),
          phone,
          extra,
        });
        if (linkedLead) {
          try {
            await addTimelineEvent.mutateAsync({
              recordId: linkedLead.recordId,
              type: "deadline",
              body: `Deadline created: ${title} · ${formatDateTime(dueDate.toISOString())}`,
              meta: { reason: form.reason },
            });
          } catch {
            /* the deadline is saved; lead timeline is best effort */
          }
        }
        toast.success(`Deadline "${title}" created`);
      }
      setFormOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const linkLead = async (row: DeadlineRow, recordId: string) => {
    const lead = leadChoices.find((candidate) => candidate.recordId === recordId);
    if (!lead) return;
    try {
      await updateDeadline.mutateAsync({
        id: row.recordId,
        input: {
          name: lead.name,
          phone: lead.phone,
          extra: { ...row.extra, leadRecordId: lead.recordId, reason: row.reason },
        },
      });
      toast.success(`Linked to ${lead.name}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- columns ---- */
  const cols: ProCol<DeadlineRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "deadline",
      label: "Deadline",
      hideable: false,
      sortValue: (d) => d.title,
      render: (d) => (
        <div className="max-w-[260px]">
          <p className="truncate text-[13.5px] font-semibold text-foreground">{d.title}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">{d.notes || "No notes"}</p>
        </div>
      ),
    },
    {
      key: "lead",
      label: "Lead",
      sortValue: (d) => d.lead,
      render: (d) => (
        <div className="flex min-w-[180px] items-center gap-2.5">
          <Avatar name={d.lead} size={32} tone="violet" />
          <div className="min-w-0">
            {d.leadRecordId ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (d.leadRecordId) openLead(d.leadRecordId);
                }}
                className="block max-w-[190px] truncate text-left text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
              >
                {d.lead}
              </button>
            ) : (
              <p className="max-w-[190px] truncate text-[13px] font-semibold text-foreground">
                {d.lead}
              </p>
            )}
            <p className="max-w-[190px] truncate text-[11.5px] text-muted-foreground">
              {d.phone || d.email || "No contact number"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "due",
      label: "Due",
      sortValue: (d) => d.dueIso,
      render: (d) => (
        <div className="min-w-[140px]">
          <p
            className={
              d.status === "Overdue"
                ? "text-[13px] font-semibold text-destructive"
                : "text-[13px] text-foreground"
            }
          >
            {d.dueDay ? formatDate(d.dueDay) : "No due date"}
          </p>
          <p
            className={
              d.status === "Overdue"
                ? "text-[11.5px] font-medium text-destructive/85"
                : "text-[11.5px] text-muted-foreground"
            }
          >
            {d.status === "Cancelled"
              ? "Cancelled"
              : relativeDueLabel(
                  d.status === "Completed" ? "Completed" : "",
                  d.dueDay,
                  d.dueTime,
                )}
          </p>
        </div>
      ),
    },
    {
      key: "reason",
      label: "Reason",
      sortValue: (d) => d.reason,
      render: (d) => <Pill tone="blue">{d.reason}</Pill>,
    },
    {
      key: "status",
      label: "Status",
      sortValue: (d) => STATE_ORDER[d.status],
      render: (d) => (
        <EditableCell
          title="Change status"
          options={DEADLINE_STATES}
          onPick={(v) => void setState(d, v as DeadlineState)}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={d.status} />
        </EditableCell>
      ),
    },
    {
      key: "assigned",
      label: "Assigned To",
      sortValue: (d) => d.assigned,
      render: (d) => (
        <EditableCell
          title="Reassign deadline"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) =>
            void patchRecord(
              d,
              { owner: v },
              v === "Unassigned" ? "Deadline unassigned" : `Reassigned to ${v}`,
            )
          }
        >
          {d.assigned === "Unassigned" ? (
            <Pill tone="gray">Unassigned</Pill>
          ) : (
            <Pill tone="violet">{d.assigned}</Pill>
          )}
        </EditableCell>
      ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (d) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <WaCall phone={d.phone} name={d.lead} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label={`Actions for ${d.title}`}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Deadline</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: d.recordId, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openEditForm(d)}>Edit deadline</DropdownMenuItem>
              {d.status === "Completed" ? (
                <DropdownMenuItem onClick={() => void setState(d, "Pending")}>
                  Reopen
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => void setState(d, "Completed")}>
                  Mark complete
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => void moveToDays([d.recordId], 1)}>
                Move to tomorrow
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void moveToDays([d.recordId], 7)}>
                Move to next week
              </DropdownMenuItem>
              {d.status !== "Cancelled" && d.status !== "Completed" && (
                <DropdownMenuItem onClick={() => void setState(d, "Cancelled")}>
                  Cancel deadline
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => askDelete([d.recordId], d.title)}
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

  /* ---- bulk actions ---- */
  const bulkActions = (ids: (string | number)[], clear: () => void) => {
    const idList = ids.map(String);
    return (
      <>
        <Button
          size="sm"
          onClick={() => {
            void complete(idList);
            clear();
          }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Complete
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void reopen(idList);
            clear();
          }}
        >
          <Undo2 className="h-3.5 w-3.5" />
          Reopen
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <UserPlus className="h-3.5 w-3.5" />
              Reassign
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Reassign to</DropdownMenuLabel>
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
              <CalendarClock className="h-3.5 w-3.5" />
              Reschedule
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Move deadlines to</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {[
              { label: "Tomorrow", days: 1 },
              { label: "In 3 days", days: 3 },
              { label: "Next week", days: 7 },
            ].map((option) => (
              <DropdownMenuItem
                key={option.days}
                onClick={() => {
                  void moveToDays(idList, option.days);
                  clear();
                }}
              >
                {option.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            exportRows(liveRows.filter((row) => idList.includes(row.recordId)));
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
            askDelete(idList, `${idList.length} selected deadlines`);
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
    setReasonFilter("All reasons");
    setAssignee("All assignees");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:deadlines:saved-view",
      JSON.stringify({
        view,
        tab,
        q,
        quickFilter,
        reasonFilter,
        assignee,
        from,
        to,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("Deadline view saved on this device");
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const activeQuick = quickFilter !== QUICK_NONE ? quickFilter : tab !== "All" ? tab : "";

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search deadline, lead, phone, reason..."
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
            {tabDefs.map((t) => {
              const count = t.label.match(/\((\d+)\)$/)?.[1] ?? "";
              return (
                <DropdownMenuItem
                  key={t.key}
                  onClick={() => {
                    setTab(t.key);
                    if (quickFilter !== QUICK_NONE) setQuickFilter(QUICK_NONE);
                  }}
                >
                  {t.key === "All" ? "All states" : <StatusPill v={t.key} />}
                  <span className="ml-auto pl-2 text-[11px] text-muted-foreground">{count}</span>
                  {tab === t.key && quickFilter === QUICK_NONE && (
                    <Check className="ml-1 h-3.5 w-3.5 text-primary" />
                  )}
                </DropdownMenuItem>
              );
            })}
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
            const nextState = values["Status"] ?? "All";
            setTab(nextState === "All" ? "All" : (nextState as DeadlineState));
            const nextReason = values["Reason"] ?? "All";
            setReasonFilter(nextReason === "All" ? "All reasons" : nextReason);
            const nextAssignee = values["Assigned To"] ?? "All";
            setAssignee(nextAssignee === "All" ? "All assignees" : nextAssignee);
            setFrom(values["Due From"] ?? "");
            setTo(values["Due To"] ?? "");
          }}
          sections={[
            {
              title: "Deadline Filters",
              fields: [
                {
                  label: "Status",
                  type: "select",
                  options: ["All", ...DEADLINE_STATES],
                  value: tab,
                },
                {
                  label: "Reason",
                  type: "select",
                  options: ["All", ...reasonOptions],
                  value: reasonFilter === "All reasons" ? "All" : reasonFilter,
                },
                {
                  label: "Assigned To",
                  type: "select",
                  options: ["All", "Unassigned", ...staffOptions],
                  value: assignee === "All assignees" ? "All" : assignee,
                },
                { label: "Due From", type: "date", value: from },
                { label: "Due To", type: "date", value: to },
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

  const kanbanColumns: KanbanCol[] = [
    { key: "Overdue", title: "Overdue", tone: "red" },
    { key: "Pending", title: "Pending", tone: "orange" },
    { key: "Completed", title: "Completed", tone: "green" },
    { key: "Cancelled", title: "Cancelled", tone: "gray" },
  ];

  const selected = openState
    ? (liveRows.find((row) => row.recordId === openState.id) ?? null)
    : null;

  const reasonUsage = (reason: string) => liveRows.filter((d) => d.reason === reason).length;

  const addReason = () => {
    const trimmed = newReason.trim();
    if (!trimmed) {
      toast.error("Reason name is required");
      return;
    }
    if (reasonOptions.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("This reason already exists");
      return;
    }
    persistCustomReasons([...customReasons, trimmed]);
    toast.success("Reason added");
    setNewReason("");
  };

  const removeReason = (reason: string) => {
    if (reasonUsage(reason) > 0) {
      toast.error("This reason is used by deadlines. Move those deadlines first.");
      return;
    }
    if (DEFAULT_REASONS.includes(reason)) {
      toast.error("Default reasons cannot be removed.");
      return;
    }
    persistCustomReasons(customReasons.filter((r) => r !== reason));
    if (reasonFilter === reason) setReasonFilter("All reasons");
    toast.success("Reason removed");
  };

  return (
    <div>
      <PageHeader
        title="Deadlines"
        subtitle="Work every overdue and upcoming deadline with the linked lead's trip context."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void deadlinesQuery.refetch();
                void leadsQuery.refetch();
              }}
              title="Refresh deadlines"
              aria-label="Refresh deadlines"
            >
              <RefreshCw
                className={
                  deadlinesQuery.isFetching || leadsQuery.isFetching
                    ? "h-4 w-4 animate-spin"
                    : "h-4 w-4"
                }
              />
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
              onClick={() => setReasonsOpen(true)}
              title="Manage deadline reasons"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Reasons</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportRows(filtered)}
              title="Export current list"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button size="sm" onClick={openCreateForm}>
              <Plus className="h-4 w-4" />
              Add Deadline
            </Button>
          </>
        }
      />

      {deadlinesQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading deadlines…</p>
      )}
      {deadlinesQuery.isError && (
        <p
          role="alert"
          className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Could not load deadlines from the workspace API.
        </p>
      )}

      <TabBar
        tabs={tabDefs.map((t) => t.label)}
        value={tabDefs.find((t) => t.key === tab)?.label ?? ""}
        onChange={(value) => {
          const picked = tabDefs.find((t) => t.label === value);
          if (picked) setTab(picked.key);
        }}
        className="mb-4"
      />

      {view === "table" ? (
        <DataTablePro<DeadlineRow>
          cols={visibleCols}
          rows={filtered}
          getRowId={(d) => d.recordId}
          bulkActions={bulkActions}
          onRowClick={(d) => setOpenState({ id: d.recordId, tab: "Overview" })}
          label="deadlines"
          empty="No deadlines match your filters."
          toolbar={toolbar}
        />
      ) : (
        <div>
          <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {toolbar}
          </div>
          <div className="mb-3 text-xs text-muted-foreground">
            Drag a card to reschedule it, complete it or cancel it. Showing {filtered.length}{" "}
            deadline{filtered.length === 1 ? "" : "s"}.
          </div>
          <KanbanBoard<DeadlineRow>
            columns={kanbanColumns}
            items={filtered}
            getColumn={(d) => d.status}
            getKey={(d) => d.recordId}
            onMove={(key, to) => void updateKanban(String(key), to)}
            onCardClick={(d) => setOpenState({ id: d.recordId, tab: "Overview" })}
            renderCard={(d) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-foreground">{d.title}</p>
                  <Pill tone="blue">{d.reason}</Pill>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Avatar name={d.lead} size={20} tone="violet" />
                  <span className="truncate text-[11.5px] text-muted-foreground">{d.lead}</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {d.dueDay ? formatDate(d.dueDay) : "No due date"}
                  {d.dueTime ? ` · ${d.dueTime}` : ""}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <StatusPill v={d.status} />
                  <span className="truncate text-[11px] text-muted-foreground">{d.assigned}</span>
                </div>
              </div>
            )}
          />
        </div>
      )}

      {selected && openState && (
        <DeadlineDrawer
          key={`${selected.recordId}:${openState.tab}`}
          row={selected}
          initialTab={openState.tab}
          leads={leadChoices}
          onClose={() => setOpenState(null)}
          onOpenLead={(recordId) => openLead(recordId)}
          onEdit={() => {
            setOpenState(null);
            openEditForm(selected);
          }}
          onDelete={() => {
            setOpenState(null);
            askDelete([selected.recordId], selected.title);
          }}
          onLinkLead={(recordId) => void linkLead(selected, recordId)}
          onReschedule={(days) => void moveToDays([selected.recordId], days)}
          onComplete={() => void setState(selected, "Completed")}
          onReopen={() => void setState(selected, "Pending")}
          onCancelDeadline={() => void setState(selected, "Cancelled")}
        />
      )}

      {/* Create / edit dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{form.recordId ? "Edit Deadline" : "Add Deadline"}</DialogTitle>
            <DialogDescription>
              Link the deadline to a saved lead so calls, WhatsApp and the lead timeline stay
              connected.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Linked lead
              <select
                className={SELECT_CLS}
                value={form.leadRecordId}
                onChange={(e) => {
                  const value = e.target.value;
                  const picked = leadChoices.find((lead) => lead.recordId === value);
                  setForm({
                    ...form,
                    leadRecordId: value,
                    ...(picked ? { leadName: picked.name } : {}),
                  });
                }}
              >
                <option value="">Not linked — type the client name below</option>
                {leadChoices.map((lead) => (
                  <option key={lead.recordId} value={lead.recordId}>
                    {leadOptionLabel(lead)}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              Lead / Client *
              <Input
                value={form.leadName}
                onChange={(e) => setForm({ ...form, leadName: e.target.value })}
                placeholder="Client name"
                disabled={!!form.leadRecordId}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Title *
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Share Manali itinerary"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Due date &amp; time *
              <Input
                type="datetime-local"
                value={form.due}
                onChange={(e) => setForm({ ...form, due: e.target.value })}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Reason
              <NativeSelect
                value={form.reason}
                onChange={(value) => setForm({ ...form, reason: value })}
                options={reasonOptions}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Assigned to
              <NativeSelect
                value={form.assigned}
                onChange={(value) => setForm({ ...form, assigned: value })}
                options={staffOptions.length > 0 ? staffOptions : ["Unassigned"]}
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Notes
              <textarea
                rows={3}
                className={TEXTAREA_CLS}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="What is pending, who needs to act…"
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={createDeadline.isPending || updateDeadline.isPending}
              onClick={() => void saveForm()}
            >
              {createDeadline.isPending || updateDeadline.isPending
                ? "Saving…"
                : form.recordId
                  ? "Save Changes"
                  : "Create Deadline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reasons sheet */}
      <Sheet open={reasonsOpen} onOpenChange={setReasonsOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[480px]">
          <SheetHeader>
            <SheetTitle>Deadline Reasons</SheetTitle>
          </SheetHeader>
          <p className="mt-1 text-xs text-muted-foreground">
            Reasons help the team see why a deadline exists. Default reasons cannot be removed;
            custom reasons are saved on this device.
          </p>
          <div className="mt-4 flex gap-2">
            <Input
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              placeholder="e.g. Passport copy pending"
              onKeyDown={(e) => {
                if (e.key === "Enter") addReason();
              }}
            />
            <Button size="sm" onClick={addReason}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="mt-4 space-y-2">
            {reasonOptions.map((reason) => {
              const used = reasonUsage(reason);
              const isDefault = DEFAULT_REASONS.includes(reason);
              return (
                <div
                  key={reason}
                  className="flex items-center gap-2 rounded-[12px] border border-border/80 bg-muted/20 p-2.5"
                >
                  <span className="flex-1 text-sm font-medium">{reason}</span>
                  {isDefault && <Pill tone="gray">Default</Pill>}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {used} in use
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isDefault || used > 0}
                    title={
                      isDefault
                        ? "Default reason"
                        : used > 0
                          ? "In use by deadlines"
                          : "Remove reason"
                    }
                    onClick={() => removeReason(reason)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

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
}

/* ------------------------------------------------------------------ */
/* Deadline drawer                                                     */
/* ------------------------------------------------------------------ */

type DrawerTab = "Overview" | "Notes" | "Activity" | "Lead";

function DeadlineDrawer({
  row,
  initialTab,
  leads,
  onClose,
  onOpenLead,
  onEdit,
  onDelete,
  onLinkLead,
  onReschedule,
  onComplete,
  onReopen,
  onCancelDeadline,
}: {
  row: DeadlineRow;
  initialTab: DrawerTab;
  leads: LeadInfo[];
  onClose: () => void;
  onOpenLead: (recordId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onLinkLead: (recordId: string) => void;
  onReschedule: (days: number) => void;
  onComplete: () => void;
  onReopen: () => void;
  onCancelDeadline: () => void;
}) {
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const timelineQuery = useTimeline(row.leadRecordId ?? undefined);

  const activityItems: TimelineItem[] = useMemo(() => {
    const list: TimelineItem[] = [
      {
        title: `Deadline created — ${row.title}`,
        time: formatDateTime(row.createdAt),
        tone: "blue",
      },
    ];
    if (row.status === "Completed") {
      list.push({
        title: "Marked complete",
        time: formatDateTime(row.updatedAt),
        tone: "green",
      });
    } else if (row.status === "Cancelled") {
      list.push({
        title: "Deadline cancelled",
        time: formatDateTime(row.updatedAt),
        tone: "orange",
      });
    } else if (row.status === "Overdue") {
      list.push({
        title: "Due date passed",
        time: row.due,
        tone: "red",
        description: "Still open — reschedule or complete it.",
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
  }, [row, timelineQuery.data]);

  const overviewItems = [
    { label: "Deadline", value: row.title },
    { label: "Status", value: <StatusPill v={row.status} /> },
    { label: "Due", value: row.due },
    { label: "Reason", value: <Pill tone="blue">{row.reason}</Pill> },
    { label: "Lead", value: row.lead },
    { label: "Phone", value: row.phone || "—" },
    { label: "Assigned To", value: row.assigned },
    { label: "Created", value: `${row.created} (${timeAgo(row.createdAt)})` },
  ];

  const leadItems = row.leadInfo
    ? [
        { label: "Name", value: row.leadInfo.name },
        { label: "Reference", value: row.leadInfo.reference || "—" },
        { label: "Phone", value: row.leadInfo.phone || "—" },
        { label: "Email", value: row.leadInfo.email || "—" },
        { label: "Lead Status", value: <StatusPill v={row.leadInfo.status} /> },
        {
          label: "Stage",
          value: <Pill tone={toneFor(row.leadInfo.stage)}>{row.leadInfo.stage}</Pill>,
        },
        { label: "Source", value: row.leadInfo.source },
        { label: "Destination", value: row.leadInfo.dest || "—" },
        { label: "Owner", value: row.leadInfo.owner },
      ]
    : [];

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
            <Avatar name={row.lead} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{row.title}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {row.lead}
                {row.phone ? ` · ${row.phone}` : ""}
                {row.reason ? ` · ${row.reason}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <StatusPill v={row.status} />
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WaCall phone={row.phone} name={row.lead} />
          <Button
            size="sm"
            variant="outline"
            disabled={!row.phone.replace(/[^\d+]/g, "")}
            onClick={() => {
              const phone = row.phone.replace(/[^\d+]/g, "");
              if (phone) window.location.assign(`tel:${phone}`);
            }}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </Button>
          {row.status === "Completed" ? (
            <Button size="sm" variant="outline" onClick={onReopen}>
              <Undo2 className="h-3.5 w-3.5" />
              Reopen
            </Button>
          ) : (
            <Button size="sm" onClick={onComplete}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Complete
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <CalendarClock className="h-3.5 w-3.5" />
                Reschedule
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Move deadline to</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onReschedule(1)}>Tomorrow</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onReschedule(3)}>In 3 days</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onReschedule(7)}>Next week</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" variant="outline" onClick={onEdit}>
            Edit
          </Button>
          {row.leadRecordId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (row.leadRecordId) onOpenLead(row.leadRecordId);
              }}
            >
              <Users className="h-3.5 w-3.5" />
              Lead details
            </Button>
          )}
          {row.status !== "Cancelled" && row.status !== "Completed" && (
            <Button size="sm" variant="outline" onClick={onCancelDeadline}>
              <XCircle className="h-3.5 w-3.5" />
              Cancel
            </Button>
          )}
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
          Due {row.due} · Assigned to {row.assigned}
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
            {!row.leadRecordId && (
              <div className="rounded-[14px] border border-dashed border-border p-3">
                <p className="text-xs font-medium text-foreground">Link this deadline to a lead</p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Linking pulls in the traveller&apos;s phone, trip and activity timeline.
                </p>
                <select
                  className={`${SELECT_CLS} mt-2`}
                  value=""
                  onChange={(e) => {
                    if (e.target.value) onLinkLead(e.target.value);
                  }}
                >
                  <option value="">Link a lead…</option>
                  {leads.map((lead) => (
                    <option key={lead.recordId} value={lead.recordId}>
                      {leadOptionLabel(lead)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {tab === "Notes" && (
          <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Notes
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
              {row.notes || "No notes added for this deadline."}
            </p>
          </div>
        )}

        {tab === "Activity" && (
          <div className="space-y-3">
            {timelineQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Loading lead activity…</p>
            )}
            <Timeline items={activityItems} />
          </div>
        )}

        {tab === "Lead" && (
          <div className="space-y-4">
            {row.leadInfo ? (
              <>
                <DescriptionList items={leadItems} />
                <div className="flex flex-wrap items-center gap-2">
                  {row.leadRecordId && (
                    <Button
                      size="sm"
                      onClick={() => {
                        if (row.leadRecordId) onOpenLead(row.leadRecordId);
                      }}
                    >
                      Open lead details
                    </Button>
                  )}
                  <div className="min-w-[220px] flex-1">
                    <select
                      className={SELECT_CLS}
                      value={row.leadRecordId ?? ""}
                      onChange={(e) => {
                        if (e.target.value) onLinkLead(e.target.value);
                      }}
                    >
                      <option value="">Change linked lead…</option>
                      {leads.map((lead) => (
                        <option key={lead.recordId} value={lead.recordId}>
                          {leadOptionLabel(lead)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  This deadline is not linked to a saved lead. Link one to pull in the
                  traveller&apos;s phone, trip details and activity.
                </p>
                <div className="max-w-sm">
                  <select
                    className={SELECT_CLS}
                    value=""
                    onChange={(e) => {
                      if (e.target.value) onLinkLead(e.target.value);
                    }}
                  >
                    <option value="">Link a lead…</option>
                    {leads.map((lead) => (
                      <option key={lead.recordId} value={lead.recordId}>
                        {leadOptionLabel(lead)}
                      </option>
                    ))}
                  </select>
                </div>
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
