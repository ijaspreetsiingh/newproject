import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Bt as useUpdateTask, D as useCreateTask, xt as useTasks } from "./hooks-BX3CM8Hn.mjs";
import { F as SquareKanban, Fn as CircleCheck, Jn as CalendarClock, M as Sun, Mt as MessageCircle, On as Clock, S as TriangleAlert, Tn as Columns3, Ut as ListChecks, Y as Save, dt as Phone, h as UserPlus, un as Funnel, xn as Download } from "../_libs/lucide-react.mjs";
import { C as Progress, D as SheetContent, E as Sheet, I as TabBar, L as Timeline, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, T as SegmentedControl, a as DescriptionList, b as NativeSelect, c as DropdownMenuContent, f as DropdownMenuTrigger, i as DataTablePro, k as SheetTitle, l as DropdownMenuItem, n as Card, o as DropdownMenu, p as Empty, t as Avatar, u as DropdownMenuLabel, w as SearchBox, x as PageHeader, y as KanbanBoard } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, i as DialogFooter, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { l as taskToFollowUp } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { n as WaCall } from "./leads.index-CNZzpR9i.mjs";
import { t as CALL_OUTCOMES } from "./follow-ups-Bha5fgoX.mjs";
import { t as Input } from "./input-DYlvSAOY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/follow-ups-DOOnd1y3.js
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
	"Gaurav Sood",
	"Megha Mittal",
	"Kunal Ahuja"
];
var TITLES = [
	"Call for deal confirmation",
	"Send revised quotation",
	"Confirm hotel booking",
	"Payment reminder",
	"Share Manali itinerary",
	"Finalize meeting",
	"Call back — Goa package",
	"WhatsApp brochure follow up",
	"Email Dubai quotation",
	"Confirm cab transfer"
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
var TYPES = [
	"Call",
	"WhatsApp",
	"Meeting",
	"Email"
];
var PRIOS = [
	"High",
	"Medium",
	"Low"
];
var TIMES = [
	"10:00 AM",
	"11:30 AM",
	"02:30 PM",
	"03:20 PM",
	"04:15 PM",
	"06:00 PM",
	"07:30 PM",
	"08:40 PM"
];
var NOTES = [
	"Client asked for revised Manali quote",
	"Wants 3N/4D Goa with flights",
	"Budget is tight, needs EMI options",
	"Comparing Dubai vs Bali",
	"Family of 4, needs Innova cab",
	"Waiting for passport copy"
];
var pick = (a, i) => a[i % a.length];
Array.from({ length: 36 }, (_, i) => {
	const state = i % 9 === 0 ? "Overdue" : i % 9 === 1 ? "Due Today" : i % 9 <= 5 ? "Upcoming" : "Completed";
	const dueDay = state === "Overdue" ? 17 + i % 5 : state === "Due Today" ? 23 : state === "Upcoming" ? 24 + i % 5 : 8 + i % 14;
	const time = pick(TIMES, i);
	const staff = pick(STAFF, i + 2);
	const log = [{
		time: `${String(dueDay).padStart(2, "0")} Nov 2026, ${time}`,
		text: `Follow-up created — ${pick(TITLES, i)}`,
		tone: "blue"
	}];
	if (state === "Completed") log.push({
		time: `${String(dueDay).padStart(2, "0")} Nov 2026, 06:20 PM`,
		text: `Marked complete by ${staff}`,
		tone: "green"
	});
	return {
		id: 5001 + i,
		title: pick(TITLES, i),
		lead: pick(NAMES, i * 3 + 1),
		phone: `+91 9${String(812345670 + i * 7919).slice(0, 9)}`,
		dest: pick(DESTS, i),
		due: `${String(dueDay).padStart(2, "0")} Nov 2026, ${time}`,
		dueIso: (/* @__PURE__ */ new Date(`${String(dueDay).padStart(2, "0")} Nov 2026 ${time}`)).toISOString(),
		dueDay,
		time,
		assigned: staff,
		type: pick(TYPES, i),
		priority: pick(PRIOS, i + (state === "Overdue" ? 0 : 1)),
		state,
		budget: 45e3 + i % 9 * 12500,
		pax: i % 4 + 1,
		notes: pick(NOTES, i),
		outcome: state === "Completed" ? "Connected" : "—",
		log
	};
});
var PRIORITY_COLS = [
	{
		key: "High",
		title: "High Priority",
		tone: "red"
	},
	{
		key: "Medium",
		title: "Medium Priority",
		tone: "orange"
	},
	{
		key: "Low",
		title: "Low Priority",
		tone: "blue"
	}
];
var VIEW_OPTS = [
	{
		value: "table",
		label: "Table",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListChecks, { className: "h-3.5 w-3.5" })
	},
	{
		value: "today",
		label: "Today",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-3.5 w-3.5" })
	},
	{
		value: "kanban",
		label: "Kanban",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquareKanban, { className: "h-3.5 w-3.5" })
	}
];
function FollowUps() {
	const staffOptions = useStaffOptions();
	const tasksQuery = useTasks({ pageSize: 500 });
	const createTask = useCreateTask();
	const updateTask = useUpdateTask();
	const items = (0, import_react.useMemo)(() => (tasksQuery.data?.items ?? []).map((task) => ({
		...taskToFollowUp(task),
		taskId: task.id
	})), [tasksQuery.data]);
	const [view, setView] = (0, import_react.useState)("table");
	const [tab, setTab] = (0, import_react.useState)("Overdue");
	const [q, setQ] = (0, import_react.useState)("");
	const [assignee, setAssignee] = (0, import_react.useState)("All assignees");
	const [priority, setPriority] = (0, import_react.useState)("All priorities");
	const [type, setType] = (0, import_react.useState)("All types");
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [openId, setOpenId] = (0, import_react.useState)(null);
	const [createOpen, setCreateOpen] = (0, import_react.useState)(false);
	const [newTitle, setNewTitle] = (0, import_react.useState)("");
	const [newDate, setNewDate] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 16));
	const [newType, setNewType] = (0, import_react.useState)("Call");
	const [newPriority, setNewPriority] = (0, import_react.useState)("Medium");
	const [newOwner, setNewOwner] = (0, import_react.useState)("");
	const [newPhone, setNewPhone] = (0, import_react.useState)("");
	const [newNotes, setNewNotes] = (0, import_react.useState)("");
	const counts = (0, import_react.useMemo)(() => {
		return {
			overdue: items.filter((r) => r.state === "Overdue").length,
			today: items.filter((r) => r.state === "Due Today").length,
			upcoming: items.filter((r) => r.state === "Upcoming").length,
			done: items.filter((r) => r.state === "Completed").length,
			all: items.length
		};
	}, [items]);
	const completionRate = items.length ? Math.round(counts.done / items.length * 100) : 0;
	const tabCounts = [
		{
			key: "Overdue",
			count: counts.overdue
		},
		{
			key: "Due Today",
			count: counts.today
		},
		{
			key: "Upcoming",
			count: counts.upcoming
		},
		{
			key: "Completed",
			count: counts.done
		},
		{
			key: "All",
			count: counts.all
		}
	];
	const rows = (0, import_react.useMemo)(() => {
		return items.filter((r) => tab === "All" ? true : r.state === tab).filter((r) => assignee === "All assignees" || r.assigned === assignee).filter((r) => priority === "All priorities" || r.priority === priority).filter((r) => type === "All types" || r.type === type).filter((r) => from ? r.dueIso.slice(0, 10) >= from : true).filter((r) => to ? r.dueIso.slice(0, 10) <= to : true).filter((r) => (r.title + r.lead + r.phone + r.assigned + r.dest).toLowerCase().includes(q.toLowerCase()));
	}, [
		items,
		tab,
		assignee,
		priority,
		type,
		from,
		to,
		q
	]);
	const updateTasks = async (ids, inputFor) => {
		const selected = items.filter((row) => ids.map(Number).includes(row.id) && row.taskId);
		if (!selected.length) throw new Error("Selected follow-ups are not saved in the workspace");
		await Promise.all(selected.map((row) => updateTask.mutateAsync({
			id: row.taskId,
			input: inputFor(row)
		})));
	};
	const complete = async (ids) => {
		try {
			await updateTasks(ids, () => ({ done: true }));
			toast.success(`${ids.length} follow up${ids.length > 1 ? "s" : ""} marked complete`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const reassign = async (ids, staff) => {
		try {
			await updateTasks(ids, () => ({ owner: staff }));
			toast.success(`Reassigned ${ids.length} follow up${ids.length > 1 ? "s" : ""} to ${staff}`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const logOutcome = async (id, outcome, note) => {
		try {
			await updateTasks([id], (row) => ({
				outcome,
				notes: note || row.notes
			}));
			toast.success(`Call outcome "${outcome}" logged`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const movePriority = async (id, toCol) => {
		const priority = toCol === "Medium" ? "Normal" : toCol;
		try {
			await updateTasks([id], () => ({ priority }));
			toast.success(`Priority set to ${toCol}`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const exportRows = (ids) => {
		const selected = items.filter((row) => ids.map(Number).includes(row.id));
		downloadCsv("follow-ups.csv", [
			{
				key: "title",
				label: "Follow-up"
			},
			{
				key: "lead",
				label: "Related record"
			},
			{
				key: "phone",
				label: "Phone"
			},
			{
				key: "dueIso",
				label: "Due at"
			},
			{
				key: "type",
				label: "Type"
			},
			{
				key: "priority",
				label: "Priority"
			},
			{
				key: "state",
				label: "State"
			},
			{
				key: "assigned",
				label: "Assigned to"
			},
			{
				key: "outcome",
				label: "Outcome"
			},
			{
				key: "notes",
				label: "Notes"
			}
		], selected);
		toast.success(`${selected.length} follow-up${selected.length === 1 ? "" : "s"} exported`);
	};
	const clearAll = () => {
		setQ("");
		setAssignee("All assignees");
		setPriority("All priorities");
		setType("All types");
		setFrom("");
		setTo("");
		toast("Filters cleared");
	};
	const bulkBar = (ids, clear) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			onClick: () => {
				complete(ids);
				clear();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), "Complete"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-3.5 w-3.5" }), "Reassign"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			className: "max-h-64 overflow-y-auto",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "Reassign to" }), staffOptions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
				onClick: () => {
					reassign(ids, s);
					clear();
				},
				children: s
			}, s))]
		})] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => {
				updateTasks(ids, (row) => {
					const due = new Date(row.dueIso);
					due.setDate(due.getDate() + 2);
					return { date: due.toISOString() };
				}).then(() => toast.success(`Rescheduled ${ids.length} follow up${ids.length > 1 ? "s" : ""} by 2 days`)).catch((error) => toast.error(errorMessage(error)));
				clear();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-3.5 w-3.5" }), "Reschedule"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => {
				const selected = items.filter((row) => ids.map(Number).includes(row.id));
				if (selected.length !== 1 || !selected[0]?.phone) {
					toast.error("Open WhatsApp for one follow-up at a time so the recipient can be checked.");
					return;
				}
				window.open(`https://wa.me/${selected[0].phone.replace(/[^\d]/g, "")}`, "_blank", "noopener,noreferrer");
				toast("WhatsApp opened. Review the conversation and send manually.");
				clear();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "Send WhatsApp"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => {
				exportRows(ids);
				clear();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
		})
	] });
	const cols = [
		{
			key: "title",
			label: "Follow Up",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-[220px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate font-medium",
					children: r.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "truncate text-xs text-muted-foreground",
					children: [
						r.type,
						" · ",
						r.dest
					]
				})]
			}),
			sortValue: (r) => r.title
		},
		{
			key: "lead",
			label: "Lead",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: r.lead,
					size: 28,
					tone: "violet"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "truncate font-medium",
						children: r.lead
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: r.phone
					})]
				})]
			}),
			sortValue: (r) => r.lead
		},
		{
			key: "due",
			label: "Due",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: r.due.split(", ")[0]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: r.time
			})] }),
			sortValue: (r) => r.dueDay
		},
		{
			key: "priority",
			label: "Priority",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: r.priority === "High" ? "red" : r.priority === "Medium" ? "orange" : "blue",
				children: r.priority
			}),
			sortValue: (r) => r.priority
		},
		{
			key: "type",
			label: "Type",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.type
			}),
			sortValue: (r) => r.type
		},
		{
			key: "assigned",
			label: "Assigned",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: r.assigned
			}),
			sortValue: (r) => r.assigned
		},
		{
			key: "state",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.state }),
			sortValue: (r) => r.state
		},
		{
			key: "act",
			label: "Actions",
			hideable: false,
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, { phone: r.phone })
		}
	];
	const todayItems = (0, import_react.useMemo)(() => items.filter((r) => r.state === "Due Today").sort((a, b) => a.time.localeCompare(b.time)), [items]);
	const drawerItem = openId !== null ? items.find((r) => r.id === openId) ?? null : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Follow Ups Workbench",
			subtitle: `${items.length} follow ups · ${counts.overdue} overdue · ${counts.today} due today`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				onClick: clearAll,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "h-4 w-4" }), "Filters"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => setCreateOpen(true),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-4 w-4" }), "New Follow Up"]
			})] })
		}),
		tasksQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-xs text-muted-foreground",
			children: "Loading follow-ups saved in your workspace…"
		}),
		tasksQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
			children: "Could not load follow-ups from the workspace API."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Overdue",
					value: counts.overdue,
					sub: "Needs immediate action",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5" }),
					tone: "red"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Due Today",
					value: counts.today,
					sub: "23 Nov 2026",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Upcoming",
					value: counts.upcoming,
					sub: "Next 7 days",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Completed",
					value: counts.done,
					sub: `${completionRate}% completion rate`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5" }),
					tone: "green"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: tabCounts.map((t) => `${t.key} (${t.count})`),
						value: `${tab} (${tabCounts.find((t) => t.key === tab)?.count ?? 0})`,
						onChange: (v) => setTab(v.split(" (")[0] ?? "All"),
						className: "mb-0"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
						options: VIEW_OPTS,
						value: view,
						onChange: setView
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 p-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
							placeholder: "Search follow ups, leads, phone...",
							value: q,
							onChange: setQ
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: assignee,
							onChange: setAssignee,
							options: ["All assignees", ...staffOptions]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: priority,
							onChange: setPriority,
							options: [
								"All priorities",
								"High",
								"Medium",
								"Low"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: type,
							onChange: setType,
							options: ["All types", ...TYPES]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: from,
							onChange: (e) => setFrom(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground",
							"aria-label": "From date"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: to,
							onChange: (e) => setTo(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground",
							"aria-label": "To date"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ml-auto flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								onClick: clearAll,
								children: "Clear all"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								onClick: () => {
									localStorage.setItem("crm:follow-ups:saved-view", JSON.stringify({
										q,
										assignee,
										priority,
										type,
										from,
										to,
										tab,
										view
									}));
									toast.success("Follow-up view saved on this device");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save view"]
							})]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[13px] font-semibold tracking-[-0.01em]",
							children: "Completion"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11.5px] text-muted-foreground",
							children: [
								counts.done,
								" of ",
								items.length,
								" completed this cycle"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "green",
							children: [completionRate, "%"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						className: "mt-3",
						value: counts.done,
						max: items.length,
						tone: "green"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 grid grid-cols-3 gap-2 text-center",
						children: [
							{
								label: "Overdue",
								value: counts.overdue,
								tone: "text-destructive"
							},
							{
								label: "Due today",
								value: counts.today,
								tone: "text-warning"
							},
							{
								label: "Upcoming",
								value: counts.upcoming,
								tone: "text-primary"
							}
						].map((cell) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[12px] border border-border/70 bg-muted/25 px-2 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[20px] font-semibold leading-none tracking-[-0.03em] ${cell.tone}`,
								children: cell.value
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[10.5px] text-muted-foreground",
								children: cell.label
							})]
						}, cell.label))
					})
				]
			})]
		}),
		view === "table" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols,
			rows,
			getRowId: (r) => r.id,
			bulkActions: bulkBar,
			onRowClick: (r) => setOpenId(r.id),
			label: "follow ups",
			empty: "No follow ups match your filters",
			toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Columns3, { className: "h-3.5 w-3.5" }), "Column chooser, sorting and page size available in the table header"]
			})
		}),
		view === "today" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: `Today's Agenda — 23 Nov 2026 (${todayItems.length})`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [todayItems.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-16 text-xs font-semibold text-muted-foreground",
							children: r.time
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
							name: r.lead,
							size: 30,
							tone: "violet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-medium",
								children: r.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-xs text-muted-foreground",
								children: [
									r.lead,
									" · ",
									r.phone,
									" · ",
									r.dest
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: r.priority === "High" ? "red" : "orange",
							children: r.priority
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, { phone: r.phone }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => setOpenId(r.id),
							children: "Open"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: () => complete([r.id]),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), "Done"]
						})
					]
				}, r.id)), todayItems.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "Nothing scheduled for today. Great job!" })]
			})
		}),
		view === "kanban" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KanbanBoard, {
			columns: PRIORITY_COLS,
			items: rows.filter((r) => r.state !== "Completed"),
			getColumn: (r) => r.priority,
			getKey: (r) => r.id,
			onMove: movePriority,
			onCardClick: (r) => setOpenId(r.id),
			renderCard: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-1 flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium leading-snug",
						children: r.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.state })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [
						r.lead,
						" · ",
						r.dest
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "blue",
						children: r.type
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-muted-foreground",
						children: r.due
					})]
				})
			] })
		}),
		drawerItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FollowUpDrawer, {
			item: drawerItem,
			onClose: () => setOpenId(null),
			onComplete: () => {
				complete([drawerItem.id]);
				setOpenId(null);
			},
			onLog: logOutcome
		}, drawerItem.id),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: createOpen,
			onOpenChange: setCreateOpen,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "New Follow Up" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm sm:col-span-2",
							children: ["Title", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								autoFocus: true,
								value: newTitle,
								onChange: (event) => setNewTitle(event.target.value),
								placeholder: "Call the traveller about the quotation"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm",
							children: ["Due date & time", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "datetime-local",
								value: newDate,
								onChange: (event) => setNewDate(event.target.value)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm",
							children: ["Type", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: newType,
								onChange: (value) => setNewType(value),
								options: [
									"Call",
									"WhatsApp",
									"Meeting",
									"Email"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm",
							children: ["Priority", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: newPriority,
								onChange: (value) => setNewPriority(value),
								options: [
									"Low",
									"Medium",
									"High"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm",
							children: ["Assigned to", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: newOwner,
								onChange: setNewOwner,
								options: ["", ...staffOptions]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm",
							children: ["Contact phone", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: newPhone,
								onChange: (event) => setNewPhone(event.target.value)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-1.5 text-sm sm:col-span-2",
							children: ["Notes", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: newNotes,
								onChange: (event) => setNewNotes(event.target.value)
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					onClick: () => setCreateOpen(false),
					children: "Cancel"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					disabled: !newTitle.trim() || createTask.isPending,
					onClick: async () => {
						try {
							await createTask.mutateAsync({
								title: newTitle.trim(),
								date: new Date(newDate).toISOString(),
								type: newType,
								priority: newPriority === "Medium" ? "Normal" : newPriority,
								...newOwner ? { owner: newOwner } : {},
								...newPhone ? { contactPhone: newPhone } : {},
								...newNotes ? { notes: newNotes } : {}
							});
							setCreateOpen(false);
							setNewTitle("");
							setNewNotes("");
							toast.success("Follow-up saved");
						} catch (error) {
							toast.error(errorMessage(error));
						}
					},
					children: "Save Follow Up"
				})] })
			] })
		})
	] });
}
function FollowUpDrawer({ item, onClose, onComplete, onLog }) {
	const [tab, setTab] = (0, import_react.useState)("Overview");
	const [outcome, setOutcome] = (0, import_react.useState)("Connected");
	const [note, setNote] = (0, import_react.useState)("");
	const timeline = item.log.map((l) => ({
		title: l.text,
		time: l.time,
		tone: l.tone
	}));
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
								children: item.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 truncate text-xs text-muted-foreground",
								children: [
									item.lead,
									" · ",
									item.phone,
									" · ",
									item.dest
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: item.state })
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, { phone: item.phone }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => toast(`Dialing ${item.phone}...`),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }), "Call"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: onComplete,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), "Mark Complete"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: [
							"Overview",
							"Activity",
							"Call Outcome",
							"Lead"
						],
						value: tab,
						onChange: setTab
					})
				}),
				tab === "Overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
						{
							label: "Follow Up ID",
							value: `#${item.id}`
						},
						{
							label: "Type",
							value: item.type
						},
						{
							label: "Priority",
							value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: item.priority === "High" ? "red" : "orange",
								children: item.priority
							})
						},
						{
							label: "Due",
							value: item.due
						},
						{
							label: "Assigned To",
							value: item.assigned
						},
						{
							label: "Destination",
							value: item.dest
						},
						{
							label: "Travellers",
							value: `${item.pax} pax`
						},
						{
							label: "Budget",
							value: `₹${item.budget.toLocaleString("en-IN")}`
						},
						{
							label: "Last Outcome",
							value: item.outcome
						}
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground",
							children: "Notes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm",
							children: item.notes
						})]
					})]
				}),
				tab === "Activity" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, { items: timeline }),
				tab === "Call Outcome" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
							children: "Call Disposition"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: CALL_OUTCOMES.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setOutcome(o),
								className: `rounded-full border px-3 py-1.5 text-xs font-medium ${outcome === o ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
								children: o
							}, o))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Call Notes"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								value: note,
								onChange: (e) => setNote(e.target.value),
								placeholder: "What did the client say?",
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Next Action Date & Time"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "datetime-local",
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "w-full",
							onClick: () => {
								onLog(item.id, outcome, note);
								setNote("");
							},
							children: "Log Outcome"
						})
					]
				}),
				tab === "Lead" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
					{
						label: "Lead Name",
						value: item.lead
					},
					{
						label: "Phone",
						value: item.phone
					},
					{
						label: "Destination",
						value: item.dest
					},
					{
						label: "Lead ID",
						value: `L-${item.id}`
					},
					{
						label: "Budget",
						value: `₹${item.budget.toLocaleString("en-IN")}`
					},
					{
						label: "Assigned To",
						value: item.assigned
					}
				] })
			]
		})
	});
}
//#endregion
export { FollowUps as component };
