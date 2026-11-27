import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Lt as MapPin, Xn as Bus, _ as UserCheck, cr as ArrowUpFromLine, dt as Phone, lt as Plane, pr as ArrowDownToLine, rt as Radio, u as Users } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, R as Toolbar, S as Pill, k as SheetTitle, n as Card, r as DataTable, v as IconBtn, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as STAFF, r as LEADS, s as demoOnly, t as DESTS } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/live-operations-CBuuObUs.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TIMES = [
	"05:40",
	"07:15",
	"09:20",
	"11:05",
	"13:30",
	"15:45",
	"17:40",
	"19:20",
	"21:15"
];
var STATUSES = [
	"Live",
	"Arriving",
	"Departing",
	"Upcoming",
	"Completed"
];
var TABS = [
	"All Movements",
	"Live Now",
	"Starting Today",
	"Ending Today",
	"Upcoming (7D)"
];
!LEADS.length || LEADS.slice(0, 12).map((l, i) => {
	const dest = DESTS[i % DESTS.length];
	const status = STATUSES[i % STATUSES.length];
	const pad = (n) => String(n).padStart(2, "0");
	return {
		id: `MV-${2200 + i}`,
		booking: `TRV-2026-${1041 + i}`,
		customer: l.name,
		dest,
		pax: l.pax + 1,
		arrival: `${pad(19 + i % 9)} Nov 2026, ${TIMES[i % TIMES.length]}`,
		departure: `${pad(21 + i % 8)} Nov 2026, ${TIMES[(i + 3) % TIMES.length]}`,
		ops: STAFF[i % STAFF.length],
		status,
		live: status === "Live",
		startToday: status === "Arriving" || status === "Departing",
		endToday: status === "Departing",
		upcoming7d: status === "Upcoming" || status === "Arriving"
	};
});
demoOnly([
	{
		time: "05:40",
		kind: "Arrival",
		booking: "TRV-2026-1041",
		customer: LEADS[0]?.name ?? "",
		dest: DESTS[0],
		pax: 3
	},
	{
		time: "07:15",
		kind: "Departure",
		booking: "TRV-2026-1046",
		customer: LEADS[5]?.name ?? "",
		dest: DESTS[2],
		pax: 2
	},
	{
		time: "09:20",
		kind: "Arrival",
		booking: "TRV-2026-1043",
		customer: LEADS[2]?.name ?? "",
		dest: DESTS[6],
		pax: 4
	},
	{
		time: "11:05",
		kind: "Arrival",
		booking: "TRV-2026-1048",
		customer: LEADS[7]?.name ?? "",
		dest: DESTS[4],
		pax: 2
	},
	{
		time: "13:30",
		kind: "Departure",
		booking: "TRV-2026-1044",
		customer: LEADS[3]?.name ?? "",
		dest: DESTS[8],
		pax: 5
	},
	{
		time: "17:40",
		kind: "Arrival",
		booking: "TRV-2026-1049",
		customer: LEADS[8]?.name ?? "",
		dest: DESTS[5],
		pax: 3
	},
	{
		time: "19:20",
		kind: "Departure",
		booking: "TRV-2026-1050",
		customer: LEADS[9]?.name ?? "",
		dest: DESTS[10],
		pax: 2
	},
	{
		time: "21:15",
		kind: "Arrival",
		booking: "TRV-2026-1052",
		customer: LEADS[11]?.name ?? "",
		dest: DESTS[1],
		pax: 6
	}
]);
var movementCols = (onView) => [
	{
		key: "booking",
		label: "Booking",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			onClick: () => onView(m),
			className: "font-semibold text-primary hover:underline",
			children: m.booking
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted-foreground",
			children: m.id
		})] })
	},
	{
		key: "customer",
		label: "Customer",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: m.customer
		})
	},
	{
		key: "dest",
		label: "Destination",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
			tone: "blue",
			children: m.dest
		})
	},
	{
		key: "pax",
		label: "Pax",
		render: (m) => `${m.pax} travellers`
	},
	{
		key: "arrival",
		label: "Arrival",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownToLine, { className: "mr-1 inline h-3.5 w-3.5 text-success" }), m.arrival]
		})
	},
	{
		key: "departure",
		label: "Departure",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpFromLine, { className: "mr-1 inline h-3.5 w-3.5 text-destructive" }), m.departure]
		})
	},
	{
		key: "ops",
		label: "Ops Staff",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
			tone: "violet",
			children: m.ops
		})
	},
	{
		key: "status",
		label: "Status",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status })
	},
	{
		key: "act",
		label: "Actions",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "outline",
				onClick: () => onView(m),
				children: "View"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
				title: `Calling ops ${m.ops}...`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" })
			})]
		})
	}
];
function LiveOperations() {
	const [tab, setTab] = (0, import_react.useState)("All Movements");
	const [q, setQ] = (0, import_react.useState)("");
	const [view, setView] = (0, import_react.useState)(null);
	const dashboardQuery = useQuery({
		queryKey: ["operations", "daily-dashboard"],
		queryFn: () => api.get("/operations-ext/daily-dashboard"),
		refetchInterval: 6e4
	});
	const dashboard = dashboardQuery.data;
	const movements = [
		...(dashboard?.activeTrips ?? []).map((item) => ({
			...item,
			status: "Live",
			live: true,
			startToday: false,
			endToday: false,
			upcoming7d: false
		})),
		...(dashboard?.departuresToday ?? []).map((item) => ({
			...item,
			status: "Departing",
			live: false,
			startToday: true,
			endToday: false,
			upcoming7d: true
		})),
		...(dashboard?.arrivalsToday ?? []).map((item) => ({
			...item,
			status: "Arriving",
			live: false,
			startToday: false,
			endToday: true,
			upcoming7d: false
		}))
	].map((item) => ({
		id: item.id,
		booking: item.reference,
		customer: item.name,
		dest: item.destination || "—",
		pax: item.pax ?? 0,
		arrival: item.returnDate ?? "—",
		departure: item.date || "—",
		ops: item.owner || "Unassigned",
		status: item.status,
		live: item.live,
		startToday: item.startToday,
		endToday: item.endToday,
		upcoming7d: item.upcoming7d
	}));
	const timeline = [...(dashboard?.arrivalsToday ?? []).map((e) => ({
		time: e.returnDate ?? dashboard?.date ?? "—",
		kind: "Arrival",
		booking: e.reference,
		customer: e.name,
		dest: e.destination || "—",
		pax: e.pax ?? 0
	})), ...(dashboard?.departuresToday ?? []).map((e) => ({
		time: e.date || dashboard?.date || "—",
		kind: "Departure",
		booking: e.reference,
		customer: e.name,
		dest: e.destination || "—",
		pax: e.pax ?? 0
	}))];
	const rows = movements.filter((m) => {
		return (tab === "All Movements" || tab === "Live Now" && m.live || tab === "Starting Today" && m.startToday || tab === "Ending Today" && m.endToday || tab === "Upcoming (7D)" && m.upcoming7d) && (m.customer + m.booking + m.dest + m.ops).toLowerCase().includes(q.toLowerCase());
	});
	const liveTours = dashboard?.summary.activeTrips ?? 0;
	const arrivals = dashboard?.summary.arrivalsToday ?? 0;
	const departures = dashboard?.summary.departuresToday ?? 0;
	const upcoming = movements.filter((m) => m.upcoming7d).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Live Operations",
			subtitle: "Everything moving on the ground right now"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Live Tours Today",
				value: liveTours,
				sub: "Active on the ground",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Arrivals Today",
				value: arrivals,
				sub: "Guests landing",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownToLine, { className: "h-5 w-5" }),
				tone: "blue"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Departures Today",
				value: departures,
				sub: "Guests returning",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpFromLine, { className: "h-5 w-5" }),
				tone: "orange"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Upcoming (7D)",
				value: upcoming,
				sub: "Scheduled movements",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
				tone: "violet"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: "Today's Movements",
			className: "mb-5",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-3 overflow-x-auto pb-1",
				children: [timeline.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "w-full rounded-[14px] border border-dashed border-border/70 bg-muted/20 py-8 text-center text-[13px] text-muted-foreground",
					children: "No arrivals or departures scheduled for today."
				}), timeline.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-[240px] rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-muted/30",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-1 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[15px] font-semibold tabular-nums tracking-[-0.01em]",
								children: e.time
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: e.kind === "Arrival" ? "green" : "red",
								children: e.kind
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium",
							children: e.customer
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								e.booking,
								" · ",
								e.pax,
								" pax"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 flex items-center gap-1 text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3 w-3" }), e.dest]
						})
					]
				}, `${e.booking}-${e.time}`))]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-b border-border/60 px-3 py-2.5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
					className: "mb-0",
					tabs: TABS,
					value: tab,
					onChange: setTab
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, {
				flush: true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search movements by booking, customer, ops staff...",
					value: q,
					onChange: setQ
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => {
						dashboardQuery.refetch();
						toast.success("Live operations refreshed");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-4 w-4" }), "Sync Live"]
				})]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			cols: movementCols((m) => setView(m)),
			rows,
			total: rows.length,
			label: "movements"
		}),
		dashboardQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-muted-foreground",
			children: "Loading live operations…"
		}),
		dashboardQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-destructive",
			children: dashboardQuery.error instanceof Error ? dashboardQuery.error.message : "Could not load operations dashboard."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: !!view,
			onOpenChange: (o) => {
				if (!o) setView(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-xl",
				children: view && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MovementDetail, { m: view })
			})
		})
	] });
}
function MovementDetail({ m }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
			className: "flex items-center gap-2",
			children: [
				m.booking,
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status })
			]
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mt-1 text-sm text-muted-foreground",
			children: [
				m.customer,
				" · ",
				m.dest,
				" · ",
				m.pax,
				" travellers"
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-4 space-y-3",
			children: [
				{
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownToLine, { className: "h-4 w-4" }),
					k: "Arrival",
					v: m.arrival
				},
				{
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpFromLine, { className: "h-4 w-4" }),
					k: "Departure",
					v: m.departure
				},
				{
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-4 w-4" }),
					k: "Ops Staff",
					v: m.ops
				},
				{
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-4 w-4" }),
					k: "Vehicle",
					v: "Innova Crysta · HP-01-AB-4521"
				},
				{
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4" }),
					k: "Group Size",
					v: `${m.pax} travellers`
				}
			].map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground",
						children: r.icon
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm text-muted-foreground",
						children: r.k
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ml-auto text-sm font-medium",
						children: r.v
					})
				]
			}, r.k))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 flex flex-wrap gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => toast.success(`Calling ${m.customer}...`),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4" }), "Call Guest"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "outline",
				onClick: () => toast.success(`Checklist shared with ${m.ops}`),
				children: "Share Ops Checklist"
			})]
		})
	] });
}
//#endregion
export { LiveOperations as component };
