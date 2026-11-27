import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Percent, Plane, Timer, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Stat, Stats, Toolbar, SearchBox, meta } from "@/components/crm/kit";
import { cn } from "@/lib/utils";
import { useAttendance, useAttendanceSettings } from "@/lib/api/hooks";

export const Route = createFileRoute("/attendance/records")({
  head: () => meta("Attendance Records", "Matrix of monthly attendance status for every employee."),
  component: AttendanceRecords,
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

const LETTER: Record<DayStatus, string> = {
  Present: "P",
  Absent: "A",
  "Half-day": "H",
  Leave: "L",
  Weekend: "W",
  "Not marked": "—",
};
const CELL: Record<DayStatus, string> = {
  Present: "bg-success-soft text-success",
  Absent: "bg-danger-soft text-destructive",
  "Half-day": "bg-warning-soft text-warning",
  Leave: "bg-violet-soft text-violet",
  Weekend: "bg-muted text-muted-foreground",
  "Not marked": "bg-muted/50 text-muted-foreground",
};
const LEGEND: DayStatus[] = ["Present", "Absent", "Half-day", "Leave", "Weekend", "Not marked"];
type AttendanceMonth = { people: Array<{ userId: string; userName: string }>; entries: Array<{ userId: string; date: string; status: string; minutes: number }>; approvedLeaves: Array<{ userId: string; fromDate: string; toDate: string }> };

function timeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

function AttendanceRecords() {
  const [monthDate, setMonthDate] = useState(() => new Date());
  const monthIdx = monthDate.getMonth();
  const year = monthDate.getFullYear();
  const [q, setQ] = useState("");
  const attendanceQuery = useAttendance("month", { month: `${year}-${String(monthIdx + 1).padStart(2, "0")}` });
  const attendanceSettingsQuery = useAttendanceSettings();
  const attendance = attendanceQuery.data as AttendanceMonth | undefined;
  const staff = attendance?.people ?? [];
  const statusFor = (userId: string, day: number): DayStatus => {
    const date = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const weekday = new Date(year, monthIdx, day).getDay();
    if (weekday === 0 || weekday === 6) return "Weekend";
    const row = attendance?.entries.find((entry) => entry.userId === userId && entry.date === date);
    if (row) return (row.status === "Half day" ? "Half-day" : row.status) as DayStatus;
    if (attendance?.approvedLeaves.some((leave) => leave.userId === userId && leave.fromDate <= date && leave.toDate >= date)) return "Leave";
    return "Not marked";
  };

  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const monthLabel = `${MONTHS[monthIdx] ?? ""} ${year}`;

  let presentScore = 0;
  let workDays = 0;
  let leavesTaken = 0;
  const settings = attendanceSettingsQuery.data;
  const shiftStart = settings?.shiftStart ? timeToMinutes(settings.shiftStart) : null;
  const shiftEnd = settings?.shiftEnd ? timeToMinutes(settings.shiftEnd) : null;
  const shiftMinutes = shiftStart === null || shiftEnd === null
    ? null
    : shiftEnd > shiftStart ? shiftEnd - shiftStart : shiftEnd + 24 * 60 - shiftStart;
  for (const person of staff) {
    for (let d = 1; d <= daysInMonth; d++) {
      const s = statusFor(person.userId, d);
      if (s === "Weekend") continue;
      workDays += 1;
      if (s === "Present") {
        presentScore += 1;
      } else if (s === "Half-day") {
        presentScore += 0.5;
      } else if (s === "Leave") {
        leavesTaken += 1;
      }
    }
  }
  const overtimeMin = shiftMinutes === null
    ? null
    : (attendance?.entries ?? []).reduce((sum, entry) => sum + Math.max(0, entry.minutes - shiftMinutes), 0);
  const avgAttendance = workDays > 0 ? Math.round((presentScore / workDays) * 1000) / 10 : 0;
  const overtimeHours = overtimeMin === null ? null : Math.round((overtimeMin / 60) * 10) / 10;

  const filtered = staff.filter((s) => s.userName.toLowerCase().includes(q.toLowerCase()));
  const exportCsv = () => {
    if (!attendance) { toast.error("Attendance data is not loaded yet"); return; }
    const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const rows = [
      ["Employee", ...days.map(String)],
      ...filtered.map((person) => [person.userName, ...days.map((day) => statusFor(person.userId, day))]),
    ];
    const csv = rows.map((row) => row.map((value) => quote(String(value))).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-${year}-${String(monthIdx + 1).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Attendance CSV downloaded");
  };

  return (
    <div>
      <PageHeader
        title="Attendance Records"
        subtitle="Monthly attendance matrix for every employee."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      />

      <Stats>
        <Stat
          label="Total Staff"
          value={staff.length}
          sub="active employees"
          icon={<Users className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Avg Attendance"
          value={`${avgAttendance}%`}
          sub={monthLabel}
          icon={<Percent className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Leaves Taken"
          value={leavesTaken}
          sub="days this month"
          icon={<Plane className="h-5 w-5" />}
          tone="violet"
        />
        <Stat
          label="Overtime Logged"
          value={overtimeHours === null ? "—" : `${overtimeHours} h`}
          sub={overtimeHours === null ? "Configure shift hours to calculate" : "Above configured shift duration"}
          icon={<Timer className="h-5 w-5" />}
          tone="orange"
        />
      </Stats>

      <Toolbar>
        <SearchBox placeholder="Search employee..." value={q} onChange={setQ} />
        <select
          value={monthIdx}
          onChange={(e) => setMonthDate(new Date(year, Number(e.target.value), 1))}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          {MONTHS.map((m, i) => (
            <option key={m} value={i}>
              {m} {year}
            </option>
          ))}
        </select>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {LEGEND.map((l) => (
            <span key={l} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className={cn(
                  "grid h-5 w-5 place-items-center rounded text-[10px] font-bold",
                  CELL[l],
                )}
              >
                {LETTER[l]}
              </span>
              {l}
            </span>
          ))}
        </div>
      </Toolbar>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="sticky left-0 z-10 whitespace-nowrap bg-muted/60 px-3 py-3 text-left font-semibold">
                  Employee
                </th>
                {days.map((d) => (
                  <th key={d} className="px-1 py-3 text-center font-semibold">
                    {String(d).padStart(2, "0")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={days.length + 1}
                    className="px-3 py-10 text-center text-muted-foreground"
                  >
                    No employee found
                  </td>
                </tr>
              )}
              {filtered.map((person) => {
                return (
                  <tr key={person.userId} className="border-t hover:bg-muted/40">
                    <td className="sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-2 font-medium">
                      {person.userName}
                    </td>
                    {days.map((d) => {
                      const s = statusFor(person.userId, d);
                      return (
                        <td key={d} className="px-1 py-2 text-center">
                          <span
                            title={s}
                            className={cn(
                              "inline-grid h-6 w-6 place-items-center rounded text-[11px] font-bold",
                              CELL[s],
                            )}
                          >
                            {LETTER[s]}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {attendanceQuery.isLoading && <p className="mt-3 text-xs text-muted-foreground">Loading attendance records…</p>}
      {attendanceQuery.isError && <p className="mt-3 text-xs text-destructive">{attendanceQuery.error instanceof Error ? attendanceQuery.error.message : "Could not load attendance."}</p>}
    </div>
  );
}
