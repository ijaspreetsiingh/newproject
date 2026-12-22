import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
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
  Pencil,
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
  ModuleStatusSettings,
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
  type Tone,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { WaCall } from "@/components/crm/wa-call";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useAddTimelineEvent,
  useAllModuleRecords,
  useAllTasks,
  useCreateTask,
  useDeleteTask,
  useLogTaskCall,
  useTimeline,
  useUpdateTask,
} from "@/lib/api/hooks";
import { formatDate, formatDateTime, leadStage, timeAgo } from "@/lib/api/adapters";
import type { RecordDto, TaskDto, TaskInput } from "@/lib/api/types";
import { downloadCsv } from "@/lib/api/export";
import { inr } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";

export const Route = createFileRoute("/follow-ups")({
  head: () =>
    meta(
      "Follow Ups",
      "Work overdue, due-today and upcoming follow-ups with the linked lead context.",
    ),
  component: FollowUps,
});

/* ------------------------------------------------------------------ */
/* Types & constants                                                    */
/* ------------------------------------------------------------------ */

type FuType = "Call" | "WhatsApp" | "Meeting" | "Email" | "FollowUp";
const FU_TYPES: readonly FuType[] = ["Call", "WhatsApp", "Meeting", "Email", "FollowUp"];
const FOLLOWUP_SOURCE_TYPES = new Set([
  "call",
  "phone call",
  "whatsapp",
  "email",
  "meeting",
  "followup",
  "follow-up",
  "follow up",
  "follow_up",
]);
function isFollowUpTaskType(raw: string): boolean {
  const normalized = (raw || "Call").trim().toLowerCase();
  return FOLLOWUP_SOURCE_TYPES.has(normalized) || normalized.startsWith("follow");
}

type FuPriority = TaskDto["priority"];
const PRIORITIES: readonly FuPriority[] = ["Urgent", "High", "Normal", "Low"];
const PRIORITY_ORDER: Record<FuPriority, number> = { Urgent: 0, High: 1, Normal: 2, Low: 3 };

type FuState = TaskDto["state"];
const STATES: readonly FuState[] = ["Overdue", "Due Today", "Upcoming", "Completed"];
const STATE_ORDER: Record<FuState, number> = {
  Overdue: 0,
  "Due Today": 1,
  Upcoming: 2,
  Completed: 3,
};

const TYPE_TONE: Record<FuType, Tone> = {
  Call: "blue",
  WhatsApp: "green",
  Meeting: "violet",
  Email: "orange",
  FollowUp: "blue",
};
const PRIORITY_TONE: Record<FuPriority, Tone> = {
  Urgent: "red",
  High: "orange",
  Normal: "blue",
  Low: "gray",
};

const SOURCE_TYPE: Record<string, FuType> = {
  call: "Call",
  "phone call": "Call",
  whatsapp: "WhatsApp",
  meeting: "Meeting",
  email: "Email",
  followup: "FollowUp",
  "follow-up": "FollowUp",
  "follow up": "FollowUp",
  follow_up: "FollowUp",
};

const CALL_OUTCOMES = ["Connected", "No answer", "Busy", "Switch Off", "Wrong Number"] as const;
const OUTCOMES: Record<FuType, readonly string[]> = {
  Call: CALL_OUTCOMES,
  WhatsApp: ["Replied", "Message sent", "No reply", "Wrong number"],
  Meeting: ["Held", "No show", "Rescheduled", "Cancelled"],
  Email: ["Replied", "Sent", "No reply", "Bounced"],
  FollowUp: ["Completed", "Pending", "Rescheduled", "Cancelled"],
};

const QUICK_VIEWS = ["My follow-ups", "High priority", "No outcome yet", "Unlinked", "Unassigned"];
const QUICK_NONE = "None";

type DrawerTab = "Overview" | "Outcome" | "Activity" | "Lead";

/* ------------------------------------------------------------------ */
/* Row model — task + the real linked lead                              */
/* ------------------------------------------------------------------ */

type LeadInfo = {
  recordId: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  dest: string;
  pax: number;
  budget: number;
  status: string;
  stage: string;
  source: string;
  owner: string;
};

type LeadIndex = {
  byId: Map<string, LeadInfo>;
  byPhone: Map<string, LeadInfo>;
  byName: Map<string, LeadInfo>;
};

type FollowUp = {
  id: string;
  title: string;
  rawType: string;
  type: FuType;
  priority: FuPriority;
  state: FuState;
  done: boolean;
  dueIso: string;
  dueDate: string;
  dueTime: string;
  dueDay: string;
  createdAt: string;
  assigned: string;
  notes: string;
  outcome: string;
  contactPhone: string;
  lead: LeadInfo | null;
  leadRecordId: string | null;
  leadName: string;
  phone: string;
  email: string;
  dest: string;
  pax: number;
  budget: number;
};

function normalizeType(raw: string): FuType {
  return SOURCE_TYPE[raw.trim().toLowerCase()] ?? "Call";
}

function phoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function leadFromRecord(record: RecordDto): LeadInfo {
  return {
    recordId: record.id,
    reference: record.reference || "",
    name: record.name || "Unnamed lead",
    phone: record.phone || "",
    email: record.email || "",
    dest: record.destination || "",
    pax: record.pax && record.pax > 0 ? record.pax : 0,
    budget: record.amount > 0 ? record.amount : 0,
    status: record.status || "New",
    stage: leadStage(record),
    source: record.source || "Manual",
    owner: record.owner || "Unassigned",
  };
}

function leadOptionLabel(lead: LeadInfo): string {
  return `${lead.name}${lead.reference ? ` · ${lead.reference}` : ""}${lead.phone ? ` · ${lead.phone}` : ""}`;
}

function leadCandidate(task: TaskDto): string {
  const patterns = [
    /follow[- ]?up\s+(?:with|for)\s+([^\n,;|]+)/i,
    /\bclient\s*:\s*([^\n,;|]+)/i,
    /follow[- ]?up\s*[:\-–—]\s*([^\n,;|]+)/i,
  ];
  for (const source of [task.notes, task.title]) {
    if (!source) continue;
    for (const pattern of patterns) {
      const match = pattern.exec(source);
      const raw = match?.[1];
      if (!raw) continue;
      const cleaned = raw
        .replace(/\s*[-–—].*$/, "")
        .replace(/\s+(?:about|regarding|for|on)\b.*$/i, "")
        .trim();
      if (cleaned.length >= 2 && cleaned.length <= 60) return cleaned;
    }
  }
  return "";
}

function buildFollowUp(task: TaskDto, index: LeadIndex): FollowUp {
  let lead: LeadInfo | null =
    task.relatedModule === "leads" && task.relatedRecordId
      ? (index.byId.get(task.relatedRecordId) ?? null)
      : null;
  if (!lead) {
    const key = phoneKey(task.contactPhone);
    if (key.length >= 10) lead = index.byPhone.get(key) ?? null;
  }
  const candidate = leadCandidate(task);
  if (!lead && candidate) lead = index.byName.get(candidate.toLowerCase()) ?? null;

  const leadRecordId =
    lead?.recordId ??
    (task.relatedModule === "leads" && task.relatedRecordId ? task.relatedRecordId : null);
  const rawType = task.type || "Call";

  return {
    id: task.id,
    title: task.title,
    rawType,
    type: normalizeType(rawType),
    priority: task.priority,
    state: task.state,
    done: task.done,
    dueIso: task.date,
    dueDate: formatDate(task.date),
    dueTime: formatTime(task.date),
    dueDay: task.date.slice(0, 10),
    createdAt: task.createdAt,
    assigned: task.owner || "Unassigned",
    notes: task.notes || "",
    outcome: task.outcome || "",
    contactPhone: task.contactPhone || "",
    lead,
    leadRecordId,
    leadName: lead?.name ?? candidate,
    phone: task.contactPhone || lead?.phone || "",
    email: lead?.email || "",
    dest: lead?.dest || "",
    pax: lead?.pax ?? 0,
    budget: lead?.budget ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/* Date & time helpers                                                  */
/* ------------------------------------------------------------------ */

function formatTime(iso: string): string {
  if (!iso.includes("T")) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${String(hours % 12 || 12).padStart(2, "0")}:${minutes} ${suffix}`;
}

function parseTaskDate(iso: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 9, 0);
  }
  return new Date(iso);
}

function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultNewDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return toLocalInput(date);
}

/** Sets a follow-up to `daysFromToday`, preserving the time of day it already had. */
function rescheduleIso(currentIso: string, daysFromToday: number): string {
  const target = new Date();
  target.setDate(target.getDate() + daysFromToday);
  const current = parseTaskDate(currentIso);
  if (currentIso.includes("T") && !Number.isNaN(current.getTime())) {
    target.setHours(current.getHours(), current.getMinutes(), 0, 0);
  } else {
    target.setHours(9, 0, 0, 0);
  }
  return target.toISOString();
}

function dueMeta(item: FollowUp): string {
  if (item.state === "Overdue") {
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const days = Math.max(
      1,
      Math.round((Date.parse(todayKey) - Date.parse(item.dueDay)) / 86_400_000),
    );
    return `${days === 1 ? "1 day" : `${days} days`} overdue${item.dueTime ? ` · ${item.dueTime}` : ""}`;
  }
  if (item.state === "Due Today") return item.dueTime ? `Today · ${item.dueTime}` : "Today";
  if (item.state === "Completed") return item.dueTime ? `Completed · ${item.dueTime}` : "Completed";
  return item.dueTime ? `Upcoming · ${item.dueTime}` : "Upcoming";
}

function activityLabel(type: string): string {
  const clean = type.replaceAll("_", " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Activity";
}

function activityTone(type: string): Tone {
  const t = type.toLowerCase();
  if (t.includes("whatsapp")) return "green";
  if (t.includes("email")) return "violet";
  if (t.includes("status")) return "orange";
  if (t.includes("call") || t.includes("phone")) return "blue";
  if (t.includes("note")) return "gray";
  return "blue";
}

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
        <DropdownMenuContent align="start" className="max-h-72 w-48 overflow-y-auto">
          <DropdownMenuLabel>{title}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {options.map((option) => (
            <DropdownMenuItem key={option} onClick={() => onPick(option)}>
              {renderOption ? renderOption(option) : option}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function FollowUps() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions();
  const tasksQuery = useAllTasks();
  const leadsQuery = useAllModuleRecords("leads");
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const addTimelineEvent = useAddTimelineEvent();

  const leadRecords = useMemo(() => leadsQuery.data?.items ?? [], [leadsQuery.data]);
  const leads = useMemo<LeadInfo[]>(() => leadRecords.map(leadFromRecord), [leadRecords]);
  const leadChoices = useMemo(
    () => [...leads].sort((a, b) => a.name.localeCompare(b.name)),
    [leads],
  );
  const leadIndex = useMemo<LeadIndex>(() => {
    const byId = new Map<string, LeadInfo>();
    const byPhone = new Map<string, LeadInfo>();
    const byName = new Map<string, LeadInfo>();
    for (const lead of leads) {
      byId.set(lead.recordId, lead);
      const phone = phoneKey(lead.phone);
      if (phone.length >= 10 && !byPhone.has(phone)) byPhone.set(phone, lead);
      const name = lead.name.trim().toLowerCase();
      if (name && !byName.has(name)) byName.set(name, lead);
    }
    return { byId, byPhone, byName };
  }, [leads]);

  const items = useMemo(
    () =>
      (tasksQuery.data?.items ?? [])
        .filter((task) => isFollowUpTaskType(task.type))
        .map((task) => buildFollowUp(task, leadIndex)),
    [tasksQuery.data, leadIndex],
  );

  /* ---- view / filter state ---- */
  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [assignee, setAssignee] = useState("All assignees");
  const [priority, setPriority] = useState("All priorities");
  const [type, setType] = useState("All types");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  /* ---- dialogs / drawer ---- */
  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  /* ---- new follow-up form ---- */
  const [newTitle, setNewTitle] = useState("");
  const [newLeadLabel, setNewLeadLabel] = useState("");
  const [newDate, setNewDate] = useState(defaultNewDate);
  const [newType, setNewType] = useState<FuType>("Call");
  const [newPriority, setNewPriority] = useState<FuPriority>("Normal");
  const [newOwner, setNewOwner] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const ownerValue = newOwner || (user?.name ?? "") || staffOptions[0] || "";

  /* Restore the last saved view on this device (same convention as Leads). */
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:follow-ups:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["tab"] === "string" && ["All", ...STATES].includes(saved["tab"])) {
        setTab(saved["tab"]);
      }
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["assignee"] === "string") setAssignee(saved["assignee"]);
      if (typeof saved["priority"] === "string") setPriority(saved["priority"]);
      if (typeof saved["type"] === "string") setType(saved["type"]);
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

  /* ---- state counts / tabs ---- */
  const tabDefs = useMemo(() => {
    const counts: Record<FuState, number> = {
      Overdue: 0,
      "Due Today": 0,
      Upcoming: 0,
      Completed: 0,
    };
    for (const item of items) counts[item.state] += 1;
    return [
      { key: "All", label: `All (${items.length})` },
      ...STATES.map((state) => ({ key: state, label: `${state} (${counts[state]})` })),
    ];
  }, [items]);

  /* ---- filter pipeline ---- */
  const rows = useMemo(() => {
    const query = deferredQ.trim().toLowerCase();
    return items
      .filter((item) => (tab === "All" ? true : item.state === tab))
      .filter((item) => assignee === "All assignees" || item.assigned === assignee)
      .filter((item) => priority === "All priorities" || item.priority === priority)
      .filter((item) => type === "All types" || item.type === type)
      .filter((item) => !from || item.dueDay >= from)
      .filter((item) => !to || item.dueDay <= to)
      .filter((item) => {
        if (quickFilter === "My follow-ups") return item.assigned === me;
        if (quickFilter === "High priority") {
          return item.priority === "High" || item.priority === "Urgent";
        }
        if (quickFilter === "No outcome yet") return !item.outcome;
        if (quickFilter === "Unlinked") return !item.leadRecordId;
        if (quickFilter === "Unassigned") return item.assigned === "Unassigned";
        return true;
      })
      .filter((item) => {
        if (!query) return true;
        return [
          item.title,
          item.leadName,
          item.phone,
          item.email,
          item.dest,
          item.assigned,
          item.notes,
          item.outcome,
          item.lead?.status ?? "",
          item.lead?.reference ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => {
        const diff = STATE_ORDER[a.state] - STATE_ORDER[b.state];
        return diff !== 0 ? diff : a.dueIso.localeCompare(b.dueIso);
      });
  }, [items, tab, assignee, priority, type, from, to, quickFilter, me, deferredQ]);

  /* ---- mutations (written to the tasks API, then re-read) ---- */
  const updateField = async (
    item: FollowUp,
    patch: { priority?: FuPriority; owner?: string },
  ) => {
    const input: Partial<TaskInput> = {};
    if (patch.priority !== undefined) input.priority = patch.priority;
    if (patch.owner !== undefined) input.owner = patch.owner;
    try {
      await updateTask.mutateAsync({ id: item.id, input });
      toast.success(
        patch.priority !== undefined
          ? `Priority set to ${patch.priority}`
          : patch.owner === "Unassigned"
            ? "Follow-up unassigned"
            : `Reassigned to ${patch.owner}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const complete = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => updateTask.mutateAsync({ id, input: { done: true } })));
      toast.success(`${ids.length} follow-up${ids.length > 1 ? "s" : ""} marked complete`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reopen = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => updateTask.mutateAsync({ id, input: { done: false } })));
      toast.success(`${ids.length} follow-up${ids.length > 1 ? "s" : ""} reopened`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reassign = async (ids: string[], staff: string) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => updateTask.mutateAsync({ id, input: { owner: staff } })));
      toast.success(
        staff === "Unassigned"
          ? `${ids.length} follow-up${ids.length > 1 ? "s" : ""} unassigned`
          : `${ids.length} follow-up${ids.length > 1 ? "s" : ""} reassigned to ${staff}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const moveToDays = async (ids: string[], days: number) => {
    const targets = items.filter((item) => ids.includes(item.id));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((item) =>
          updateTask.mutateAsync({
            id: item.id,
            input: { date: rescheduleIso(item.dueIso, days), done: false },
          }),
        ),
      );
      const when = days === 1 ? "tomorrow" : days === 7 ? "next week" : `in ${days} days`;
      toast.success(
        `${targets.length} follow-up${targets.length > 1 ? "s" : ""} moved to ${when}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteTask.mutateAsync(id)));
      toast.success(`${ids.length} follow-up${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const exportRows = (list: FollowUp[]) => {
    if (!list.length) {
      toast.error("No follow-ups to export");
      return;
    }
    downloadCsv(
      "follow-ups.csv",
      [
        { key: "title", label: "Follow-up" },
        { key: "type", label: "Type" },
        { key: "priority", label: "Priority" },
        { key: "state", label: "State" },
        { key: "due", label: "Due at" },
        { key: "lead", label: "Lead" },
        { key: "phone", label: "Phone" },
        { key: "destination", label: "Destination" },
        { key: "pax", label: "Travellers" },
        { key: "budget", label: "Budget" },
        { key: "assigned", label: "Assigned to" },
        { key: "outcome", label: "Outcome" },
        { key: "notes", label: "Notes" },
      ],
      list.map((item) => ({
        title: item.title,
        type: item.type,
        priority: item.priority,
        state: item.state,
        due: item.dueIso,
        lead: item.leadName || "Unlinked",
        phone: item.phone,
        destination: item.dest,
        pax: item.pax > 0 ? item.pax : "",
        budget: item.budget > 0 ? item.budget : "",
        assigned: item.assigned,
        outcome: item.outcome,
        notes: item.notes,
      })),
    );
    toast.success(`${list.length} follow-up${list.length === 1 ? "" : "s"} exported`);
  };

  const updateKanban = async (id: string, target: string) => {
    const item = items.find((row) => row.id === id);
    if (!item) return;
    try {
      if (target === "Completed") {
        await updateTask.mutateAsync({ id, input: { done: true } });
        toast.success("Follow-up marked complete");
        return;
      }
      const next = new Date();
      const existing = parseTaskDate(item.dueIso);
      const keepTime = item.dueIso.includes("T") && !Number.isNaN(existing.getTime());
      if (target === "Upcoming") {
        next.setDate(next.getDate() + 1);
        if (keepTime) next.setHours(existing.getHours(), existing.getMinutes(), 0, 0);
        else next.setHours(9, 0, 0, 0);
      } else if (target === "Overdue") {
        next.setDate(next.getDate() - 1);
        if (keepTime) next.setHours(existing.getHours(), existing.getMinutes(), 0, 0);
        else next.setHours(9, 0, 0, 0);
      }
      await updateTask.mutateAsync({
        id,
        input: { done: false, date: next.toISOString() },
      });
      toast.success(`Moved to ${target}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const saveNewFollowUp = async () => {
    const title = newTitle.trim();
    if (!title || !newDate) return;
    const due = new Date(newDate);
    if (Number.isNaN(due.getTime())) {
      toast.error("Choose a valid due date and time");
      return;
    }
    const linkedLead = leadChoices.find((lead) => leadOptionLabel(lead) === newLeadLabel);
    const phone = newPhone.trim() || linkedLead?.phone || "";
    const payload: TaskInput = {
      title,
      date: due.toISOString(),
      type: newType,
      priority: newPriority,
      ...(ownerValue && ownerValue !== "Unassigned" ? { owner: ownerValue } : {}),
      ...(phone ? { contactPhone: phone } : {}),
      ...(newNotes.trim() ? { notes: newNotes.trim() } : {}),
      ...(linkedLead
        ? { relatedModule: "leads", relatedRecordId: linkedLead.recordId }
        : {}),
    };
    try {
      await createTask.mutateAsync(payload);
      if (linkedLead) {
        try {
          await addTimelineEvent.mutateAsync({
            recordId: linkedLead.recordId,
            type: "followup",
            body: `Follow-up scheduled: ${title} · ${formatDateTime(due.toISOString())}`,
            meta: { type: newType, priority: newPriority },
          });
        } catch {
          /* the follow-up is saved; lead timeline is best effort */
        }
      }
      toast.success(`Follow-up scheduled for ${formatDateTime(due.toISOString())}`);
      setCreateOpen(false);
      setNewTitle("");
      setNewNotes("");
      setNewPhone("");
      setNewLeadLabel("");
      setNewType("Call");
      setNewPriority("Normal");
      setNewOwner("");
      setNewDate(defaultNewDate());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const clearFilters = () => {
    setQ("");
    setAssignee("All assignees");
    setPriority("All priorities");
    setType("All types");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:follow-ups:saved-view",
      JSON.stringify({
        view,
        tab,
        q,
        quickFilter,
        assignee,
        priority,
        type,
        from,
        to,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("Follow-up view saved on this device");
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  /* ---- columns ---- */
  const cols: ProCol<FollowUp>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r: FollowUp, i: number) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "followUp",
      label: "Follow Up",
      hideable: false,
      sortValue: (r) => r.title,
      render: (r) => (
        <div className="max-w-[260px]">
          <p className="truncate text-[13.5px] font-semibold text-foreground">{r.title}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">
            {r.notes || "No notes yet"}
          </p>
        </div>
      ),
    },
    {
      key: "lead",
      label: "Lead",
      sortValue: (r) => r.leadName || r.phone,
      render: (r) => (
        <div className="flex min-w-[190px] items-center gap-2.5">
          <Avatar name={r.leadName || r.title} size={32} tone="violet" />
          <div className="min-w-0">
            {r.leadName ? (
              r.leadRecordId ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (r.leadRecordId) openLead(r.leadRecordId);
                  }}
                  className="block max-w-[200px] truncate text-left text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {r.leadName}
                </button>
              ) : (
                <p className="max-w-[200px] truncate text-[13px] font-semibold text-foreground">
                  {r.leadName}
                </p>
              )
            ) : (
              <p className="text-[12px] text-muted-foreground">Unlinked follow-up</p>
            )}
            <p className="max-w-[200px] truncate text-[11.5px] text-muted-foreground">
              {r.phone || r.email || (r.lead ? "No contact number" : "No lead linked")}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "trip",
      label: "Trip",
      sortValue: (r) => r.dest,
      render: (r) =>
        r.dest || r.pax > 0 || r.budget > 0 ? (
          <div className="min-w-[140px]">
            <p className="truncate text-[13px] text-foreground">{r.dest || "Destination not set"}</p>
            <p className="truncate text-[11.5px] text-muted-foreground">
              {[r.pax > 0 ? `${r.pax} pax` : "", r.budget > 0 ? inr(r.budget) : ""]
                .filter(Boolean)
                .join(" · ") || "Trip details pending"}
            </p>
          </div>
        ) : (
          <span className="text-[12px] text-muted-foreground">—</span>
        ),
    },
    {
      key: "due",
      label: "Due",
      sortValue: (r) => r.dueIso,
      render: (r) => (
        <div className="min-w-[130px]">
          <p
            className={
              r.state === "Overdue"
                ? "text-[13px] font-semibold text-destructive"
                : "text-[13px] text-foreground"
            }
          >
            {r.dueDate}
          </p>
          <p
            className={
              r.state === "Overdue"
                ? "text-[11.5px] font-medium text-destructive/85"
                : "text-[11.5px] text-muted-foreground"
            }
          >
            {dueMeta(r)}
          </p>
        </div>
      ),
    },
    {
      key: "type",
      label: "Type",
      sortValue: (r) => r.type,
      render: (r) => <Pill tone={TYPE_TONE[r.type]}>{r.type}</Pill>,
    },
    {
      key: "priority",
      label: "Priority",
      sortValue: (r) => PRIORITY_ORDER[r.priority],
      render: (r) => (
        <EditableCell
          title="Change priority"
          options={PRIORITIES}
          onPick={(v) => void updateField(r, { priority: v as FuPriority })}
          renderOption={(v) => <Pill tone={PRIORITY_TONE[v as FuPriority]}>{v}</Pill>}
        >
          <Pill tone={PRIORITY_TONE[r.priority]}>{r.priority}</Pill>
        </EditableCell>
      ),
    },
    {
      key: "assigned",
      label: "Assigned To",
      sortValue: (r) => r.assigned,
      render: (r) => (
        <EditableCell
          title="Reassign follow-up"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) => void updateField(r, { owner: v })}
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
      key: "outcome",
      label: "Outcome",
      sortValue: (r) => r.outcome,
      render: (r) =>
        r.outcome ? (
          <Pill tone={toneFor(r.outcome)}>{r.outcome}</Pill>
        ) : (
          <span className="text-[12px] text-muted-foreground">Not logged</span>
        ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <WaCall phone={r.phone} name={r.leadName || r.title} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label={`Actions for ${r.title}`}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Follow-up</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: r.id, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenState({ id: r.id, tab: "Outcome" })}>
                {r.rawType === "Call" ? "Log call outcome" : "Log outcome"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void (r.done ? reopen([r.id]) : complete([r.id]))}
              >
                {r.done ? "Reopen" : "Mark complete"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void moveToDays([r.id], 1)}>
                Move to tomorrow
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void moveToDays([r.id], 7)}>
                Move to next week
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={() => void remove([r.id])}>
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
            <DropdownMenuLabel>Move follow-ups to</DropdownMenuLabel>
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
            exportRows(items.filter((row) => idList.includes(row.id)));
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
            void remove(idList);
            clear();
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </>
    );
  };

  /* ---- shared toolbar (table + kanban) ---- */
  const activeQuick = quickFilter !== QUICK_NONE ? quickFilter : tab !== "All" ? tab : "";

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search follow-ups, leads, phones, destinations..."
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
            const nextState = values["State"] ?? "All";
            setTab(nextState === "All" ? "All" : nextState);
            const nextPriority = values["Priority"] ?? "All";
            setPriority(nextPriority === "All" ? "All priorities" : nextPriority);
            const nextType = values["Type"] ?? "All";
            setType(nextType === "All" ? "All types" : nextType);
            const nextAssignee = values["Assigned To"] ?? "All";
            setAssignee(nextAssignee === "All" ? "All assignees" : nextAssignee);
            setFrom(values["Due From"] ?? "");
            setTo(values["Due To"] ?? "");
          }}
          sections={[
            {
              title: "Follow-up Filters",
              fields: [
                {
                  label: "State",
                  type: "select",
                  options: ["All", ...STATES],
                  value: tab,
                },
                {
                  label: "Priority",
                  type: "select",
                  options: ["All", ...PRIORITIES],
                  value: priority === "All priorities" ? "All" : priority,
                },
                {
                  label: "Type",
                  type: "select",
                  options: ["All", ...FU_TYPES],
                  value: type === "All types" ? "All" : type,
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
    { key: "Due Today", title: "Due Today", tone: "orange" },
    { key: "Upcoming", title: "Upcoming", tone: "blue" },
    { key: "Completed", title: "Completed", tone: "green" },
  ];

  const drawerItem = openState ? (items.find((row) => row.id === openState.id) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="Follow Ups"
        subtitle="Work every overdue, due-today and upcoming follow-up with the linked lead's trip context."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void tasksQuery.refetch();
                void leadsQuery.refetch();
              }}
              title="Refresh follow-ups"
              aria-label="Refresh follow-ups"
            >
              <RefreshCw
                className={
                  tasksQuery.isFetching || leadsQuery.isFetching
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
              onClick={() => setStatusOpen(true)}
              title="Follow-up status settings"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Status</span>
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
            <Button
              size="sm"
              onClick={() => {
                setNewDate(defaultNewDate());
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New Follow Up
            </Button>
          </>
        }
      />

      <TabBar
        tabs={tabDefs.map((t) => t.label)}
        value={tabDefs.find((t) => t.key === tab)?.label ?? ""}
        onChange={(value) => {
          const picked = tabDefs.find((t) => t.label === value);
          if (picked) setTab(picked.key);
        }}
        className="mb-4"
      />

      {tasksQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading follow-ups…</p>
      )}
      {tasksQuery.isError && (
        <p className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load follow-ups from the workspace API.
        </p>
      )}

      {view === "table" ? (
        <DataTablePro<FollowUp>
          cols={visibleCols}
          rows={rows}
          getRowId={(r) => r.id}
          bulkActions={bulkActions}
          onRowClick={(r) => setOpenState({ id: r.id, tab: "Overview" })}
          label="follow ups"
          empty="No follow-ups match your filters."
          toolbar={toolbar}
        />
      ) : (
        <div>
          <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {toolbar}
          </div>
          <div className="mb-3 text-xs text-muted-foreground">
            Drag a card to reschedule it or mark it complete. Showing {rows.length} follow-up
            {rows.length === 1 ? "" : "s"}.
          </div>
          <KanbanBoard<FollowUp>
            columns={kanbanColumns}
            items={rows}
            getColumn={(r) => r.state}
            getKey={(r) => r.id}
            onMove={(key, to) => void updateKanban(String(key), to)}
            onCardClick={(r) => setOpenState({ id: r.id, tab: "Overview" })}
            renderCard={(r) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-foreground">{r.title}</p>
                  <Pill tone={PRIORITY_TONE[r.priority]}>{r.priority}</Pill>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Avatar name={r.leadName || r.title} size={20} tone="violet" />
                  <span className="truncate text-[11.5px] text-muted-foreground">
                    {r.leadName || "Unlinked follow-up"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {r.dueDate}
                  {r.dueTime ? ` · ${r.dueTime}` : ""}
                </p>
                {(r.dest || r.pax > 0) && (
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {[r.dest, r.pax > 0 ? `${r.pax} pax` : ""].filter(Boolean).join(" · ")}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Pill tone={TYPE_TONE[r.type]}>{r.type}</Pill>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {r.assigned === "Unassigned" ? "Unassigned" : r.assigned}
                  </span>
                </div>
              </div>
            )}
          />
        </div>
      )}

      {drawerItem && openState && (
        <FollowUpDrawer
          key={`${drawerItem.id}:${openState.tab}`}
          item={drawerItem}
          initialTab={openState.tab}
          leads={leadChoices}
          onClose={() => setOpenState(null)}
          onOpenLead={(recordId) => openLead(recordId)}
          onDelete={() => void remove([drawerItem.id])}
        />
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New Follow Up</DialogTitle>
            <DialogDescription>
              Schedule a follow-up and optionally link it to a lead so the trip context stays
              attached.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Title
              <Input
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Call the traveller about the quotation"
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Linked lead (optional)
              <NativeSelect
                value={newLeadLabel}
                onChange={(value) => {
                  setNewLeadLabel(value);
                  const picked = leadChoices.find((lead) => leadOptionLabel(lead) === value);
                  if (picked) {
                    setNewPhone(picked.phone);
                    if (!newTitle.trim()) setNewTitle(`Follow up with ${picked.name}`);
                  }
                }}
                options={leadChoices.map(leadOptionLabel)}
                placeholder="No linked lead"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Due date &amp; time
              <Input
                type="datetime-local"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Type
              <NativeSelect
                value={newType}
                onChange={(value) => setNewType(value as FuType)}
                options={[...FU_TYPES]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Priority
              <NativeSelect
                value={newPriority}
                onChange={(value) => setNewPriority(value as FuPriority)}
                options={[...PRIORITIES]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Assigned to
              <NativeSelect
                value={ownerValue}
                onChange={setNewOwner}
                options={staffOptions.length > 0 ? staffOptions : ["Unassigned"]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Contact phone
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91…"
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Notes
              <Input
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Trip dates, budget, what to discuss…"
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newTitle.trim() || !newDate || createTask.isPending}
              onClick={() => void saveNewFollowUp()}
            >
              {createTask.isPending ? "Saving…" : "Save Follow Up"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ModuleStatusSettings
        moduleId="tasks"
        title="Follow-up statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Follow-up drawer                                                     */
/* ------------------------------------------------------------------ */

function FollowUpDrawer({
  item,
  initialTab,
  leads,
  onClose,
  onOpenLead,
  onDelete,
}: {
  item: FollowUp;
  initialTab: DrawerTab;
  leads: LeadInfo[];
  onClose: () => void;
  onOpenLead: (recordId: string) => void;
  onDelete: () => void;
}) {
  const updateTask = useUpdateTask();
  const logTaskCall = useLogTaskCall();
  const addTimelineEvent = useAddTimelineEvent();
  const staffOptions = useStaffOptions();
  const timelineQuery = useTimeline(item.leadRecordId ?? undefined);

  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const outcomes = OUTCOMES[item.type];
  const [outcome, setOutcome] = useState<string>(outcomes[0] ?? "Connected");
  const [note, setNote] = useState("");
  const [duration, setDuration] = useState("");
  const [nextAt, setNextAt] = useState("");
  const [completeAfter, setCompleteAfter] = useState(false);
  const [busy, setBusy] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);

  const outcomeLabel = item.rawType === "Call" ? "Call Outcome" : "Outcome";

  const patch = async (input: Partial<TaskInput>, message: string) => {
    try {
      await updateTask.mutateAsync({ id: item.id, input });
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const toggleDone = () =>
    void patch({ done: !item.done }, item.done ? "Follow-up reopened" : "Follow-up marked complete");

  const moveTo = (days: number) => {
    const when = days === 1 ? "tomorrow" : days === 7 ? "next week" : `in ${days} days`;
    void patch({ date: rescheduleIso(item.dueIso, days), done: false }, `Moved to ${when}`);
  };

  const reassignTo = (owner: string) =>
    void patch(
      { owner },
      owner === "Unassigned" ? "Follow-up unassigned" : `Reassigned to ${owner}`,
    );

  const linkLead = async (recordId: string) => {
    const lead = leads.find((candidate) => candidate.recordId === recordId);
    if (!lead) return;
    setLinkBusy(true);
    try {
      await updateTask.mutateAsync({
        id: item.id,
        input: {
          relatedModule: "leads",
          relatedRecordId: lead.recordId,
          ...(item.contactPhone ? {} : { contactPhone: lead.phone }),
        },
      });
      toast.success(`Linked to ${lead.name}`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLinkBusy(false);
    }
  };

  const saveOutcome = async () => {
    const trimmedNote = note.trim();
    const minutes = Math.max(0, Math.round(Number(duration) || 0));
    let nextDate: string | undefined;
    if (!completeAfter && nextAt) {
      const parsed = new Date(nextAt);
      if (!Number.isNaN(parsed.getTime())) nextDate = parsed.toISOString();
    }
    setBusy(true);
    try {
      if (item.rawType === "Call") {
        await logTaskCall.mutateAsync({
          taskId: item.id,
          outcome,
          ...(trimmedNote ? { notes: trimmedNote } : {}),
          durationMinutes: minutes,
          ...(nextDate ? { nextDate } : {}),
        });
        if (completeAfter) {
          await updateTask.mutateAsync({ id: item.id, input: { done: true } });
        }
      } else {
        const input: Partial<TaskInput> = {
          outcome,
          ...(trimmedNote ? { notes: trimmedNote } : {}),
          ...(completeAfter ? { done: true } : {}),
          ...(nextDate ? { date: nextDate } : {}),
        };
        await updateTask.mutateAsync({ id: item.id, input });
        if (item.leadRecordId) {
          const eventType =
            item.type === "WhatsApp"
              ? "whatsapp"
              : item.type === "Email"
                ? "email"
                : item.type === "Meeting"
                  ? "meeting"
                  : "call";
          try {
            await addTimelineEvent.mutateAsync({
              recordId: item.leadRecordId,
              type: eventType,
              body: `${outcome}${trimmedNote ? ` — ${trimmedNote}` : ""}`,
              meta: { taskId: item.id, outcome },
            });
          } catch {
            /* outcome is already saved; lead timeline is best effort */
          }
        }
      }
      toast.success(
        `${outcomeLabel} saved${nextDate ? ` · rescheduled to ${formatDateTime(nextDate)}` : completeAfter ? " · follow-up completed" : ""}`,
      );
      setNote("");
      setDuration("");
      setNextAt("");
      setCompleteAfter(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const leadSelect =
    leads.length > 0 ? (
      <NativeSelect
        value={item.lead ? leadOptionLabel(item.lead) : ""}
        onChange={(value) => {
          const picked = leads.find((lead) => leadOptionLabel(lead) === value);
          if (picked) void linkLead(picked.recordId);
        }}
        options={leads.map(leadOptionLabel)}
        placeholder="Link a lead…"
        disabled={linkBusy}
      />
    ) : (
      <p className="text-xs text-muted-foreground">No leads available to link.</p>
    );

  const overviewItems: { label: string; value: ReactNode }[] = [
    { label: "Follow-up", value: item.title },
    { label: "State", value: <StatusPill v={item.state} /> },
    { label: "Type", value: <Pill tone={TYPE_TONE[item.type]}>{item.type}</Pill> },
    { label: "Priority", value: <Pill tone={PRIORITY_TONE[item.priority]}>{item.priority}</Pill> },
    {
      label: "Due",
      value: `${item.dueDate}${item.dueTime ? ` · ${item.dueTime}` : ""}`,
    },
    { label: "Assigned To", value: item.assigned },
    { label: "Lead", value: item.leadName || "Unlinked follow-up" },
    { label: "Phone", value: item.phone || "—" },
    {
      label: "Outcome",
      value: item.outcome ? (
        <Pill tone={toneFor(item.outcome)}>{item.outcome}</Pill>
      ) : (
        "Not logged yet"
      ),
    },
    { label: "Created", value: `${formatDateTime(item.createdAt)} (${timeAgo(item.createdAt)})` },
  ];
  if (item.lead) {
    overviewItems.push(
      { label: "Lead Status", value: <StatusPill v={item.lead.status} /> },
      {
        label: "Lead Stage",
        value: <Pill tone={toneFor(item.lead.stage)}>{item.lead.stage}</Pill>,
      },
      { label: "Source", value: item.lead.source },
    );
  }
  if (item.dest) overviewItems.push({ label: "Destination", value: item.dest });
  if (item.pax > 0) overviewItems.push({ label: "Travellers", value: `${item.pax} pax` });
  if (item.budget > 0) overviewItems.push({ label: "Budget", value: inr(item.budget) });
  if (item.email) overviewItems.push({ label: "Email", value: item.email });

  const activityItems: TimelineItem[] = useMemo(() => {
    const list: TimelineItem[] = [
      {
        title: `Follow-up created — ${item.title}`,
        time: formatDateTime(item.createdAt),
        tone: "blue",
      },
    ];
    if (item.outcome) {
      list.push({
        title: `Outcome logged: ${item.outcome}`,
        ...(item.notes ? { description: item.notes } : {}),
        tone: toneFor(item.outcome),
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
  }, [item, timelineQuery.data]);

  const leadOverviewItems = item.lead
    ? [
        { label: "Name", value: item.lead.name },
        { label: "Reference", value: item.lead.reference || "—" },
        { label: "Phone", value: item.lead.phone || "—" },
        { label: "Email", value: item.lead.email || "—" },
        { label: "Lead Status", value: <StatusPill v={item.lead.status} /> },
        {
          label: "Stage",
          value: <Pill tone={toneFor(item.lead.stage)}>{item.lead.stage}</Pill>,
        },
        { label: "Source", value: item.lead.source },
        { label: "Destination", value: item.lead.dest || "—" },
        { label: "Travellers", value: item.lead.pax > 0 ? `${item.lead.pax} pax` : "—" },
        { label: "Budget", value: item.lead.budget > 0 ? inr(item.lead.budget) : "—" },
        { label: "Owner", value: item.lead.owner },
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
            <Avatar name={item.leadName || item.title} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{item.title}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.leadName || "Unlinked follow-up"}
                {item.phone ? ` · ${item.phone}` : ""}
                {item.dest ? ` · ${item.dest}` : ""}
                {item.pax > 0 ? ` · ${item.pax} pax` : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <StatusPill v={item.state} />
              <Pill tone={TYPE_TONE[item.type]}>{item.type}</Pill>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WaCall phone={item.phone} name={item.leadName || item.title} />
          <Button
            size="sm"
            variant="outline"
            disabled={!item.phone.replace(/[^\d+]/g, "")}
            onClick={() => {
              const phone = item.phone.replace(/[^\d+]/g, "");
              if (phone) window.location.assign(`tel:${phone}`);
            }}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </Button>
          <Button size="sm" variant={item.done ? "outline" : "default"} onClick={toggleDone}>
            {item.done ? <Undo2 className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            {item.done ? "Reopen" : "Mark Complete"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <CalendarClock className="h-3.5 w-3.5" />
                Reschedule
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Move follow-up to</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => moveTo(1)}>Tomorrow</DropdownMenuItem>
              <DropdownMenuItem onClick={() => moveTo(3)}>In 3 days</DropdownMenuItem>
              <DropdownMenuItem onClick={() => moveTo(7)}>Next week</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <UserPlus className="h-3.5 w-3.5" />
                {item.assigned === "Unassigned" ? "Assign" : "Reassign"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="max-h-64 overflow-y-auto">
              <DropdownMenuLabel>Assign to</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {["Unassigned", ...staffOptions].map((staff) => (
                <DropdownMenuItem key={staff} onClick={() => reassignTo(staff)}>
                  {staff}
                  {staff === item.assigned && <Check className="ml-auto h-3.5 w-3.5 text-primary" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {item.leadRecordId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (item.leadRecordId) onOpenLead(item.leadRecordId);
              }}
            >
              <Users className="h-3.5 w-3.5" />
              Lead details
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
          Due {item.dueDate}
          {item.dueTime ? ` at ${item.dueTime}` : ""} · {item.state} · Assigned to {item.assigned}
        </p>

        <div className="mt-4">
          <TabBar
            tabs={["Overview", "Outcome", "Activity", "Lead"]}
            value={tab}
            onChange={(value) => {
              if (value === "Overview" || value === "Outcome" || value === "Activity" || value === "Lead") {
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
                {item.notes || "No notes added for this follow-up."}
              </p>
            </div>
            {!item.leadRecordId && (
              <div className="rounded-[14px] border border-dashed border-border p-3">
                <p className="text-xs font-medium text-foreground">
                  Link this follow-up to a lead
                </p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Linking pulls in the traveller&apos;s trip, budget and activity timeline.
                </p>
                <div className="mt-2">{leadSelect}</div>
              </div>
            )}
          </div>
        )}

        {tab === "Outcome" && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {outcomeLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                {outcomes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={outcome === option}
                    onClick={() => setOutcome(option)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      outcome === option
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {item.outcome && (
                <p className="mt-2 text-[11.5px] text-muted-foreground">
                  Currently logged: <span className="font-medium text-foreground">{item.outcome}</span>
                </p>
              )}
            </div>
            {item.rawType === "Call" && (
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Call duration (minutes)
                </span>
                <Input
                  type="number"
                  min={0}
                  max={1440}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 4"
                />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Notes from the {item.type === "Call" ? "call" : item.type.toLowerCase()}
              </span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  item.type === "Call"
                    ? "What did the traveller say?"
                    : `What happened on this ${item.type.toLowerCase()}?`
                }
                className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={completeAfter}
                onChange={(e) => setCompleteAfter(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-xs font-medium text-muted-foreground">
                Mark this follow-up complete after saving the outcome
              </span>
            </label>
            {!completeAfter && (
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Next follow-up date (optional)
                </span>
                <Input
                  type="datetime-local"
                  value={nextAt}
                  onChange={(e) => setNextAt(e.target.value)}
                />
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  Moves this follow-up&apos;s due date forward. Leave empty to keep the current
                  date.
                </span>
              </label>
            )}
            <Button className="w-full" disabled={busy} onClick={() => void saveOutcome()}>
              {busy
                ? "Saving…"
                : item.rawType === "Call"
                  ? "Save call outcome"
                  : "Save outcome"}
            </Button>
            <p className="text-[11px] text-muted-foreground">
              {item.rawType === "Call"
                ? "Saves the outcome, adds a call log entry and records the call on the linked lead's timeline."
                : `Saves the ${item.type.toLowerCase()} outcome${item.leadRecordId ? " and adds it to the linked lead's activity timeline" : ""}.`}
            </p>
          </div>
        )}

        {tab === "Activity" && (
          <div className="space-y-3">
            {timelineQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Loading lead activity…</p>
            )}
            {!item.leadRecordId && (
              <p className="text-xs text-muted-foreground">
                Link a lead to see the full conversation history alongside this follow-up.
              </p>
            )}
            <Timeline items={activityItems} />
          </div>
        )}

        {tab === "Lead" && (
          <div className="space-y-4">
            {item.lead ? (
              <>
                <DescriptionList items={leadOverviewItems} />
                <div className="flex flex-wrap items-center gap-2">
                  {item.leadRecordId && (
                    <Button
                      size="sm"
                      onClick={() => {
                        if (item.leadRecordId) onOpenLead(item.leadRecordId);
                      }}
                    >
                      Open lead details
                    </Button>
                  )}
                  <div className="min-w-[220px] flex-1">{leadSelect}</div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Changing the linked lead only changes which lead this follow-up belongs to; it
                  does not edit the lead itself.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  {item.leadRecordId
                    ? "This follow-up is linked to a lead record, but that lead is not in the loaded lead list."
                    : "This follow-up is not linked to a lead. Link one to pull in the traveller's trip details and activity."}
                </p>
                <div className="max-w-sm">{leadSelect}</div>
                {item.leadRecordId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (item.leadRecordId) onOpenLead(item.leadRecordId);
                    }}
                  >
                    Open linked lead record
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
