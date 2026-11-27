import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { d as useCalendarEvents, lt as useRecord } from "./hooks-BX3CM8Hn.mjs";
import { In as ChevronRight, Ln as ChevronLeft, On as Clock, dt as Phone } from "../_libs/lucide-react.mjs";
import { A as SheetTrigger, D as SheetContent, E as Sheet, O as SheetHeader, R as Toolbar, S as Pill, k as SheetTitle, x as PageHeader } from "./kit-DUwfeiWe.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/calendar-BxqOes7Q.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var calendarDay = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
/** Accept both the current API envelope and older/alternate event payload shapes. */
function readCalendarEvents(payload) {
	if (Array.isArray(payload)) return payload.filter(isEventObject);
	if (!payload || typeof payload !== "object") return [];
	const root = payload;
	const nested = root["data"];
	const rows = [
		root["events"],
		root["items"],
		Array.isArray(nested) ? nested : void 0,
		nested && typeof nested === "object" ? nested["events"] : void 0
	].find(Array.isArray);
	return Array.isArray(rows) ? rows.filter(isEventObject) : [];
}
function isEventObject(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}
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
var WEEKDAYS = [
	"Sun",
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat"
];
var VIEWS = [
	"Month",
	"Week",
	"Day",
	"List",
	"Year"
];
var labelForKind = {
	"follow-up": "Follow-up",
	visit: "Visit / meeting",
	booking: "Booking",
	leave: "Leave",
	departure: "Departure",
	deadline: "Deadline"
};
var toneForKind = {
	"follow-up": "blue",
	visit: "green",
	booking: "orange",
	leave: "violet",
	departure: "orange",
	deadline: "orange"
};
function EventRow({ e, actions, onSelect }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "button",
		tabIndex: 0,
		onClick: () => onSelect?.(e),
		onKeyDown: (event) => {
			if (event.key === "Enter" || event.key === " ") onSelect?.(e);
		},
		className: "flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left transition-colors hover:bg-muted/50",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-4 w-4 text-muted-foreground" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: e.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [
						e.lead,
						" · ",
						e.time
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: toneForKind[e.kind],
				children: labelForKind[e.kind]
			}),
			actions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "ghost",
				disabled: true,
				title: "No phone number is linked to this calendar item",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" })
			})
		]
	});
}
function CalendarPage() {
	const [view, setView] = (0, import_react.useState)("Month");
	const [ym, setYm] = (0, import_react.useState)(() => ({
		y: (/* @__PURE__ */ new Date()).getFullYear(),
		m: (/* @__PURE__ */ new Date()).getMonth()
	}));
	const [day, setDay] = (0, import_react.useState)((/* @__PURE__ */ new Date()).getDate());
	const [selectedEvent, setSelectedEvent] = (0, import_react.useState)(null);
	const linkedRecord = useRecord(selectedEvent?.moduleId ?? "leads", selectedEvent?.recordId ?? void 0);
	const from = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-01`;
	const to = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-${String(new Date(ym.y, ym.m + 1, 0).getDate()).padStart(2, "0")}`;
	const eventsQuery = useCalendarEvents({
		from,
		to
	});
	const yearEventsQuery = useCalendarEvents({
		from: `${ym.y}-01-01`,
		to: `${ym.y}-12-31`
	});
	const liveEvents = readCalendarEvents(eventsQuery.data).flatMap((event, index) => {
		const date = typeof event["date"] === "string" ? event["date"] : "";
		const title = typeof event["title"] === "string" ? event["title"] : "";
		if (!title || !/^\d{4}-\d{2}-\d{2}/.test(date)) return [];
		const kind = event["kind"] === "task" ? "follow-up" : event["kind"] === "deadline" ? "deadline" : event["kind"] === "booking" ? "booking" : event["kind"] === "leave" ? "leave" : event["kind"] === "departure" ? "departure" : "visit";
		return {
			id: typeof event["id"] === "string" ? event["id"] : `calendar-${date}-${index}`,
			date: date.slice(0, 10),
			day: Number(date.slice(8, 10)) || 1,
			time: typeof event["time"] === "string" && event["time"] ? event["time"] : "All day",
			kind,
			lead: typeof event["owner"] === "string" && event["owner"] ? event["owner"] : "—",
			title,
			status: typeof event["status"] === "string" ? event["status"] : void 0,
			moduleId: typeof event["moduleId"] === "string" ? event["moduleId"] : null,
			recordId: typeof event["recordId"] === "string" ? event["recordId"] : null,
			meta: event["meta"] && typeof event["meta"] === "object" ? event["meta"] : void 0
		};
	});
	const displayEvents = eventsQuery.isSuccess ? liveEvents : [];
	const displayListRows = displayEvents;
	const monthlyEventCounts = Array.from({ length: 12 }, (_, month) => (yearEventsQuery.data?.events ?? []).filter((event) => event.date.slice(5, 7) === String(month + 1).padStart(2, "0")).length);
	const goToday = () => {
		setYm({
			y: (/* @__PURE__ */ new Date()).getFullYear(),
			m: (/* @__PURE__ */ new Date()).getMonth()
		});
		setDay((/* @__PURE__ */ new Date()).getDate());
		setView("Month");
	};
	const shift = (n) => setYm((p) => {
		const m = p.m + n;
		return {
			y: p.y + Math.floor(m / 12),
			m: (m % 12 + 12) % 12
		};
	});
	const firstDay = new Date(ym.y, ym.m, 1).getDay();
	const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
	const cells = [];
	for (let i = 0; i < firstDay; i++) cells.push(null);
	for (let d = 1; d <= daysInMonth; d++) cells.push(d);
	while (cells.length % 7 !== 0) cells.push(null);
	const selectedDate = new Date(ym.y, ym.m, day);
	const weekStart = new Date(selectedDate);
	weekStart.setDate(weekStart.getDate() - weekStart.getDay());
	const weekDates = Array.from({ length: 7 }, (_, index) => {
		const date = new Date(weekStart);
		date.setDate(weekStart.getDate() + index);
		return date;
	});
	const weekEventsQuery = useCalendarEvents({
		from: calendarDay(weekDates[0]),
		to: calendarDay(weekDates[6])
	});
	const eventsForDate = (date) => {
		const key = calendarDay(date);
		return (date.getMonth() === ym.m && date.getFullYear() === ym.y ? displayEvents : (weekEventsQuery.data?.events ?? []).flatMap((event, index) => {
			if (!event.title || !/^\d{4}-\d{2}-\d{2}/.test(event.date)) return [];
			const kind = event["kind"];
			const eventKind = kind === "task" ? "follow-up" : kind === "deadline" ? "deadline" : kind === "booking" ? "booking" : kind === "leave" ? "leave" : kind === "departure" ? "departure" : "visit";
			const time = event["time"];
			const owner = event["owner"];
			return [{
				id: event.id || `week-${index}`,
				date: event.date.slice(0, 10),
				day: Number(event.date.slice(8, 10)),
				time: typeof time === "string" && time ? time : "All day",
				kind: eventKind,
				lead: typeof owner === "string" && owner ? owner : "—",
				title: event.title,
				status: typeof event["status"] === "string" ? event["status"] : void 0,
				moduleId: typeof event["moduleId"] === "string" ? event["moduleId"] : null,
				recordId: typeof event["recordId"] === "string" ? event["recordId"] : null
			}];
		})).filter((event) => event.date === key);
	};
	const eventsFor = (d) => eventsForDate(new Date(ym.y, ym.m, d));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Events Calendar",
			subtitle: "Follow-ups, meetings, bookings, departures and approved leave in one calendar."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "outline",
				size: "sm",
				onClick: goToday,
				children: "Today"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => shift(-1),
						className: "grid h-8 w-8 place-items-center rounded-[10px] border border-border/80",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "min-w-[150px] text-center text-sm font-semibold",
						children: [
							MONTHS[ym.m],
							" ",
							ym.y
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => shift(1),
						className: "grid h-8 w-8 place-items-center rounded-[10px] border border-border/80",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex rounded-full bg-muted/80 p-0.5",
				children: VIEWS.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setView(v),
					className: cn("rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors", view === v ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-muted-foreground hover:text-foreground"),
					children: v
				}, v))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ml-auto flex items-center gap-4 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-primary" }), "Follow-up"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-success" }), "Visit / Meeting"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "hidden items-center gap-1.5 md:flex",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-warning" }), "Booking / Departure"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "hidden items-center gap-1.5 md:flex",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-violet" }), "Leave"]
					})
				]
			})
		] }),
		eventsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading calendar events from the backend…"
		}),
		eventsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load calendar events: ", eventsQuery.error instanceof Error ? eventsQuery.error.message : "Please try again."]
		}),
		view === "Month" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-card",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-7 border-b border-border/70 bg-muted/40 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground",
				children: WEEKDAYS.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "py-2",
					children: w
				}, w))
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-7",
				children: cells.map((d, i) => {
					const evs = d ? eventsFor(d) : [];
					const eventCounts = Object.keys(labelForKind).map((kind) => ({
						kind,
						count: evs.filter((event) => event.kind === kind).length
					})).filter((entry) => entry.count > 0);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-h-[96px] border-b border-r border-border/60 p-1.5 last:border-r-0",
						children: d && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "h-full w-full rounded-md p-1 text-left hover:bg-muted/60",
								onClick: () => setDay(d),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("inline-grid h-6 w-6 place-items-center rounded-full text-xs font-semibold", ym.y === (/* @__PURE__ */ new Date()).getFullYear() && ym.m === (/* @__PURE__ */ new Date()).getMonth() && d === (/* @__PURE__ */ new Date()).getDate() ? "bg-primary text-primary-foreground" : "text-foreground"),
									children: d
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1 space-y-0.5",
									children: eventCounts.map(({ kind, count }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: cn("block truncate rounded px-1 py-0.5 text-[10px] font-medium", kind === "follow-up" ? "bg-info-soft text-primary" : kind === "leave" ? "bg-violet-soft text-violet" : kind === "booking" || kind === "departure" ? "bg-warning-soft text-warning" : "bg-success-soft text-success"),
										children: [
											count,
											" ",
											labelForKind[kind],
											count > 1 ? "s" : ""
										]
									}, kind))
								})]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
							className: "w-full overflow-y-auto sm:max-w-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: `${d} ${MONTHS[ym.m]} ${ym.y}` }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 space-y-2",
								children: [evs.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventRow, {
									e,
									actions: true,
									onSelect: setSelectedEvent
								}, e.id)), evs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: "No events scheduled for this day."
								})]
							})]
						})] })
					}, i);
				})
			})]
		}),
		view === "Week" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7",
			children: weekDates.map((date) => {
				const evs = eventsForDate(date);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[20px] border border-border/70 bg-card p-2 shadow-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: WEEKDAYS[date.getDay()]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-bold",
							children: [
								date.getDate(),
								" ",
								MONTHS[date.getMonth()]?.slice(0, 3)
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [evs.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: cn("rounded-md border-l-2 bg-muted/40 p-1.5", e.kind === "follow-up" ? "border-primary" : e.kind === "leave" ? "border-violet" : e.kind === "booking" || e.kind === "departure" ? "border-warning" : "border-success"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[11px] font-medium",
								children: e.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-[10px] text-muted-foreground",
								children: [
									e.time,
									" · ",
									e.lead
								]
							})]
						}, e.id)), evs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-3 text-center text-[11px] text-muted-foreground",
							children: "—"
						})]
					})]
				}, date.toISOString());
			})
		}),
		view === "Day" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[20px] border border-border/70 bg-card p-4 shadow-card",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm font-semibold",
					children: [
						day,
						" ",
						MONTHS[ym.m],
						" ",
						ym.y
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							const date = new Date(ym.y, ym.m, day - 1);
							setYm({
								y: date.getFullYear(),
								m: date.getMonth()
							});
							setDay(date.getDate());
						},
						className: "grid h-8 w-8 place-items-center rounded-[10px] border border-border/80",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							const date = new Date(ym.y, ym.m, day + 1);
							setYm({
								y: date.getFullYear(),
								m: date.getMonth()
							});
							setDay(date.getDate());
						},
						className: "grid h-8 w-8 place-items-center rounded-[10px] border border-border/80",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [eventsFor(day).map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventRow, {
					e,
					actions: true,
					onSelect: setSelectedEvent
				}, e.id)), eventsFor(day).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-6 text-center text-sm text-muted-foreground",
					children: "No events scheduled for this day."
				})]
			})]
		}),
		view === "List" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2",
			children: [displayListRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventRow, {
				e: row,
				onSelect: setSelectedEvent
			}, row.id)), displayListRows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-6 text-center text-sm text-muted-foreground",
				children: "No events scheduled in this period."
			})]
		}),
		view === "Year" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
			children: MONTHS.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: () => {
					setYm({
						y: ym.y,
						m: i
					});
					setView("Month");
				},
				className: cn("rounded-[20px] border border-border/70 bg-card p-4 text-left shadow-card hover:bg-muted/40", i === ym.m && "border-primary"),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm font-semibold",
						children: [
							m,
							" ",
							ym.y
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-2xl font-bold",
						children: monthlyEventCounts[i] ?? 0
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "events"
					})
				]
			}, m))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: !!selectedEvent,
			onOpenChange: (open) => !open && setSelectedEvent(null),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-md",
				children: selectedEvent && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: selectedEvent.title }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
									children: [
										labelForKind[selectedEvent.kind],
										" · ",
										selectedEvent.date,
										" · ",
										selectedEvent.time
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm font-medium",
									children: selectedEvent.title
								}),
								selectedEvent.status && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-xs text-muted-foreground",
									children: ["Status: ", selectedEvent.status]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: ["Assigned to: ", selectedEvent.lead]
								})
							]
						}),
						selectedEvent.recordId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[14px] border border-border/70 p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
									children: "Linked lead / record"
								}),
								linkedRecord.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: "Loading linked record…"
								}),
								linkedRecord.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold",
											children: linkedRecord.data.name
										}),
										linkedRecord.data.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted-foreground",
											children: ["Phone: ", linkedRecord.data.phone]
										}),
										linkedRecord.data.email && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted-foreground",
											children: ["Email: ", linkedRecord.data.email]
										}),
										linkedRecord.data.destination && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted-foreground",
											children: ["Destination: ", linkedRecord.data.destination]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted-foreground",
											children: ["Status: ", linkedRecord.data.status]
										}),
										selectedEvent.moduleId === "leads" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: `/leads/${encodeURIComponent(selectedEvent.recordId)}`,
											className: "mt-2 inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground",
											children: "Open lead details"
										})
									]
								}),
								linkedRecord.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: "This item is not linked to a lead record."
								})
							]
						}),
						!selectedEvent.recordId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "This calendar item has no linked lead record yet."
						})
					]
				})] })
			})
		})
	] });
}
//#endregion
export { CalendarPage as component };
