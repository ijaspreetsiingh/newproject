import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Save,
  Video,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  Empty,
  FilterBar,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  Timeline,
  meta,
  type ProCol,
  type TimelineItem,
  type Tone,
} from "@/components/crm/kit";
import { STAFF } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import { useCreateRecord, useModuleRecords, useUpdateRecord } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { formatDateTime, numericId } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import { downloadCsv } from "@/lib/api/export";
import type { RecordDto } from "@/lib/api/types";

export const Route = createFileRoute("/meetings")({
  head: () =>
    meta(
      "Meetings",
      "Schedule, run and track office, video and on-site meetings with travel leads.",
    ),
  component: Meetings,
});

type Mode = "Office" | "Video" | "Client Place";
type MStatus = "Scheduled" | "Completed" | "Cancelled" | "No-show";

type Meeting = {
  id: number;
  recordId?: string;
  leadRecordId?: string;
  extra?: Record<string, unknown>;
  subject: string;
  lead: string;
  phone: string;
  dest: string;
  mode: Mode;
  day: number;
  date: string;
  dateISO: string;
  time: string;
  duration: number;
  status: MStatus;
  attendees: string;
  agenda: string;
  notes: string;
  host: string;
  outcome: string;
  joinUrl: string;
};

const NAMES = [
  "Tushar Mohan",
  "Aman Khanna",
  "Riya Sethi",
  "Sahil Bansal",
  "Nikita Chopra",
  "Harsh Agarwal",
  "Simran Dutta",
  "Varun Jain",
  "Ishita Grover",
  "Gaurav Sood",
];
const SUBJECTS = [
  "Manali package discussion",
  "Goa itinerary review",
  "Kashmir group quotation",
  "Dubai visa & package call",
  "Kerala houseboat options",
  "Bali honeymoon package",
  "Site visit — office",
  "Final price negotiation",
  "Payment & documents collection",
  "Ladakh road trip briefing",
];
const DESTS = [
  "Manali",
  "Goa",
  "Kashmir",
  "Kerala",
  "Dubai",
  "Bali",
  "Thailand",
  "Ladakh",
  "Shimla",
  "Andaman",
];
const MODES: Mode[] = ["Office", "Video", "Client Place"];
const TIMES = [
  "10:00 AM",
  "11:30 AM",
  "12:00 PM",
  "01:30 PM",
  "02:15 PM",
  "03:20 PM",
  "04:00 PM",
  "05:00 PM",
  "06:30 PM",
  "08:40 PM",
];
const AGENDAS = [
  "Discuss 3N/4D package, hotel options & pricing",
  "Review customised itinerary and inclusions",
  "Group of 12 pax, negotiate per-head price",
  "Explain visa process, documents & timeline",
  "Compare 5-star vs 4-star options",
  "Finalise dates, advance payment & vouchers",
];

const pick = <T,>(a: readonly T[], i: number): T => a[i % a.length] as T;
const to24Hour = (value: string) => {
  const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "09:00";
  let hours = Number(match[1]) % 12;
  if (match[3]?.toUpperCase() === "PM") hours += 12;
  return `${String(hours).padStart(2, "0")}:${match[2]}`;
};
const shiftDay = (value: string, offset: number) => {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
function downloadMeetingCalendar(item: Meeting) {
  const start = new Date(`${item.dateISO}T${to24Hour(item.time)}:00`);
  if (Number.isNaN(start.getTime())) {
    toast.error("Meeting date and time are invalid");
    return;
  }
  const end = new Date(start.getTime() + item.duration * 60_000);
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const escape = (text: string) =>
    text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Travel CRM//Meetings//EN",
    "BEGIN:VEVENT",
    `UID:${item.recordId ?? item.id}@travel-crm`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(item.subject)}`,
    `DESCRIPTION:${escape(`${item.lead} · ${item.agenda}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${item.subject.replace(/[^a-z0-9_-]/gi, "-")}.ics`;
  anchor.click();
  URL.revokeObjectURL(url);
}

const SEED: Meeting[] = Array.from({ length: 28 }, (_, i): Meeting => {
  const status: MStatus =
    i % 7 === 0 ? "Completed" : i % 7 === 1 ? "Cancelled" : i % 7 === 2 ? "No-show" : "Scheduled";
  const day = status === "Scheduled" ? (i % 3 === 0 ? 23 : 24 + (i % 5)) : 14 + (i % 9);
  const host = pick(STAFF, i + 1);
  return {
    id: 9001 + i,
    subject: pick(SUBJECTS, i),
    lead: pick(NAMES, i * 2 + 1),
    phone: `+91 9${String(821456730 + i * 6319).slice(0, 9)}`,
    dest: pick(DESTS, i),
    mode: pick(MODES, i),
    day,
    date: `${String(day).padStart(2, "0")} Nov 2026`,
    dateISO: `2026-11-${String(day).padStart(2, "0")}`,
    time: pick(TIMES, i),
    duration: pick([30, 45, 60, 90], i),
    status,
    attendees: pick(["Client, Spouse", "Client, Friend", "Client only", "Client, Spouse, Kid"], i),
    agenda: pick(AGENDAS, i),
    notes:
      status === "Completed" ? "Client agreed on Manali 3N/4D, advance expected this week." : "",
    host,
    outcome:
      status === "Completed"
        ? "Converted to quotation"
        : status === "No-show"
          ? "Client did not join"
          : "—",
    joinUrl: "https://meet.trevion.app/room/" + (9001 + i),
  };
});

function recordToMeeting(record: RecordDto): Meeting {
  const label = formatDateTime(record.date || record.createdAt);
  const [date = "—", time = "09:00 AM"] = label.split(", ");
  const day = Number(date.slice(0, 2)) || 1;
  const extra = record.extra ?? {};
  const rawMode = extra["mode"];
  const mode: Mode = rawMode === "Video" || rawMode === "Client Place" ? rawMode : "Office";
  const rawStatus = record.status === "No show" ? "No-show" : record.status;
  const status: MStatus =
    rawStatus === "Completed" || rawStatus === "Cancelled" || rawStatus === "No-show"
      ? rawStatus
      : "Scheduled";
  return {
    id: numericId(record.reference || record.id),
    recordId: record.id,
    ...(typeof extra["leadRecordId"] === "string" ? { leadRecordId: extra["leadRecordId"] } : {}),
    extra,
    subject: record.name,
    lead: String(extra["lead"] ?? record.detail ?? record.name),
    phone: record.phone,
    dest: record.destination,
    mode,
    day,
    date,
    dateISO: (record.date || record.createdAt).slice(0, 10),
    time,
    duration: Number(extra["duration"]) || 30,
    status,
    attendees: String(extra["attendees"] ?? "Client only"),
    agenda: String(extra["agenda"] ?? record.detail),
    notes: String(extra["notes"] ?? record.notes),
    host: record.owner || "Unassigned",
    outcome: String(extra["outcome"] ?? "—"),
    joinUrl: String(extra["joinUrl"] ?? ""),
  };
}

const MODE_TONE: Record<Mode, Tone> = { Office: "blue", Video: "violet", "Client Place": "green" };
const MODE_ICON: Record<Mode, typeof Video> = {
  Office: MapPin,
  Video: Video,
  "Client Place": MapPin,
};

const todayKey = () => new Date().toISOString().slice(0, 10);
const TAB_DEFS: { key: string; label: string; fn: (m: Meeting) => boolean }[] = [
  {
    key: "Upcoming",
    label: "Upcoming",
    fn: (m) => m.status === "Scheduled" && m.dateISO > todayKey(),
  },
  { key: "Today", label: "Today", fn: (m) => m.status === "Scheduled" && m.dateISO === todayKey() },
  { key: "Completed", label: "Completed", fn: (m) => m.status === "Completed" },
  { key: "Cancelled", label: "Cancelled", fn: (m) => m.status === "Cancelled" },
  { key: "No-show", label: "No-show", fn: (m) => m.status === "No-show" },
];

function Meetings() {
  const staffOptions = useStaffOptions();
  const meetingRecords = useModuleRecords("meetings", { pageSize: 500 });
  const createMeeting = useCreateRecord("meetings");
  const updateMeeting = useUpdateRecord("meetings");
  const items = useMemo(
    () => (meetingRecords.data?.items ?? []).map(recordToMeeting),
    [meetingRecords.data],
  );
  const [tab, setTab] = useState("Upcoming");
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("All modes");
  const [host, setHost] = useState("All hosts");
  const [schedOpen, setSchedOpen] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [agendaDate, setAgendaDate] = useState(todayKey());

  const tabCounts = TAB_DEFS.map((t) => ({ ...t, count: items.filter(t.fn).length }));
  const activeTabDef = tabCounts.find((t) => t.key === tab) ?? tabCounts[0]!;
  const activeTab = activeTabDef;

  const rows = useMemo(
    () =>
      items
        .filter(activeTab.fn)
        .filter((m) => mode === "All modes" || m.mode === mode)
        .filter((m) => host === "All hosts" || m.host === host)
        .filter((m) =>
          (m.subject + m.lead + m.dest + m.host).toLowerCase().includes(q.toLowerCase()),
        ),
    [items, activeTab, mode, host, q],
  );

  const counts = useMemo(
    () => ({
      upcoming: items.filter((m) => m.status === "Scheduled" && m.dateISO > todayKey()).length,
      today: items.filter((m) => m.status === "Scheduled" && m.dateISO === todayKey()).length,
      completed: items.filter((m) => m.status === "Completed").length,
      cancelled: items.filter((m) => m.status === "Cancelled").length,
      noshow: items.filter((m) => m.status === "No-show").length,
    }),
    [items],
  );

  const setStatus = (id: number, status: MStatus, outcome: string) => {
    const meeting = items.find((item) => item.id === id);
    if (!meeting?.recordId) return;
    updateMeeting.mutate(
      {
        id: meeting.recordId,
        input: {
          status: status === "No-show" ? "No show" : status,
          extra: { ...meeting.extra, outcome },
        },
      },
      {
        onSuccess: () => toast.success(`Meeting marked ${status}`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const create = async (m: Meeting) => {
    const meetingDate = new Date(`${m.dateISO}T${to24Hour(m.time)}:00`);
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
        date: Number.isNaN(meetingDate.getTime())
          ? new Date().toISOString()
          : meetingDate.toISOString(),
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
        },
      });
      if (m.leadRecordId)
        await api.post("/relations", { fromId: m.leadRecordId, toId: record.id, kind: "related" });
      setTab(m.dateISO === todayKey() ? "Today" : "Upcoming");
      toast.success(`Meeting "${m.subject}" scheduled with ${m.lead}`);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  const cols: ProCol<Meeting>[] = [
    {
      key: "subject",
      label: "Subject",
      render: (m) => (
        <div className="max-w-[240px]">
          <p className="truncate font-medium">{m.subject}</p>
          <p className="truncate text-xs text-muted-foreground">{m.agenda}</p>
        </div>
      ),
      sortValue: (m) => m.subject,
    },
    {
      key: "lead",
      label: "Lead",
      render: (m) => (
        <div className="flex items-center gap-2">
          <Avatar name={m.lead} size={28} tone="violet" />
          <div className="min-w-0">
            <p className="truncate font-medium">{m.lead}</p>
            <p className="text-xs text-muted-foreground">{m.dest}</p>
          </div>
        </div>
      ),
      sortValue: (m) => m.lead,
    },
    {
      key: "mode",
      label: "Mode",
      render: (m) => {
        const Icon = MODE_ICON[m.mode];
        return (
          <Pill tone={MODE_TONE[m.mode]}>
            <Icon className="mr-1 h-3 w-3" />
            {m.mode}
          </Pill>
        );
      },
      sortValue: (m) => m.mode,
    },
    {
      key: "at",
      label: "Scheduled",
      render: (m) => (
        <div>
          <p className="text-sm">{m.date}</p>
          <p className="text-xs text-muted-foreground">
            {m.time} · {m.duration} min
          </p>
        </div>
      ),
      sortValue: (m) => m.day,
    },
    {
      key: "host",
      label: "Host",
      render: (m) => <Pill tone="violet">{m.host}</Pill>,
      sortValue: (m) => m.host,
    },
    {
      key: "status",
      label: "Status",
      render: (m) => <StatusPill v={m.status} />,
      sortValue: (m) => m.status,
    },
  ];

  const agendaItems = items
    .filter((m) => m.dateISO === agendaDate)
    .sort((a, b) => a.time.localeCompare(b.time));
  const drawerItem = openId !== null ? (items.find((m) => m.id === openId) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="Meeting Manager"
        subtitle={`${counts.today} meetings today · ${counts.upcoming} upcoming · ${counts.completed} completed`}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadCsv(
                  "meetings.csv",
                  [
                    { key: "subject", label: "Subject" },
                    { key: "lead", label: "Lead" },
                    { key: "dateISO", label: "Date" },
                    { key: "time", label: "Time" },
                    { key: "host", label: "Host" },
                    { key: "status", label: "Status" },
                    { key: "agenda", label: "Agenda" },
                  ],
                  rows,
                )
              }
            >
              <Save className="h-4 w-4" />
              Export
            </Button>
            <Button size="sm" onClick={() => setSchedOpen(true)}>
              <Plus className="h-4 w-4" />
              Schedule Meeting
            </Button>
          </>
        }
      />
      {meetingRecords.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">
          Loading meetings saved in your workspace…
        </p>
      )}
      {meetingRecords.isError && (
        <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load meetings from the workspace API.
        </p>
      )}

      <Stats cols={4}>
        <Stat
          label="Today"
          value={counts.today}
          sub="23 Nov 2026"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Upcoming"
          value={counts.upcoming}
          sub="Next 7 days"
          icon={<CalendarPlus className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Completed"
          value={counts.completed}
          sub="This month"
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="No-show / Cancelled"
          value={`${counts.noshow} / ${counts.cancelled}`}
          sub="Needs re-engagement"
          icon={<CalendarX className="h-5 w-5" />}
          tone="red"
        />
      </Stats>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar
            tabs={tabCounts.map((t) => `${t.label} (${t.count})`)}
            value={`${activeTab.label} (${activeTab.count})`}
            onChange={(v) => setTab(v.split(" (")[0] ?? "Today")}
            className="mb-0"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 p-2.5">
          <SearchBox placeholder="Search subject, lead, host..." value={q} onChange={setQ} />
          <NativeSelect value={mode} onChange={setMode} options={["All modes", ...MODES]} />
          <NativeSelect value={host} onChange={setHost} options={["All hosts", ...staffOptions]} />
          <div className="ml-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setQ("");
                setMode("All modes");
                setHost("All hosts");
                toast("Filters cleared");
              }}
            >
              Clear all
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <DataTablePro
            cols={cols}
            rows={rows}
            getRowId={(m) => m.id}
            onRowClick={(m) => setOpenId(m.id)}
            label="meetings"
            empty="No meetings match your filters"
          />
        </div>

        <div className="space-y-4">
          <Card
            title="Day Agenda"
            actions={
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setAgendaDate((d) => shiftDay(d, -1))}
                  className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setAgendaDate((d) => shiftDay(d, 1))}
                  className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            }
          >
            <p className="mb-3 text-sm font-semibold">
              {agendaDate} · {agendaItems.length} meeting(s)
            </p>
            <div className="space-y-2">
              {agendaItems.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setOpenId(m.id)}
                  className="w-full rounded-lg border p-2.5 text-left hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">{m.time}</span>
                    <StatusPill v={m.status} />
                  </div>
                  <p className="mt-1 truncate text-sm font-medium">{m.subject}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.lead} · {m.mode}
                  </p>
                </button>
              ))}
              {agendaItems.length === 0 && <Empty text="No meetings on this day" />}
            </div>
          </Card>
        </div>
      </div>

      {schedOpen && <ScheduleMeetingModal onClose={() => setSchedOpen(false)} onCreate={create} />}

      {drawerItem && (
        <MeetingDrawer
          key={drawerItem.id}
          item={drawerItem}
          onClose={() => setOpenId(null)}
          onStatus={(status, outcome) => setStatus(drawerItem.id, status, outcome)}
          onReschedule={(date) => {
            if (!drawerItem.recordId) return;
            updateMeeting.mutate(
              { id: drawerItem.recordId, input: { date: new Date(date).toISOString() } },
              {
                onSuccess: () => toast.success("Meeting rescheduled"),
                onError: (error) => toast.error(errorMessage(error)),
              },
            );
          }}
        />
      )}
    </div>
  );
}

function ScheduleMeetingModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (m: Meeting) => void | Promise<void>;
}) {
  const staffOptions = useStaffOptions();
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const leadOptions = (leadsQuery.data?.items ?? []).filter((row) => row.status !== "Lost");
  const [leadId, setLeadId] = useState("");
  const selectedLead = leadOptions.find((row) => row.id === leadId) ?? leadOptions[0];
  const [subject, setSubject] = useState("");
  const [mode, setMode] = useState<Mode>("Office");
  const [host, setHost] = useState<string>("Unassigned");
  const [when, setWhen] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 60);
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  });
  const [duration, setDuration] = useState("45");
  const [attendees, setAttendees] = useState("Client only");
  const [agenda, setAgenda] = useState("");
  const [reminder, setReminder] = useState("15 minutes before");

  const inputCls =
    "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

  const submit = async () => {
    if (!subject.trim() || !selectedLead) {
      toast.error("Choose a saved lead and enter a meeting subject");
      return;
    }
    const day = Number(when.slice(8, 10)) || 1;
    const selectedDate = new Date(when);
    if (Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
      toast.error("Choose a future meeting date and time");
      return;
    }
    const time = selectedDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    await onCreate({
      id: Date.now(),
      subject,
      lead: selectedLead.name,
      leadRecordId: selectedLead.id,
      phone: selectedLead.phone || "",
      dest: selectedLead.destination || "",
      mode,
      day,
      date: selectedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      dateISO: when.slice(0, 10),
      time,
      duration: Number(duration) || 45,
      status: "Scheduled",
      attendees,
      agenda: agenda || "To be discussed",
      notes: "",
      host,
      outcome: "—",
      joinUrl: "",
    });
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Schedule Meeting</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Lead</span>
            <select
              value={leadId || selectedLead?.id || ""}
              onChange={(e) => setLeadId(e.target.value)}
              className={inputCls}
            >
              <option value="">Choose saved lead</option>
              {leadOptions.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Mode</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className={inputCls}
            >
              {MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Host</span>
            <select value={host} onChange={(e) => setHost(e.target.value)} className={inputCls}>
              {staffOptions.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Subject *</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Manali package discussion"
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Date &amp; Time
            </span>
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Duration (mins)
            </span>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Attendees</span>
            <select
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              className={inputCls}
            >
              {["Client only", "Client, Spouse", "Client, Friend", "Client, Spouse, Kid"].map(
                (a) => (
                  <option key={a}>{a}</option>
                ),
              )}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Reminder</span>
            <select
              value={reminder}
              onChange={(e) => setReminder(e.target.value)}
              className={inputCls}
            >
              {["15 minutes before", "1 hour before", "1 day before"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Agenda</span>
            <textarea
              rows={3}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="What will be discussed?"
              className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() =>
              void submit().catch((error: unknown) => toast.error(errorMessage(error)))
            }
            disabled={leadsQuery.isLoading || !selectedLead}
          >
            Schedule Meeting
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MeetingDrawer({
  item,
  onClose,
  onStatus,
  onReschedule,
}: {
  item: Meeting;
  onClose: () => void;
  onStatus: (status: MStatus, outcome: string) => void;
  onReschedule: (date: string) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [notes, setNotes] = useState(item.notes);
  const [rescheduleAt, setRescheduleAt] = useState(`${item.dateISO}T${to24Hour(item.time)}`);
  const timeline: TimelineItem[] = [
    {
      title: "Meeting scheduled",
      time: item.date,
      tone: "blue",
      description: `Host: ${item.host} · Mode: ${item.mode}`,
    },
    ...(item.status === "Completed"
      ? [{ title: "Completed", time: item.date, tone: "green" as Tone, description: item.outcome }]
      : []),
    ...(item.status === "No-show"
      ? [{ title: "Client no-show", time: item.date, tone: "red" as Tone }]
      : []),
    ...(item.status === "Cancelled"
      ? [{ title: "Cancelled by client", time: item.date, tone: "orange" as Tone }]
      : []),
  ];

  return (
    <Sheet
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-[700px]">
        <SheetHeader>
          <div className="flex items-center gap-3 pr-6">
            <Avatar name={item.lead} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{item.subject}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.lead} · {item.date}, {item.time}
              </p>
            </div>
            <StatusPill v={item.status} />
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap gap-2">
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
          <Button size="sm" onClick={() => onStatus("Completed", "Meeting completed")}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Mark Completed
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onStatus("No-show", "Client did not join")}
          >
            <XCircle className="h-3.5 w-3.5" />
            No-show
          </Button>
        </div>

        <div className="mt-4">
          <TabBar
            tabs={["Overview", "Agenda", "Notes & Outcome", "Activity"]}
            value={tab}
            onChange={setTab}
          />
        </div>

        {tab === "Overview" && (
          <DescriptionList
            items={[
              { label: "Subject", value: item.subject },
              { label: "Lead", value: item.lead },
              { label: "Phone", value: item.phone },
              { label: "Mode", value: <Pill tone={MODE_TONE[item.mode]}>{item.mode}</Pill> },
              { label: "Date", value: item.date },
              { label: "Time", value: `${item.time} · ${item.duration} min` },
              { label: "Host", value: item.host },
              { label: "Attendees", value: item.attendees },
              { label: "Destination", value: item.dest },
              { label: "Outcome", value: item.outcome },
            ]}
          />
        )}

        {tab === "Agenda" && (
          <div className="space-y-3">
            <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Agenda
              </p>
              <p className="mt-1 text-sm">{item.agenda}</p>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Reschedule To
              </span>
              <input
                type="datetime-local"
                value={rescheduleAt}
                onChange={(event) => setRescheduleAt(event.target.value)}
                className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <Button
              className="w-full"
              variant="outline"
              disabled={!item.recordId || !rescheduleAt}
              onClick={() => onReschedule(rescheduleAt)}
            >
              <CalendarClock className="h-4 w-4" />
              Reschedule Meeting
            </Button>
          </div>
        )}

        {tab === "Notes & Outcome" && (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Meeting Notes
              </span>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key points discussed..."
                className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Outcome</span>
              <select className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]">
                {[
                  "Converted to quotation",
                  "Follow up required",
                  "Not interested",
                  "No decision yet",
                ].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <Button
              className="w-full"
              onClick={() => {
                onStatus(item.status, notes || item.outcome);
              }}
            >
              Save Notes
            </Button>
          </div>
        )}

        {tab === "Activity" && <Timeline items={timeline} />}
      </SheetContent>
    </Sheet>
  );
}
