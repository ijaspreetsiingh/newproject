import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Columns3,
  Download,
  ExternalLink,
  Filter,
  KanbanSquare,
  LayoutList,
  MoreHorizontal,
  Phone,
  Pin,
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
  Empty,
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
import { ConfirmModal } from "@/components/crm/confirm-modal";
import { EditableCell } from "@/components/crm/editable-cell";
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
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import type { TaskDto, TaskInput } from "@/lib/api/types";
import { downloadCsv } from "@/lib/api/export";
import { inr } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import {
  PRIORITIES,
  PRIORITY_ORDER,
  PRIORITY_TONE,
  STATES,
  STATE_ORDER,
  activityLabel,
  activityTone,
  buildLeadIndex,
  defaultDueInput,
  findLead,
  formatTime,
  leadFromRecord,
  leadOptionLabel,
  normalizePriority,
  parseDue,
  relativeDueLabel,
  rescheduleIso,
  toLocalInput,
  todayKey,
  type LeadIndex,
  type LeadInfo,
  type TaskPriority,
  type TaskState,
} from "@/lib/lead-index";

export const Route = createFileRoute("/tasks")({
  head: () =>
    meta("Tasks", "To-do list for your team."),
  component: Tasks,
});

/* ------------------------------------------------------------------ */
/* Constants & row model                                               */
/* ------------------------------------------------------------------ */

const TASK_TABS = ["To-Do"] as const;
type MainTab = "To-Do" | "Sticky Notes" | "Bookmarks";

const TASK_TYPES = [
  "Follow-up",
  "Call",
  "WhatsApp",
  "Email",
  "Meeting",
  "Quotation",
  "Invoice",
  "Documents",
  "Task",
  "Other",
] as const;

const TYPE_TONE: Record<string, Tone> = {
  "Follow-up": "blue",
  Call: "blue",
  WhatsApp: "green",
  Email: "violet",
  Meeting: "violet",
  Quotation: "orange",
  Invoice: "orange",
  Documents: "gray",
  Task: "blue",
  Other: "gray",
};

const CALL_OUTCOMES = ["Connected", "No answer", "Busy", "Switch Off", "Wrong Number"] as const;
const OUTCOMES: Record<string, readonly string[]> = {
  Call: CALL_OUTCOMES,
  WhatsApp: ["Replied", "Message sent", "No reply", "Wrong number"],
  Email: ["Replied", "Sent", "No reply", "Bounced"],
  Meeting: ["Held", "No show", "Rescheduled", "Cancelled"],
};
const DEFAULT_OUTCOMES = ["Completed", "In progress", "Waiting on client", "On hold", "Cancelled"];
const outcomesFor = (type: string) => OUTCOMES[type] ?? DEFAULT_OUTCOMES;

const QUICK_VIEWS = ["My tasks", "High priority", "No outcome yet", "Unlinked", "Unassigned"];
const QUICK_NONE = "None";
const HIDDEN_TYPES = ["Sticky Note", "Bookmark"];
const CLIENT_CONTACT_TYPES = new Set([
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
function isClientContactType(raw: string): boolean {
  const normalized = (raw || "").trim().toLowerCase();
  return CLIENT_CONTACT_TYPES.has(normalized) || normalized.startsWith("follow");
}

type TaskRow = {
  id: string;
  title: string;
  rawType: string;
  type: string;
  priority: TaskPriority;
  state: TaskState;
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

function buildTaskRow(task: TaskDto, index: LeadIndex): TaskRow {
  const rawType = task.type || "Task";
  const lead = findLead(index, {
    recordId: task.relatedModule === "leads" ? task.relatedRecordId : null,
    phone: task.contactPhone,
    text: `${task.notes}\n${task.title}`,
  });
  const leadRecordId =
    lead?.recordId ??
    (task.relatedModule === "leads" && task.relatedRecordId ? task.relatedRecordId : null);
  const dueDay = task.date.slice(0, 10);
  return {
    id: task.id,
    title: task.title,
    rawType,
    type: rawType.includes("follow") ? "Follow-up" : rawType,
    priority: normalizePriority(task.priority),
    state: task.state,
    done: task.done,
    dueIso: task.date,
    dueDate: dueDay,
    dueTime: formatTime(task.date),
    dueDay,
    createdAt: task.createdAt,
    assigned: task.owner || "Unassigned",
    notes: task.notes || "",
    outcome: task.outcome || "",
    contactPhone: task.contactPhone || "",
    lead,
    leadRecordId,
    leadName: lead?.name ?? "",
    phone: task.contactPhone || lead?.phone || "",
    email: lead?.email || "",
    dest: lead?.dest || "",
    pax: lead?.pax ?? 0,
    budget: lead?.budget ?? 0,
  };
}

/* Notes & bookmarks live in the tasks table as type "Sticky Note" / "Bookmark". */

type NoteColor = "yellow" | "pink" | "blue" | "green" | "orange";
const NOTE_COLORS: Record<NoteColor, string> = {
  yellow: "bg-yellow-100 border-yellow-300 dark:bg-yellow-500/15 dark:border-yellow-500/30",
  pink: "bg-pink-100 border-pink-300 dark:bg-pink-500/15 dark:border-pink-500/30",
  blue: "bg-blue-100 border-blue-300 dark:bg-blue-500/15 dark:border-blue-500/30",
  green: "bg-green-100 border-green-300 dark:bg-green-500/15 dark:border-green-500/30",
  orange: "bg-orange-100 border-orange-300 dark:bg-orange-500/15 dark:border-orange-500/30",
};
const NOTE_COLOR_OPTIONS = ["yellow", "pink", "blue", "green", "orange"];

type StickyNote = {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  author: string;
  pinned: boolean;
  created: string;
};

type Bookmark = {
  id: string;
  title: string;
  url: string;
  category: string;
  notes: string;
  created: string;
};

function parseMeta(value: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function noteFromTask(task: TaskDto): StickyNote {
  const meta = parseMeta(task.notes);
  const color = String(meta["color"] ?? "yellow");
  return {
    id: task.id,
    title: task.title,
    content: String(meta["content"] ?? ""),
    color: (NOTE_COLOR_OPTIONS.includes(color) ? color : "yellow") as NoteColor,
    author: task.owner || "—",
    pinned: meta["pinned"] === true,
    created: task.createdAt.slice(0, 10),
  };
}

function bookmarkFromTask(task: TaskDto): Bookmark {
  const meta = parseMeta(task.notes);
  return {
    id: task.id,
    title: task.title,
    url: String(meta["url"] ?? ""),
    category: String(meta["category"] ?? "General"),
    notes: String(meta["notes"] ?? ""),
    created: task.createdAt.slice(0, 10),
  };
}

/* ------------------------------------------------------------------ */
/* Task form                                                           */
/* ------------------------------------------------------------------ */

type TaskForm = {
  id: string | null;
  title: string;
  type: string;
  due: string;
  priority: TaskPriority;
  owner: string;
  leadRecordId: string;
  phone: string;
  notes: string;
  done: boolean;
};

function emptyForm(owner: string): TaskForm {
  return {
    id: null,
    title: "",
    type: "Task",
    due: defaultDueInput(1, 10),
    priority: "Normal",
    owner,
    leadRecordId: "",
    phone: "",
    notes: "",
    done: false,
  };
}

function formFromRow(row: TaskRow): TaskForm {
  return {
    id: row.id,
    title: row.title,
    type: row.rawType,
    due: toLocalInput(parseDue(row.dueIso)),
    priority: row.priority,
    owner: row.assigned,
    leadRecordId: row.leadRecordId ?? "",
    phone: row.contactPhone,
    notes: row.notes,
    done: row.done,
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function Tasks() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions([me]);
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
  const leadIndex = useMemo(() => buildLeadIndex(leads), [leads]);
  const allTasks = useMemo(() => tasksQuery.data?.items ?? [], [tasksQuery.data]);

  const items = useMemo(
    () =>
      allTasks
        .filter((task) => !HIDDEN_TYPES.includes(task.type) && !isClientContactType(task.type))
        .map((task) => buildTaskRow(task, leadIndex)),
    [allTasks, leadIndex],
  );
  const notes = useMemo(
    () =>
      allTasks
        .filter((task) => task.type === "Sticky Note")
        .map(noteFromTask)
        .sort(
          (a, b) => Number(b.pinned) - Number(a.pinned) || b.created.localeCompare(a.created),
        ),
    [allTasks],
  );
  const bookmarks = useMemo(
    () =>
      allTasks
        .filter((task) => task.type === "Bookmark")
        .map(bookmarkFromTask)
        .sort((a, b) => b.created.localeCompare(a.created)),
    [allTasks],
  );
  const typeOptions = useMemo(() => {
    const found = new Set<string>(TASK_TYPES);
    for (const row of items) if (row.rawType) found.add(row.rawType);
    return Array.from(found);
  }, [items]);

  /* ---- view / filter state ---- */
  const [mainTab, setMainTab] = useState<MainTab>("To-Do");
  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState<"All" | TaskState>("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [assignee, setAssignee] = useState("All assignees");
  const [priority, setPriority] = useState("All priorities");
  const [type, setType] = useState("All types");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  /* ---- dialogs / drawers ---- */
  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TaskForm>(() => emptyForm(me));
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  /* ---- notes / bookmarks dialogs ---- */
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteEditingId, setNoteEditingId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteColor, setNoteColor] = useState<NoteColor>("yellow");
  const [notePinned, setNotePinned] = useState(false);
  const [noteSearch, setNoteSearch] = useState("");

  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [bookmarkEditingId, setBookmarkEditingId] = useState<string | null>(null);
  const [bookmarkTitle, setBookmarkTitle] = useState("");
  const [bookmarkUrl, setBookmarkUrl] = useState("");
  const [bookmarkCategory, setBookmarkCategory] = useState("General");
  const [bookmarkNotes, setBookmarkNotes] = useState("");
  const [bookmarkSearch, setBookmarkSearch] = useState("");

  /* Restore the last saved view on this device (same convention as Follow Ups). */
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:tasks:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["tab"] === "string" && ["All", ...STATES].includes(saved["tab"])) {
        setTab(saved["tab"] as "All" | TaskState);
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

  /* ---- tab counts ---- */
  const tabDefs = useMemo(() => {
    const counts: Record<TaskState, number> = {
      Overdue: 0,
      "Due Today": 0,
      Upcoming: 0,
      Completed: 0,
    };
    for (const item of items) counts[item.state] += 1;
    return [
      { key: "All" as const, label: `All (${items.length})` },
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
      .filter((item) => type === "All types" || item.rawType === type || item.type === type)
      .filter((item) => !from || item.dueDay >= from)
      .filter((item) => !to || item.dueDay <= to)
      .filter((item) => {
        if (quickFilter === "My tasks") return item.assigned === me;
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
          item.notes,
          item.outcome,
          item.leadName,
          item.phone,
          item.email,
          item.dest,
          item.assigned,
          item.rawType,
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

  /* ---- quick mutations (written to the tasks API, then re-read) ---- */
  const patchTask = async (row: TaskRow, input: Partial<TaskInput>, message: string) => {
    try {
      await updateTask.mutateAsync({ id: row.id, input });
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const complete = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => updateTask.mutateAsync({ id, input: { done: true } })));
      toast.success(`${ids.length} task${ids.length > 1 ? "s" : ""} marked complete`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reopen = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => updateTask.mutateAsync({ id, input: { done: false } })));
      toast.success(`${ids.length} task${ids.length > 1 ? "s" : ""} reopened`);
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
          ? `${ids.length} task${ids.length > 1 ? "s" : ""} unassigned`
          : `${ids.length} task${ids.length > 1 ? "s" : ""} reassigned to ${staff}`,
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
      toast.success(`${targets.length} task${targets.length > 1 ? "s" : ""} moved to ${when}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteTask.mutateAsync(id)));
      toast.success(`${ids.length} task${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDelete = (ids: string[], label: string) => {
    if (!ids.length) return;
    setConfirmDelete({
      title: `Delete ${ids.length > 1 ? `${ids.length} tasks` : "task"}?`,
      description: `"${label}" will be removed permanently. This cannot be undone.`,
      run: () => remove(ids),
    });
  };

  const exportRows = (list: TaskRow[]) => {
    if (!list.length) {
      toast.error("No tasks to export");
      return;
    }
    downloadCsv(
      "tasks.csv",
      [
        { key: "title", label: "Task" },
        { key: "type", label: "Type" },
        { key: "priority", label: "Priority" },
        { key: "state", label: "State" },
        { key: "due", label: "Due at" },
        { key: "lead", label: "Lead" },
        { key: "phone", label: "Phone" },
        { key: "destination", label: "Destination" },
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
        assigned: item.assigned,
        outcome: item.outcome,
        notes: item.notes,
      })),
    );
    toast.success(`${list.length} task${list.length === 1 ? "" : "s"} exported`);
  };

  const updateKanban = async (id: string, target: string) => {
    const item = items.find((row) => row.id === id);
    if (!item) return;
    try {
      if (target === "Completed") {
        await updateTask.mutateAsync({ id, input: { done: true } });
        toast.success("Task marked complete");
        return;
      }
      const next = new Date();
      const existing = parseDue(item.dueIso);
      const keepTime = item.dueIso.includes("T") && !Number.isNaN(existing.getTime());
      if (target === "Upcoming") {
        next.setDate(next.getDate() + 1);
        if (keepTime) next.setHours(existing.getHours(), existing.getMinutes(), 0, 0);
        else next.setHours(9, 0, 0, 0);
      } else if (target === "Overdue") {
        next.setDate(next.getDate() - 1);
        if (keepTime) next.setHours(existing.getHours(), existing.getMinutes(), 0, 0);
        else next.setHours(9, 0, 0, 0);
      } else if (target === "Due Today") {
        if (keepTime) next.setHours(existing.getHours(), existing.getMinutes(), 0, 0);
        else next.setHours(9, 0, 0, 0);
      }
      await updateTask.mutateAsync({ id, input: { done: false, date: next.toISOString() } });
      toast.success(`Moved to ${target}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- create / edit task ---- */
  const openCreateForm = () => {
    setForm(emptyForm(staffOptions.includes(me) ? me : (staffOptions[0] ?? me)));
    setFormOpen(true);
  };

  const openEditForm = (row: TaskRow) => {
    setForm(formFromRow(row));
    setFormOpen(true);
  };

  const saveForm = async () => {
    const title = form.title.trim();
    if (!title) {
      toast.error("Task title is required");
      return;
    }
    const dueDate = form.due ? new Date(form.due) : new Date();
    if (Number.isNaN(dueDate.getTime())) {
      toast.error("Choose a valid due date and time");
      return;
    }
    const linkedLead = leadChoices.find((lead) => lead.recordId === form.leadRecordId);
    const phone = form.phone.trim() || linkedLead?.phone || "";
    const base: TaskInput = {
      title,
      date: dueDate.toISOString(),
      type: form.type,
      priority: form.priority,
      done: form.done,
      notes: form.notes.trim(),
      ...(form.owner && form.owner !== "Unassigned" ? { owner: form.owner } : {}),
      ...(phone ? { contactPhone: phone } : {}),
      ...(linkedLead
        ? { relatedModule: "leads", relatedRecordId: linkedLead.recordId }
        : form.id
          ? { relatedModule: "", relatedRecordId: "" }
          : {}),
    };
    try {
      if (form.id) {
        await updateTask.mutateAsync({ id: form.id, input: base });
        toast.success(`Task "${title}" updated`);
        setFormOpen(false);
      } else {
        await createTask.mutateAsync(base);
        if (linkedLead) {
          try {
            await addTimelineEvent.mutateAsync({
              recordId: linkedLead.recordId,
              type: "task",
              body: `Task created: ${title} · ${formatDateTime(dueDate.toISOString())}`,
              meta: { type: form.type, priority: form.priority },
            });
          } catch {
            /* the task is saved; lead timeline is best effort */
          }
        }
        toast.success(`Task "${title}" created`);
        setFormOpen(false);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- sticky notes ---- */
  const openNewNote = () => {
    setNoteEditingId(null);
    setNoteTitle("");
    setNoteContent("");
    setNoteColor("yellow");
    setNotePinned(false);
    setNoteOpen(true);
  };

  const openEditNote = (note: StickyNote) => {
    setNoteEditingId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteColor(note.color);
    setNotePinned(note.pinned);
    setNoteOpen(true);
  };

  const saveNote = async () => {
    const title = noteTitle.trim();
    if (!title) {
      toast.error("Note title is required");
      return;
    }
    const notesPayload = JSON.stringify({
      content: noteContent,
      color: noteColor,
      pinned: notePinned,
    });
    try {
      if (noteEditingId) {
        await updateTask.mutateAsync({
          id: noteEditingId,
          input: { title, notes: notesPayload },
        });
        toast.success("Note updated");
      } else {
        await createTask.mutateAsync({
          title,
          type: "Sticky Note",
          date: todayKey(),
          priority: "Low",
          notes: notesPayload,
        });
        toast.success("Note created");
      }
      setNoteOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const toggleNotePin = async (note: StickyNote) => {
    try {
      await updateTask.mutateAsync({
        id: note.id,
        input: {
          notes: JSON.stringify({
            content: note.content,
            color: note.color,
            pinned: !note.pinned,
          }),
        },
      });
      toast.success(note.pinned ? "Unpinned" : "Pinned");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeNote = async (note: StickyNote) => {
    try {
      await deleteTask.mutateAsync(note.id);
      toast.success("Note deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- bookmarks ---- */
  const openNewBookmark = () => {
    setBookmarkEditingId(null);
    setBookmarkTitle("");
    setBookmarkUrl("");
    setBookmarkCategory("General");
    setBookmarkNotes("");
    setBookmarkOpen(true);
  };

  const openEditBookmark = (bookmark: Bookmark) => {
    setBookmarkEditingId(bookmark.id);
    setBookmarkTitle(bookmark.title);
    setBookmarkUrl(bookmark.url);
    setBookmarkCategory(bookmark.category);
    setBookmarkNotes(bookmark.notes);
    setBookmarkOpen(true);
  };

  const saveBookmark = async () => {
    const title = bookmarkTitle.trim();
    let url = bookmarkUrl.trim();
    if (!title || !url) {
      toast.error("Title and URL are required");
      return;
    }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const notesPayload = JSON.stringify({
      url,
      category: bookmarkCategory.trim() || "General",
      notes: bookmarkNotes,
    });
    try {
      if (bookmarkEditingId) {
        await updateTask.mutateAsync({
          id: bookmarkEditingId,
          input: { title, notes: notesPayload },
        });
        toast.success("Bookmark updated");
      } else {
        await createTask.mutateAsync({
          title,
          type: "Bookmark",
          date: todayKey(),
          priority: "Low",
          notes: notesPayload,
        });
        toast.success("Bookmark added");
      }
      setBookmarkOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeBookmark = async (bookmark: Bookmark) => {
    try {
      await deleteTask.mutateAsync(bookmark.id);
      toast.success("Bookmark deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- columns ---- */
  const cols: ProCol<TaskRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "task",
      label: "Task",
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
      label: "Linked Lead",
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
              <p className="text-[12px] text-muted-foreground">Not linked</p>
            )}
            <p className="max-w-[200px] truncate text-[11.5px] text-muted-foreground">
              {r.phone || r.email || "No contact number"}
            </p>
          </div>
        </div>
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
            {relativeDueLabel(r.state, r.dueDay, r.dueTime)}
          </p>
        </div>
      ),
    },
    {
      key: "type",
      label: "Type",
      sortValue: (r) => r.rawType,
      render: (r) => <Pill tone={TYPE_TONE[r.type] ?? "gray"}>{r.rawType}</Pill>,
    },
    {
      key: "priority",
      label: "Priority",
      sortValue: (r) => PRIORITY_ORDER[r.priority],
      render: (r) => (
        <EditableCell
          title="Change priority"
          options={PRIORITIES}
          onPick={(v) =>
            void patchTask(r, { priority: normalizePriority(v) }, `Priority set to ${v}`)
          }
          renderOption={(v) => (
            <Pill tone={PRIORITY_TONE[normalizePriority(v)]}>{v}</Pill>
          )}
        >
          <Pill tone={PRIORITY_TONE[r.priority]}>{r.priority}</Pill>
        </EditableCell>
      ),
    },
    {
      key: "status",
      label: "State",
      sortValue: (r) => STATE_ORDER[r.state],
      render: (r) => <StatusPill v={r.state} />,
    },
    {
      key: "assigned",
      label: "Assigned To",
      sortValue: (r) => r.assigned,
      render: (r) => (
        <EditableCell
          title="Reassign task"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) =>
            void patchTask(
              r,
              { owner: v },
              v === "Unassigned" ? "Task unassigned" : `Reassigned to ${v}`,
            )
          }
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
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Task</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: r.id, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenState({ id: r.id, tab: "Outcome" })}>
                {r.rawType === "Call" ? "Log call outcome" : "Log outcome"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openEditForm(r)}>Edit task</DropdownMenuItem>
              <DropdownMenuItem onClick={() => void (r.done ? reopen([r.id]) : complete([r.id]))}>
                {r.done ? "Reopen" : "Mark complete"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void moveToDays([r.id], 1)}>
                Move to tomorrow
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void moveToDays([r.id], 7)}>
                Move to next week
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => askDelete([r.id], r.title)}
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
            <DropdownMenuLabel>Move tasks to</DropdownMenuLabel>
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
            clear();
            askDelete(idList, `${idList.length} selected tasks`);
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
      "crm:tasks:saved-view",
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
    toast.success("Task view saved on this device");
  };

  const activeQuick = quickFilter !== QUICK_NONE ? quickFilter : tab !== "All" ? tab : "";

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  /* ---- toolbar (table + kanban) ---- */
  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search tasks, leads, phones, destinations..."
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
            const nextState = values["State"] ?? "All";
            setTab(nextState === "All" ? "All" : (nextState as TaskState));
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
              title: "Task Filters",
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
                  options: ["All", ...typeOptions],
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

  const drawerItem = openState
    ? (items.find((row) => row.id === openState.id) ?? null)
    : null;

  const filteredNotes = notes.filter((n) =>
    `${n.title} ${n.content} ${n.author}`.toLowerCase().includes(noteSearch.toLowerCase()),
  );
  const filteredBookmarks = bookmarks.filter((b) =>
    `${b.title} ${b.url} ${b.category} ${b.notes}`
      .toLowerCase()
      .includes(bookmarkSearch.toLowerCase()),
  );

  const headerSubtitle =
    "Work every overdue, due-today and upcoming task with the linked lead's trip context.";

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle={headerSubtitle}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void tasksQuery.refetch();
                void leadsQuery.refetch();
              }}
              title="Refresh tasks"
              aria-label="Refresh tasks"
            >
              <RefreshCw
                className={
                  tasksQuery.isFetching || leadsQuery.isFetching
                    ? "h-4 w-4 animate-spin"
                    : "h-4 w-4"
                }
              />
            </Button>
            {mainTab === "To-Do" && (
              <>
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
                  title="Task status settings"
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
                <Button size="sm" onClick={openCreateForm}>
                  <Plus className="h-4 w-4" />
                  New Task
                </Button>
              </>
            )}
            {mainTab === "Sticky Notes" && (
              <Button size="sm" onClick={openNewNote}>
                <Plus className="h-4 w-4" />
                New Note
              </Button>
            )}
            {mainTab === "Bookmarks" && (
              <Button size="sm" onClick={openNewBookmark}>
                <Plus className="h-4 w-4" />
                New Bookmark
              </Button>
            )}
          </>
        }
      />

      {tasksQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading tasks…</p>
      )}
      {tasksQuery.isError && (
        <p className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load tasks from the workspace API.
        </p>
      )}

      {mainTab === "To-Do" && (
        <>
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
            <DataTablePro<TaskRow>
              cols={visibleCols}
              rows={rows}
              getRowId={(r) => r.id}
              bulkActions={bulkActions}
              onRowClick={(r) => setOpenState({ id: r.id, tab: "Overview" })}
              label="tasks"
              empty="No tasks match your filters."
              toolbar={toolbar}
            />
          ) : (
            <div>
              <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                {toolbar}
              </div>
              <div className="mb-3 text-xs text-muted-foreground">
                Drag a card to reschedule it or mark it complete. Showing {rows.length} task
                {rows.length === 1 ? "" : "s"}.
              </div>
              <KanbanBoard<TaskRow>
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
                        {r.leadName || "Not linked to a lead"}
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
                      <Pill tone={TYPE_TONE[r.type] ?? "gray"}>{r.type}</Pill>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {r.assigned}
                      </span>
                    </div>
                  </div>
                )}
              />
            </div>
          )}
        </>
      )}

      {mainTab === "Sticky Notes" && (
        <div className="space-y-4">
          <div className="rounded-[16px] border border-border/70 bg-card p-2.5">
            <SearchBox
              placeholder="Search notes, content, author..."
              value={noteSearch}
              onChange={setNoteSearch}
            />
          </div>
          {filteredNotes.length === 0 ? (
            <Empty text="No sticky notes yet. Click 'New Note' to add one." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredNotes.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-[16px] border p-4 shadow-card ${NOTE_COLORS[n.color]}`}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <p className="font-semibold text-foreground">{n.title}</p>
                    {n.pinned && <Pill tone="orange">Pinned</Pill>}
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-foreground/80">
                    {n.content || "No content"}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{n.author}</span>
                    <span>{n.created}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button size="sm" variant="ghost" onClick={() => void toggleNotePin(n)}>
                      <Pin className="h-3.5 w-3.5" />
                      {n.pinned ? "Unpin" : "Pin"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openEditNote(n)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() =>
                        setConfirmDelete({
                          title: "Delete note?",
                          description: `"${n.title}" will be removed permanently.`,
                          run: () => removeNote(n),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {mainTab === "Bookmarks" && (
        <div className="space-y-4">
          <div className="rounded-[16px] border border-border/70 bg-card p-2.5">
            <SearchBox
              placeholder="Search bookmarks, URL, category..."
              value={bookmarkSearch}
              onChange={setBookmarkSearch}
            />
          </div>
          {filteredBookmarks.length === 0 ? (
            <Empty text="No bookmarks yet. Click 'New Bookmark' to add one." />
          ) : (
            <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Title</th>
                      <th className="px-4 py-3 font-semibold">URL</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Notes</th>
                      <th className="px-4 py-3 font-semibold">Created</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookmarks.map((b) => (
                      <tr key={b.id} className="border-t hover:bg-muted/40">
                        <td className="px-4 py-3 font-medium">{b.title}</td>
                        <td className="px-4 py-3">
                          <a
                            href={b.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <span className="max-w-[240px] truncate">{b.url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <Pill tone="blue">{b.category}</Pill>
                        </td>
                        <td className="max-w-[240px] px-4 py-3 text-muted-foreground">
                          <span className="line-clamp-2">{b.notes || "—"}</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{b.created}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Open link"
                              onClick={() => window.open(b.url, "_blank", "noopener,noreferrer")}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => openEditBookmark(b)}>
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              title="Delete bookmark"
                              onClick={() =>
                                setConfirmDelete({
                                  title: "Delete bookmark?",
                                  description: `"${b.title}" will be removed permanently.`,
                                  run: () => removeBookmark(b),
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Task detail drawer */}
      {drawerItem && openState && (
        <TaskDrawer
          key={`${drawerItem.id}:${openState.tab}`}
          item={drawerItem}
          initialTab={openState.tab}
          leads={leadChoices}
          staffOptions={staffOptions}
          onClose={() => setOpenState(null)}
          onOpenLead={(recordId) => openLead(recordId)}
          onEdit={() => {
            setOpenState(null);
            openEditForm(drawerItem);
          }}
          onDelete={() => {
            setOpenState(null);
            askDelete([drawerItem.id], drawerItem.title);
          }}
        />
      )}

      {/* Task create / edit dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit Task" : "New Task"}</DialogTitle>
            <DialogDescription>
              Link the task to a lead so the traveller&apos;s trip context stays attached.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Title *
              <Input
                autoFocus
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Send the Manali quotation to the traveller"
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Linked lead (optional)
              <select
                className={SELECT_CLS}
                value={form.leadRecordId}
                onChange={(e) => {
                  const value = e.target.value;
                  const picked = leadChoices.find((lead) => lead.recordId === value);
                  setForm({
                    ...form,
                    leadRecordId: value,
                    ...(picked && !form.phone ? { phone: picked.phone } : {}),
                  });
                }}
              >
                <option value="">Not linked to a lead</option>
                {leadChoices.map((lead) => (
                  <option key={lead.recordId} value={lead.recordId}>
                    {leadOptionLabel(lead)}
                  </option>
                ))}
              </select>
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
              Type
              <NativeSelect
                value={form.type}
                onChange={(value) => setForm({ ...form, type: value })}
                options={typeOptions}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Priority
              <NativeSelect
                value={form.priority}
                onChange={(value) => setForm({ ...form, priority: normalizePriority(value) })}
                options={[...PRIORITIES]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Assigned to
              <NativeSelect
                value={form.owner}
                onChange={(value) => setForm({ ...form, owner: value })}
                options={staffOptions.length > 0 ? staffOptions : ["Unassigned"]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Contact phone
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91…"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Status
              <NativeSelect
                value={form.done ? "Completed" : "Open"}
                onChange={(value) => setForm({ ...form, done: value === "Completed" })}
                options={["Open", "Completed"]}
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Notes
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="What needs to be done, trip dates, budget…"
                className={TEXTAREA_CLS}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={
                !form.title.trim() || !form.due || createTask.isPending || updateTask.isPending
              }
              onClick={() => void saveForm()}
            >
              {createTask.isPending || updateTask.isPending
                ? "Saving…"
                : form.id
                  ? "Save Changes"
                  : "Create Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sticky note dialog */}
      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{noteEditingId ? "Edit Sticky Note" : "New Sticky Note"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block space-y-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">Title *</span>
              <Input
                autoFocus
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Office reminder"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">Content</span>
              <textarea
                rows={4}
                className={TEXTAREA_CLS}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write the note…"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-sm">
                <span className="text-xs font-medium text-muted-foreground">Color</span>
                <NativeSelect
                  value={noteColor}
                  onChange={(v) => setNoteColor(v as NoteColor)}
                  options={NOTE_COLOR_OPTIONS}
                />
              </label>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={notePinned}
                  onChange={(e) => setNotePinned(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Pin to top
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setNoteOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={createTask.isPending || updateTask.isPending}
                onClick={() => void saveNote()}
              >
                {noteEditingId ? "Save Changes" : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bookmark dialog */}
      <Dialog open={bookmarkOpen} onOpenChange={setBookmarkOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{bookmarkEditingId ? "Edit Bookmark" : "New Bookmark"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block space-y-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">Title *</span>
              <Input
                autoFocus
                value={bookmarkTitle}
                onChange={(e) => setBookmarkTitle(e.target.value)}
                placeholder="IRCTC agent login"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">URL *</span>
              <Input
                value={bookmarkUrl}
                onChange={(e) => setBookmarkUrl(e.target.value)}
                placeholder="https://…"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">Category</span>
              <Input
                value={bookmarkCategory}
                onChange={(e) => setBookmarkCategory(e.target.value)}
                placeholder="Supplier, Payment, Documents…"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">Notes</span>
              <textarea
                rows={3}
                className={TEXTAREA_CLS}
                value={bookmarkNotes}
                onChange={(e) => setBookmarkNotes(e.target.value)}
                placeholder="Login details, who uses it…"
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBookmarkOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={createTask.isPending || updateTask.isPending}
                onClick={() => void saveBookmark()}
              >
                {bookmarkEditingId ? "Save Changes" : "Add Bookmark"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ModuleStatusSettings
        moduleId="tasks"
        title="Task statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />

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
/* Task drawer                                                         */
/* ------------------------------------------------------------------ */

type DrawerTab = "Overview" | "Outcome" | "Activity" | "Lead";

function TaskDrawer({
  item,
  initialTab,
  leads,
  staffOptions,
  onClose,
  onOpenLead,
  onEdit,
  onDelete,
}: {
  item: TaskRow;
  initialTab: DrawerTab;
  leads: LeadInfo[];
  staffOptions: string[];
  onClose: () => void;
  onOpenLead: (recordId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const updateTask = useUpdateTask();
  const logTaskCall = useLogTaskCall();
  const addTimelineEvent = useAddTimelineEvent();
  const timelineQuery = useTimeline(item.leadRecordId ?? undefined);

  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const outcomes = outcomesFor(item.rawType);
  const [outcome, setOutcome] = useState<string>(outcomes[0] ?? "Completed");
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
    void patch({ done: !item.done }, item.done ? "Task reopened" : "Task marked complete");

  const moveTo = (days: number) => {
    const when = days === 1 ? "tomorrow" : days === 7 ? "next week" : `in ${days} days`;
    void patch({ date: rescheduleIso(item.dueIso, days), done: false }, `Moved to ${when}`);
  };

  const reassignTo = (owner: string) =>
    void patch(
      { owner },
      owner === "Unassigned" ? "Task unassigned" : `Reassigned to ${owner}`,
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
          durationMinutes: minutes,
          ...(trimmedNote ? { notes: trimmedNote } : {}),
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
                  : "note";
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
        `${outcomeLabel} saved${nextDate ? ` · rescheduled to ${formatDateTime(nextDate)}` : completeAfter ? " · task completed" : ""}`,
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
      <select
        className={SELECT_CLS}
        value={item.leadRecordId ?? ""}
        onChange={(e) => {
          if (e.target.value) void linkLead(e.target.value);
        }}
        disabled={linkBusy}
      >
        <option value="">Link a lead…</option>
        {leads.map((lead) => (
          <option key={lead.recordId} value={lead.recordId}>
            {leadOptionLabel(lead)}
          </option>
        ))}
      </select>
    ) : (
      <p className="text-xs text-muted-foreground">No leads available to link.</p>
    );

  const overviewItems: { label: string; value: ReactNode }[] = [
    { label: "Task", value: item.title },
    { label: "State", value: <StatusPill v={item.state} /> },
    { label: "Type", value: <Pill tone={TYPE_TONE[item.type] ?? "gray"}>{item.rawType}</Pill> },
    {
      label: "Priority",
      value: <Pill tone={PRIORITY_TONE[item.priority]}>{item.priority}</Pill>,
    },
    {
      label: "Due",
      value: `${item.dueDate}${item.dueTime ? ` · ${item.dueTime}` : ""} (${relativeDueLabel(item.state, item.dueDay, item.dueTime)})`,
    },
    { label: "Assigned To", value: item.assigned },
    { label: "Lead", value: item.leadName || "Not linked" },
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
      { label: "Lead Stage", value: <Pill tone={toneFor(item.lead.stage)}>{item.lead.stage}</Pill> },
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
        title: `Task created — ${item.title}`,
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
        { label: "Stage", value: <Pill tone={toneFor(item.lead.stage)}>{item.lead.stage}</Pill> },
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
                {item.leadName || "Not linked to a lead"}
                {item.phone ? ` · ${item.phone}` : ""}
                {item.dest ? ` · ${item.dest}` : ""}
                {item.pax > 0 ? ` · ${item.pax} pax` : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <StatusPill v={item.state} />
              <Pill tone={TYPE_TONE[item.type] ?? "gray"}>{item.rawType}</Pill>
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
              <DropdownMenuLabel>Move task to</DropdownMenuLabel>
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
          <Button size="sm" variant="outline" onClick={onEdit}>
            Edit
          </Button>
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
              if (
                value === "Overview" ||
                value === "Outcome" ||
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
                {item.notes || "No notes added for this task."}
              </p>
            </div>
            {!item.leadRecordId && (
              <div className="rounded-[14px] border border-dashed border-border p-3">
                <p className="text-xs font-medium text-foreground">Link this task to a lead</p>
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
                  Currently logged:{" "}
                  <span className="font-medium text-foreground">{item.outcome}</span>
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
                Notes from the {item.rawType === "Call" ? "call" : "task"}
              </span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What happened?"
                className={TEXTAREA_CLS}
              />
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={completeAfter}
                onChange={(e) => setCompleteAfter(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span className="text-xs font-medium text-muted-foreground">
                Mark this task complete after saving the outcome
              </span>
            </label>
            {!completeAfter && (
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Next due date (optional)
                </span>
                <Input type="datetime-local" value={nextAt} onChange={(e) => setNextAt(e.target.value)} />
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  Moves this task&apos;s due date forward. Leave empty to keep the current date.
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
                : `Saves the outcome${item.leadRecordId ? " and adds it to the linked lead's activity timeline" : ""}.`}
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
                Link a lead to see the full conversation history alongside this task.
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
                  Changing the linked lead only changes which lead this task belongs to; it does
                  not edit the lead itself.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  {item.leadRecordId
                    ? "This task is linked to a lead record, but that lead is not in the loaded lead list."
                    : "This task is not linked to a lead. Link one to pull in the traveller's trip details and activity."}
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

const TEXTAREA_CLS =
  "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const SELECT_CLS =
  "h-9 w-full rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";
