import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as errorMessage, r as useAuth } from "./auth-G-xMkuFr.mjs";
import { Ct as useTodayAgenda, M as useDashboardAlerts, f as useCallAnalytics, j as useDashboard } from "./hooks-BX3CM8Hn.mjs";
import { $t as IndianRupee, Fn as CircleCheck, Jn as CalendarClock, S as TriangleAlert, gt as PhoneCall, kn as Clock3, lt as Plane, nt as Receipt, pn as FileText, u as Users, ur as ArrowRight } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, S as Pill, n as Card, p as Empty, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as XAxis, d as ResponsiveContainer, f as Tooltip, i as YAxis, o as Area, s as CartesianGrid, t as AreaChart } from "../_libs/recharts+[...].mjs";
import { t as LandingPage } from "./landing-CZHWMhb0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-B97RcxTx.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var QUICK_LINKS = [
	["Leads", "/leads"],
	["Quotations", "/quotations"],
	["Bookings", "/bookings"],
	["Invoices", "/invoices"],
	["Calendar", "/calendar"]
];
var currency = (value, code = "INR") => new Intl.NumberFormat("en-IN", {
	style: "currency",
	currency: code,
	maximumFractionDigits: 0
}).format(value);
var localDate = (date) => {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
function Home() {
	const { status, user } = useAuth();
	if (status === "loading") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-[60vh] place-items-center text-sm text-muted-foreground",
		children: "Connecting to your workspace…"
	});
	if (status === "anonymous") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPage, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dashboard, { name: user?.name ?? "there" });
}
function Dashboard({ name }) {
	const [range, setRange] = (0, import_react.useState)("30D");
	const [customFrom, setCustomFrom] = (0, import_react.useState)(() => localDate(/* @__PURE__ */ new Date(Date.now() - 25056e5)));
	const [customTo, setCustomTo] = (0, import_react.useState)(() => localDate(/* @__PURE__ */ new Date()));
	const dates = (0, import_react.useMemo)(() => {
		if (range === "Custom") return {
			from: customFrom,
			to: customTo
		};
		const to = /* @__PURE__ */ new Date();
		const from = new Date(to);
		const days = range === "Today" ? 1 : range === "7D" ? 7 : 30;
		from.setDate(from.getDate() - days + 1);
		return {
			from: localDate(from),
			to: localDate(to)
		};
	}, [
		range,
		customFrom,
		customTo
	]);
	const dashboard = useDashboard(dates);
	const alerts = useDashboardAlerts();
	const agenda = useTodayAgenda();
	const callDays = range === "Today" ? 1 : range === "7D" ? 7 : 30;
	const calls = useCallAnalytics(callDays);
	const overview = dashboard.data;
	const metrics = overview?.metrics;
	const baseCurrency = overview?.fx?.baseCurrency || "INR";
	const errors = [
		dashboard.error,
		alerts.error,
		agenda.error
	].filter(Boolean);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "CRM Command Centre",
				subtitle: `Welcome, ${name}. Metrics and activity below are loaded from your workspace.`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						"aria-label": "Dashboard date range",
						value: range,
						onChange: (event) => setRange(event.target.value),
						className: "h-9 rounded-md border border-input bg-background px-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Today",
								children: "Today"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "7D",
								children: "Last 7 days"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "30D",
								children: "Last 30 days"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Custom",
								children: "Custom"
							})
						]
					}), range === "Custom" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						"aria-label": "From date",
						type: "date",
						value: customFrom,
						onChange: (event) => {
							const next = event.target.value;
							setCustomFrom(next);
							if (next > customTo) setCustomTo(next);
						},
						className: "h-9 rounded-md border border-input bg-background px-2 text-sm"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						"aria-label": "To date",
						type: "date",
						min: customFrom,
						value: customTo,
						onChange: (event) => setCustomTo(event.target.value),
						className: "h-9 rounded-md border border-input bg-background px-2 text-sm"
					})] })]
				})
			}),
			errors.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				role: "alert",
				className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
				children: [
					"Some dashboard data could not load: ",
					errorMessage(errors[0]),
					". Retry the affected page or refresh."
				]
			}),
			dashboard.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Workspace performance",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Loading live metrics…"
				})
			}) : metrics ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
				cols: 4,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Revenue",
						value: currency(metrics.revenue, baseCurrency),
						sub: `${currency(metrics.collected, baseCurrency)} collected`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" }),
						tone: "green"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Bookings",
						value: metrics.bookings.toLocaleString("en-IN"),
						sub: `${metrics.confirmedBookings} confirmed`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
						tone: "blue"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "New Leads",
						value: metrics.newLeads.toLocaleString("en-IN"),
						sub: `${metrics.conversionRate.toFixed(1)}% conversion`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
						tone: "violet"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Outstanding",
						value: currency(metrics.outstanding, baseCurrency),
						sub: `${metrics.quotationsSent} quotations sent`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-5 w-5" }),
						tone: "orange"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Open Tasks",
						value: metrics.openTasks.toLocaleString("en-IN"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Upcoming Departures",
						value: metrics.upcomingDepartures.toLocaleString("en-IN"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Average Booking",
						value: currency(metrics.averageBookingValue, baseCurrency),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Gross Margin",
						value: metrics.grossMargin === null ? "—" : currency(metrics.grossMargin, baseCurrency),
						sub: metrics.grossMarginPercent === null ? "Not available" : `${metrics.grossMarginPercent.toFixed(1)}%`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-5 w-5" })
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Workspace performance",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No live metrics are available for this date range." })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 xl:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Revenue and bookings",
					children: overview?.revenueSeries?.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-72",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AreaChart, {
							data: overview.revenueSeries,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
									strokeDasharray: "3 3",
									stroke: "var(--border)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									dataKey: "month",
									fontSize: 11
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
									yAxisId: "revenue",
									fontSize: 11,
									tickFormatter: (value) => currency(Number(value), baseCurrency)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
									yAxisId: "bookings",
									orientation: "right",
									fontSize: 11
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { formatter: (value, key) => key === "revenue" ? currency(Number(value), baseCurrency) : Number(value) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
									yAxisId: "revenue",
									type: "monotone",
									dataKey: "revenue",
									name: "Revenue",
									stroke: "var(--primary)",
									fill: "var(--primary)",
									fillOpacity: .12
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
									yAxisId: "bookings",
									type: "monotone",
									dataKey: "bookings",
									name: "Bookings",
									stroke: "var(--success)",
									fill: "var(--success)",
									fillOpacity: .08
								})
							]
						}) })
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No revenue or booking history is available for this range." })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Sales pipeline",
					actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/leads",
						className: "text-xs font-medium text-primary",
						children: ["Open leads ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "inline h-3 w-3" })]
					}),
					children: overview?.pipeline?.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: overview.pipeline.map((stage, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-1 flex justify-between text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stage.stage }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								stage.count,
								" · ",
								currency(stage.value, baseCurrency)
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-2 overflow-hidden rounded-full bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-full rounded-full bg-primary",
								style: { width: `${Math.min(100, Math.max(0, stage.count / Math.max(...overview.pipeline.map((row) => row.count), 1) * 100))}%` }
							})
						})] }, `${stage.stage}-${index}`))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No pipeline records for this range." })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 xl:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Today’s schedule",
					actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/calendar",
						className: "text-xs font-medium text-primary",
						children: ["Open calendar ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "inline h-3 w-3" })]
					}),
					children: agenda.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Loading today’s agenda…"
					}) : agenda.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgendaGroup, {
								title: "Follow-ups & tasks",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }),
								rows: agenda.data.tasks.map((task) => ({
									id: task.id,
									title: task.title,
									detail: `${task.time || "No time"} · ${task.owner}`,
									status: task.priority
								}))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgendaGroup, {
								title: "Meetings",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-4 w-4" }),
								rows: agenda.data.meetings.map((meeting) => ({
									id: meeting.id,
									title: meeting.title,
									detail: `${meeting.time || "No time"} · ${meeting.owner}`,
									status: meeting.status
								}))
							}),
							!agenda.data.tasks.length && !agenda.data.meetings.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No tasks or meetings scheduled today." })
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "Today’s schedule could not be loaded." })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Needs attention",
					actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/notifications",
						className: "text-xs font-medium text-primary",
						children: ["All notifications ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "inline h-3 w-3" })]
					}),
					children: alerts.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Loading alerts…"
					}) : alerts.data?.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: alerts.data.slice(0, 8).map((alert, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2 rounded-lg border p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 h-4 w-4 shrink-0 text-warning" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium",
								children: alert.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: alert.body
							})] })]
						}, `${alert.id || alert.title}-${index}`))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No active alerts." })
				})]
			}),
			range === "Custom" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Call analytics",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "The call analytics service currently supports trailing periods only. Choose Today, 7 days or 30 days to view call metrics."
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: `Call analytics · ${calls.data?.days ?? callDays} day${(calls.data?.days ?? callDays) === 1 ? "" : "s"}`,
				children: calls.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Loading logged call analytics…"
				}) : calls.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Calls logged",
							value: calls.data.total,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-5 w-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Answered",
							value: calls.data.answered,
							sub: `${calls.data.connectRate.toFixed(1)}% connect rate`,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5" }),
							tone: "green"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "No answer",
							value: calls.data.noAnswer,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5" }),
							tone: "orange"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Average call",
							value: `${calls.data.averageMinutes.toFixed(1)} min`,
							sub: `${calls.data.converted} converted`,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "h-5 w-5" }),
							tone: "violet"
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No call analytics are available." })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Quick links",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: QUICK_LINKS.map(([label, to]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						variant: "outline",
						size: "sm",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to,
							children: label
						})
					}, to))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-xs text-muted-foreground",
					children: "Actions open the relevant module. Record creation and sending happen in that module and report its actual save result."
				})]
			})
		]
	});
}
function AgendaGroup({ title, icon, rows }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
		className: "mb-2 flex items-center gap-2 text-sm font-medium",
		children: [icon, title]
	}), rows.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
		className: "space-y-2",
		children: rows.map((row, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "flex items-center justify-between gap-3 rounded-lg border p-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-sm font-medium",
					children: row.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: row.detail
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "gray",
				children: row.status
			})]
		}, `${row.id || row.title}-${index}`))
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-muted-foreground",
		children: "Nothing scheduled."
	})] });
}
//#endregion
export { Home as component };
