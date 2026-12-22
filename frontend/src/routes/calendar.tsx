import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Filter,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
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
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  StatusPill,
  TabBar,
  Timeline,
  Toolbar,
  meta,
  toneFor,
  type ProCol,
  type TimelineItem,
  type Tone,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { ConfirmModal } from "@/components/crm/confirm-modal";
import { WaCall } from "@/components/crm/wa-call";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useAddTimelineEvent,
  useAllModuleRecords,
  useAllTasks,
  useCalendarEvents,
  useCreateCalendarEvent,
  useCreateTask,
  useDeleteCalendarEvent,
  useDeleteTask,
  useLogTaskCall,
  useRecord,
  useTimeline,
  useUpdateCalendarEvent,
  useUpdateTask,
  type CalendarEventsResponse,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import type { TaskDto, TaskInput } from "@/lib/api/types";
import { useStaffOptions } from "@/lib/staff";
import {
  PRIORITY_TONE,
  activityLabel,
  activityTone,
  buildLeadIndex,
  daysFromToday,
  findLead,
  leadFromRecord,
  leadOptionLabel,
  localDayKey,
  normalizePriority,
  pad2,
  parseDue,
  rescheduleIso,
  toLocalInput,
  todayKey,
  type LeadIndex,
  type LeadInfo,
} from "@/lib/lead-index";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/calendar")({
  head: () =>
    meta("Events Calendar", "Month, week, day and list views of follow ups and visits/meetings."),
  component: CalendarPage,
});

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

type Kind =
  | "follow-up"
  | "meeting"
  | "deadline"
  | "booking"
  | "leave"
  | "departure"
  | "custom";

type CalEvent = {
  id: string;
  date: string;
  day: number;
  time: string;
  time24: string;
  kind: Kind;
  lead: string;
  title: string;
  status: string;
  moduleId: string | null;
  recordId: string | null;
  meta: Record<string, unknown>;
  /** Set when the event is backed by a Task row, which can be edited here. */
  taskId?: string;
  /** Set when the event is a personal/team custom calendar event. */
  customId?: string;
  editable: boolean;
};

const KINDS: readonly Kind[] = [
  "follow-up",
  "meeting",
  "deadline",
  "booking",
  "leave",
  "departure",
  "custom",
];
const KIND_LABEL: Record<Kind, string> = {
  "follow-up": "Follow-up / Task",
  meeting: "Meeting",
  deadline: "Deadline",
  booking: "Booking",
  leave: "Leave",
  departure: "Departure",
  custom: "Custom event",
};
const KIND_TONE: Record<Kind, Tone> = {
  "follow-up": "blue",
  meeting: "green",
  deadline: "orange",
  booking: "orange",
  leave: "violet",
  departure: "orange",
  custom: "gray",
};
const KIND_CHIP: Record<Kind, string> = {
  "follow-up": "border-primary/60 bg-info-soft text-primary",
  meeting: "border-success/60 bg-success-soft text-success",
  deadline: "border-warning/60 bg-warning-soft text-warning",
  booking: "border-warning/60 bg-warning-soft text-warning",
  leave: "border-violet/60 bg-violet-soft text-violet",
  departure: "border-warning/60 bg-warning-soft text-warning",
  custom: "border-border bg-muted text-foreground",
};
const KIND_BORDER: Record<Kind, string> = {
  "follow-up": "border-primary",
  meeting: "border-success",
  deadline: "border-warning",
  booking: "border-warning",
  leave: "border-violet",
  departure: "border-warning",
  custom: "border-border",
};
const KIND_BAR: Record<Kind, string> = {
  "follow-up": "border-l-primary",
  meeting: "border-l-success",
  deadline: "border-l-warning",
  booking: "border-l-warning",
  leave: "border-l-violet",
  departure: "border-l-warning",
  custom: "border-l-slate-400",
};
const MODULE_PATH: Record<
  string,
  "/meetings" | "/deadlines" | "/bookings" | "/quotations" | "/leads"
> = {
  meetings: "/meetings",
  deadlines: "/deadlines",
  bookings: "/bookings",
  quotations: "/quotations",
  leads: "/leads",
};
const MODULE_NAME: Record<string, string> = {
  meetings: "Meetings",
  deadlines: "Deadlines",
  bookings: "Bookings",
  quotations: "Quotations",
  leads: "Leads",
};
const SCOPE_LABEL: Record<string, string> = {
  personal: "Only me",
  team: "My team",
  branch: "My branch",
  organization: "Whole organization",
};
const CALL_OUTCOMES = ["Connected", "No answer", "Busy", "Switch Off", "Wrong Number"] as const;
const EVENT_OUTCOMES: Record<string, readonly string[]> = {
  Call: CALL_OUTCOMES,
  WhatsApp: ["Replied", "Message sent", "No reply", "Wrong number"],
  Meeting: ["Held", "No show", "Rescheduled", "Cancelled"],
  Email: ["Replied", "Sent", "No reply", "Bounced"],
};
const DEFAULT_OUTCOMES = ["Completed", "Connected", "Pending", "Not interested", "Rescheduled"];

function outcomesForType(type: string): readonly string[] {
  return EVENT_OUTCOMES[type] ?? DEFAULT_OUTCOMES;
}

function metaText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function inr(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

const MODULES = "meetings,bookings,deadlines";
const HIDDEN_TASK_TYPES = ["Sticky Note", "Bookmark"];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const VIEWS = ["Month", "Week", "Day", "List", "Year"] as const;
type View = (typeof VIEWS)[number];

const QUICK_VIEWS = [
  "Today",
  "This week",
  "Overdue follow-ups",
  "Meetings",
  "Deadlines",
  "Bookings",
  "Leave",
  "Custom events",
  "My events",
];
const QUICK_NONE = "None";

const TASK_TYPES = ["Meeting", "Sales follow-up", "Call", "WhatsApp", "Email", "Site visit", "Task", "Other"];
const CUSTOM_COLORS = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444"];
const SCOPES = ["personal", "team", "branch", "organization"] as const;

function to12h(value: string): string {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  const hours = Number(match[1]);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${pad2(hours % 12 || 12)}:${match[2]} ${suffix}`;
}

function to24h(value: string): string {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim());
  if (!match) return value.slice(0, 5);
  let hours = Number(match[1]) % 12;
  if (match[3]?.toUpperCase() === "PM") hours += 12;
  return `${pad2(hours)}:${match[2]}`;
}

function readEvents(data: CalendarEventsResponse | undefined): CalEvent[] {
  if (!data) return [];
  const out: CalEvent[] = [];
  for (const raw of data.events ?? []) {
    const value = raw as Record<string, unknown>;
    const title = typeof value["title"] === "string" ? value["title"] : "";
    const date = typeof value["date"] === "string" ? value["date"] : "";
    if (!title || !/^\d{4}-\d{2}-\d{2}/.test(date)) continue;
    const day = date.slice(0, 10);
    const metaObj =
      value["meta"] && typeof value["meta"] === "object"
        ? (value["meta"] as Record<string, unknown>)
        : {};
    const rawKind = typeof value["kind"] === "string" ? value["kind"] : "meeting";
    if (rawKind === "task") {
      const type = typeof metaObj["type"] === "string" ? metaObj["type"] : "";
      if (HIDDEN_TASK_TYPES.includes(type)) continue;
    }
    const kind: Kind =
      rawKind === "task"
        ? "follow-up"
        : rawKind === "deadline" ||
            rawKind === "booking" ||
            rawKind === "leave" ||
            rawKind === "departure" ||
            rawKind === "custom" ||
            rawKind === "meeting"
          ? rawKind
          : "meeting";
    const rawTime = typeof value["time"] === "string" && value["time"] ? value["time"] : "";
    const id = typeof value["id"] === "string" ? value["id"] : `event-${day}-${out.length}`;
    const owner = typeof value["owner"] === "string" && value["owner"] ? value["owner"] : "";
    const metaLead = typeof metaObj["lead"] === "string" && metaObj["lead"] ? metaObj["lead"] : "";
    const status = typeof value["status"] === "string" ? value["status"] : "";
    out.push({
      id,
      date: day,
      day: Number(day.slice(8, 10)) || 1,
      time: rawTime ? to12h(rawTime) : "All day",
      time24: rawTime,
      kind,
      lead: metaLead || owner || "—",
      title,
      status,
      moduleId: typeof value["moduleId"] === "string" ? value["moduleId"] : null,
      recordId: typeof value["recordId"] === "string" ? value["recordId"] : null,
      meta: metaObj,
      ...(id.startsWith("task-") ? { taskId: id.slice(5) } : {}),
      ...(id.startsWith("custom-") ? { customId: id.slice(7) } : {}),
      editable: id.startsWith("task-") || id.startsWith("custom-"),
    });
  }
  out.sort((a, b) =>
    a.date === b.date ? a.time24.localeCompare(b.time24) : a.date.localeCompare(b.date),
  );
  return out;
}

/* ------------------------------------------------------------------ */
/* New event form                                                      */
/* ------------------------------------------------------------------ */

type EventForm = {
  mode: "task" | "custom";
  title: string;
  taskType: string;
  leadRecordId: string;
  owner: string;
  priority: "Low" | "Normal" | "High" | "Urgent";
  date: string;
  time: string;
  notes: string;
  description: string;
  scope: (typeof SCOPES)[number];
  color: string;
};

function defaultEventForm(date: string, owner: string): EventForm {
  return {
    mode: "task",
    title: "",
    taskType: "Meeting",
    leadRecordId: "",
    owner,
    priority: "Normal",
    date,
    time: "10:00",
    notes: "",
    description: "",
    scope: "personal",
    color: CUSTOM_COLORS[0] ?? "#3B82F6",
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function CalendarPage() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions([me]);
  const today = todayKey();

  const [view, setView] = useState<View>("Month");
  const [ym, setYm] = useState(() => {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() };
  });
  const [cursor, setCursor] = useState(today);
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [kindFilter, setKindFilter] = useState("All types");
  const [ownerFilter, setOwnerFilter] = useState("All assignees");
  const [fromFilter, setFromFilter] = useState("");
  const [toFilter, setToFilter] = useState("");
  const deferredQ = useDeferredValue(q);

  const [daySheet, setDaySheet] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalEvent | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState<EventForm>(() => defaultEventForm(today, me));
  const [editingCustomId, setEditingCustomId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  /* ---- data ---- */
  const ymFrom = `${ym.y}-${pad2(ym.m + 1)}-01`;
  const ymTo = `${ym.y}-${pad2(ym.m + 1)}-${pad2(new Date(ym.y, ym.m + 1, 0).getDate())}`;
  const eventsQuery = useCalendarEvents({ from: ymFrom, to: ymTo, modules: MODULES });
  const yearEventsQuery = useCalendarEvents({
    from: `${ym.y}-01-01`,
    to: `${ym.y}-12-31`,
    modules: MODULES,
  });
  const cursorDate = useMemo(() => {
    const parsed = parseDue(cursor);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [cursor]);
  const weekStartDate = useMemo(() => {
    const start = new Date(cursorDate);
    start.setHours(12, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay());
    return start;
  }, [cursorDate]);
  const weekDates = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + index);
        return date;
      }),
    [weekStartDate],
  );
  const weekFrom = localDayKey(weekDates[0] ?? cursorDate);
  const weekTo = localDayKey(weekDates[6] ?? cursorDate);
  const weekEventsQuery = useCalendarEvents({ from: weekFrom, to: weekTo, modules: MODULES });
  const todayQuery = useCalendarEvents({ from: today, to: today, modules: MODULES });
  const todayPlus7 = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return localDayKey(date);
  }, []);
  const upcomingQuery = useCalendarEvents({ from: today, to: todayPlus7, modules: MODULES });

  const leadsQuery = useAllModuleRecords("leads");
  const tasksQuery = useAllTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const addTimelineEvent = useAddTimelineEvent();
  const createCustomEvent = useCreateCalendarEvent();
  const updateCustomEvent = useUpdateCalendarEvent();
  const deleteCustomEvent = useDeleteCalendarEvent();

  const leads = useMemo<LeadInfo[]>(
    () => (leadsQuery.data?.items ?? []).map(leadFromRecord),
    [leadsQuery.data],
  );
  const leadChoices = useMemo(
    () => [...leads].sort((a, b) => a.name.localeCompare(b.name)),
    [leads],
  );
  const leadIndex = useMemo(() => buildLeadIndex(leads), [leads]);

  const monthEvents = useMemo(() => readEvents(eventsQuery.data), [eventsQuery.data]);
  const weekEvents = useMemo(() => readEvents(weekEventsQuery.data), [weekEventsQuery.data]);
  const yearEvents = useMemo(() => readEvents(yearEventsQuery.data), [yearEventsQuery.data]);
  const todayEvents = useMemo(() => readEvents(todayQuery.data), [todayQuery.data]);
  const upcomingEvents = useMemo(() => readEvents(upcomingQuery.data), [upcomingQuery.data]);

  const overdueCount = useMemo(
    () =>
      (tasksQuery.data?.items ?? []).filter(
        (task) =>
          !task.done &&
          !HIDDEN_TASK_TYPES.includes(task.type) &&
          task.date.slice(0, 10) < today,
      ).length,
    [tasksQuery.data, today],
  );

  /* Restore the last saved view on this device. */
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:calendar:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (typeof saved["view"] === "string" && (VIEWS as readonly string[]).includes(saved["view"])) {
        setView(saved["view"] as View);
      }
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["kindFilter"] === "string") setKindFilter(saved["kindFilter"]);
      if (typeof saved["ownerFilter"] === "string") setOwnerFilter(saved["ownerFilter"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["fromFilter"] === "string") setFromFilter(saved["fromFilter"]);
      if (typeof saved["toFilter"] === "string") setToFilter(saved["toFilter"]);
    } catch {
      /* ignore a malformed saved view */
    }
  }, []);

  /* ---- filtering ---- */
  const applyFilters = (list: CalEvent[]): CalEvent[] => {
    const query = deferredQ.trim().toLowerCase();
    return list
      .filter((event) => {
        if (kindFilter === "All types") return true;
        return KIND_LABEL[event.kind] === kindFilter;
      })
      .filter((event) => ownerFilter === "All assignees" || event.lead === ownerFilter)
      .filter((event) => !fromFilter || event.date >= fromFilter)
      .filter((event) => !toFilter || event.date <= toFilter)
      .filter((event) => {
        if (quickFilter === QUICK_NONE) return true;
        if (quickFilter === "Today") return event.date === today;
        if (quickFilter === "This week") {
          const diff = daysFromToday(event.date);
          return diff >= 0 && diff <= 7;
        }
        if (quickFilter === "Overdue follow-ups") {
          return event.kind === "follow-up" && event.status !== "Completed" && event.date < today;
        }
        if (quickFilter === "Meetings") return event.kind === "meeting";
        if (quickFilter === "Deadlines") return event.kind === "deadline";
        if (quickFilter === "Bookings") return event.kind === "booking";
        if (quickFilter === "Leave") return event.kind === "leave";
        if (quickFilter === "Custom events") return event.kind === "custom";
        if (quickFilter === "My events") return event.lead === me;
        return true;
      })
      .filter((event) => {
        if (!query) return true;
        return [
          event.title,
          event.lead,
          event.status,
          KIND_LABEL[event.kind],
          typeof event.meta["reason"] === "string" ? event.meta["reason"] : "",
          typeof event.meta["type"] === "string" ? event.meta["type"] : "",
          typeof event.meta["description"] === "string" ? event.meta["description"] : "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      });
  };

  const filteredMonthEvents = useMemo(
    () => applyFilters(monthEvents),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [monthEvents, kindFilter, ownerFilter, fromFilter, toFilter, quickFilter, deferredQ, me, today],
  );

  const eventsForDay = (dayKeyValue: string): CalEvent[] => {
    const inMonth = dayKeyValue.slice(0, 7) === `${ym.y}-${pad2(ym.m + 1)}`;
    if (inMonth) {
      return filteredMonthEvents.filter((event) => event.date === dayKeyValue);
    }
    return applyFilters(weekEvents).filter((event) => event.date === dayKeyValue);
  };

  const filteredWeekEvents = useMemo(
    () => applyFilters(weekEvents),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weekEvents, kindFilter, ownerFilter, fromFilter, toFilter, quickFilter, deferredQ, me, today],
  );

  const dayViewEvents = filteredWeekEvents.filter((event) => event.date === cursor);

  /* ---- navigation ---- */
  const setYmFromCursor = (date: Date) => setYm({ y: date.getFullYear(), m: date.getMonth() });

  const goToday = () => {
    const now = new Date();
    setYm({ y: now.getFullYear(), m: now.getMonth() });
    setCursor(localDayKey(now));
  };

  const shift = (direction: 1 | -1) => {
    if (view === "Year") {
      setYm((prev) => ({ y: prev.y + direction, m: prev.m }));
      return;
    }
    if (view === "Week" || view === "Day") {
      const next = new Date(cursorDate);
      next.setDate(next.getDate() + direction * (view === "Week" ? 7 : 1));
      setCursor(localDayKey(next));
      setYmFromCursor(next);
      return;
    }
    setYm((prev) => {
      const m = prev.m + direction;
      const next = { y: prev.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
      setCursor(localDayKey(new Date(next.y, next.m, 1)));
      return next;
    });
  };

  const periodLabel = useMemo(() => {
    if (view === "Year") return `${ym.y}`;
    if (view === "Day") {
      return cursorDate.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    if (view === "Week") {
      const first = weekDates[0] ?? cursorDate;
      const last = weekDates[6] ?? cursorDate;
      return `${first.getDate()} ${MONTHS[first.getMonth()]?.slice(0, 3)} – ${last.getDate()} ${MONTHS[last.getMonth()]?.slice(0, 3)} ${last.getFullYear()}`;
    }
    return `${MONTHS[ym.m]} ${ym.y}`;
  }, [view, ym, cursorDate, weekDates]);

  const refresh = () => {
    void eventsQuery.refetch();
    void weekEventsQuery.refetch();
    void yearEventsQuery.refetch();
    void todayQuery.refetch();
    void upcomingQuery.refetch();
    void tasksQuery.refetch();
  };

  const isFetching =
    eventsQuery.isFetching ||
    weekEventsQuery.isFetching ||
    yearEventsQuery.isFetching ||
    todayQuery.isFetching;

  /* ---- month grid cells ---- */
  const firstDay = new Date(ym.y, ym.m, 1).getDay();
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthlyEventCounts = useMemo(
    () =>
      Array.from({ length: 12 }, (_, month) => {
        const prefix = `${ym.y}-${pad2(month + 1)}`;
        return yearEvents.filter((event) => event.date.startsWith(prefix)).length;
      }),
    [yearEvents, ym.y],
  );

  /* ---- event mutations ---- */
  const deleteEventNow = async (event: CalEvent) => {
    try {
      if (event.taskId) {
        await deleteTask.mutateAsync(event.taskId);
      } else if (event.customId) {
        await deleteCustomEvent.mutateAsync(event.customId);
      } else {
        toast.error("This event is managed on its own module page");
        return;
      }
      toast.success("Event deleted");
      if (selectedEvent?.id === event.id) setSelectedEvent(null);
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDeleteEvent = (event: CalEvent) => {
    setConfirmDelete({
      title: "Delete event?",
      description: `"${event.title}" will be removed permanently. This cannot be undone.`,
      run: () => deleteEventNow(event),
    });
  };

  const exportEvents = (list: CalEvent[]) => {
    if (!list.length) {
      toast.error("No events to export");
      return;
    }
    downloadCsv(
      "calendar-events.csv",
      [
        { key: "date", label: "Date" },
        { key: "time", label: "Time" },
        { key: "title", label: "Event" },
        { key: "kind", label: "Type" },
        { key: "lead", label: "Assigned / Lead" },
        { key: "status", label: "Status" },
      ],
      list.map((event) => ({
        date: event.date,
        time: event.time,
        title: event.title,
        kind: KIND_LABEL[event.kind],
        lead: event.lead,
        status: event.status,
      })),
    );
    toast.success(`${list.length} event${list.length === 1 ? "" : "s"} exported`);
  };

  const scopedEvents =
    view === "Week" ? filteredWeekEvents : view === "Day" ? dayViewEvents : filteredMonthEvents;

  /* ---- create / edit event ---- */
  const openNewEvent = (date?: string) => {
    setEditingCustomId(null);
    setForm(
      defaultEventForm(
        date ?? (view === "Day" ? cursor : today),
        staffOptions.includes(me) ? me : (staffOptions[0] ?? me),
      ),
    );
    setNewOpen(true);
  };

  const openEditCustom = (event: CalEvent) => {
    const metaObj = event.meta;
    const scopeRaw = typeof metaObj["scope"] === "string" ? metaObj["scope"] : "personal";
    const scope = (SCOPES as readonly string[]).includes(scopeRaw)
      ? (scopeRaw as EventForm["scope"])
      : "personal";
    setEditingCustomId(event.customId ?? null);
    setForm({
      mode: "custom",
      title: event.title,
      taskType: "Meeting",
      leadRecordId: "",
      owner: me,
      priority: "Normal",
      date: event.date,
      time: event.time24 || "10:00",
      notes: "",
      description: typeof metaObj["description"] === "string" ? metaObj["description"] : "",
      scope,
      color: typeof metaObj["color"] === "string" ? metaObj["color"] : (CUSTOM_COLORS[0] ?? "#3B82F6"),
    });
    setSelectedEvent(null);
    setNewOpen(true);
  };

  const saveEvent = async () => {
    const title = form.title.trim();
    if (title.length < 2) {
      toast.error("Enter an event title");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      toast.error("Choose a valid date");
      return;
    }
    try {
      if (form.mode === "task") {
        const linkedLead = leadChoices.find((lead) => lead.recordId === form.leadRecordId);
        const dateValue = form.time ? `${form.date}T${form.time}` : form.date;
        await createTask.mutateAsync({
          title,
          type: form.taskType,
          date: dateValue,
          priority: form.priority,
          ...(form.owner && form.owner !== "Unassigned" ? { owner: form.owner } : {}),
          ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
          ...(linkedLead
            ? {
                relatedModule: "leads",
                relatedRecordId: linkedLead.recordId,
                contactPhone: linkedLead.phone,
              }
            : {}),
        });
        if (linkedLead) {
          try {
            await addTimelineEvent.mutateAsync({
              recordId: linkedLead.recordId,
              type: form.taskType === "Meeting" ? "meeting" : "task",
              body: `Event scheduled: ${title} · ${form.date}${form.time ? ` ${to12h(form.time)}` : ""}`,
            });
          } catch {
            /* event is saved; timeline is best effort */
          }
        }
        toast.success("Event added to the calendar");
      } else {
        const payload = {
          title,
          date: form.date,
          time: form.time || null,
          description: form.description.trim(),
          scope: form.scope,
          color: form.color,
        };
        if (editingCustomId) {
          await updateCustomEvent.mutateAsync({ id: editingCustomId, input: payload });
          toast.success("Event updated");
        } else {
          await createCustomEvent.mutateAsync(payload);
          toast.success("Event added to the calendar");
        }
      }
      setNewOpen(false);
      setYm((prev) => {
        const [year, month] = form.date.split("-");
        return { y: Number(year) || prev.y, m: (Number(month) || prev.m + 1) - 1 };
      });
      setCursor(form.date);
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- saved view / filters ---- */
  const clearFilters = () => {
    setQ("");
    setKindFilter("All types");
    setOwnerFilter("All assignees");
    setFromFilter("");
    setToFilter("");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:calendar:saved-view",
      JSON.stringify({ view, quickFilter, kindFilter, ownerFilter, q, fromFilter, toFilter }),
    );
    toast.success("Calendar view saved on this device");
  };

  /* ---- shared event row ---- */
  const eventRow = (e: CalEvent, showDate = false) => (
    <div
      key={e.id}
      role="button"
      tabIndex={0}
      onClick={() => setSelectedEvent(e)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") setSelectedEvent(e);
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left transition-colors hover:bg-muted/50"
    >
      <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{e.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {showDate ? `${e.date} · ` : ""}
          {e.lead} · {e.time}
          {e.status ? ` · ${e.status}` : ""}
        </p>
      </div>
      <Pill tone={KIND_TONE[e.kind]}>{KIND_LABEL[e.kind]}</Pill>
      {e.editable && (
        <Button
          size="sm"
          variant="ghost"
          title="Delete this event"
          aria-label={`Delete ${e.title}`}
          onClick={(event) => {
            event.stopPropagation();
            askDeleteEvent(e);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );

  /* ---- list columns ---- */
  const listCols: ProCol<CalEvent>[] = [
    {
      key: "date",
      label: "Date",
      sortValue: (r) => r.date,
      render: (r) => <span className="text-[13px]">{r.date}</span>,
    },
    {
      key: "time",
      label: "Time",
      sortValue: (r) => r.time24,
      render: (r) => <span className="text-[12px] text-muted-foreground">{r.time}</span>,
    },
    {
      key: "title",
      label: "Event",
      hideable: false,
      sortValue: (r) => r.title,
      render: (r) => (
        <div className="max-w-[280px]">
          <p className="truncate text-[13.5px] font-semibold">{r.title}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">
            {typeof r.meta["description"] === "string" && r.meta["description"]
              ? r.meta["description"]
              : typeof r.meta["agenda"] === "string" && r.meta["agenda"]
                ? r.meta["agenda"]
                : "—"}
          </p>
        </div>
      ),
    },
    {
      key: "lead",
      label: "Assigned / Lead",
      sortValue: (r) => r.lead,
      render: (r) => <span className="text-[13px]">{r.lead}</span>,
    },
    {
      key: "kind",
      label: "Type",
      sortValue: (r) => r.kind,
      render: (r) => <Pill tone={KIND_TONE[r.kind]}>{KIND_LABEL[r.kind]}</Pill>,
    },
    {
      key: "status",
      label: "Status",
      sortValue: (r) => r.status,
      render: (r) =>
        r.status ? (
          <StatusPill v={r.status} />
        ) : (
          <span className="text-[12px] text-muted-foreground">—</span>
        ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
          <Button size="sm" variant="ghost" onClick={() => setSelectedEvent(r)}>
            Open
          </Button>
          {r.editable && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              aria-label={`Delete ${r.title}`}
              onClick={() => askDeleteEvent(r)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const eventLead = (e: CalEvent): LeadInfo | null => {
    const task = e.taskId
      ? (tasksQuery.data?.items ?? []).find((t) => t.id === e.taskId)
      : undefined;
    if (task && task.relatedModule === "leads" && task.relatedRecordId) {
      const direct = leadIndex.byId.get(task.relatedRecordId);
      if (direct) return direct;
    }
    if (e.moduleId === "leads" && e.recordId) {
      const direct = leadIndex.byId.get(e.recordId);
      if (direct) return direct;
    }
    return findLead(leadIndex, {
      phone: task?.contactPhone ?? metaText(e.meta["phone"]),
      name: metaText(e.meta["lead"]) || (e.kind === "deadline" ? e.lead : ""),
      text: `${e.title} ${task?.notes ?? ""}`,
    });
  };

  const activeFilterCount =
    (quickFilter !== QUICK_NONE ? 1 : 0) +
    (kindFilter !== "All types" ? 1 : 0) +
    (ownerFilter !== "All assignees" ? 1 : 0) +
    (fromFilter ? 1 : 0) +
    (toFilter ? 1 : 0);

  return (
    <div>
      <PageHeader
        title="Events Calendar"
        subtitle="Follow-ups, meetings, deadlines, bookings, departures, leave and custom events in one calendar."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={refresh}
              title="Refresh calendar"
              aria-label="Refresh calendar"
            >
              <RefreshCw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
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
              onClick={() => exportEvents(scopedEvents)}
              title="Export visible events"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button size="sm" onClick={() => openNewEvent()}>
              <Plus className="h-4 w-4" />
              New Event
            </Button>
          </>
        }
      />

      {eventsQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading calendar events…</p>
      )}
      {eventsQuery.isError && (
        <p
          role="alert"
          className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Could not load calendar events:{" "}
          {eventsQuery.error instanceof Error ? eventsQuery.error.message : "Please try again."}
        </p>
      )}

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <Toolbar flush>
          <Button variant="outline" size="sm" onClick={goToday}>
            Today
          </Button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => shift(-1)}
              className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80 hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[170px] text-center text-sm font-semibold">{periodLabel}</span>
            <button
              type="button"
              aria-label="Next period"
              onClick={() => shift(1)}
              className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80 hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <SegmentedControl
            options={VIEWS.map((v) => ({ value: v, label: v }))}
            value={view}
            onChange={setView}
          />
          <div className="ml-auto flex flex-wrap items-center gap-3 text-[11px]">
            {(["follow-up", "meeting", "deadline", "booking", "leave", "custom"] as Kind[]).map(
              (kind) => (
                <span key={kind} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "h-2.5 w-2.5 rounded-full",
                      kind === "follow-up"
                        ? "bg-primary"
                        : kind === "meeting"
                          ? "bg-success"
                          : kind === "leave"
                            ? "bg-violet"
                            : kind === "custom"
                              ? "bg-muted-foreground"
                              : "bg-warning",
                    )}
                  />
                  {KIND_LABEL[kind].replace(" / Task", "")}
                </span>
              ),
            )}
          </div>
        </Toolbar>
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 p-3">
          <div className="min-w-[200px] flex-1 sm:max-w-sm">
            <SearchBox
              placeholder="Search event, lead, reason, notes..."
              value={q}
              onChange={setQ}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <NativeSelect
              value={kindFilter}
              onChange={setKindFilter}
              options={["All types", ...KINDS.map((k) => KIND_LABEL[k])]}
            />
            <NativeSelect
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={["All assignees", ...staffOptions]}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline">
                  <Zap className="h-3.5 w-3.5" />
                  Quick{quickFilter !== QUICK_NONE ? ` · ${quickFilter}` : ""}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-96 w-56 overflow-y-auto">
                <DropdownMenuLabel>Quick views</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setQuickFilter(QUICK_NONE)}
                >
                  All events
                  {quickFilter === QUICK_NONE && (
                    <Check className="ml-auto h-3.5 w-3.5 text-primary" />
                  )}
                </DropdownMenuItem>
                {QUICK_VIEWS.map((f) => (
                  <DropdownMenuItem key={f} onClick={() => setQuickFilter(f)}>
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
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </Button>
              }
              onSubmit={(values) => {
                const nextKind = values["Type"] ?? "All";
                setKindFilter(nextKind === "All" ? "All types" : nextKind);
                const nextOwner = values["Assigned To"] ?? "All";
                setOwnerFilter(nextOwner === "All" ? "All assignees" : nextOwner);
                const nextQuick = values["Quick view"] ?? "None";
                setQuickFilter(nextQuick === "All" ? QUICK_NONE : nextQuick);
                setFromFilter(values["From"] ?? "");
                setToFilter(values["To"] ?? "");
              }}
              sections={[
                {
                  title: "Event Filters",
                  fields: [
                    {
                      label: "Type",
                      type: "select",
                      options: ["All", ...KINDS.map((k) => KIND_LABEL[k])],
                      value: kindFilter === "All types" ? "All" : kindFilter,
                    },
                    {
                      label: "Assigned To",
                      type: "select",
                      options: ["All", ...staffOptions],
                      value: ownerFilter === "All assignees" ? "All" : ownerFilter,
                    },
                    {
                      label: "Quick view",
                      type: "select",
                      options: ["None", ...QUICK_VIEWS],
                      value: quickFilter,
                    },
                    { label: "From", type: "date", value: fromFilter },
                    { label: "To", type: "date", value: toFilter },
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
      </div>

      {view === "Month" && (
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-card">
          <div className="grid grid-cols-7 border-b border-border/70 bg-muted/40 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              const dayKeyValue = d ? `${ym.y}-${pad2(ym.m + 1)}-${pad2(d)}` : "";
              const evs = d ? eventsForDay(dayKeyValue) : [];
              const isToday = dayKeyValue === today;
              return (
                <div
                  key={i}
                  className={cn(
                    "min-h-[104px] border-b border-r border-border/60 p-1.5 last:border-r-0",
                    d ? "cursor-pointer hover:bg-muted/30" : "bg-muted/15",
                  )}
                  onClick={() => {
                    if (!d) return;
                    setCursor(dayKeyValue);
                    setDaySheet(dayKeyValue);
                  }}
                >
                  {d && (
                    <>
                      <span
                        className={cn(
                          "inline-grid h-6 w-6 place-items-center rounded-full text-xs font-semibold",
                          isToday ? "bg-primary text-primary-foreground" : "text-foreground",
                        )}
                      >
                        {d}
                      </span>
                      <div className="mt-1 space-y-0.5">
                        {evs.slice(0, 3).map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            title={`${e.time} · ${e.title} · ${KIND_LABEL[e.kind]}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedEvent(e);
                            }}
                            className={cn(
                              "block w-full truncate rounded border px-1 py-0.5 text-left text-[10px] font-medium",
                              KIND_CHIP[e.kind],
                            )}
                          >
                            {e.time24 ? `${e.time}` : ""} {e.title}
                          </button>
                        ))}
                        {evs.length > 3 && (
                          <p className="px-1 text-[10px] font-medium text-muted-foreground">
                            +{evs.length - 3} more
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "Week" && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {weekDates.map((date) => {
            const dayKeyValue = localDayKey(date);
            const evs = filteredWeekEvents.filter((event) => event.date === dayKeyValue);
            const isToday = dayKeyValue === today;
            return (
              <div
                key={dayKeyValue}
                className={cn(
                  "rounded-[20px] border bg-card p-2 shadow-card",
                  isToday ? "border-primary/70" : "border-border/70",
                )}
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{WEEKDAYS[date.getDay()]}</p>
                  <p
                    className={cn(
                      "text-sm font-bold",
                      isToday && "rounded-full bg-primary px-2 py-0.5 text-primary-foreground",
                    )}
                  >
                    {date.getDate()} {MONTHS[date.getMonth()]?.slice(0, 3)}
                  </p>
                </div>
                <div className="space-y-1">
                  {evs.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setSelectedEvent(e)}
                      className={cn(
                        "w-full rounded-md border-l-2 bg-muted/40 p-1.5 text-left hover:bg-muted/70",
                        KIND_BORDER[e.kind],
                      )}
                    >
                      <p className="truncate text-[11px] font-medium">{e.title}</p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {e.time} · {e.lead}
                      </p>
                    </button>
                  ))}
                  {evs.length === 0 && (
                    <p className="py-3 text-center text-[11px] text-muted-foreground">—</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "Day" && (
        <div className="rounded-[20px] border border-border/70 bg-card p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">
              {periodLabel} · {dayViewEvents.length} event{dayViewEvents.length === 1 ? "" : "s"}
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => shift(-1)}
                className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => shift(1)}
                className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="space-y-2">
            {dayViewEvents.map((e) => eventRow(e))}
            {dayViewEvents.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No events scheduled for this day.
              </p>
            )}
          </div>
        </div>
      )}

      {view === "List" && (
        <DataTablePro<CalEvent>
          cols={listCols}
          rows={filteredMonthEvents}
          getRowId={(r) => r.id}
          selectable={false}
          onRowClick={(r) => setSelectedEvent(r)}
          label="calendar events"
          empty="No events match your filters in this period."
        />
      )}

      {view === "Year" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MONTHS.map((m, i) => (
            <button
              key={m}
              onClick={() => {
                setYm({ y: ym.y, m: i });
                setCursor(localDayKey(new Date(ym.y, i, 1)));
                setView("Month");
              }}
              className={cn(
                "rounded-[20px] border border-border/70 bg-card p-4 text-left shadow-card hover:bg-muted/40",
                i === ym.m && "border-primary",
              )}
            >
              <p className="text-sm font-semibold">
                {m} {ym.y}
              </p>
              <p className="mt-1 text-2xl font-bold">{monthlyEventCounts[i] ?? 0}</p>
              <p className="text-xs text-muted-foreground">events</p>
            </button>
          ))}
        </div>
      )}

      {/* Day sheet */}
      <Sheet open={!!daySheet} onOpenChange={(open) => !open && setDaySheet(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[540px]">
          {daySheet &&
            (() => {
              const dayDate = parseDue(daySheet);
              const dayEvents = [...eventsForDay(daySheet)].sort((a, b) => {
                if (!a.time24 && b.time24) return -1;
                if (a.time24 && !b.time24) return 1;
                return a.time24.localeCompare(b.time24);
              });
              const isToday = daySheet === today;
              const kindCounts = KINDS.map((kind) => ({
                kind,
                count: dayEvents.filter((e) => e.kind === kind).length,
              })).filter((item) => item.count > 0);
              return (
                <>
                  <SheetHeader>
                    <div className="flex items-start justify-between gap-3 pr-6">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          {dayDate.toLocaleDateString("en-IN", { weekday: "long" })}
                          {isToday && (
                            <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                              Today
                            </span>
                          )}
                        </p>
                        <SheetTitle className="mt-0.5 text-lg">
                          {dayDate.toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </SheetTitle>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {dayEvents.length} event{dayEvents.length === 1 ? "" : "s"} scheduled on
                          this day
                        </p>
                      </div>
                    </div>
                  </SheetHeader>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => openNewEvent(daySheet)}>
                      <Plus className="h-4 w-4" />
                      Add Event
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCursor(daySheet);
                        setYm({ y: dayDate.getFullYear(), m: dayDate.getMonth() });
                        setView("Day");
                        setDaySheet(null);
                      }}
                    >
                      Open Day View
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={dayEvents.length === 0}
                      onClick={() => exportEvents(dayEvents)}
                    >
                      <Download className="h-4 w-4" />
                      Export
                    </Button>
                  </div>

                  {kindCounts.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {kindCounts.map(({ kind, count }) => (
                        <Pill key={kind} tone={KIND_TONE[kind]}>
                          {KIND_LABEL[kind].replace(" / Task", "")} · {count}
                        </Pill>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 space-y-2.5">
                    {dayEvents.map((e) => {
                      const lead = eventLead(e);
                      const task = e.taskId
                        ? (tasksQuery.data?.items ?? []).find((t) => t.id === e.taskId)
                        : undefined;
                      const person =
                        lead?.name ||
                        metaText(e.meta["lead"]) ||
                        (e.kind === "follow-up" ? "Unlinked follow-up" : e.lead);
                      const phone =
                        task?.contactPhone || lead?.phone || metaText(e.meta["phone"]) || "";
                      const detailBits = [
                        e.kind === "follow-up" ? (task?.type ?? metaText(e.meta["type"])) : "",
                        metaText(e.meta["destination"]),
                        metaText(e.meta["reason"]),
                        metaText(e.meta["mode"]),
                      ].filter(Boolean);
                      const summary =
                        metaText(e.meta["agenda"]) ||
                        metaText(e.meta["description"]) ||
                        metaText(e.meta["notes"]) ||
                        task?.notes ||
                        "";
                      const liveStatus = task
                        ? task.done
                          ? "Completed"
                          : task.state
                        : e.status;
                      const openDetail = () => {
                        setDaySheet(null);
                        setSelectedEvent(e);
                      };
                      return (
                        <div
                          key={e.id}
                          role="button"
                          tabIndex={0}
                          onClick={openDetail}
                          onKeyDown={(ev) => {
                            if (ev.key === "Enter" || ev.key === " ") {
                              ev.preventDefault();
                              openDetail();
                            }
                          }}
                          className={cn(
                            "cursor-pointer rounded-[16px] border border-l-4 border-border/70 bg-card p-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-muted/30",
                            KIND_BAR[e.kind],
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-[64px] shrink-0 text-center">
                              <p
                                className={cn(
                                  "rounded-[10px] px-1.5 py-1 text-[11px] font-bold leading-tight",
                                  e.time24
                                    ? "bg-muted/70 text-foreground"
                                    : "bg-muted/40 text-muted-foreground",
                                )}
                              >
                                {e.time}
                              </p>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {e.title}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Pill tone={KIND_TONE[e.kind]}>{KIND_LABEL[e.kind]}</Pill>
                                {liveStatus && <StatusPill v={liveStatus} />}
                                {task && task.priority !== "Normal" && (
                                  <Pill tone={PRIORITY_TONE[normalizePriority(task.priority)]}>
                                    {task.priority}
                                  </Pill>
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Avatar name={person} size={20} tone="violet" />
                                <span className="truncate">{person}</span>
                                {detailBits.length > 0 && (
                                  <span className="truncate">· {detailBits.join(" · ")}</span>
                                )}
                              </div>
                              {summary && (
                                <p className="mt-1 line-clamp-2 text-[11.5px] text-muted-foreground">
                                  {summary}
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {(phone || lead) && (
                                  <WaCall phone={phone || lead?.phone || ""} name={person} />
                                )}
                                {lead && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2 text-[11px]"
                                    onClick={(ev) => {
                                      ev.stopPropagation();
                                      setDaySheet(null);
                                      openLead(lead.recordId);
                                    }}
                                  >
                                    <Users className="h-3.5 w-3.5" />
                                    Lead
                                  </Button>
                                )}
                                <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                                  View details <ChevronRight className="h-3.5 w-3.5" />
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {dayEvents.length === 0 && (
                      <div className="rounded-[16px] border border-dashed border-border/80 bg-muted/20 px-4 py-10 text-center">
                        <Clock className="mx-auto h-7 w-7 text-muted-foreground/70" />
                        <p className="mt-2 text-sm font-medium text-foreground">
                          No events on this day
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Schedule a follow-up, meeting or personal event for this date.
                        </p>
                        <Button size="sm" className="mt-3" onClick={() => openNewEvent(daySheet)}>
                          <Plus className="h-4 w-4" />
                          Add Event
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
        </SheetContent>
      </Sheet>

      {/* Event detail sheet */}
      {selectedEvent && (
        <EventDetailSheet
          key={selectedEvent.id}
          event={selectedEvent}
          leadIndex={leadIndex}
          leads={leadChoices}
          tasks={tasksQuery.data?.items ?? []}
          onClose={() => setSelectedEvent(null)}
          onOpenLead={(recordId) => openLead(recordId)}
          onEditCustom={openEditCustom}
          onDelete={askDeleteEvent}
          onRefresh={refresh}
        />
      )}

      {/* New / edit event dialog */}
      <Dialog
        open={newOpen}
        onOpenChange={(open) => {
          if (!open) setEditingCustomId(null);
          setNewOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingCustomId
                ? "Edit Calendar Event"
                : form.mode === "task"
                  ? "New Task / Follow-up Event"
                  : "New Personal / Team Event"}
            </DialogTitle>
            <DialogDescription>
              Task events appear on Follow Ups, Tasks and the linked lead&apos;s timeline. Personal
              and team events appear only on the calendar.
            </DialogDescription>
          </DialogHeader>

          {!editingCustomId && (
            <SegmentedControl
              options={[
                { value: "task" as const, label: "Task / Follow-up" },
                { value: "custom" as const, label: "Personal / Team event" },
              ]}
              value={form.mode}
              onChange={(mode) => setForm({ ...form, mode })}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Title *
              <Input
                autoFocus
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={
                  form.mode === "task"
                    ? "Client meeting / follow-up / site visit"
                    : "Team review, holiday, training…"
                }
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Date *
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Time
              <Input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
            </label>

            {form.mode === "task" ? (
              <>
                <label className="space-y-1.5 text-sm">
                  Type
                  <NativeSelect
                    value={form.taskType}
                    onChange={(value) => setForm({ ...form, taskType: value })}
                    options={TASK_TYPES}
                  />
                </label>
                <label className="space-y-1.5 text-sm">
                  Priority
                  <NativeSelect
                    value={form.priority}
                    onChange={(value) =>
                      setForm({ ...form, priority: value as EventForm["priority"] })
                    }
                    options={["Urgent", "High", "Normal", "Low"]}
                  />
                </label>
                <label className="space-y-1.5 text-sm">
                  Linked lead (optional)
                  <select
                    className={SELECT_CLS}
                    value={form.leadRecordId}
                    onChange={(e) => setForm({ ...form, leadRecordId: e.target.value })}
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
                  Assigned to
                  <NativeSelect
                    value={form.owner}
                    onChange={(value) => setForm({ ...form, owner: value })}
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
                    placeholder="What needs to happen, trip details…"
                  />
                </label>
              </>
            ) : (
              <>
                <label className="space-y-1.5 text-sm">
                  Who can see it
                  <select
                    className={SELECT_CLS}
                    value={form.scope}
                    onChange={(e) =>
                      setForm({ ...form, scope: e.target.value as EventForm["scope"] })
                    }
                  >
                    {SCOPES.map((s) => (
                      <option key={s} value={s}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="space-y-1.5 text-sm">
                  <span className="block text-xs font-medium text-muted-foreground">Color</span>
                  <div className="flex items-center gap-2 pt-1.5">
                    {CUSTOM_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Color ${color}`}
                        onClick={() => setForm({ ...form, color })}
                        className={cn(
                          "h-7 w-7 rounded-full border-2",
                          form.color === color ? "border-foreground" : "border-transparent",
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                <label className="space-y-1.5 text-sm sm:col-span-2">
                  Description
                  <textarea
                    rows={3}
                    className={TEXTAREA_CLS}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Details, location, links…"
                  />
                </label>
              </>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setNewOpen(false);
                setEditingCustomId(null);
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={!form.title.trim() || !form.date || createTask.isPending || createCustomEvent.isPending || updateCustomEvent.isPending}
              onClick={() => void saveEvent()}
            >
              {createTask.isPending || createCustomEvent.isPending || updateCustomEvent.isPending
                ? "Saving…"
                : editingCustomId
                  ? "Save Changes"
                  : "Add Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
/* Event detail sheet                                                  */
/* ------------------------------------------------------------------ */

type EventDrawerTab = "Overview" | "Outcome" | "Activity" | "Lead";

function EventDetailSheet({
  event,
  leadIndex,
  leads,
  tasks,
  onClose,
  onOpenLead,
  onEditCustom,
  onDelete,
  onRefresh,
}: {
  event: CalEvent;
  leadIndex: LeadIndex;
  leads: LeadInfo[];
  tasks: TaskDto[];
  onClose: () => void;
  onOpenLead: (recordId: string) => void;
  onEditCustom: (event: CalEvent) => void;
  onDelete: (event: CalEvent) => void;
  onRefresh: () => void;
}) {
  const navigate = useNavigate();
  const updateTask = useUpdateTask();
  const logTaskCall = useLogTaskCall();
  const addTimelineEvent = useAddTimelineEvent();
  const [tab, setTab] = useState<EventDrawerTab>("Overview");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [duration, setDuration] = useState("");
  const [nextAt, setNextAt] = useState("");
  const [completeAfter, setCompleteAfter] = useState(false);

  const task = event.taskId ? (tasks.find((t) => t.id === event.taskId) ?? null) : null;
  const rawLeadId = task?.relatedModule === "leads" ? task.relatedRecordId : null;
  const resolvedLead = rawLeadId
    ? (leadIndex.byId.get(rawLeadId) ?? null)
    : event.moduleId === "leads" && event.recordId
      ? (leadIndex.byId.get(event.recordId) ?? null)
      : findLead(leadIndex, {
          name: metaText(event.meta["lead"]) || (event.kind === "deadline" ? event.lead : ""),
          text: `${event.title} ${task?.notes ?? ""}`,
        });

  const outcomes = outcomesForType(task?.type ?? "");
  const [outcome, setOutcome] = useState<string>(task?.outcome || outcomes[0] || "Completed");

  const moduleId = event.moduleId;
  const modulePath = moduleId ? MODULE_PATH[moduleId] : undefined;
  const hasLinkedRecord =
    !!moduleId && moduleId !== "custom" && moduleId !== "calendar" && !!event.recordId;
  const linkedRecord = useRecord(
    hasLinkedRecord && moduleId ? moduleId : "leads",
    hasLinkedRecord ? (event.recordId ?? undefined) : undefined,
  );
  const timelineQuery = useTimeline(resolvedLead?.recordId);

  const dayValue = task ? task.date.slice(0, 10) : event.date;
  const taskTime24 = /T(\d{2}:\d{2})/.exec(task?.date ?? "")?.[1] ?? "";
  const timeValue = task ? (taskTime24 ? to12h(taskTime24) : "All day") : event.time;
  const liveStatus = task ? (task.done ? "Completed" : task.state) : event.status;
  const phone =
    task?.contactPhone ||
    resolvedLead?.phone ||
    metaText(event.meta["phone"]) ||
    linkedRecord.data?.phone ||
    "";
  const leadName =
    resolvedLead?.name || metaText(event.meta["lead"]) || linkedRecord.data?.name || "";
  const displayName = leadName || event.lead || event.title;
  const recordExtra = linkedRecord.data?.extra ?? {};
  const joinUrl = metaText(recordExtra["joinUrl"]);
  const [newWhen, setNewWhen] = useState(() => `${dayValue}T${taskTime24 || "09:00"}`);

  const patchTask = async (input: Partial<TaskInput>, message: string) => {
    if (!task) return;
    setBusy(true);
    try {
      await updateTask.mutateAsync({ id: task.id, input });
      toast.success(message);
      onRefresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleDone = () =>
    void patchTask(
      { done: !task?.done },
      task?.done ? "Task reopened" : "Task marked complete",
    );

  const moveTo = (days: number) => {
    if (!task) return;
    const when = days === 1 ? "tomorrow" : days === 7 ? "next week" : `in ${days} days`;
    const base = task.date.includes("T") ? task.date : `${task.date}T09:00:00`;
    void patchTask({ date: rescheduleIso(base, days), done: false }, `Moved to ${when}`);
  };

  const applyNewWhen = () => {
    if (!task) return;
    const parsed = new Date(newWhen);
    if (Number.isNaN(parsed.getTime())) {
      toast.error("Choose a valid date and time");
      return;
    }
    void patchTask({ date: parsed.toISOString(), done: false }, "Task rescheduled");
  };

  const linkLead = async (recordId: string) => {
    if (!task) return;
    const lead = leads.find((candidate) => candidate.recordId === recordId);
    if (!lead) return;
    setBusy(true);
    try {
      await updateTask.mutateAsync({
        id: task.id,
        input: {
          relatedModule: "leads",
          relatedRecordId: lead.recordId,
          ...(task.contactPhone ? {} : { contactPhone: lead.phone }),
        },
      });
      toast.success(`Linked to ${lead.name}`);
      onRefresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const saveOutcome = async () => {
    if (!task) return;
    const trimmed = note.trim();
    const minutes = Math.max(0, Math.round(Number(duration) || 0));
    let nextDate: string | undefined;
    if (!completeAfter && nextAt) {
      const parsed = new Date(nextAt);
      if (!Number.isNaN(parsed.getTime())) nextDate = parsed.toISOString();
    }
    setBusy(true);
    try {
      if (task.type === "Call") {
        await logTaskCall.mutateAsync({
          taskId: task.id,
          outcome,
          ...(trimmed ? { notes: trimmed } : {}),
          durationMinutes: minutes,
          ...(nextDate ? { nextDate } : {}),
        });
        if (completeAfter) {
          await updateTask.mutateAsync({ id: task.id, input: { done: true } });
        }
      } else {
        const input: Partial<TaskInput> = {
          outcome,
          ...(trimmed ? { notes: trimmed } : {}),
          ...(completeAfter ? { done: true } : {}),
          ...(nextDate ? { date: nextDate } : {}),
        };
        await updateTask.mutateAsync({ id: task.id, input });
        if (resolvedLead) {
          const eventType =
            task.type === "WhatsApp"
              ? "whatsapp"
              : task.type === "Email"
                ? "email"
                : task.type === "Meeting"
                  ? "meeting"
                  : "call";
          try {
            await addTimelineEvent.mutateAsync({
              recordId: resolvedLead.recordId,
              type: eventType,
              body: `${outcome}${trimmed ? ` — ${trimmed}` : ""}`,
              meta: { taskId: task.id, outcome },
            });
          } catch {
            /* outcome is saved; lead timeline is best effort */
          }
        }
      }
      toast.success(
        `Outcome saved${nextDate ? ` · rescheduled to ${formatDateTime(nextDate)}` : completeAfter ? " · task completed" : ""}`,
      );
      setNote("");
      setDuration("");
      setNextAt("");
      setCompleteAfter(false);
      onRefresh();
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
        value={resolvedLead?.recordId ?? ""}
        onChange={(e) => {
          if (e.target.value) void linkLead(e.target.value);
        }}
        disabled={busy}
      >
        <option value="">
          {resolvedLead ? "Change linked lead…" : "Link a lead…"}
        </option>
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
    { label: "Event", value: event.title },
    { label: "Type", value: <Pill tone={KIND_TONE[event.kind]}>{KIND_LABEL[event.kind]}</Pill> },
    { label: "Status", value: liveStatus ? <StatusPill v={liveStatus} /> : "—" },
    { label: "Date", value: dayValue },
    { label: "Time", value: timeValue },
    { label: "Assigned To", value: event.lead || "Unassigned" },
  ];
  const reference = metaText(event.meta["reference"]);
  if (reference) overviewItems.push({ label: "Reference", value: reference });
  const destination = metaText(event.meta["destination"]);
  if (destination) overviewItems.push({ label: "Destination", value: destination });
  const mode = metaText(event.meta["mode"]);
  if (mode) overviewItems.push({ label: "Mode", value: <Pill tone="blue">{mode}</Pill> });
  const reason = metaText(event.meta["reason"]);
  if (reason) overviewItems.push({ label: "Reason", value: <Pill tone="orange">{reason}</Pill> });
  const endDate = metaText(event.meta["endDate"]);
  if (endDate) overviewItems.push({ label: "End Date", value: endDate });
  const toDate = metaText(event.meta["toDate"]);
  if (toDate) overviewItems.push({ label: "Until", value: toDate });
  const leaveDays = metaText(event.meta["days"]);
  if (leaveDays) overviewItems.push({ label: "Days", value: leaveDays });
  if (event.kind === "custom") {
    const scope = metaText(event.meta["scope"]);
    overviewItems.push({ label: "Visible To", value: SCOPE_LABEL[scope] ?? (scope || "Only me") });
    const color = metaText(event.meta["color"]);
    if (color) {
      overviewItems.push({
        label: "Color",
        value: (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full border border-border"
              style={{ backgroundColor: color }}
            />
            {color}
          </span>
        ),
      });
    }
  }
  if (task) {
    overviewItems.push(
      { label: "Task Type", value: <Pill tone="blue">{task.type}</Pill> },
      {
        label: "Priority",
        value: (
          <Pill tone={PRIORITY_TONE[normalizePriority(task.priority)]}>{task.priority}</Pill>
        ),
      },
      { label: "State", value: <StatusPill v={task.state} /> },
      { label: "Lead", value: resolvedLead?.name || "Not linked" },
      { label: "Phone", value: phone || "—" },
      {
        label: "Outcome",
        value: task.outcome ? (
          <Pill tone={toneFor(task.outcome)}>{task.outcome}</Pill>
        ) : (
          "Not logged yet"
        ),
      },
      { label: "Created", value: `${formatDateTime(task.createdAt)} (${timeAgo(task.createdAt)})` },
    );
  } else if (linkedRecord.data) {
    overviewItems.push(
      { label: "Record", value: linkedRecord.data.name },
      {
        label: "Record Status",
        value: linkedRecord.data.status ? (
          <StatusPill v={linkedRecord.data.status} />
        ) : (
          "—"
        ),
      },
    );
  }

  const notesText =
    task?.notes ||
    metaText(event.meta["notes"]) ||
    metaText(event.meta["description"]) ||
    metaText(event.meta["agenda"]) ||
    "";

  const leadItems: { label: string; value: ReactNode }[] = resolvedLead
    ? [
        { label: "Name", value: resolvedLead.name },
        { label: "Reference", value: resolvedLead.reference || "—" },
        { label: "Phone", value: resolvedLead.phone || "—" },
        { label: "Email", value: resolvedLead.email || "—" },
        { label: "Lead Status", value: <StatusPill v={resolvedLead.status} /> },
        {
          label: "Stage",
          value: <Pill tone={toneFor(resolvedLead.stage)}>{resolvedLead.stage}</Pill>,
        },
        { label: "Source", value: resolvedLead.source },
        { label: "Destination", value: resolvedLead.dest || "—" },
        { label: "Travellers", value: resolvedLead.pax > 0 ? `${resolvedLead.pax} pax` : "—" },
        { label: "Budget", value: resolvedLead.budget > 0 ? inr(resolvedLead.budget) : "—" },
        { label: "Owner", value: resolvedLead.owner },
      ]
    : [];

  const activityItems: TimelineItem[] = [];
  const createdIso = task?.createdAt ?? linkedRecord.data?.createdAt ?? "";
  activityItems.push({
    title: `${KIND_LABEL[event.kind]} created`,
    ...(createdIso ? { time: formatDateTime(createdIso) } : {}),
    description: event.title,
    tone: "blue",
  });
  if (task?.outcome) {
    activityItems.push({
      title: `Outcome logged: ${task.outcome}`,
      ...(task.notes ? { description: task.notes } : {}),
      tone: toneFor(task.outcome),
    });
  }
  if (task?.done) {
    activityItems.push({ title: "Marked completed", tone: "green" });
  }
  if (!task && liveStatus) {
    activityItems.push({
      title: `Current status: ${liveStatus}`,
      tone: toneFor(liveStatus),
    });
  }
  for (const item of timelineQuery.data?.events ?? []) {
    activityItems.push({
      title: activityLabel(item.type),
      ...(item.body ? { description: item.body } : {}),
      time: formatDateTime(item.createdAt),
      tone: activityTone(item.type),
    });
  }

  const tabList = task
    ? ["Overview", "Outcome", "Activity", "Lead"]
    : ["Overview", "Activity", "Lead"];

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
            <Avatar name={displayName} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{event.title}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {dayValue} · {timeValue}
                {event.lead ? ` · ${event.lead}` : ""}
                {leadName ? ` · Lead: ${leadName}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              {liveStatus && <StatusPill v={liveStatus} />}
              <Pill tone={KIND_TONE[event.kind]}>{KIND_LABEL[event.kind]}</Pill>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WaCall phone={phone} name={displayName} />
          <Button
            size="sm"
            variant="outline"
            disabled={!phone.replace(/[^\d+]/g, "")}
            onClick={() => {
              const tel = phone.replace(/[^\d+]/g, "");
              if (tel) window.location.assign(`tel:${tel}`);
            }}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </Button>
          {task && (
            <Button
              size="sm"
              variant={task.done ? "outline" : "default"}
              disabled={busy}
              onClick={toggleDone}
            >
              {task.done ? (
                <Undo2 className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {task.done ? "Reopen" : "Mark Complete"}
            </Button>
          )}
          {task && (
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
          )}
          {event.customId && (
            <Button size="sm" variant="outline" onClick={() => onEditCustom(event)}>
              Edit event
            </Button>
          )}
          {modulePath && moduleId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onClose();
                const recordId = event.recordId;
                if (!recordId) {
                  if (moduleId === "leads") void navigate({ to: "/leads" });
                  else if (modulePath === "/meetings") void navigate({ to: "/meetings" });
                  else if (modulePath === "/deadlines") void navigate({ to: "/deadlines" });
                  else if (modulePath === "/quotations") void navigate({ to: "/quotations" });
                  else void navigate({ to: "/bookings" });
                  return;
                }
                void (async () => {
                  try {
                    await api.get(`/workspace/${moduleId}/records/${recordId}`);
                    if (moduleId === "leads") {
                      void navigate({ to: "/leads/$id", params: { id: recordId } });
                    } else if (modulePath === "/meetings") {
                      void navigate({ to: "/meetings", search: { open: recordId } });
                    } else if (modulePath === "/deadlines") {
                      void navigate({ to: "/deadlines", search: { open: recordId } });
                    } else if (modulePath === "/quotations") {
                      void navigate({ to: "/quotations", search: { open: recordId } });
                    } else {
                      void navigate({ to: "/bookings", search: { open: recordId } });
                    }
                  } catch {
                    toast.error(`${MODULE_NAME[moduleId] ?? "Record"} not found or was deleted`);
                    if (moduleId === "leads") void navigate({ to: "/leads" });
                    else if (modulePath === "/meetings") void navigate({ to: "/meetings" });
                    else if (modulePath === "/deadlines") void navigate({ to: "/deadlines" });
                    else if (modulePath === "/quotations") void navigate({ to: "/quotations" });
                    else void navigate({ to: "/bookings" });
                  }
                })();
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in {MODULE_NAME[moduleId] ?? "module"}
            </Button>
          )}
          {resolvedLead && (
            <Button size="sm" variant="outline" onClick={() => onOpenLead(resolvedLead.recordId)}>
              <Users className="h-3.5 w-3.5" />
              Lead details
            </Button>
          )}
          {event.editable && (
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto text-destructive hover:text-destructive"
              onClick={() => onDelete(event)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>

        <div className="mt-4">
          <TabBar
            tabs={tabList}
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
                Notes &amp; Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {notesText || "No notes added for this event."}
              </p>
            </div>
            {hasLinkedRecord && moduleId !== "leads" && (
              <div className="rounded-[14px] border border-border/70 p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Linked {MODULE_NAME[moduleId ?? ""] ?? "record"}
                </p>
                {linkedRecord.isLoading && (
                  <p className="text-sm text-muted-foreground">Loading linked record…</p>
                )}
                {linkedRecord.data && (
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold">{linkedRecord.data.name}</p>
                    {linkedRecord.data.reference && (
                      <p className="text-xs text-muted-foreground">
                        Ref: {linkedRecord.data.reference}
                      </p>
                    )}
                    {linkedRecord.data.detail && (
                      <p className="text-muted-foreground">{linkedRecord.data.detail}</p>
                    )}
                    {linkedRecord.data.phone && (
                      <p className="text-muted-foreground">Phone: {linkedRecord.data.phone}</p>
                    )}
                    {linkedRecord.data.email && (
                      <p className="text-muted-foreground">Email: {linkedRecord.data.email}</p>
                    )}
                    {linkedRecord.data.destination && (
                      <p className="text-muted-foreground">
                        Destination: {linkedRecord.data.destination}
                      </p>
                    )}
                    {linkedRecord.data.owner && (
                      <p className="text-muted-foreground">Owner: {linkedRecord.data.owner}</p>
                    )}
                    <p className="text-muted-foreground">Status: {linkedRecord.data.status}</p>
                    {joinUrl && (
                      <p>
                        <a
                          className="font-medium text-primary hover:underline"
                          href={joinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Join meeting link
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            {task && (
              <div className="rounded-[14px] border border-border/70 p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Reschedule to a new date &amp; time
                </p>
                <div className="flex flex-wrap items-end gap-2">
                  <Input
                    type="datetime-local"
                    value={newWhen}
                    onChange={(e) => setNewWhen(e.target.value)}
                    className="max-w-[230px]"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || !newWhen}
                    onClick={applyNewWhen}
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Apply
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "Outcome" && task && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {task.type === "Call" ? "Call Outcome" : "Outcome"}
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
              {task.outcome && (
                <p className="mt-2 text-[11.5px] text-muted-foreground">
                  Currently logged:{" "}
                  <span className="font-medium text-foreground">{task.outcome}</span>
                </p>
              )}
            </div>
            {task.type === "Call" && (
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
                Notes from the {task.type === "Call" ? "call" : task.type.toLowerCase()}
              </span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  task.type === "Call" ? "What did the traveller say?" : "What happened on this task?"
                }
                className={TEXTAREA_CLS}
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
                Mark this task complete after saving the outcome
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
                  Moves this task&apos;s due date forward. Leave empty to keep the current
                  date.
                </span>
              </label>
            )}
            <Button className="w-full" disabled={busy} onClick={() => void saveOutcome()}>
              {busy
                ? "Saving…"
                : task.type === "Call"
                  ? "Save call outcome"
                  : "Save outcome"}
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Saves the outcome{" "}
              {resolvedLead
                ? "and adds it to the linked lead's activity timeline."
                : "on this task."}
            </p>
          </div>
        )}

        {tab === "Activity" && (
          <div className="space-y-3">
            {timelineQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Loading lead activity…</p>
            )}
            {!resolvedLead && (
              <p className="text-xs text-muted-foreground">
                {task
                  ? "Link a lead from the Lead tab to see the full conversation history."
                  : "This event has no linked lead activity."}
              </p>
            )}
            <Timeline items={activityItems} />
          </div>
        )}

        {tab === "Lead" && (
          <div className="space-y-4">
            {resolvedLead ? (
              <>
                <DescriptionList items={leadItems} />
                <div className="flex flex-wrap items-center gap-2">
                  <WaCall phone={phone} name={resolvedLead.name} />
                  <Button size="sm" onClick={() => onOpenLead(resolvedLead.recordId)}>
                    <Users className="h-3.5 w-3.5" />
                    Open lead details
                  </Button>
                </div>
                {task && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Change linked lead
                    </p>
                    <div className="max-w-sm">{leadSelect}</div>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  {task
                    ? "This task is not linked to a saved lead. Link one to pull in the traveller's trip details and activity."
                    : moduleId === "leads" && linkedRecord.data
                      ? "The linked lead is not in the loaded lead list."
                      : "This event has no linked lead record."}
                </p>
                {task && <div className="max-w-sm">{leadSelect}</div>}
                {moduleId === "leads" && event.recordId && (
                  <div className="flex flex-wrap items-center gap-2">
                    {linkedRecord.data && (
                      <div className="space-y-0.5 text-sm">
                        <p className="font-semibold">{linkedRecord.data.name}</p>
                        {linkedRecord.data.phone && (
                          <p className="text-xs text-muted-foreground">
                            {linkedRecord.data.phone}
                            {linkedRecord.data.destination
                              ? ` · ${linkedRecord.data.destination}`
                              : ""}
                          </p>
                        )}
                      </div>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (event.recordId) onOpenLead(event.recordId);
                      }}
                    >
                      Open linked lead record
                    </Button>
                  </div>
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
