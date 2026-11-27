import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { i as useAttendance } from "./hooks-BX3CM8Hn.mjs";
import { Fn as CircleCheck, In as ChevronRight, Ln as ChevronLeft, Mn as CircleX, On as Clock, lt as Plane, qn as CalendarDays } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, M as Stat, N as Stats, O as SheetHeader, R as Toolbar, S as Pill, k as SheetTitle, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/attendance.calendar-CsbfJ3X2.js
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
var WEEK_DAYS = [
	"Sun",
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat"
];
var DOT = {
	Present: "bg-success",
	Absent: "bg-destructive",
	"Half-day": "bg-warning",
	Leave: "bg-violet",
	Weekend: "bg-muted-foreground",
	"Not marked": "bg-muted-foreground/40"
};
var TONE = {
	Present: "green",
	Absent: "red",
	"Half-day": "orange",
	Leave: "violet",
	Weekend: "gray",
	"Not marked": "gray"
};
var LEGEND = [
	"Present",
	"Absent",
	"Half-day",
	"Leave",
	"Weekend",
	"Not marked"
];
function AttendanceCalendar() {
	const [emp, setEmp] = (0, import_react.useState)("All Staff");
	const [currentMonth, setCurrentMonth] = (0, import_react.useState)(() => new Date((/* @__PURE__ */ new Date()).getFullYear(), (/* @__PURE__ */ new Date()).getMonth(), 1));
	const monthIdx = currentMonth.getMonth();
	const year = currentMonth.getFullYear();
	const [day, setDay] = (0, import_react.useState)(null);
	const attendanceQuery = useAttendance("month", { month: `${year}-${String(monthIdx + 1).padStart(2, "0")}` });
	const attendance = attendanceQuery.data;
	const staff = attendance?.people ?? [];
	const statusFor = (userId, date) => {
		const dateString = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
		if (date.getDay() === 0 || date.getDay() === 6) return "Weekend";
		const row = attendance?.entries.find((entry) => entry.userId === userId && entry.date === dateString);
		if (row) return row.status === "Half day" ? "Half-day" : row.status;
		if (attendance?.approvedLeaves.some((leave) => leave.userId === userId && leave.fromDate <= dateString && leave.toDate >= dateString)) return "Leave";
		return "Not marked";
	};
	const dayCounts = (d) => {
		const c = {
			Present: 0,
			Absent: 0,
			"Half-day": 0,
			Leave: 0
		};
		staff.forEach((person) => {
			const value = statusFor(person.userId, new Date(year, monthIdx, d));
			if (value === "Present" || value === "Absent" || value === "Half-day" || value === "Leave") c[value] += 1;
		});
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
	(allStaff ? staff : selectedPerson ? [selectedPerson] : []).forEach((person) => {
		for (let d = 1; d <= daysInMonth; d++) {
			const s = statusFor(person.userId, new Date(year, monthIdx, d));
			if (s === "Present") present += 1;
			else if (s === "Absent") absent += 1;
			else if (s === "Half-day") half += 1;
			else if (s === "Leave") leave += 1;
		}
	});
	const dateLabel = day !== null ? `${day} ${MONTHS[monthIdx] ?? ""} ${year}` : "";
	const dayStatus = day !== null && !allStaff && selectedPerson ? statusFor(selectedPerson.userId, new Date(year, monthIdx, day)) : null;
	const changeMonth = (delta) => {
		setCurrentMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
		setDay(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Attendance Calendar",
			subtitle: "Month view of attendance, check-in/out and status for every employee."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
				value: emp,
				onChange: (e) => {
					setEmp(e.target.value);
					setDay(null);
				},
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "All Staff" }), staff.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: s.userName }, s.userId))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1 rounded-[10px] border border-input bg-card",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => changeMonth(-1),
						className: "grid h-9 w-9 place-items-center text-muted-foreground hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "min-w-[140px] px-2 text-center text-sm font-medium",
						children: monthLabel
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => changeMonth(1),
						className: "grid h-9 w-9 place-items-center text-muted-foreground hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ml-auto flex flex-wrap items-center gap-3",
				children: LEGEND.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-1.5 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("h-2.5 w-2.5 rounded-full", DOT[l]) }), l]
				}, l))
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Present Days",
				value: present,
				sub: allStaff ? "across all staff" : emp,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Absent Days",
				value: absent,
				sub: allStaff ? "across all staff" : emp,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-5 w-5" }),
				tone: "red"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Half Days",
				value: half,
				sub: allStaff ? "across all staff" : emp,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-5 w-5" }),
				tone: "orange"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Leaves",
				value: leave,
				sub: allStaff ? "across all staff" : emp,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
				tone: "violet"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: `Attendance · ${monthLabel}`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: emp
			}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-7 gap-2",
				children: [
					WEEK_DAYS.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-center text-xs font-semibold text-muted-foreground",
						children: w
					}, w)),
					Array.from({ length: firstDow }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {}, `blank-${i}`)),
					Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
						if (allStaff) {
							const c = dayCounts(d);
							const weekend = new Date(year, monthIdx, d).getDay() % 6 === 0;
							const ratio = staff.length ? c.Present / staff.length : 0;
							const dot = weekend ? DOT.Weekend : ratio >= .8 ? DOT.Present : ratio >= .5 ? DOT["Half-day"] : DOT.Absent;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setDay(d),
								className: "rounded-lg border p-2 text-left transition-colors hover:border-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold",
									children: d
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-1 flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("h-2 w-2 shrink-0 rounded-full", dot) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate text-[10px] text-muted-foreground",
										children: weekend ? "Weekend" : `${c.Present}/${staff.length} present`
									})]
								})]
							}, d);
						}
						const s = selectedPerson ? statusFor(selectedPerson.userId, new Date(year, monthIdx, d)) : "Not marked";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setDay(d),
							className: "rounded-lg border p-2 text-left transition-colors hover:border-primary",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold",
								children: d
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("h-2 w-2 shrink-0 rounded-full", DOT[s]) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate text-[10px] text-muted-foreground",
									children: s
								})]
							})]
						}, d);
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: day !== null,
			onOpenChange: (o) => {
				if (!o) setDay(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-4 w-4 text-primary" }),
						dateLabel,
						" · ",
						emp
					]
				}) }) }), day !== null && (allStaff ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AllStaffDay, {
					day,
					monthIdx,
					year,
					dateLabel,
					staff,
					statusFor
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeeDay, {
					employee: emp,
					day,
					dateLabel,
					label: dayStatus ?? "Present",
					entry: selectedPerson ? attendance?.entries.find((entry) => entry.userId === selectedPerson.userId && entry.date === `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`) : void 0
				}))]
			})
		}),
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
function EmployeeDay({ employee, day, dateLabel, label, entry }) {
	const weekend = label === "Weekend";
	const fmt = (value) => value ? new Date(value).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit"
	}) : "—";
	const rows = [
		{
			label: "Check-in",
			value: weekend ? "—" : fmt(entry?.checkIn)
		},
		{
			label: "Check-out",
			value: weekend ? "—" : fmt(entry?.checkOut)
		},
		{
			label: "Total Hours",
			value: weekend || !entry ? "—" : `${Math.floor(entry.minutes / 60)}h ${entry.minutes % 60}m`
		},
		{
			label: "Status",
			value: label
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium",
				children: employee
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: dateLabel
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: TONE[label],
				children: label
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-2 gap-3",
			children: rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-muted p-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: r.label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold",
					children: r.value
				})]
			}, r.label))
		})]
	});
}
function AllStaffDay({ day, monthIdx, year, dateLabel, staff, statusFor }) {
	const weekend = new Date(year, monthIdx, day).getDay() % 6 === 0;
	const c = {
		Present: 0,
		Absent: 0,
		"Half-day": 0,
		Leave: 0
	};
	const present = [];
	const absent = [];
	const half = [];
	const leave = [];
	staff.forEach((person) => {
		const s = statusFor(person.userId, new Date(year, monthIdx, day));
		if (s === "Present") {
			present.push(person.userName);
			c.Present += 1;
		} else if (s === "Absent") {
			absent.push(person.userName);
			c.Absent += 1;
		} else if (s === "Half-day") {
			half.push(person.userName);
			c["Half-day"] += 1;
		} else if (s === "Leave") {
			leave.push(person.userName);
			c.Leave += 1;
		}
	});
	const cards = [
		{
			label: "Present",
			value: c.Present,
			tone: "green"
		},
		{
			label: "Absent",
			value: c.Absent,
			tone: "red"
		},
		{
			label: "Half-day",
			value: c["Half-day"],
			tone: "orange"
		},
		{
			label: "Leave",
			value: c.Leave,
			tone: "violet"
		}
	];
	const groups = [
		{
			title: "Present Employees",
			names: present
		},
		{
			title: "Absent Employees",
			names: absent
		},
		{
			title: "Half-day Employees",
			names: half
		},
		{
			title: "On Leave",
			names: leave
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted-foreground",
				children: [dateLabel, weekend ? " · Weekend" : ""]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-3",
				children: cards.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: card.tone,
						children: card.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-lg font-bold",
						children: card.value
					})]
				}, card.label))
			}),
			groups.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
				children: g.title
			}), g.names.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "None"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-1.5",
				children: g.names.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					tone: "gray",
					children: n
				}, n))
			})] }, g.title))
		]
	});
}
//#endregion
export { AttendanceCalendar as component };
