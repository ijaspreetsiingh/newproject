import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Columns3,
  Download,
  Filter,
  KanbanSquare,
  LayoutList,
  MapPin,
  MoreHorizontal,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  UserPlus,
  Users,
  Video,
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
  useCreateRecord,
  useDeleteRecord,
  useTimeline,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import type { RecordDto } from "@/lib/api/types";
import { useStaffOptions } from "@/lib/staff";
import {
  activityLabel,
  activityTone,
  buildLeadIndex,
  daysFromToday,
  findLead,
  leadFromRecord,
  leadOptionLabel,
  localDayKey,
  pad2,
  parseDue,
  toLocalInput,
  todayKey,
  type LeadIndex,
  type LeadInfo,
} from "@/lib/lead-index";

export const Route = createFileRoute("/meetings")({
  validateSearch: (search: Record<string, unknown>): { open?: string } => {
    const open = typeof search["open"] === "string" && search["open"] ? search["open"] : undefined;
    return open ? { open } : {};
  },
  head: () =>
    meta(
      "Meetings",
      "Schedule, run and track office, video and on-site meetings with travel leads.",
    ),
  component: Meetings,
});

/* ------------------------------------------------------------------ */
/* Constants & row model                                               */
/* ------------------------------------------------------------------ */

type Mode = "Office" | "Video" | "Client Place";
type MStatus = "Scheduled" | "Completed" | "Cancelled" | "No-show";

const MODES: readonly Mode[] = ["Office", "Video", "Client Place"];
const MSTATUSES: readonly MStatus[] = ["Scheduled", "Completed", "No-show", "Cancelled"];
const STATE_ORDER: Record<MStatus, number> = {
  Scheduled: 0,
  Completed: 1,
  "No-show": 2,
  Cancelled: 3,
};
const MODE_TONE: Record<Mode, Tone> = { Office: "blue", Video: "violet", "Client Place": "green" };
const MODE_ICON: Record<Mode, typeof Video> = {
  Office: MapPin,
  Video: Video,
  "Client Place": MapPin,
};

const OUTCOME_OPTIONS = [
  "No outcome yet",
  "Converted to quotation",
  "Follow up required",
  "Not interested",
  "No decision yet",
  "Rescheduled",
  "Client no-show",
];

const QUICK_VIEWS = [
  "My meetings",
  "Today",
  "This week",
  "Video meetings",
  "No lead linked",
  "No outcome yet",
];
const QUICK_NONE = "None";
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type MeetingRow = {
  id: string;
  recordId: string;
  reference: string;
  subject: string;
  lead: string;
  leadRecordId: string | null;
  leadInfo: LeadInfo | null;
  phone: string;
  dest: string;
  mode: Mode;
  whenIso: string;
  dateISO: string;
  dateLabel: string;
  time24: string;
  timeLabel: string;
  duration: number;
  status: MStatus;
  attendees: string;
  agenda: string;
  notes: string;
  host: string;
  outcome: string;
  joinUrl: string;
  reminder: string;
  extra: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

function normalizeStatus(raw: string): MStatus {
  if (raw === "No show" || raw === "No-show") return "No-show";
  if (raw === "Completed" || raw === "Cancelled") return raw;
  return "Scheduled";
}

function statusToApi(status: MStatus): string {
  return status === "No-show" ? "No show" : status;
}

function toDate(value: string): Date {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function recordToMeeting(record: RecordDto, index: LeadIndex): MeetingRow {
  const extra = record.extra ?? {};
  const when = toDate(record.date || record.createdAt);
  const rawMode = extra["mode"];
  const mode: Mode = rawMode === "Video" || rawMode === "Client Place" ? rawMode : "Office";
  const rawLead = typeof extra["lead"] === "string" ? extra["lead"] : "";
  const rawLeadId = typeof extra["leadRecordId"] === "string" ? extra["leadRecordId"] : null;
  const leadInfo = findLead(index, {
    recordId: rawLeadId,
    phone: record.phone,
    name: rawLead || record.detail || record.name,
  });
  const time24 = `${pad2(when.getHours())}:${pad2(when.getMinutes())}`;
  return {
    id: record.id,
    recordId: record.id,
    reference: record.reference || "",
    subject: record.name || "Untitled meeting",
    lead: rawLead || leadInfo?.name || record.detail || "Unnamed lead",
    leadRecordId: leadInfo?.recordId ?? rawLeadId,
    leadInfo,
    phone: record.phone || leadInfo?.phone || "",
    dest: record.destination || leadInfo?.dest || "",
    mode,
    whenIso: when.toISOString(),
    dateISO: localDayKey(when),
    dateLabel: `${pad2(when.getDate())} ${MONTHS[when.getMonth()] ?? ""} ${when.getFullYear()}`,
    time24,
    timeLabel: when.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    duration: Number(extra["duration"]) || 30,
    status: normalizeStatus(record.status),
    attendees: String(extra["attendees"] ?? "Client only"),
    agenda: String(extra["agenda"] ?? record.detail ?? ""),
    notes: String(extra["notes"] ?? record.notes ?? ""),
    host: record.owner || "Unassigned",
    outcome: String(extra["outcome"] ?? ""),
    joinUrl: String(extra["joinUrl"] ?? ""),
    reminder: String(extra["reminder"] ?? "15 minutes before"),
    extra,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function rescheduleMeetingIso(row: MeetingRow, days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  const current = parseDue(row.whenIso);
  if (!Number.isNaN(current.getTime())) {
    target.setHours(current.getHours(), current.getMinutes(), 0, 0);
  } else {
    target.setHours(10, 0, 0, 0);
  }
  return target.toISOString();
}

function downloadMeetingCalendar(row: MeetingRow) {
  const start = new Date(row.whenIso);
  if (Number.isNaN(start.getTime())) {
    toast.error("Meeting date and time are invalid");
    return;
  }
  const end = new Date(start.getTime() + row.duration * 60_000);
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const escape = (text: string) =>
    text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const location = row.mode === "Video" ? row.joinUrl : row.mode === "Office" ? "Office" : row.dest;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Travel CRM//Meetings//EN",
    "BEGIN:VEVENT",
    `UID:${row.recordId}@travel-crm`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(row.subject)}`,
    `DESCRIPTION:${escape(
      `${row.lead} · ${row.agenda}${row.joinUrl ? `\nJoin: ${row.joinUrl}` : ""}`,
    )}`,
    ...(location ? [`LOCATION:${escape(location)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${row.subject.replace(/[^a-z0-9_-]/gi, "-")}.ics`;
  anchor.click();
  URL.revokeObjectURL(url);
  toast.success("Calendar invite downloaded");
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function Meetings() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions([me]);
  const meetingRecords = useAllModuleRecords("meetings");
  const leadsQuery = useAllModuleRecords("leads");
  const createMeeting = useCreateRecord("meetings");
  const updateMeeting = useUpdateRecord("meetings");
  const deleteMeeting = useDeleteRecord("meetings");
  const addTimelineEvent = useAddTimelineEvent();

  const leadRecords = useMemo(() => leadsQuery.data?.items ?? [], [leadsQuery.data]);
  const leads = useMemo<LeadInfo[]>(() => leadRecords.map(leadFromRecord), [leadRecords]);
  const leadChoices = useMemo(
    () => [...leads].sort((a, b) => a.name.localeCompare(b.name)),
    [leads],
  );
  const leadIndex = useMemo(() => buildLeadIndex(leads), [leads]);
  const items = useMemo(
    () => (meetingRecords.data?.items ?? []).map((record) => recordToMeeting(record, leadIndex)),
    [meetingRecords.data, leadIndex],
  );

  useEffect(() => {
    if (!search.open || meetingRecords.isLoading || meetingRecords.isFetching) return;
    const target = items.find((meeting) => meeting.recordId === search.open);
    if (target) {
      setOpenState({ id: target.recordId, tab: "Overview" });
      return;
    }
    if (meetingRecords.isSuccess) {
      toast.error("Meeting not found or was deleted");
      void navigate({ to: "/meetings", search: {}, replace: true });
    }
  }, [search.open, items, meetingRecords.isLoading, meetingRecords.isFetching, meetingRecords.isSuccess, navigate]);

  /* ---- view / filter state ---- */
  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [mode, setMode] = useState("All modes");
  const [host, setHost] = useState("All hosts");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  /* ---- dialogs / drawers ---- */
  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [schedOpen, setSchedOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  const today = todayKey();

  /* Restore the last saved view on this device (same convention as Follow Ups). */
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:meetings:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["tab"] === "string") setTab(saved["tab"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["mode"] === "string") setMode(saved["mode"]);
      if (typeof saved["host"] === "string") setHost(saved["host"]);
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
    const defs: { key: string; label: string; fn: (m: MeetingRow) => boolean }[] = [
      { key: "All", label: "All meetings", fn: () => true },
      {
        key: "Upcoming",
        label: "Upcoming",
        fn: (m) => m.status === "Scheduled" && m.dateISO > today,
      },
      { key: "Today", label: "Today", fn: (m) => m.status === "Scheduled" && m.dateISO === today },
      { key: "Completed", label: "Completed", fn: (m) => m.status === "Completed" },
      { key: "Cancelled", label: "Cancelled", fn: (m) => m.status === "Cancelled" },
      { key: "No-show", label: "No-show", fn: (m) => m.status === "No-show" },
    ];
    return defs.map((def) => ({ ...def, count: items.filter(def.fn).length }));
  }, [items, today]);

  const activeTab = tabDefs.find((t) => t.key === tab) ?? tabDefs[0]!;

  const rows = useMemo(() => {
    const query = deferredQ.trim().toLowerCase();
    return items
      .filter(activeTab.fn)
      .filter((m) => mode === "All modes" || m.mode === mode)
      .filter((m) => host === "All hosts" || m.host === host)
      .filter((m) => !from || m.dateISO >= from)
      .filter((m) => !to || m.dateISO <= to)
      .filter((m) => {
        if (quickFilter === "My meetings") return m.host === me;
        if (quickFilter === "Today") return m.dateISO === today && m.status !== "Cancelled";
        if (quickFilter === "This week") {
          const diff = daysFromToday(m.dateISO);
          return diff >= 0 && diff <= 7 && m.status === "Scheduled";
        }
        if (quickFilter === "Video meetings") return m.mode === "Video";
        if (quickFilter === "No lead linked") return !m.leadRecordId;
        if (quickFilter === "No outcome yet") return !m.outcome;
        return true;
      })
      .filter((m) => {
        if (!query) return true;
        return [
          m.subject,
          m.lead,
          m.phone,
          m.dest,
          m.host,
          m.agenda,
          m.notes,
          m.outcome,
          m.attendees,
          m.reference,
          m.leadInfo?.status ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => {
        if (
          activeTab.key === "Completed" ||
          activeTab.key === "Cancelled" ||
          activeTab.key === "No-show"
        ) {
          return b.whenIso.localeCompare(a.whenIso);
        }
        const diff = STATE_ORDER[a.status] - STATE_ORDER[b.status];
        return diff !== 0 ? diff : a.whenIso.localeCompare(b.whenIso);
      });
  }, [items, activeTab, mode, host, from, to, quickFilter, me, today, deferredQ]);

  /* ---- mutations (written to the records API, then re-read) ---- */
  const patchMeeting = async (
    row: MeetingRow,
    input: Parameters<typeof updateMeeting.mutateAsync>[0]["input"],
    message: string,
  ) => {
    try {
      await updateMeeting.mutateAsync({ id: row.recordId, input });
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const setStatus = async (row: MeetingRow, status: MStatus, outcome?: string) => {
    const nextOutcome =
      outcome ?? (status === "No-show" ? "Client no-show" : row.outcome || status);
    await patchMeeting(
      row,
      {
        status: statusToApi(status),
        ...(status === "Completed" || status === "No-show" || status === "Cancelled"
          ? { extra: { ...row.extra, outcome: nextOutcome } }
          : {}),
      },
      status === "Completed"
        ? "Meeting marked completed"
        : status === "No-show"
          ? "Meeting marked no-show"
          : status === "Cancelled"
            ? "Meeting cancelled"
            : "Meeting reopened",
    );
  };

  const bulkStatus = async (ids: string[], status: MStatus) => {
    const targets = items.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) =>
          updateMeeting.mutateAsync({
            id: row.recordId,
            input: {
              status: statusToApi(status),
              extra: {
                ...row.extra,
                outcome: status === "No-show" ? "Client no-show" : row.outcome || status,
              },
            },
          }),
        ),
      );
      toast.success(
        `${targets.length} meeting${targets.length > 1 ? "s" : ""} marked ${status.toLowerCase()}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reassign = async (ids: string[], staff: string) => {
    const targets = items.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) =>
          updateMeeting.mutateAsync({ id: row.recordId, input: { owner: staff } }),
        ),
      );
      toast.success(
        staff === "Unassigned"
          ? `${targets.length} meeting${targets.length > 1 ? "s" : ""} unassigned`
          : `${targets.length} meeting${targets.length > 1 ? "s" : ""} reassigned to ${staff}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const moveToDays = async (ids: string[], days: number) => {
    const targets = items.filter((row) => ids.includes(row.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((row) =>
          updateMeeting.mutateAsync({
            id: row.recordId,
            input: {
              date: rescheduleMeetingIso(row, days),
              ...(row.status === "Cancelled" || row.status === "No-show"
                ? { status: "Scheduled" }
                : {}),
            },
          }),
        ),
      );
      const when = days === 1 ? "tomorrow" : days === 7 ? "next week" : `in ${days} days`;
      toast.success(`${targets.length} meeting${targets.length > 1 ? "s" : ""} moved to ${when}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteMeeting.mutateAsync(id)));
      toast.success(`${ids.length} meeting${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDelete = (ids: string[], label: string) => {
    if (!ids.length) return;
    setConfirmDelete({
      title: `Delete ${ids.length > 1 ? `${ids.length} meetings` : "meeting"}?`,
      description: `"${label}" will be removed permanently. This cannot be undone.`,
      run: () => remove(ids),
    });
  };

  const exportRows = (list: MeetingRow[]) => {
    if (!list.length) {
      toast.error("No meetings to export");
      return;
    }
    downloadCsv(
      "meetings.csv",
      [
        { key: "subject", label: "Subject" },
        { key: "lead", label: "Lead" },
        { key: "phone", label: "Phone" },
        { key: "mode", label: "Mode" },
        { key: "dateISO", label: "Date" },
        { key: "time24", label: "Time" },
        { key: "duration", label: "Duration (min)" },
        { key: "host", label: "Host" },
        { key: "status", label: "Status" },
        { key: "outcome", label: "Outcome" },
        { key: "agenda", label: "Agenda" },
        { key: "notes", label: "Notes" },
      ],
      list.map((m) => ({
        subject: m.subject,
        lead: m.lead,
        phone: m.phone,
        mode: m.mode,
        dateISO: m.dateISO,
        time24: m.time24,
        duration: m.duration,
        host: m.host,
        status: m.status,
        outcome: m.outcome,
        agenda: m.agenda,
        notes: m.notes,
      })),
    );
    toast.success(`${list.length} meeting${list.length === 1 ? "" : "s"} exported`);
  };

  const create = async (m: MeetingRow) => {
    const meetingDate = new Date(m.whenIso);
    if (Number.isNaN(meetingDate.getTime()) || meetingDate.getTime() <= Date.now()) {
      toast.error("Choose a future meeting date and time");
      return;
    }
    try {
      const record = await createMeeting.mutateAsync({
        name: m.subject,
        detail: m.agenda,
        destination: m.dest,
        owner: m.host,
        date: meetingDate.toISOString(),
        status: "Scheduled",
        phone: m.phone,
        extra: {
          lead: m.lead,
          leadRecordId: m.leadRecordId ?? "",
          mode: m.mode,
          duration: m.duration,
          attendees: m.attendees,
          agenda: m.agenda,
          notes: m.notes,
          outcome: m.outcome,
          joinUrl: m.joinUrl,
          reminder: m.reminder,
        },
      });
      if (m.leadRecordId) {
        try {
          await api.post("/relations", { fromId: m.leadRecordId, toId: record.id, kind: "related" });
        } catch {
          /* relation is best effort */
        }
        try {
          await addTimelineEvent.mutateAsync({
            recordId: m.leadRecordId,
            type: "meeting",
            body: `Meeting scheduled: ${m.subject} · ${formatDateTime(meetingDate.toISOString())}`,
            meta: { mode: m.mode, host: m.host },
          });
        } catch {
          /* meeting is saved; lead timeline is best effort */
        }
      }
      setTab(m.dateISO === todayKey() ? "Today" : "Upcoming");
      toast.success(`Meeting "${m.subject}" scheduled with ${m.lead}`);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  const updateKanban = async (id: string, target: string) => {
    const row = items.find((item) => item.recordId === id);
    if (!row) return;
    const status = target as MStatus;
    if (status === row.status) return;
    try {
      await updateMeeting.mutateAsync({
        id: row.recordId,
        input: {
          status: statusToApi(status),
          ...(status === "No-show"
            ? { extra: { ...row.extra, outcome: "Client no-show" } }
            : {}),
        },
      });
      toast.success(`Meeting moved to ${status}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const linkLead = async (row: MeetingRow, recordId: string) => {
    const lead = leadChoices.find((candidate) => candidate.recordId === recordId);
    if (!lead) return;
    await patchMeeting(
      row,
      {
        phone: lead.phone,
        extra: { ...row.extra, lead: lead.name, leadRecordId: lead.recordId },
      },
      `Linked to ${lead.name}`,
    );
  };

  const saveNotes = async (row: MeetingRow, notes: string, outcome: string) => {
    const trimmed = notes.trim();
    const nextOutcome = outcome === "No outcome yet" ? "" : outcome;
    await patchMeeting(
      row,
      {
        notes: trimmed,
        extra: {
          ...row.extra,
          lead: row.lead,
          leadRecordId: row.leadRecordId ?? "",
          mode: row.mode,
          duration: row.duration,
          attendees: row.attendees,
          agenda: row.agenda,
          notes: trimmed,
          outcome: nextOutcome,
          joinUrl: row.joinUrl,
          reminder: row.reminder,
        },
      },
      "Meeting notes & outcome saved",
    );
  };

  /* ---- columns ---- */
  const cols: ProCol<MeetingRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "subject",
      label: "Subject",
      hideable: false,
      sortValue: (m) => m.subject,
      render: (m) => (
        <div className="max-w-[240px]">
          <p className="truncate text-[13.5px] font-semibold text-foreground">{m.subject}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">
            {m.agenda || "No agenda"}
          </p>
        </div>
      ),
    },
    {
      key: "lead",
      label: "Lead",
      sortValue: (m) => m.lead,
      render: (m) => (
        <div className="flex min-w-[190px] items-center gap-2.5">
          <Avatar name={m.lead} size={32} tone="violet" />
          <div className="min-w-0">
            {m.leadRecordId ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (m.leadRecordId) openLead(m.leadRecordId);
                }}
                className="block max-w-[190px] truncate text-left text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
              >
                {m.lead}
              </button>
            ) : (
              <p className="max-w-[190px] truncate text-[13px] font-semibold text-foreground">
                {m.lead}
              </p>
            )}
            <p className="max-w-[190px] truncate text-[11.5px] text-muted-foreground">
              {m.phone || m.dest || "No contact number"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "mode",
      label: "Mode",
      sortValue: (m) => m.mode,
      render: (m) => {
        const Icon = MODE_ICON[m.mode];
        return (
          <Pill tone={MODE_TONE[m.mode]}>
            <Icon className="mr-1 h-3 w-3" />
            {m.mode}
          </Pill>
        );
      },
    },
    {
      key: "at",
      label: "Scheduled",
      sortValue: (m) => m.whenIso,
      render: (m) => (
        <div className="min-w-[130px]">
          <p className="text-[13px] text-foreground">{m.dateLabel}</p>
          <p className="text-[11.5px] text-muted-foreground">
            {m.timeLabel} · {m.duration} min
          </p>
        </div>
      ),
    },
    {
      key: "host",
      label: "Host",
      sortValue: (m) => m.host,
      render: (m) => (
        <EditableCell
          title="Reassign host"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) =>
            void patchMeeting(
              m,
              { owner: v },
              v === "Unassigned" ? "Meeting unassigned" : `Host changed to ${v}`,
            )
          }
        >
          {m.host === "Unassigned" ? (
            <Pill tone="gray">Unassigned</Pill>
          ) : (
            <Pill tone="violet">{m.host}</Pill>
          )}
        </EditableCell>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortValue: (m) => STATE_ORDER[m.status],
      render: (m) => (
        <EditableCell
          title="Change status"
          options={MSTATUSES}
          onPick={(v) => void setStatus(m, v as MStatus)}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={m.status} />
        </EditableCell>
      ),
    },
    {
      key: "outcome",
      label: "Outcome",
      sortValue: (m) => m.outcome,
      render: (m) =>
        m.outcome ? (
          <Pill tone={toneFor(m.outcome)}>{m.outcome}</Pill>
        ) : (
          <span className="text-[12px] text-muted-foreground">Not logged</span>
        ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (m) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <WaCall phone={m.phone} name={m.lead} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label={`Actions for ${m.subject}`}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Meeting</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: m.recordId, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenState({ id: m.recordId, tab: "Notes" })}>
                Notes &amp; outcome
              </DropdownMenuItem>
              {m.joinUrl && (
                <DropdownMenuItem
                  onClick={() => window.open(m.joinUrl, "_blank", "noopener,noreferrer")}
                >
                  Join meeting link
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => downloadMeetingCalendar(m)}>
                Add to calendar
              </DropdownMenuItem>
              {m.status === "Completed" ? (
                <DropdownMenuItem onClick={() => void setStatus(m, "Scheduled")}>
                  Reopen meeting
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => void setStatus(m, "Completed")}>
                  Mark completed
                </DropdownMenuItem>
              )}
              {m.status !== "No-show" && (
                <DropdownMenuItem onClick={() => void setStatus(m, "No-show")}>
                  Mark no-show
                </DropdownMenuItem>
              )}
              {m.status !== "Cancelled" && (
                <DropdownMenuItem onClick={() => void setStatus(m, "Cancelled")}>
                  Cancel meeting
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void moveToDays([m.recordId], 1)}>
                Reschedule to tomorrow
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void moveToDays([m.recordId], 7)}>
                Reschedule to next week
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => askDelete([m.recordId], m.subject)}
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
            void bulkStatus(idList, "Completed");
            clear();
          }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Completed
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void bulkStatus(idList, "Cancelled");
            clear();
          }}
        >
          <XCircle className="h-3.5 w-3.5" />
          Cancel
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <UserPlus className="h-3.5 w-3.5" />
              Reassign host
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Assign host</DropdownMenuLabel>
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
            <DropdownMenuLabel>Move meetings to</DropdownMenuLabel>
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
            exportRows(items.filter((row) => idList.includes(row.recordId)));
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
            askDelete(idList, `${idList.length} selected meetings`);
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
    setMode("All modes");
    setHost("All hosts");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:meetings:saved-view",
      JSON.stringify({
        view,
        tab,
        q,
        quickFilter,
        mode,
        host,
        from,
        to,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("Meeting view saved on this device");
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
          placeholder="Search subject, lead, phone, host..."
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
                {t.key === "All" ? "All meetings" : t.label}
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
            setTab(values["Status"] ?? "All");
            const nextMode = values["Mode"] ?? "All";
            setMode(nextMode === "All" ? "All modes" : nextMode);
            const nextHost = values["Host"] ?? "All";
            setHost(nextHost === "All" ? "All hosts" : nextHost);
            setFrom(values["From"] ?? "");
            setTo(values["To"] ?? "");
          }}
          sections={[
            {
              title: "Meeting Filters",
              fields: [
                {
                  label: "Status",
                  type: "select",
                  options: ["All", "Upcoming", "Today", "Completed", "Cancelled", "No-show"],
                  value: tab,
                },
                {
                  label: "Mode",
                  type: "select",
                  options: ["All", ...MODES],
                  value: mode === "All modes" ? "All" : mode,
                },
                {
                  label: "Host",
                  type: "select",
                  options: ["All", "Unassigned", ...staffOptions],
                  value: host === "All hosts" ? "All" : host,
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

  const kanbanColumns: KanbanCol[] = [
    { key: "Scheduled", title: "Scheduled", tone: "blue" },
    { key: "Completed", title: "Completed", tone: "green" },
    { key: "No-show", title: "No-show", tone: "orange" },
    { key: "Cancelled", title: "Cancelled", tone: "gray" },
  ];

  const drawerItem = openState
    ? (items.find((m) => m.recordId === openState.id) ?? null)
    : null;

  return (
    <div>
      <PageHeader
        title="Meetings"
        subtitle="Schedule, run and track office, video and on-site meetings with travel leads."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void meetingRecords.refetch();
                void leadsQuery.refetch();
              }}
              title="Refresh meetings"
              aria-label="Refresh meetings"
            >
              <RefreshCw
                className={
                  meetingRecords.isFetching || leadsQuery.isFetching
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
              onClick={() => exportRows(rows)}
              title="Export current list"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button size="sm" onClick={() => setSchedOpen(true)}>
              <Plus className="h-4 w-4" />
              Schedule Meeting
            </Button>
          </>
        }
      />

      {meetingRecords.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading meetings…</p>
      )}
      {meetingRecords.isError && (
        <p className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load meetings from the workspace API.
        </p>
      )}

      <TabBar
        tabs={tabDefs.map((t) => `${t.label} (${t.count})`)}
        value={`${activeTab.label} (${activeTab.count})`}
        onChange={(value) => setTab(value.split(" (")[0] ?? "All")}
        className="mb-4"
      />

      <div className="min-w-0">
        {view === "table" ? (
            <DataTablePro<MeetingRow>
              cols={visibleCols}
              rows={rows}
              getRowId={(m) => m.recordId}
              bulkActions={bulkActions}
              onRowClick={(m) => setOpenState({ id: m.recordId, tab: "Overview" })}
              label="meetings"
              empty="No meetings match your filters."
              toolbar={toolbar}
            />
          ) : (
            <div>
              <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                {toolbar}
              </div>
              <div className="mb-3 text-xs text-muted-foreground">
                Drag a card to change its status. Showing {rows.length} meeting
                {rows.length === 1 ? "" : "s"}.
              </div>
              <KanbanBoard<MeetingRow>
                columns={kanbanColumns}
                items={rows}
                getColumn={(m) => m.status}
                getKey={(m) => m.recordId}
                onMove={(key, to) => void updateKanban(String(key), to)}
                onCardClick={(m) => setOpenState({ id: m.recordId, tab: "Overview" })}
                renderCard={(m) => {
                  const Icon = MODE_ICON[m.mode];
                  return (
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {m.subject}
                        </p>
                        <Pill tone={MODE_TONE[m.mode]}>
                          <Icon className="mr-1 h-3 w-3" />
                          {m.mode}
                        </Pill>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <Avatar name={m.lead} size={20} tone="violet" />
                        <span className="truncate text-[11.5px] text-muted-foreground">
                          {m.lead}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {m.dateLabel} · {m.timeLabel} · {m.duration} min
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <Pill tone="violet">{m.host}</Pill>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {m.outcome || "No outcome"}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
            </div>
        )}
      </div>

      {schedOpen && (
        <ScheduleMeetingModal
          staffOptions={staffOptions}
          leadChoices={leadChoices}
          defaultHost={staffOptions.includes(me) ? me : (staffOptions[0] ?? "Unassigned")}
          onClose={() => setSchedOpen(false)}
          onCreate={create}
        />
      )}

      {drawerItem && openState && (
        <MeetingDrawer
          key={`${drawerItem.recordId}:${openState.tab}`}
          item={drawerItem}
          initialTab={openState.tab}
          leads={leadChoices}
          onClose={() => setOpenState(null)}
          onStatus={(status, outcome) => void setStatus(drawerItem, status, outcome)}
          onReschedule={(iso) =>
            void patchMeeting(drawerItem, { date: iso }, "Meeting rescheduled")
          }
          onQuickReschedule={(days) => void moveToDays([drawerItem.recordId], days)}
          onSaveNotes={(notes, outcome) => void saveNotes(drawerItem, notes, outcome)}
          onLinkLead={(recordId) => void linkLead(drawerItem, recordId)}
          onOpenLead={(recordId) => openLead(recordId)}
          onDelete={() => {
            setOpenState(null);
            askDelete([drawerItem.recordId], drawerItem.subject);
          }}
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
}

/* ------------------------------------------------------------------ */
/* Schedule modal                                                      */
/* ------------------------------------------------------------------ */

function ScheduleMeetingModal({
  staffOptions,
  leadChoices,
  defaultHost,
  onClose,
  onCreate,
}: {
  staffOptions: string[];
  leadChoices: LeadInfo[];
  defaultHost: string;
  onClose: () => void;
  onCreate: (m: MeetingRow) => void | Promise<void>;
}) {
  const [leadId, setLeadId] = useState("");
  const selectedLead = leadChoices.find((lead) => lead.recordId === leadId);
  const [subject, setSubject] = useState("");
  const [mode, setMode] = useState<Mode>("Office");
  const [host, setHost] = useState<string>(defaultHost);
  const [when, setWhen] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 60);
    return toLocalInput(now);
  });
  const [duration, setDuration] = useState("45");
  const [attendees, setAttendees] = useState("Client only");
  const [agenda, setAgenda] = useState("");
  const [notes, setNotes] = useState("");
  const [joinUrl, setJoinUrl] = useState("");
  const [reminder, setReminder] = useState("15 minutes before");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!subject.trim() || !selectedLead) {
      toast.error("Choose a saved lead and enter a meeting subject");
      return;
    }
    const selectedDate = new Date(when);
    if (Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
      toast.error("Choose a future meeting date and time");
      return;
    }
    if (mode === "Video" && joinUrl.trim() && !/^https?:\/\//i.test(joinUrl.trim())) {
      toast.error("Join link must start with http:// or https://");
      return;
    }
    setBusy(true);
    try {
      await onCreate({
        id: `new-${Date.now()}`,
        recordId: `new-${Date.now()}`,
        reference: "",
        subject: subject.trim(),
        lead: selectedLead.name,
        leadRecordId: selectedLead.recordId,
        leadInfo: selectedLead,
        phone: selectedLead.phone || "",
        dest: selectedLead.dest || "",
        mode,
        whenIso: selectedDate.toISOString(),
        dateISO: localDayKey(selectedDate),
        dateLabel: `${pad2(selectedDate.getDate())} ${MONTHS[selectedDate.getMonth()] ?? ""} ${selectedDate.getFullYear()}`,
        time24: `${pad2(selectedDate.getHours())}:${pad2(selectedDate.getMinutes())}`,
        timeLabel: selectedDate.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        duration: Number(duration) || 45,
        status: "Scheduled",
        attendees,
        agenda: agenda.trim() || "To be discussed",
        notes: notes.trim(),
        host,
        outcome: "",
        joinUrl: joinUrl.trim(),
        reminder,
        extra: {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      onClose();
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
          <DialogTitle>Schedule Meeting</DialogTitle>
          <DialogDescription>
            The meeting appears in Calendar and on the linked lead&apos;s activity timeline.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            Lead *
            <select
              value={leadId}
              onChange={(e) => {
                setLeadId(e.target.value);
                const picked = leadChoices.find((lead) => lead.recordId === e.target.value);
                if (picked && !subject.trim()) {
                  setSubject(`Meeting with ${picked.name}`);
                }
              }}
              className={SELECT_CLS}
            >
              <option value="">Choose saved lead</option>
              {leadChoices.map((lead) => (
                <option key={lead.recordId} value={lead.recordId}>
                  {leadOptionLabel(lead)}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            Subject *
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Manali package discussion"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Mode
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className={SELECT_CLS}
            >
              {MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            Host
            <select
              value={host}
              onChange={(e) => setHost(e.target.value)}
              className={SELECT_CLS}
            >
              {(staffOptions.length > 0 ? staffOptions : ["Unassigned"]).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            Date &amp; time *
            <Input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Duration (mins)
            <Input
              type="number"
              min={5}
              max={480}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Attendees
            <select
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              className={SELECT_CLS}
            >
              {["Client only", "Client, Spouse", "Client, Friend", "Client, Spouse, Kid"].map(
                (a) => (
                  <option key={a}>{a}</option>
                ),
              )}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            Reminder
            <select
              value={reminder}
              onChange={(e) => setReminder(e.target.value)}
              className={SELECT_CLS}
            >
              {["15 minutes before", "30 minutes before", "1 hour before", "1 day before"].map(
                (r) => (
                  <option key={r}>{r}</option>
                ),
              )}
            </select>
          </label>
          {mode === "Video" && (
            <label className="block space-y-1.5 text-sm sm:col-span-2">
              Join link (Google Meet / Zoom)
              <Input
                value={joinUrl}
                onChange={(e) => setJoinUrl(e.target.value)}
                placeholder="https://meet.google.com/…"
              />
            </label>
          )}
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            Agenda
            <textarea
              rows={2}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="What will be discussed?"
              className={TEXTAREA_CLS}
            />
          </label>
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            Notes
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anything to prepare before the meeting…"
              className={TEXTAREA_CLS}
            />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={busy || !selectedLead || !subject.trim()}
          >
            {busy ? "Scheduling…" : "Schedule Meeting"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Meeting drawer                                                      */
/* ------------------------------------------------------------------ */

type DrawerTab = "Overview" | "Notes" | "Activity" | "Lead";

function MeetingDrawer({
  item,
  initialTab,
  leads,
  onClose,
  onStatus,
  onReschedule,
  onQuickReschedule,
  onSaveNotes,
  onLinkLead,
  onOpenLead,
  onDelete,
}: {
  item: MeetingRow;
  initialTab: DrawerTab;
  leads: LeadInfo[];
  onClose: () => void;
  onStatus: (status: MStatus, outcome?: string) => void;
  onReschedule: (iso: string) => void;
  onQuickReschedule: (days: number) => void;
  onSaveNotes: (notes: string, outcome: string) => void;
  onLinkLead: (recordId: string) => void;
  onOpenLead: (recordId: string) => void;
  onDelete: () => void;
}) {
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [notes, setNotes] = useState(item.notes);
  const [outcome, setOutcome] = useState(item.outcome || "No outcome yet");
  const [rescheduleAt, setRescheduleAt] = useState(() => toLocalInput(new Date(item.whenIso)));
  const timelineQuery = useTimeline(item.leadRecordId ?? undefined);

  const activityItems: TimelineItem[] = useMemo(() => {
    const list: TimelineItem[] = [
      {
        title: "Meeting scheduled",
        time: formatDateTime(item.createdAt),
        tone: "blue",
        description: `Host: ${item.host} · Mode: ${item.mode} · ${item.dateLabel}, ${item.timeLabel}`,
      },
    ];
    if (item.status === "Completed") {
      list.push({
        title: "Completed",
        time: formatDateTime(item.updatedAt),
        tone: "green",
        ...(item.outcome ? { description: item.outcome } : {}),
      });
    }
    if (item.status === "No-show") {
      list.push({ title: "Client no-show", time: formatDateTime(item.updatedAt), tone: "red" });
    }
    if (item.status === "Cancelled") {
      list.push({
        title: "Meeting cancelled",
        time: formatDateTime(item.updatedAt),
        tone: "orange",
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

  const overviewItems = [
    { label: "Subject", value: item.subject },
    { label: "Status", value: <StatusPill v={item.status} /> },
    { label: "Lead", value: item.lead },
    { label: "Phone", value: item.phone || "—" },
    { label: "Mode", value: <Pill tone={MODE_TONE[item.mode]}>{item.mode}</Pill> },
    { label: "Date", value: item.dateLabel },
    { label: "Time", value: `${item.timeLabel} · ${item.duration} min` },
    { label: "Host", value: item.host },
    { label: "Attendees", value: item.attendees },
    { label: "Destination", value: item.dest || "—" },
    { label: "Reminder", value: item.reminder },
    { label: "Outcome", value: item.outcome || "Not logged yet" },
    { label: "Created", value: `${formatDateTime(item.createdAt)} (${timeAgo(item.createdAt)})` },
  ];

  const leadItems = item.leadInfo
    ? [
        { label: "Name", value: item.leadInfo.name },
        { label: "Reference", value: item.leadInfo.reference || "—" },
        { label: "Phone", value: item.leadInfo.phone || "—" },
        { label: "Email", value: item.leadInfo.email || "—" },
        { label: "Lead Status", value: <StatusPill v={item.leadInfo.status} /> },
        {
          label: "Stage",
          value: <Pill tone={toneFor(item.leadInfo.stage)}>{item.leadInfo.stage}</Pill>,
        },
        { label: "Source", value: item.leadInfo.source },
        { label: "Destination", value: item.leadInfo.dest || "—" },
        { label: "Owner", value: item.leadInfo.owner },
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
            <Avatar name={item.lead} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{item.subject}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.lead} · {item.dateLabel}, {item.timeLabel}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <StatusPill v={item.status} />
              <Pill tone={MODE_TONE[item.mode]}>{item.mode}</Pill>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WaCall phone={item.phone} name={item.lead} />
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
          <Button
            size="sm"
            variant="outline"
            disabled={!item.joinUrl}
            onClick={() => window.open(item.joinUrl, "_blank", "noopener,noreferrer")}
          >
            <Video className="h-3.5 w-3.5" />
            Join Link
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadMeetingCalendar(item)}>
            <CalendarPlus className="h-3.5 w-3.5" />
            Add to Calendar
          </Button>
          <Button size="sm" onClick={() => onStatus("Completed")}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Mark Completed
          </Button>
          <Button size="sm" variant="outline" onClick={() => onStatus("No-show")}>
            <XCircle className="h-3.5 w-3.5" />
            No-show
          </Button>
          {item.status !== "Scheduled" && (
            <Button size="sm" variant="outline" onClick={() => onStatus("Scheduled")}>
              <Undo2 className="h-3.5 w-3.5" />
              Reopen
            </Button>
          )}
          {item.status !== "Cancelled" && (
            <Button size="sm" variant="outline" onClick={() => onStatus("Cancelled")}>
              Cancel
            </Button>
          )}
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
                Agenda
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {item.agenda || "No agenda added."}
              </p>
            </div>
            <div className="rounded-[14px] border border-border/70 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Reschedule to a new date &amp; time
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <input
                  type="datetime-local"
                  value={rescheduleAt}
                  onChange={(e) => setRescheduleAt(e.target.value)}
                  className={`${SELECT_CLS} max-w-[230px]`}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!rescheduleAt}
                  onClick={() => {
                    const parsed = new Date(rescheduleAt);
                    if (Number.isNaN(parsed.getTime())) {
                      toast.error("Choose a valid date and time");
                      return;
                    }
                    onReschedule(parsed.toISOString());
                  }}
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Reschedule
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onQuickReschedule(1)}>
                  Tomorrow
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onQuickReschedule(7)}>
                  Next week
                </Button>
              </div>
            </div>
          </div>
        )}

        {tab === "Notes" && (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Meeting notes
              </span>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key points discussed, next steps…"
                className={TEXTAREA_CLS}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Outcome</span>
              <select
                className={SELECT_CLS}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
              >
                {OUTCOME_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <Button className="w-full" onClick={() => onSaveNotes(notes, outcome)}>
              Save Notes &amp; Outcome
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Notes and outcome are saved on the meeting record. The linked lead&apos;s timeline
              shows the scheduled meeting.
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
            {item.leadInfo ? (
              <>
                <DescriptionList items={leadItems} />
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
                  <div className="min-w-[220px] flex-1">
                    <select
                      className={SELECT_CLS}
                      value={item.leadRecordId ?? ""}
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
                  This meeting is not linked to a saved lead. Link one to pull in the
                  traveller&apos;s trip details and activity.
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
