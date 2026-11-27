import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { a as useAttendanceSettings, i as useAttendance } from "./hooks-BX3CM8Hn.mjs";
import { E as Timer, _t as Percent, lt as Plane, u as Users, xn as Download } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, R as Toolbar, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/attendance.records-C3cpW4jU.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var MONTHS = [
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
	"December"
];
var LETTER = {
	Present: "P",
	Absent: "A",
	"Half-day": "H",
	Leave: "L",
	Weekend: "W",
	"Not marked": "—"
};
var CELL = {
	Present: "bg-success-soft text-success",
	Absent: "bg-danger-soft text-destructive",
	"Half-day": "bg-warning-soft text-warning",
	Leave: "bg-violet-soft text-violet",
	Weekend: "bg-muted text-muted-foreground",
	"Not marked": "bg-muted/50 text-muted-foreground"
};
var LEGEND = [
	"Present",
	"Absent",
	"Half-day",
	"Leave",
	"Weekend",
	"Not marked"
];
function timeToMinutes(value) {
	const match = /^(\d{1,2}):(\d{2})$/.exec(value);
	if (!match) return null;
	const hours = Number(match[1]);
	const minutes = Number(match[2]);
	return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}
function AttendanceRecords() {
	const [monthDate, setMonthDate] = (0, import_react.useState)(() => /* @__PURE__ */ new Date());
	const monthIdx = monthDate.getMonth();
	const year = monthDate.getFullYear();
	const [q, setQ] = (0, import_react.useState)("");
	const attendanceQuery = useAttendance("month", { month: `${year}-${String(monthIdx + 1).padStart(2, "0")}` });
	const attendanceSettingsQuery = useAttendanceSettings();
	const attendance = attendanceQuery.data;
	const staff = attendance?.people ?? [];
	const statusFor = (userId, day) => {
		const date = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
		const weekday = new Date(year, monthIdx, day).getDay();
		if (weekday === 0 || weekday === 6) return "Weekend";
		const row = attendance?.entries.find((entry) => entry.userId === userId && entry.date === date);
		if (row) return row.status === "Half day" ? "Half-day" : row.status;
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
	const shiftMinutes = shiftStart === null || shiftEnd === null ? null : shiftEnd > shiftStart ? shiftEnd - shiftStart : shiftEnd + 1440 - shiftStart;
	for (const person of staff) for (let d = 1; d <= daysInMonth; d++) {
		const s = statusFor(person.userId, d);
		if (s === "Weekend") continue;
		workDays += 1;
		if (s === "Present") presentScore += 1;
		else if (s === "Half-day") presentScore += .5;
		else if (s === "Leave") leavesTaken += 1;
	}
	const overtimeMin = shiftMinutes === null ? null : (attendance?.entries ?? []).reduce((sum, entry) => sum + Math.max(0, entry.minutes - shiftMinutes), 0);
	const avgAttendance = workDays > 0 ? Math.round(presentScore / workDays * 1e3) / 10 : 0;
	const overtimeHours = overtimeMin === null ? null : Math.round(overtimeMin / 60 * 10) / 10;
	const filtered = staff.filter((s) => s.userName.toLowerCase().includes(q.toLowerCase()));
	const exportCsv = () => {
		if (!attendance) {
			toast.error("Attendance data is not loaded yet");
			return;
		}
		const quote = (value) => `"${value.replaceAll("\"", "\"\"")}"`;
		const csv = [["Employee", ...days.map(String)], ...filtered.map((person) => [person.userName, ...days.map((day) => statusFor(person.userId, day))])].map((row) => row.map((value) => quote(String(value))).join(",")).join("\r\n");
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Attendance Records",
			subtitle: "Monthly attendance matrix for every employee.",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: exportCsv,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Staff",
				value: staff.length,
				sub: "active employees",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
				tone: "blue"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Avg Attendance",
				value: `${avgAttendance}%`,
				sub: monthLabel,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Leaves Taken",
				value: leavesTaken,
				sub: "days this month",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
				tone: "violet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Overtime Logged",
				value: overtimeHours === null ? "—" : `${overtimeHours} h`,
				sub: overtimeHours === null ? "Configure shift hours to calculate" : "Above configured shift duration",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "h-5 w-5" }),
				tone: "orange"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search employee...",
				value: q,
				onChange: setQ
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: monthIdx,
				onChange: (e) => setMonthDate(new Date(year, Number(e.target.value), 1)),
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: MONTHS.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
					value: i,
					children: [
						m,
						" ",
						year
					]
				}, m))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ml-auto flex flex-wrap items-center gap-3",
				children: LEGEND.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-1.5 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: cn("grid h-5 w-5 place-items-center rounded text-[10px] font-bold", CELL[l]),
						children: LETTER[l]
					}), l]
				}, l))
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "sticky left-0 z-10 whitespace-nowrap bg-muted/60 px-3 py-3 text-left font-semibold",
						children: "Employee"
					}), days.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "px-1 py-3 text-center font-semibold",
						children: String(d).padStart(2, "0")
					}, d))] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					colSpan: days.length + 1,
					className: "px-3 py-10 text-center text-muted-foreground",
					children: "No employee found"
				}) }), filtered.map((person) => {
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-t hover:bg-muted/40",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-2 font-medium",
							children: person.userName
						}), days.map((d) => {
							const s = statusFor(person.userId, d);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-1 py-2 text-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									title: s,
									className: cn("inline-grid h-6 w-6 place-items-center rounded text-[11px] font-bold", CELL[s]),
									children: LETTER[s]
								})
							}, d);
						})]
					}, person.userId);
				})] })]
			})
		}) }),
		attendanceQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-muted-foreground",
			children: "Loading attendance records…"
		}),
		attendanceQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-destructive",
			children: attendanceQuery.error instanceof Error ? attendanceQuery.error.message : "Could not load attendance."
		})
	] });
}
//#endregion
export { AttendanceRecords as component };
