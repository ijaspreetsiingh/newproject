import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Rt as useUpdateSubscription, o as useBillingInvoices, s as useBillingPlans, yt as useSubscription } from "./hooks-BX3CM8Hn.mjs";
import { Jn as CalendarClock, L as Sparkles, Qt as Info, Sn as CreditCard, nt as Receipt, or as BadgeCheck, u as Users, zn as Check } from "../_libs/lucide-react.mjs";
import { C as Progress, I as TabBar, M as Stat, N as Stats, P as StatusPill, S as Pill, i as DataTablePro, n as Card, p as Empty, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { i as formatDate } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/billing-CRJYo4AL.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TABS = [
	"Subscription",
	"Plans",
	"Invoices"
];
/** Formats a plan/invoice amount using its own currency code. */
function money(value, currency) {
	const n = Number(value);
	if (!Number.isFinite(n)) return String(value);
	return `${currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "EUR" ? "€" : ""}${n.toLocaleString("en-IN")}`;
}
function metricLabel(metric) {
	return metric.charAt(0).toUpperCase() + metric.slice(1);
}
function Billing() {
	const [tab, setTab] = (0, import_react.useState)("Subscription");
	const subQuery = useSubscription();
	const plansQuery = useBillingPlans();
	const invoicesQuery = useBillingInvoices();
	const updateSub = useUpdateSubscription();
	const data = subQuery.data;
	if (subQuery.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, { title: "Billing & Subscription" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: "Loading subscription…"
		}) })]
	});
	if (subQuery.isError || !data) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, { title: "Billing & Subscription" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(subQuery.error) || "Could not load your subscription." })]
	});
	const { subscription, plan, usage } = data;
	const cancelPending = subscription.cancelAtPeriodEnd;
	const cycleAmount = subscription.billingCycle === "Yearly" ? plan.priceYearly : plan.priceMonthly;
	const toggleCancel = () => {
		updateSub.mutate({ cancelAtPeriodEnd: !cancelPending }, {
			onSuccess: () => toast.success(cancelPending ? "Subscription resumed" : "Subscription will end at the period end"),
			onError: (e) => toast.error(errorMessage(e) || "Could not update the subscription")
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Billing & Subscription",
				subtitle: `${plan.name} · ${subscription.billingCycle} · renews ${formatDate(subscription.currentPeriodEnd)}`
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Current Plan",
					value: plan.name,
					sub: subscription.status,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "h-5 w-5" }),
					tone: subscription.status.toLowerCase() === "active" ? "green" : "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Billing Cycle",
					value: subscription.billingCycle,
					sub: `${money(cycleAmount, plan.currency)} / ${subscription.billingCycle === "Yearly" ? "year" : "month"}`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Seats",
					value: subscription.seats,
					sub: "Licensed members",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Renews On",
					value: formatDate(subscription.currentPeriodEnd),
					sub: cancelPending ? "Cancels at period end" : "Auto-renews",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" }),
					tone: cancelPending ? "red" : "green"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
				tabs: TABS,
				value: tab,
				onChange: (v) => setTab(v)
			}),
			tab === "Subscription" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 lg:grid-cols-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Current Plan",
					className: "lg:col-span-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[17px] font-semibold tracking-[-0.02em]",
										children: plan.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: subscription.status })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm text-muted-foreground",
									children: [
										money(cycleAmount, plan.currency),
										" billed",
										" ",
										subscription.billingCycle === "Yearly" ? "yearly" : "monthly",
										" ·",
										" ",
										subscription.seats,
										" ",
										subscription.seats === 1 ? "seat" : "seats"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: cancelPending ? "default" : "outline",
								size: "sm",
								onClick: toggleCancel,
								disabled: updateSub.isPending,
								children: cancelPending ? "Resume subscription" : "Cancel at period end"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[12px] border border-border/60 p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-semibold uppercase tracking-widest text-muted-foreground",
									children: "Period start"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm",
									children: formatDate(subscription.currentPeriodStart)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[12px] border border-border/60 p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-semibold uppercase tracking-widest text-muted-foreground",
									children: "Period end"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm",
									children: formatDate(subscription.currentPeriodEnd)
								})]
							})]
						}),
						plan.features.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-semibold uppercase tracking-widest text-muted-foreground",
								children: "Included in this plan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-2 grid gap-1.5 sm:grid-cols-2",
								children: plan.features.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4 shrink-0 text-success" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: f })]
								}, f))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-4 flex items-start gap-2 rounded-[12px] bg-muted/50 p-3 text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "mt-0.5 h-3.5 w-3.5 shrink-0" }), "Plan, seat and billing-cycle changes are handled by your Traveldesk account manager. You can cancel or resume the current plan from here."]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Usage this period",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-4",
						children: usage.map((m) => {
							const limit = m.limit ?? null;
							const capped = limit !== null;
							const tone = !capped ? "blue" : m.used >= limit ? "red" : m.used / limit > .8 ? "orange" : "green";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-foreground",
										children: metricLabel(m.metric)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-muted-foreground",
										children: [
											m.used,
											" ",
											capped ? `/ ${limit}` : "/ unlimited"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
									value: m.used,
									max: capped ? limit : Math.max(m.used, 1),
									tone,
									showLabel: capped
								})]
							}, m.metric);
						})
					})
				})]
			}),
			tab === "Plans" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				plansQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Loading plans…"
				}) }),
				plansQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(plansQuery.error) || "Could not load plans." }),
				plansQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 md:grid-cols-2 lg:grid-cols-3",
					children: plansQuery.data.map((p) => {
						const current = p.key === plan.key;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
							className: current ? "ring-2 ring-primary/40" : "",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[15px] font-semibold tracking-[-0.02em]",
										children: p.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [p.popular && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
											tone: "violet",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3 w-3" }), " Popular"]
										}), current && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: "green",
											children: "Current"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-3 text-[26px] font-semibold tracking-[-0.035em]",
									children: [money(p.priceMonthly, p.currency), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-normal text-muted-foreground",
										children: " / mo"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [money(p.priceYearly, p.currency), " billed yearly"]
								}),
								p.features.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-4 space-y-1.5",
									children: p.features.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-center gap-2 text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4 shrink-0 text-success" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: f })]
									}, f))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-4 flex flex-wrap gap-1.5",
									children: Object.entries(p.limits).map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
										tone: "gray",
										children: [
											metricLabel(k),
											": ",
											v
										]
									}, k))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-xs text-muted-foreground",
									children: current ? "You are on this plan." : "Contact your account manager to switch to this plan."
								})
							]
						}, p.key);
					})
				})
			] }),
			tab === "Invoices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				invoicesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Loading billing history…"
				}) }),
				invoicesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(invoicesQuery.error) || "Could not load billing history." }),
				invoicesQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Billing history",
					actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "gray",
						children: invoicesQuery.data.totals.currency
					}),
					children: invoicesQuery.data.invoices.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2 rounded-[12px] bg-muted/50 p-3 text-sm text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "mt-0.5 h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: invoicesQuery.data.note })]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
						cols: [
							{
								key: "number",
								label: "Invoice",
								render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: r.number
								})
							},
							{
								key: "date",
								label: "Date",
								render: (r) => formatDate(r.date),
								sortValue: (r) => r.date
							},
							{
								key: "amount",
								label: "Amount",
								align: "right",
								render: (r) => money(r.amount, r.currency),
								sortValue: (r) => Number(r.amount) || 0
							},
							{
								key: "status",
								label: "Status",
								render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
							}
						],
						rows: invoicesQuery.data.invoices,
						getRowId: (r) => r.id,
						label: "invoices",
						selectable: false,
						total: invoicesQuery.data.invoices.length,
						empty: "No invoices yet."
					})
				}) })
			] })
		]
	});
}
//#endregion
export { Billing as component };
