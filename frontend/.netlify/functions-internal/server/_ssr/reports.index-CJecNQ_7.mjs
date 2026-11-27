import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { dt as useReport, f as useCallAnalytics } from "./hooks-BX3CM8Hn.mjs";
import { $t as IndianRupee, C as TrendingUp, Q as RotateCcw, Wn as Calendar, _ as UserCheck, _t as Percent, gt as PhoneCall, u as Users, xn as Download } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, S as Pill, T as SegmentedControl, n as Card, p as Empty, r as DataTable, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { c as inr } from "./crm-data-DHnPecvX.mjs";
import { a as XAxis, c as Bar, d as ResponsiveContainer, f as Tooltip, i as YAxis, l as Pie, n as PieChart, o as Area, p as Legend, r as BarChart, s as CartesianGrid, t as AreaChart, u as Cell } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reports.index-CJecNQ_7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TABS = [
	"Lead Reports",
	"Sales & Conversion",
	"Call Reports",
	"Booking Revenue",
	"Destination Analysis",
	"Staff Performance"
];
var COLORS = [
	"var(--chart-1)",
	"var(--chart-2)",
	"var(--chart-3)",
	"var(--chart-4)",
	"var(--chart-5)",
	"var(--success)"
];
var RANGE_OPTS = [
	{
		value: "7D",
		label: "7 Days"
	},
	{
		value: "30D",
		label: "30 Days"
	},
	{
		value: "90D",
		label: "90 Days"
	},
	{
		value: "Custom",
		label: "Custom"
	}
];
/** Backend report key behind each tab — the export button uses the same one. */
var REPORT_FOR_TAB = {
	"Lead Reports": "sales",
	"Sales & Conversion": "quotations-by-status",
	"Call Reports": void 0,
	"Booking Revenue": "bookings",
	"Destination Analysis": "destination",
	"Staff Performance": "revenue-by-owner"
};
var RANGE_DAYS = {
	"7D": 7,
	"30D": 30,
	"90D": 90
};
var FUNNEL_STAGES = [
	"New",
	"Contacted",
	"Qualified",
	"Quoted",
	"Won"
];
var asReport = (data) => data ?? { rows: [] };
function ReportGuard({ isLoading, isError, error, children }) {
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "py-16 text-center text-sm text-muted-foreground",
		children: "Loading report…"
	});
	if (isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(error) });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var fmtMinutes = (minutes) => {
	const total = Math.round(minutes * 60);
	return `${Math.floor(total / 60)}m ${total % 60}s`;
};
function isoDaysAgo(days) {
	const d = /* @__PURE__ */ new Date();
	d.setDate(d.getDate() - days);
	return d.toISOString().slice(0, 10);
}
function daysBetween(from, to) {
	const a = new Date(from).getTime();
	const b = new Date(to).getTime();
	if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 30;
	return Math.round((b - a) / 864e5);
}
function DateRangeBar({ range, setRange, from, setFrom, to, setTo, onExport, canExport }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-4 flex flex-wrap items-center gap-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
				options: RANGE_OPTS.map((r) => ({
					value: r.value,
					label: r.label
				})),
				value: range,
				onChange: setRange
			}),
			range === "Custom" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1.5 rounded-[10px] border border-input bg-card px-3 h-9",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3.5 w-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "date",
					value: from,
					onChange: (e) => setFrom(e.target.value),
					className: "bg-transparent text-sm outline-none"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1.5 rounded-[10px] border border-input bg-card px-3 h-9",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3.5 w-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "date",
					value: to,
					onChange: (e) => setTo(e.target.value),
					className: "bg-transparent text-sm outline-none"
				})]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => {
					setRange("30D");
					setFrom("");
					setTo("");
					toast("Filters reset");
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), "Reset"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				className: "ml-auto",
				disabled: !canExport,
				title: canExport ? "Export the current report" : "Call analytics has no file export yet",
				onClick: onExport,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			})
		]
	});
}
function LeadReports({ filter }) {
	const query = useReport("sales", filter);
	const data = asReport(query.data);
	const s = data.summary ?? {};
	const statusRanked = data.byStatus ?? [];
	const series = (0, import_react.useMemo)(() => (data.series ?? []).map((r) => ({
		m: r.month,
		leads: r.count
	})), [data.series]);
	const funnel = FUNNEL_STAGES.map((stage) => ({
		stage,
		v: statusRanked.find((r) => r.label === stage)?.count ?? 0
	}));
	const statusBar = statusRanked.map((r) => ({
		n: r.label,
		v: r.count
	}));
	const sourceDonut = (data.bySource ?? []).slice(0, 6).map((r) => ({
		name: r.label,
		value: r.count
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportGuard, {
		isLoading: query.isLoading,
		isError: query.isError,
		error: query.error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Leads",
					value: (s.records ?? 0).toLocaleString("en-IN"),
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Won",
					value: s.won ?? 0,
					tone: "green",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Conversion",
					value: `${s.conversionRate ?? 0}%`,
					tone: "violet",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Won Value",
					value: inr(s.revenue ?? 0),
					tone: "orange",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
				})
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 lg:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Lead Volume Trend",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AreaChart, {
								data: series,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "var(--border)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "m",
										fontSize: 11
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 11 }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
										type: "monotone",
										dataKey: "leads",
										name: "Leads",
										stroke: "var(--primary)",
										fill: "var(--primary)",
										fillOpacity: .12
									})
								]
							}) })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Conversion Funnel",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: funnel,
								layout: "vertical",
								margin: { left: 16 },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "var(--border)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										type: "number",
										fontSize: 11
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										type: "category",
										dataKey: "stage",
										width: 80,
										fontSize: 11
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "v",
										fill: "var(--primary)",
										radius: [
											0,
											6,
											6,
											0
										]
									})
								]
							}) })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Status Distribution",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-64",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: statusBar,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "var(--border)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "n",
										fontSize: 10,
										angle: -20,
										textAnchor: "end",
										height: 50
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 11 }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "v",
										fill: "var(--chart-2)",
										radius: [
											6,
											6,
											0,
											0
										]
									})
								]
							}) })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Source Breakdown",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-64",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PieChart, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pie, {
									data: sourceDonut,
									dataKey: "value",
									nameKey: "name",
									innerRadius: 50,
									outerRadius: 85,
									children: sourceDonut.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: COLORS[i % COLORS.length] }, i))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { wrapperStyle: { fontSize: 11 } })
							] }) })
						})
					})
				]
			})]
		})
	});
}
function SalesConversion({ filter }) {
	const quotes = useReport("quotations-by-status", filter);
	const sales = useReport("sales", filter);
	const qData = asReport(quotes.data);
	const sData = asReport(sales.data);
	const s = sData.summary ?? {};
	const quoteRows = qData.rows ?? [];
	const quoteCount = quoteRows.reduce((sum, r) => sum + Number(r["count"] ?? 0), 0);
	const quoteValue = quoteRows.reduce((sum, r) => sum + Number(r["revenue"] ?? 0), 0);
	const quoteChart = quoteRows.map((r) => ({
		n: String(r["label"] ?? "Unassigned"),
		v: Number(r["count"] ?? 0)
	}));
	const sourceChart = (sData.bySource ?? []).map((r) => ({
		n: r.label,
		v: r.count
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportGuard, {
		isLoading: quotes.isLoading || sales.isLoading,
		isError: quotes.isError || sales.isError,
		error: quotes.error ?? sales.error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Quotations",
					value: quoteCount.toLocaleString("en-IN"),
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Quote Value",
					value: inr(quoteValue),
					tone: "violet",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Won",
					value: s.won ?? 0,
					tone: "green",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Win Rate",
					value: `${s.conversionRate ?? 0}%`,
					tone: "orange",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "h-5 w-5" })
				})
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Quotations by Status",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-72",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
							data: quoteChart,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
									strokeDasharray: "3 3",
									stroke: "var(--border)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									dataKey: "n",
									fontSize: 10,
									angle: -20,
									textAnchor: "end",
									height: 50
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 11 }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
									dataKey: "v",
									name: "Quotations",
									fill: "var(--chart-1)",
									radius: [
										6,
										6,
										0,
										0
									]
								})
							]
						}) })
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Leads by Source",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-72",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
							data: sourceChart,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
									strokeDasharray: "3 3",
									stroke: "var(--border)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									dataKey: "n",
									fontSize: 10,
									angle: -20,
									textAnchor: "end",
									height: 50
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 11 }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
									dataKey: "v",
									name: "Leads",
									fill: "var(--chart-3)",
									radius: [
										6,
										6,
										0,
										0
									]
								})
							]
						}) })
					})
				})]
			})]
		})
	});
}
function CallReports({ days }) {
	const query = useCallAnalytics(days);
	const a = query.data;
	const hours = (a?.byHour ?? []).map((r) => ({
		h: `${String(r.hour).padStart(2, "0")}:00`,
		calls: r.count
	}));
	const outcomes = (a?.byOutcome ?? []).map((r) => ({
		name: r.outcome,
		value: r.count
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportGuard, {
		isLoading: query.isLoading,
		isError: query.isError,
		error: query.error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Total Calls",
						value: (a?.total ?? 0).toLocaleString("en-IN"),
						sub: `Last ${days} days`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Answered",
						value: (a?.answered ?? 0).toLocaleString("en-IN"),
						sub: `${a?.connectRate ?? 0}% connect rate`,
						tone: "green",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Avg Talk Time",
						value: fmtMinutes(a?.averageMinutes ?? 0),
						tone: "violet",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "No Answer",
						value: (a?.noAnswer ?? 0).toLocaleString("en-IN"),
						tone: "red",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-5 w-5" })
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 lg:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Calls by Hour",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: hours,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "var(--border)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "h",
										fontSize: 10,
										interval: 2
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 11 }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "calls",
										name: "Calls",
										fill: "var(--chart-1)",
										radius: [
											6,
											6,
											0,
											0
										]
									})
								]
							}) })
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Call Outcomes",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PieChart, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pie, {
									data: outcomes,
									dataKey: "value",
									nameKey: "name",
									innerRadius: 50,
									outerRadius: 85,
									children: outcomes.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: COLORS[i % COLORS.length] }, i))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { wrapperStyle: { fontSize: 11 } })
							] }) })
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Top Callers",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						cols: callCols,
						rows: a?.byOwner ?? [],
						label: "agents"
					})
				})
			]
		})
	});
}
var callCols = [
	{
		key: "owner",
		label: "Agent",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: r.owner
		})
	},
	{
		key: "calls",
		label: "Calls"
	},
	{
		key: "converted",
		label: "Converted",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-semibold text-success",
			children: r.converted
		})
	},
	{
		key: "minutes",
		label: "Talk Time",
		render: (r) => fmtMinutes(r.minutes)
	}
];
function BookingRevenue({ filter }) {
	const query = useReport("bookings", filter);
	const data = asReport(query.data);
	const s = data.summary ?? {};
	const months = (0, import_react.useMemo)(() => (data.series ?? []).map((r) => ({
		m: r.month,
		revenue: r.value,
		bookings: r.count
	})), [data.series]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportGuard, {
		isLoading: query.isLoading,
		isError: query.isError,
		error: query.error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Booked Value",
						value: inr(s.revenue ?? 0),
						tone: "green",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Bookings",
						value: (s.records ?? 0).toLocaleString("en-IN"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Avg Booking",
						value: inr(s.averageValue ?? 0),
						tone: "violet",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Confirmed",
						value: (s.won ?? 0).toLocaleString("en-IN"),
						tone: "orange",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" })
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Monthly Revenue Trend",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-80",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AreaChart, {
							data: months,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
									strokeDasharray: "3 3",
									stroke: "var(--border)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									dataKey: "m",
									fontSize: 11
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
									fontSize: 11,
									tickFormatter: (v) => `₹${Math.round(Number(v) / 1e5)}L`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { formatter: (v) => inr(Number(v)) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
									type: "monotone",
									dataKey: "revenue",
									name: "Revenue",
									stroke: "var(--primary)",
									fill: "var(--primary)",
									fillOpacity: .15
								})
							]
						}) })
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Bookings per Month",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-56",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
							data: months,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
									strokeDasharray: "3 3",
									stroke: "var(--border)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									dataKey: "m",
									fontSize: 11
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 11 }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
									dataKey: "bookings",
									fill: "var(--chart-2)",
									radius: [
										6,
										6,
										0,
										0
									]
								})
							]
						}) })
					})
				})
			]
		})
	});
}
var destCols = [
	{
		key: "rank",
		label: "#",
		render: (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: i + 1
		})
	},
	{
		key: "destination",
		label: "Destination",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
			tone: "blue",
			children: r.destination
		})
	},
	{
		key: "bookings",
		label: "Bookings"
	},
	{
		key: "revenue",
		label: "Revenue",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-bold",
			children: inr(r.revenue)
		})
	},
	{
		key: "margin",
		label: "Margin",
		render: (r) => r.margin === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: "—"
		}) : inr(r.margin)
	},
	{
		key: "marginPercent",
		label: "Margin %",
		render: (r) => r.marginPercent === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: "—"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
			tone: r.marginPercent >= 15 ? "green" : r.marginPercent >= 8 ? "orange" : "red",
			children: [r.marginPercent, "%"]
		})
	}
];
function DestinationAnalysis({ filter }) {
	const query = useReport("destination", filter);
	const data = asReport(query.data);
	const rows = (0, import_react.useMemo)(() => (data.rows ?? []).map((r) => ({
		destination: String(r["destination"] ?? "Unassigned"),
		bookings: Number(r["bookings"] ?? 0),
		revenue: Number(r["revenue"] ?? 0),
		cost: r["cost"] === null || r["cost"] === void 0 ? null : Number(r["cost"]),
		margin: r["margin"] === null || r["margin"] === void 0 ? null : Number(r["margin"]),
		marginPercent: r["marginPercent"] === null || r["marginPercent"] === void 0 ? null : Number(r["marginPercent"])
	})), [data.rows]);
	const s = data.summary ?? {};
	const bestMargin = rows.reduce((best, r) => r.marginPercent === null ? best : best === null ? r.marginPercent : Math.max(best, r.marginPercent), null);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportGuard, {
		isLoading: query.isLoading,
		isError: query.isError,
		error: query.error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Destinations",
						value: rows.length,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Top Destination",
						value: rows[0]?.destination ?? "—",
						sub: `${rows[0]?.bookings ?? 0} bookings`,
						tone: "violet",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Total Revenue",
						value: inr(s.revenue ?? 0),
						tone: "green",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Best Margin",
						value: bestMargin === null ? "—" : `${bestMargin}%`,
						tone: "orange",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "h-5 w-5" })
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 lg:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Revenue by Destination",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: rows.slice(0, 8),
								layout: "vertical",
								margin: { left: 16 },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "var(--border)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										type: "number",
										fontSize: 11,
										tickFormatter: (v) => `₹${Math.round(Number(v) / 1e5)}L`
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										type: "category",
										dataKey: "destination",
										width: 90,
										fontSize: 11
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { formatter: (v) => inr(Number(v)) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "revenue",
										fill: "var(--primary)",
										radius: [
											0,
											6,
											6,
											0
										]
									})
								]
							}) })
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Bookings by Destination",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PieChart, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pie, {
									data: rows,
									dataKey: "bookings",
									nameKey: "destination",
									innerRadius: 45,
									outerRadius: 85,
									children: rows.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: COLORS[i % COLORS.length] }, i))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { wrapperStyle: { fontSize: 11 } })
							] }) })
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Destination Performance Table",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						cols: destCols,
						rows,
						label: "destinations"
					})
				})
			]
		})
	});
}
var staffCols = [
	{
		key: "label",
		label: "Owner",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: r.label
		})
	},
	{
		key: "count",
		label: "Bookings"
	},
	{
		key: "revenue",
		label: "Revenue",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-semibold",
			children: inr(r.revenue)
		})
	},
	{
		key: "margin",
		label: "Margin",
		render: (r) => r.margin === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: "—"
		}) : inr(r.margin)
	}
];
function StaffPerformance({ filter }) {
	const query = useReport("revenue-by-owner", filter);
	const data = asReport(query.data);
	const rows = (0, import_react.useMemo)(() => (data.rows ?? []).map((r) => ({
		label: String(r["label"] ?? "Unassigned"),
		count: Number(r["count"] ?? 0),
		revenue: Number(r["revenue"] ?? 0),
		cost: r["cost"] === null || r["cost"] === void 0 ? null : Number(r["cost"]),
		margin: r["margin"] === null || r["margin"] === void 0 ? null : Number(r["margin"])
	})), [data.rows]);
	const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
	const totalBookings = rows.reduce((sum, r) => sum + r.count, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportGuard, {
		isLoading: query.isLoading,
		isError: query.isError,
		error: query.error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Owners",
						value: rows.length,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Bookings",
						value: totalBookings.toLocaleString("en-IN"),
						tone: "green",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Revenue",
						value: inr(totalRevenue),
						tone: "violet",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Top Owner",
						value: rows[0]?.label ?? "—",
						sub: `${rows[0]?.count ?? 0} bookings`,
						tone: "orange",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" })
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Bookings by Owner",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-72",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
							data: rows.slice(0, 8),
							layout: "vertical",
							margin: { left: 24 },
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
									strokeDasharray: "3 3",
									stroke: "var(--border)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									type: "number",
									fontSize: 11
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
									type: "category",
									dataKey: "label",
									width: 120,
									fontSize: 11
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
									dataKey: "count",
									name: "Bookings",
									fill: "var(--primary)",
									radius: [
										0,
										6,
										6,
										0
									]
								})
							]
						}) })
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Per-Owner Performance Table",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						cols: staffCols,
						rows,
						label: "owners"
					})
				})
			]
		})
	});
}
function Reports() {
	const [tab, setTab] = (0, import_react.useState)(TABS[0]);
	const [range, setRange] = (0, import_react.useState)("30D");
	const [from, setFrom] = (0, import_react.useState)(() => isoDaysAgo(29));
	const [to, setTo] = (0, import_react.useState)(() => isoDaysAgo(0));
	const filter = (0, import_react.useMemo)(() => {
		if (range === "Custom") return {
			...from ? { from } : {},
			...to ? { to } : {}
		};
		return { from: isoDaysAgo(RANGE_DAYS[range] - 1) };
	}, [
		range,
		from,
		to
	]);
	const callDays = range === "Custom" ? daysBetween(from, to) : RANGE_DAYS[range];
	const reportKey = REPORT_FOR_TAB[tab];
	const exportCurrent = () => {
		if (!reportKey) {
			toast("Call analytics has no file export yet");
			return;
		}
		api.download(`/reports/${reportKey}/export.xlsx`, `${reportKey}.xlsx`, filter).then(() => toast.success("Report exported as Excel")).catch((error) => toast.error(errorMessage(error)));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Reports",
			subtitle: "Lead, sales, call, booking, destination and staff analysis."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: TABS,
			value: tab,
			onChange: setTab
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateRangeBar, {
			range,
			setRange,
			from,
			setFrom,
			to,
			setTo,
			onExport: exportCurrent,
			canExport: Boolean(reportKey)
		}),
		tab === "Lead Reports" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LeadReports, { filter }),
		tab === "Sales & Conversion" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SalesConversion, { filter }),
		tab === "Call Reports" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CallReports, { days: callDays }),
		tab === "Booking Revenue" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingRevenue, { filter }),
		tab === "Destination Analysis" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DestinationAnalysis, { filter }),
		tab === "Staff Performance" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StaffPerformance, { filter })
	] });
}
//#endregion
export { Reports as component };
