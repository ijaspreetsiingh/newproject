import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plane,
  XCircle,
} from "lucide-react";
import {
  Card,
  PageHeader,
  Pill,
  Stat,
  Stats,
  Toolbar,
  meta,
  type Tone,
} from "@/components/crm/kit";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAttendance, useAttendanceSettings } from "@/lib/api/hooks";

export const Route = createFileRoute("/attendance/calendar")({
  head: () =>
    meta(
      "Attendance Calendar",
      "Month view of daily attendance, check-in/out and status for every employee.",
    ),
  component: AttendanceCalendar,
});

type DayStatus = "Present" | "Absent" | "Half-day" | "Leave" | "Weekend" | "Not marked";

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
const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DOT: Record<DayStatus, string> = {
  Present: "bg-success",
  Absent: "bg-destructive",
  "Half-day": "bg-warning",
  Leave: "bg-violet",
  Weekend: "bg-muted-foreground",
  "Not marked": "bg-muted-foreground/40",
};
const TONE: Record<DayStatus, Tone> = {
  Present: "green",
  Absent: "red",
  "Half-day": "orange",
  Leave: "violet",
  Weekend: "gray",
  "Not marked": "gray",
};
const LEGEND: DayStatus[] = ["Present", "Absent", "Half-day", "Leave", "Weekend", "Not marked"];

type Counts = Record<"Present" | "Absent" | "Half-day" | "Leave", number>;

type AttendanceMonth = { people: Array<{ userId: string; userName: string }>; entries: Array<{ id: string; userId: string; userName: string; date: string; checkIn: string | null; checkOut: string | null; minutes: number; status: string; notes: string }>; approvedLeaves: Array<{ userId: string; fromDate: string; toDate: string }> };

function AttendanceCalendar() {
  const [emp, setEmp] = useState("All Staff");
  const [currentMonth, setCurrentMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const monthIdx = currentMonth.getMonth();
  const year = currentMonth.getFullYear();
  const [day, setDay] = useState<number | null>(null);
  const attendanceQuery = useAttendance("month", { month: `${year}-${String(monthIdx + 1).padStart(2, "0")}` });
  const attendanceSettings = useAttendanceSettings();
  const workingDays = attendanceSettings.data?.workingDays ?? ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const isWeekend = (date: Date) => !workingDays.includes(date.toLocaleDateString("en-US", { weekday: "short" }));
  const attendance = attendanceQuery.data as AttendanceMonth | undefined;
  const staff = attendance?.people ?? [];
  const statusFor = (userId: string, date: Date): DayStatus => {
    const dateString = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    if (isWeekend(date)) return "Weekend";
    const row = attendance?.entries.find((entry) => entry.userId === userId && entry.date === dateString);
    if (row) return (row.status === "Half day" ? "Half-day" : row.status) as DayStatus;
    if (attendance?.approvedLeaves.some((leave) => leave.userId === userId && leave.fromDate <= dateString && leave.toDate >= dateString)) return "Leave";
    return "Not marked";
  };
  const dayCounts = (d: number): Counts => {
    const c: Counts = { Present: 0, Absent: 0, "Half-day": 0, Leave: 0 };
    staff.forEach((person) => { const value = statusFor(person.userId, new Date(year, monthIdx, d)); if (value === "Present" || value === "Absent" || value === "Half-day" || value === "Leave") c[value] += 1; });
    return c;
  };

  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = new Date(year, monthIdx, 1).getDay();
  const monthLabel = `${MONTHS[monthIdx] ?? ""} ${year}`;
  const allStaff = emp === "All Staff";
  const selectedPerson = staff.find((person) => person.userName === emp);

  let present = 0;
  let absent = 0;
  let half = 0;
  let leave = 0;
  const staffToScan = allStaff ? staff : selectedPerson ? [selectedPerson] : [];
  staffToScan.forEach((person) => {
    for (let d = 1; d <= daysInMonth; d++) {
      const s = statusFor(person.userId, new Date(year, monthIdx, d));
      if (s === "Present") present += 1;
      else if (s === "Absent") absent += 1;
      else if (s === "Half-day") half += 1;
      else if (s === "Leave") leave += 1;
    }
  });

  const dateLabel = day !== null ? `${day} ${MONTHS[monthIdx] ?? ""} ${year}` : "";
  const dayStatus: DayStatus | null =
    day !== null && !allStaff && selectedPerson ? statusFor(selectedPerson.userId, new Date(year, monthIdx, day)) : null;

  const changeMonth = (delta: number) => {
    setCurrentMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
    setDay(null);
  };

  return (
    <div>
      <PageHeader
        title="Attendance Calendar"
        subtitle="Month view of attendance, check-in/out and status for every employee."
      />
      <Toolbar>
        <select
          value={emp}
          onChange={(e) => {
            setEmp(e.target.value);
            setDay(null);
          }}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          <option>All Staff</option>
          {staff.map((s) => (
            <option key={s.userId}>{s.userName}</option>
          ))}
        </select>
        <div className="flex items-center gap-1 rounded-[10px] border border-input bg-card">
          <button
            onClick={() => changeMonth(-1)}
            className="grid h-9 w-9 place-items-center text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] px-2 text-center text-sm font-medium">{monthLabel}</span>
          <button
            onClick={() => changeMonth(1)}
            className="grid h-9 w-9 place-items-center text-muted-foreground hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {LEGEND.map((l) => (
            <span key={l} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn("h-2.5 w-2.5 rounded-full", DOT[l])} />
              {l}
            </span>
          ))}
        </div>
      </Toolbar>

      <Stats>
        <Stat
          label="Present Days"
          value={present}
          sub={allStaff ? "across all staff" : emp}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Absent Days"
          value={absent}
          sub={allStaff ? "across all staff" : emp}
          icon={<XCircle className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Half Days"
          value={half}
          sub={allStaff ? "across all staff" : emp}
          icon={<Clock className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Leaves"
          value={leave}
          sub={allStaff ? "across all staff" : emp}
          icon={<Plane className="h-5 w-5" />}
          tone="violet"
        />
      </Stats>

      <Card title={`Attendance · ${monthLabel}`} actions={<Pill tone="blue">{emp}</Pill>}>
        <div className="grid grid-cols-7 gap-2">
          {WEEK_DAYS.map((w) => (
            <div key={w} className="text-center text-xs font-semibold text-muted-foreground">
              {w}
            </div>
          ))}
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`blank-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
            if (allStaff) {
              const c = dayCounts(d);
              const weekend = isWeekend(new Date(year, monthIdx, d));
              const ratio = staff.length ? c.Present / staff.length : 0;
              const dot = weekend
                ? DOT.Weekend
                : ratio >= 0.8
                  ? DOT.Present
                  : ratio >= 0.5
                    ? DOT["Half-day"]
                    : DOT.Absent;
              return (
                <button
                  key={d}
                  onClick={() => setDay(d)}
                  className="rounded-lg border p-2 text-left transition-colors hover:border-primary"
                >
                  <span className="text-xs font-semibold">{d}</span>
                  <div className="mt-1 flex items-center gap-1">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", dot)} />
                    <span className="truncate text-[10px] text-muted-foreground">
                      {weekend ? "Weekend" : `${c.Present}/${staff.length} present`}
                    </span>
                  </div>
                </button>
              );
            }
            const s = selectedPerson ? statusFor(selectedPerson.userId, new Date(year, monthIdx, d)) : "Not marked";
            return (
              <button
                key={d}
                onClick={() => setDay(d)}
                className="rounded-lg border p-2 text-left transition-colors hover:border-primary"
              >
                <span className="text-xs font-semibold">{d}</span>
                <div className="mt-1 flex items-center gap-1">
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", DOT[s])} />
                  <span className="truncate text-[10px] text-muted-foreground">{s}</span>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Sheet
        open={day !== null}
        onOpenChange={(o) => {
          if (!o) setDay(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              <span className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                {dateLabel} · {emp}
              </span>
            </SheetTitle>
          </SheetHeader>
          {day !== null &&
            (allStaff ? (
              <AllStaffDay day={day} monthIdx={monthIdx} year={year} dateLabel={dateLabel} staff={staff} statusFor={statusFor} workingDays={workingDays} />
            ) : (
              <EmployeeDay
                employee={emp}
                day={day}
                dateLabel={dateLabel}
                label={dayStatus ?? "Present"}
                entry={selectedPerson ? attendance?.entries.find((entry) => entry.userId === selectedPerson.userId && entry.date === `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`) : undefined}
              />
            ))}
        </SheetContent>
      </Sheet>
      {attendanceQuery.isLoading && <p className="mt-3 text-xs text-muted-foreground">Loading attendance records…</p>}
      {attendanceQuery.isError && <p className="mt-3 text-xs text-destructive">{attendanceQuery.error instanceof Error ? attendanceQuery.error.message : "Could not load attendance."}</p>}
    </div>
  );
}

function EmployeeDay({
  employee,
  day,
  dateLabel,
  label,
  entry,
}: {
  employee: string;
  day: number;
  dateLabel: string;
  label: DayStatus;
  entry: AttendanceMonth["entries"][number] | undefined;
}) {
  const weekend = label === "Weekend";
  const fmt = (value: string | null | undefined) => value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
  const rows: { label: string; value: string }[] = [
    { label: "Check-in", value: weekend ? "—" : fmt(entry?.checkIn) },
    { label: "Check-out", value: weekend ? "—" : fmt(entry?.checkOut) },
    { label: "Total Hours", value: weekend || !entry ? "—" : `${Math.floor(entry.minutes / 60)}h ${entry.minutes % 60}m` },
    { label: "Status", value: label },
  ];
  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3">
        <div>
          <p className="text-sm font-medium">{employee}</p>
          <p className="text-xs text-muted-foreground">{dateLabel}</p>
        </div>
        <Pill tone={TONE[label]}>{label}</Pill>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {rows.map((r) => (
          <div key={r.label} className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">{r.label}</p>
            <p className="text-sm font-semibold">{r.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AllStaffDay({
  day,
  monthIdx,
  year,
  dateLabel,
  staff,
  statusFor,
  workingDays,
}: {
  day: number;
  monthIdx: number;
  year: number;
  dateLabel: string;
  staff: AttendanceMonth["people"];
  statusFor: (userId: string, date: Date) => DayStatus;
  workingDays: string[];
}) {
  const isWeekend = (date: Date) => !workingDays.includes(date.toLocaleDateString("en-US", { weekday: "short" }));
  const weekend = isWeekend(new Date(year, monthIdx, day));
  const c: Counts = { Present: 0, Absent: 0, "Half-day": 0, Leave: 0 };
  const present: string[] = [];
  const absent: string[] = [];
  const half: string[] = [];
  const leave: string[] = [];
  staff.forEach((person) => {
    const s = statusFor(person.userId, new Date(year, monthIdx, day));
    if (s === "Present") { present.push(person.userName); c.Present += 1; }
    else if (s === "Absent") { absent.push(person.userName); c.Absent += 1; }
    else if (s === "Half-day") { half.push(person.userName); c["Half-day"] += 1; }
    else if (s === "Leave") { leave.push(person.userName); c.Leave += 1; }
  });
  const cards: { label: string; value: number; tone: Tone }[] = [
    { label: "Present", value: c.Present, tone: "green" },
    { label: "Absent", value: c.Absent, tone: "red" },
    { label: "Half-day", value: c["Half-day"], tone: "orange" },
    { label: "Leave", value: c.Leave, tone: "violet" },
  ];
  const groups: { title: string; names: string[] }[] = [
    { title: "Present Employees", names: present },
    { title: "Absent Employees", names: absent },
    { title: "Half-day Employees", names: half },
    { title: "On Leave", names: leave },
  ];
  return (
    <div className="mt-4 space-y-5">
      <p className="text-sm text-muted-foreground">
        {dateLabel}
        {weekend ? " · Weekend" : ""}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
            <Pill tone={card.tone}>{card.label}</Pill>
            <p className="mt-1 text-lg font-bold">{card.value}</p>
          </div>
        ))}
      </div>
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {g.title}
          </p>
          {g.names.length === 0 ? (
            <p className="text-sm text-muted-foreground">None</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {g.names.map((n) => (
                <Pill key={n} tone="gray">
                  {n}
                </Pill>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
