import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Lt as useUpdateRecord, T as useCreateRecord, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Fn as CircleCheck, Gn as CalendarX, In as ChevronRight, Jn as CalendarClock, Kn as CalendarPlus, Ln as ChevronLeft, Lt as MapPin, Mn as CircleX, Y as Save, Yn as CalendarCheck, l as Video, ot as Plus } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, L as Timeline, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, a as DescriptionList, b as NativeSelect, i as DataTablePro, k as SheetTitle, n as Card, p as Empty, t as Avatar, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as formatDateTime, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/meetings-qAYaE9vG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var NAMES = [
	"Tushar Mohan",
	"Aman Khanna",
	"Riya Sethi",
	"Sahil Bansal",
	"Nikita Chopra",
	"Harsh Agarwal",
	"Simran Dutta",
	"Varun Jain",
	"Ishita Grover",
	"Gaurav Sood"
];
var SUBJECTS = [
	"Manali package discussion",
	"Goa itinerary review",
	"Kashmir group quotation",
	"Dubai visa & package call",
	"Kerala houseboat options",
	"Bali honeymoon package",
	"Site visit — office",
	"Final price negotiation",
	"Payment & documents collection",
	"Ladakh road trip briefing"
];
var DESTS = [
	"Manali",
	"Goa",
	"Kashmir",
	"Kerala",
	"Dubai",
	"Bali",
	"Thailand",
	"Ladakh",
	"Shimla",
	"Andaman"
];
var MODES = [
	"Office",
	"Video",
	"Client Place"
];
var TIMES = [
	"10:00 AM",
	"11:30 AM",
	"12:00 PM",
	"01:30 PM",
	"02:15 PM",
	"03:20 PM",
	"04:00 PM",
	"05:00 PM",
	"06:30 PM",
	"08:40 PM"
];
var AGENDAS = [
	"Discuss 3N/4D package, hotel options & pricing",
	"Review customised itinerary and inclusions",
	"Group of 12 pax, negotiate per-head price",
	"Explain visa process, documents & timeline",
	"Compare 5-star vs 4-star options",
	"Finalise dates, advance payment & vouchers"
];
var pick = (a, i) => a[i % a.length];
var to24Hour = (value) => {
	const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
	if (!match) return "09:00";
	let hours = Number(match[1]) % 12;
	if (match[3]?.toUpperCase() === "PM") hours += 12;
	return `${String(hours).padStart(2, "0")}:${match[2]}`;
};
var shiftDay = (value, offset) => {
	const date = /* @__PURE__ */ new Date(`${value}T12:00:00`);
	date.setDate(date.getDate() + offset);
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
function downloadMeetingCalendar(item) {
	const start = /* @__PURE__ */ new Date(`${item.dateISO}T${to24Hour(item.time)}:00`);
	if (Number.isNaN(start.getTime())) {
		toast.error("Meeting date and time are invalid");
		return;
	}
	const end = new Date(start.getTime() + item.duration * 6e4);
	const stamp = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
	const escape = (text) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
	const ics = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Travel CRM//Meetings//EN",
		"BEGIN:VEVENT",
		`UID:${item.recordId ?? item.id}@travel-crm`,
		`DTSTAMP:${stamp(/* @__PURE__ */ new Date())}`,
		`DTSTART:${stamp(start)}`,
		`DTEND:${stamp(end)}`,
		`SUMMARY:${escape(item.subject)}`,
		`DESCRIPTION:${escape(`${item.lead} · ${item.agenda}`)}`,
		"END:VEVENT",
		"END:VCALENDAR"
	].join("\r\n");
	const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = `${item.subject.replace(/[^a-z0-9_-]/gi, "-")}.ics`;
	anchor.click();
	URL.revokeObjectURL(url);
}
Array.from({ length: 28 }, (_, i) => {
	const status = i % 7 === 0 ? "Completed" : i % 7 === 1 ? "Cancelled" : i % 7 === 2 ? "No-show" : "Scheduled";
	const day = status === "Scheduled" ? i % 3 === 0 ? 23 : 24 + i % 5 : 14 + i % 9;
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
		duration: pick([
			30,
			45,
			60,
			90
		], i),
		status,
		attendees: pick([
			"Client, Spouse",
			"Client, Friend",
			"Client only",
			"Client, Spouse, Kid"
		], i),
		agenda: pick(AGENDAS, i),
		notes: status === "Completed" ? "Client agreed on Manali 3N/4D, advance expected this week." : "",
		host,
		outcome: status === "Completed" ? "Converted to quotation" : status === "No-show" ? "Client did not join" : "—",
		joinUrl: "https://meet.trevion.app/room/" + (9001 + i)
	};
});
function recordToMeeting(record) {
	const [date = "—", time = "09:00 AM"] = formatDateTime(record.date || record.createdAt).split(", ");
	const day = Number(date.slice(0, 2)) || 1;
	const extra = record.extra ?? {};
	const rawMode = extra["mode"];
	const mode = rawMode === "Video" || rawMode === "Client Place" ? rawMode : "Office";
	const rawStatus = record.status === "No show" ? "No-show" : record.status;
	const status = rawStatus === "Completed" || rawStatus === "Cancelled" || rawStatus === "No-show" ? rawStatus : "Scheduled";
	return {
		id: numericId(record.reference || record.id),
		recordId: record.id,
		...typeof extra["leadRecordId"] === "string" ? { leadRecordId: extra["leadRecordId"] } : {},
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
		joinUrl: String(extra["joinUrl"] ?? "")
	};
}
var MODE_TONE = {
	Office: "blue",
	Video: "violet",
	"Client Place": "green"
};
var MODE_ICON = {
	Office: MapPin,
	Video,
	"Client Place": MapPin
};
var todayKey = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var TAB_DEFS = [
	{
		key: "Upcoming",
		label: "Upcoming",
		fn: (m) => m.status === "Scheduled" && m.dateISO > todayKey()
	},
	{
		key: "Today",
		label: "Today",
		fn: (m) => m.status === "Scheduled" && m.dateISO === todayKey()
	},
	{
		key: "Completed",
		label: "Completed",
		fn: (m) => m.status === "Completed"
	},
	{
		key: "Cancelled",
		label: "Cancelled",
		fn: (m) => m.status === "Cancelled"
	},
	{
		key: "No-show",
		label: "No-show",
		fn: (m) => m.status === "No-show"
	}
];
function Meetings() {
	const staffOptions = useStaffOptions();
	const meetingRecords = useModuleRecords("meetings", { pageSize: 500 });
	const createMeeting = useCreateRecord("meetings");
	const updateMeeting = useUpdateRecord("meetings");
	const items = (0, import_react.useMemo)(() => (meetingRecords.data?.items ?? []).map(recordToMeeting), [meetingRecords.data]);
	const [tab, setTab] = (0, import_react.useState)("Upcoming");
	const [q, setQ] = (0, import_react.useState)("");
	const [mode, setMode] = (0, import_react.useState)("All modes");
	const [host, setHost] = (0, import_react.useState)("All hosts");
	const [schedOpen, setSchedOpen] = (0, import_react.useState)(false);
	const [openId, setOpenId] = (0, import_react.useState)(null);
	const [agendaDate, setAgendaDate] = (0, import_react.useState)(todayKey());
	const tabCounts = TAB_DEFS.map((t) => ({
		...t,
		count: items.filter(t.fn).length
	}));
	const activeTab = tabCounts.find((t) => t.key === tab) ?? tabCounts[0];
	const rows = (0, import_react.useMemo)(() => items.filter(activeTab.fn).filter((m) => mode === "All modes" || m.mode === mode).filter((m) => host === "All hosts" || m.host === host).filter((m) => (m.subject + m.lead + m.dest + m.host).toLowerCase().includes(q.toLowerCase())), [
		items,
		activeTab,
		mode,
		host,
		q
	]);
	const counts = (0, import_react.useMemo)(() => ({
		upcoming: items.filter((m) => m.status === "Scheduled" && m.dateISO > todayKey()).length,
		today: items.filter((m) => m.status === "Scheduled" && m.dateISO === todayKey()).length,
		completed: items.filter((m) => m.status === "Completed").length,
		cancelled: items.filter((m) => m.status === "Cancelled").length,
		noshow: items.filter((m) => m.status === "No-show").length
	}), [items]);
	const setStatus = (id, status, outcome) => {
		const meeting = items.find((item) => item.id === id);
		if (!meeting?.recordId) return;
		updateMeeting.mutate({
			id: meeting.recordId,
			input: {
				status: status === "No-show" ? "No show" : status,
				extra: {
					...meeting.extra,
					outcome
				}
			}
		}, {
			onSuccess: () => toast.success(`Meeting marked ${status}`),
			onError: (error) => toast.error(errorMessage(error))
		});
	};
	const create = async (m) => {
		const meetingDate = /* @__PURE__ */ new Date(`${m.dateISO}T${to24Hour(m.time)}:00`);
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
				date: Number.isNaN(meetingDate.getTime()) ? (/* @__PURE__ */ new Date()).toISOString() : meetingDate.toISOString(),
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
					joinUrl: m.joinUrl
				}
			});
			if (m.leadRecordId) await api.post("/relations", {
				fromId: m.leadRecordId,
				toId: record.id,
				kind: "related"
			});
			setTab(m.dateISO === todayKey() ? "Today" : "Upcoming");
			toast.success(`Meeting "${m.subject}" scheduled with ${m.lead}`);
		} catch (error) {
			toast.error(errorMessage(error));
			throw error;
		}
	};
	const cols = [
		{
			key: "subject",
			label: "Subject",
			render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-[240px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate font-medium",
					children: m.subject
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs text-muted-foreground",
					children: m.agenda
				})]
			}),
			sortValue: (m) => m.subject
		},
		{
			key: "lead",
			label: "Lead",
			render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: m.lead,
					size: 28,
					tone: "violet"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "truncate font-medium",
						children: m.lead
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: m.dest
					})]
				})]
			}),
			sortValue: (m) => m.lead
		},
		{
			key: "mode",
			label: "Mode",
			render: (m) => {
				const Icon = MODE_ICON[m.mode];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
					tone: MODE_TONE[m.mode],
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "mr-1 h-3 w-3" }), m.mode]
				});
			},
			sortValue: (m) => m.mode
		},
		{
			key: "at",
			label: "Scheduled",
			render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: m.date
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted-foreground",
				children: [
					m.time,
					" · ",
					m.duration,
					" min"
				]
			})] }),
			sortValue: (m) => m.day
		},
		{
			key: "host",
			label: "Host",
			render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: m.host
			}),
			sortValue: (m) => m.host
		},
		{
			key: "status",
			label: "Status",
			render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status }),
			sortValue: (m) => m.status
		}
	];
	const agendaItems = items.filter((m) => m.dateISO === agendaDate).sort((a, b) => a.time.localeCompare(b.time));
	const drawerItem = openId !== null ? items.find((m) => m.id === openId) ?? null : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Meeting Manager",
			subtitle: `${counts.today} meetings today · ${counts.upcoming} upcoming · ${counts.completed} completed`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				onClick: () => downloadCsv("meetings.csv", [
					{
						key: "subject",
						label: "Subject"
					},
					{
						key: "lead",
						label: "Lead"
					},
					{
						key: "dateISO",
						label: "Date"
					},
					{
						key: "time",
						label: "Time"
					},
					{
						key: "host",
						label: "Host"
					},
					{
						key: "status",
						label: "Status"
					},
					{
						key: "agenda",
						label: "Agenda"
					}
				], rows),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Export"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => setSchedOpen(true),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Schedule Meeting"]
			})] })
		}),
		meetingRecords.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-xs text-muted-foreground",
			children: "Loading meetings saved in your workspace…"
		}),
		meetingRecords.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
			children: "Could not load meetings from the workspace API."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Today",
					value: counts.today,
					sub: "23 Nov 2026",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Upcoming",
					value: counts.upcoming,
					sub: "Next 7 days",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Completed",
					value: counts.completed,
					sub: "This month",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "No-show / Cancelled",
					value: `${counts.noshow} / ${counts.cancelled}`,
					sub: "Needs re-engagement",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarX, { className: "h-5 w-5" }),
					tone: "red"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-b border-border/60 px-3 py-2.5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
					tabs: tabCounts.map((t) => `${t.label} (${t.count})`),
					value: `${activeTab.label} (${activeTab.count})`,
					onChange: (v) => setTab(v.split(" (")[0] ?? "Today"),
					className: "mb-0"
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 p-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search subject, lead, host...",
						value: q,
						onChange: setQ
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: mode,
						onChange: setMode,
						options: ["All modes", ...MODES]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: host,
						onChange: setHost,
						options: ["All hosts", ...staffOptions]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "ml-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								setQ("");
								setMode("All modes");
								setHost("All hosts");
								toast("Filters cleared");
							},
							children: "Clear all"
						})
					})
				]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "min-w-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					cols,
					rows,
					getRowId: (m) => m.id,
					onRowClick: (m) => setOpenId(m.id),
					label: "meetings",
					empty: "No meetings match your filters"
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Day Agenda",
					actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setAgendaDate((d) => shiftDay(d, -1)),
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-3.5 w-3.5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setAgendaDate((d) => shiftDay(d, 1)),
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3.5 w-3.5" })
						})]
					}),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-3 text-sm font-semibold",
						children: [
							agendaDate,
							" · ",
							agendaItems.length,
							" meeting(s)"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [agendaItems.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setOpenId(m.id),
							className: "w-full rounded-lg border p-2.5 text-left hover:bg-muted/40",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold text-muted-foreground",
										children: m.time
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 truncate text-sm font-medium",
									children: m.subject
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "truncate text-xs text-muted-foreground",
									children: [
										m.lead,
										" · ",
										m.mode
									]
								})
							]
						}, m.id)), agendaItems.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No meetings on this day" })]
					})]
				})
			})]
		}),
		schedOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScheduleMeetingModal, {
			onClose: () => setSchedOpen(false),
			onCreate: create
		}),
		drawerItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MeetingDrawer, {
			item: drawerItem,
			onClose: () => setOpenId(null),
			onStatus: (status, outcome) => setStatus(drawerItem.id, status, outcome),
			onReschedule: (date) => {
				if (!drawerItem.recordId) return;
				updateMeeting.mutate({
					id: drawerItem.recordId,
					input: { date: new Date(date).toISOString() }
				}, {
					onSuccess: () => toast.success("Meeting rescheduled"),
					onError: (error) => toast.error(errorMessage(error))
				});
			}
		}, drawerItem.id)
	] });
}
function ScheduleMeetingModal({ onClose, onCreate }) {
	const staffOptions = useStaffOptions();
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const leadOptions = (leadsQuery.data?.items ?? []).filter((row) => row.status !== "Lost");
	const [leadId, setLeadId] = (0, import_react.useState)("");
	const selectedLead = leadOptions.find((row) => row.id === leadId) ?? leadOptions[0];
	const [subject, setSubject] = (0, import_react.useState)("");
	const [mode, setMode] = (0, import_react.useState)("Office");
	const [host, setHost] = (0, import_react.useState)("Unassigned");
	const [when, setWhen] = (0, import_react.useState)(() => {
		const now = /* @__PURE__ */ new Date();
		now.setMinutes(now.getMinutes() + 60);
		return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
	});
	const [duration, setDuration] = (0, import_react.useState)("45");
	const [attendees, setAttendees] = (0, import_react.useState)("Client only");
	const [agenda, setAgenda] = (0, import_react.useState)("");
	const [reminder, setReminder] = (0, import_react.useState)("15 minutes before");
	const inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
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
		const time = selectedDate.toLocaleTimeString("en-IN", {
			hour: "2-digit",
			minute: "2-digit"
		});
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
				year: "numeric"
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
			joinUrl: ""
		});
		onClose();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open: true,
		onOpenChange: (o) => {
			if (!o) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Schedule Meeting" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Lead"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: leadId || selectedLead?.id || "",
								onChange: (e) => setLeadId(e.target.value),
								className: inputCls,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Choose saved lead"
								}), leadOptions.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: row.id,
									children: row.name
								}, row.id))]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Mode"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: mode,
								onChange: (e) => setMode(e.target.value),
								className: inputCls,
								children: MODES.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: m }, m))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Host"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: host,
								onChange: (e) => setHost(e.target.value),
								className: inputCls,
								children: staffOptions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: s }, s))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Subject *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: subject,
								onChange: (e) => setSubject(e.target.value),
								placeholder: "e.g. Manali package discussion",
								className: inputCls
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Date & Time"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "datetime-local",
								value: when,
								onChange: (e) => setWhen(e.target.value),
								className: inputCls
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Duration (mins)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								value: duration,
								onChange: (e) => setDuration(e.target.value),
								className: inputCls
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Attendees"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: attendees,
								onChange: (e) => setAttendees(e.target.value),
								className: inputCls,
								children: [
									"Client only",
									"Client, Spouse",
									"Client, Friend",
									"Client, Spouse, Kid"
								].map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: a }, a))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Reminder"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: reminder,
								onChange: (e) => setReminder(e.target.value),
								className: inputCls,
								children: [
									"15 minutes before",
									"1 hour before",
									"1 day before"
								].map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: r }, r))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Agenda"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								value: agenda,
								onChange: (e) => setAgenda(e.target.value),
								placeholder: "What will be discussed?",
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: onClose,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => void submit().catch((error) => toast.error(errorMessage(error))),
						disabled: leadsQuery.isLoading || !selectedLead,
						children: "Schedule Meeting"
					})]
				})
			]
		})
	});
}
function MeetingDrawer({ item, onClose, onStatus, onReschedule }) {
	const [tab, setTab] = (0, import_react.useState)("Overview");
	const [notes, setNotes] = (0, import_react.useState)(item.notes);
	const [rescheduleAt, setRescheduleAt] = (0, import_react.useState)(`${item.dateISO}T${to24Hour(item.time)}`);
	const timeline = [
		{
			title: "Meeting scheduled",
			time: item.date,
			tone: "blue",
			description: `Host: ${item.host} · Mode: ${item.mode}`
		},
		...item.status === "Completed" ? [{
			title: "Completed",
			time: item.date,
			tone: "green",
			description: item.outcome
		}] : [],
		...item.status === "No-show" ? [{
			title: "Client no-show",
			time: item.date,
			tone: "red"
		}] : [],
		...item.status === "Cancelled" ? [{
			title: "Cancelled by client",
			time: item.date,
			tone: "orange"
		}] : []
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open: true,
		onOpenChange: (o) => {
			if (!o) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-[700px]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 pr-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
							name: item.lead,
							size: 44,
							tone: "violet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, {
								className: "truncate text-base",
								children: item.subject
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 truncate text-xs text-muted-foreground",
								children: [
									item.lead,
									" · ",
									item.date,
									", ",
									item.time
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: item.status })
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !item.joinUrl,
							onClick: () => window.open(item.joinUrl, "_blank", "noopener,noreferrer"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "h-3.5 w-3.5" }), "Join Link"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => downloadMeetingCalendar(item),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-3.5 w-3.5" }), "Add to Calendar"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: () => onStatus("Completed", "Meeting completed"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), "Mark Completed"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => onStatus("No-show", "Client did not join"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-3.5 w-3.5" }), "No-show"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: [
							"Overview",
							"Agenda",
							"Notes & Outcome",
							"Activity"
						],
						value: tab,
						onChange: setTab
					})
				}),
				tab === "Overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
					{
						label: "Subject",
						value: item.subject
					},
					{
						label: "Lead",
						value: item.lead
					},
					{
						label: "Phone",
						value: item.phone
					},
					{
						label: "Mode",
						value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: MODE_TONE[item.mode],
							children: item.mode
						})
					},
					{
						label: "Date",
						value: item.date
					},
					{
						label: "Time",
						value: `${item.time} · ${item.duration} min`
					},
					{
						label: "Host",
						value: item.host
					},
					{
						label: "Attendees",
						value: item.attendees
					},
					{
						label: "Destination",
						value: item.dest
					},
					{
						label: "Outcome",
						value: item.outcome
					}
				] }),
				tab === "Agenda" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground",
								children: "Agenda"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm",
								children: item.agenda
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Reschedule To"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "datetime-local",
								value: rescheduleAt,
								onChange: (event) => setRescheduleAt(event.target.value),
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "w-full",
							variant: "outline",
							disabled: !item.recordId || !rescheduleAt,
							onClick: () => onReschedule(rescheduleAt),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-4 w-4" }), "Reschedule Meeting"]
						})
					]
				}),
				tab === "Notes & Outcome" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Meeting Notes"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 4,
								value: notes,
								onChange: (e) => setNotes(e.target.value),
								placeholder: "Key points discussed...",
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Outcome"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
								children: [
									"Converted to quotation",
									"Follow up required",
									"Not interested",
									"No decision yet"
								].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "w-full",
							onClick: () => {
								onStatus(item.status, notes || item.outcome);
							},
							children: "Save Notes"
						})
					]
				}),
				tab === "Activity" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, { items: timeline })
			]
		})
	});
}
//#endregion
export { Meetings as component };
