import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { c as useBotFlows, kt as useUpdateBotFlow, wt as useToggleBotFlow, y as useCreateBotFlow } from "./hooks-BX3CM8Hn.mjs";
import { On as Clock, T as Trash2, c as Wallet, fr as ArrowDown, jt as MessageSquare, ot as Plus, pn as FileText, sr as ArrowUp, t as Zap, u as Users, un as Funnel, vt as Pencil } from "../_libs/lucide-react.mjs";
import { C as Progress, D as SheetContent, E as Sheet, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, i as DataTablePro, k as SheetTitle, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { t as Switch } from "./switch-CvziVj_V.mjs";
import { s as numericId } from "./adapters-DrmNjlR3.mjs";
import { s as demoOnly } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/whatsapp.automation-6SRtn20P.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ICONS = {
	zap: Zap,
	clock: Clock,
	users: Users,
	file: FileText,
	wallet: Wallet
};
var TRIGGERS = [
	"New lead created (any source)",
	"Lead status changes",
	"Meeting scheduled",
	"Quotation sent, no reply in 48h",
	"Invoice payment overdue",
	"Keyword received on WhatsApp"
];
var ACTIONS = [
	"Send WhatsApp template",
	"Start drip sequence",
	"Assign to sales exec",
	"Add tag & notify team",
	"Schedule follow-up task"
];
var STOP_CRITERIA = [
	"Reply received",
	"Converted",
	"Opted out",
	"Negative sentiment"
];
var TEMPLATE_OPTIONS = [
	"diwali_offer_2026",
	"followup_quotation",
	"payment_reminder",
	"kashmir_group_departure"
];
var SEED_STEPS = demoOnly([
	{
		id: 1,
		day: "0",
		msg: "Hi {{name}}, we tried calling you. When is a good time to connect?"
	},
	{
		id: 2,
		day: "1",
		msg: "Sharing our best {{destination}} packages for you."
	},
	{
		id: 3,
		day: "3",
		msg: "Any questions about the itinerary? Happy to help!"
	},
	{
		id: 4,
		day: "7",
		msg: "Limited seats left for {{destination}} — book now and save 10%."
	}
]);
function WhatsAppAutomation() {
	const flowsQuery = useBotFlows();
	const toggleFlow = useToggleBotFlow();
	const updateFlow = useUpdateBotFlow();
	const createFlow = useCreateBotFlow();
	const auto = (flowsQuery.data ?? []).map((flow) => {
		const step = flow.steps[0];
		const meta = step?.meta ?? {};
		return {
			id: numericId(flow.id),
			backendId: flow.id,
			title: flow.name,
			desc: String(meta["desc"] ?? ""),
			trigger: flow.trigger || "Keyword received on WhatsApp",
			conditions: Array.isArray(meta["conditions"]) ? meta["conditions"] : [],
			action: String(meta["action"] ?? step?.text ?? "Send WhatsApp template"),
			delay: String(meta["delay"] ?? "Immediately"),
			lastRun: flow.runs ? `${flow.runs} recorded runs` : "No recorded runs",
			runs: flow.runs,
			replyRate: flow.replyRate ?? 0,
			on: flow.isActive,
			icon: meta["icon"] === "clock" || meta["icon"] === "users" || meta["icon"] === "file" || meta["icon"] === "wallet" ? meta["icon"] : "zap",
			...Array.isArray(meta["dripSteps"]) ? { dripSteps: meta["dripSteps"] } : {},
			...typeof meta["stops"] === "object" && meta["stops"] !== null ? { stopRules: meta["stops"] } : {}
		};
	});
	const seqs = (flowsQuery.data ?? []).map((flow) => ({
		id: numericId(flow.id),
		name: flow.name,
		trigger: flow.trigger || "—",
		steps: flow.steps.length,
		active: flow.isActive,
		sent: flow.runs,
		replied: flow.replies ?? 0,
		replyRate: flow.replyRate ?? 0
	}));
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [open, setOpen] = (0, import_react.useState)(false);
	const activeCount = auto.filter((a) => a.on).length;
	const totalRuns = auto.reduce((n, a) => n + a.runs, 0);
	const avgReply = Math.round(auto.reduce((n, a) => n + a.replyRate, 0) / auto.length);
	const toggle = (id, v) => {
		const flow = flowsQuery.data?.find((item) => numericId(item.id) === id);
		if (!flow || flow.isActive === v) return;
		toggleFlow.mutate(flow.id, {
			onSuccess: () => toast(v ? "Automation turned ON" : "Automation paused"),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update automation")
		});
	};
	const persist = (a, steps, stops) => {
		const payload = {
			name: a.title.trim(),
			channel: "whatsapp",
			trigger: a.trigger,
			isActive: a.on,
			steps: [{
				id: "rule",
				type: "message",
				text: a.action,
				delaySeconds: Math.max(0, Math.round(Number.parseFloat(a.delay) || 0) * (a.delay.toLowerCase().includes("hour") ? 3600 : a.delay.toLowerCase().includes("day") ? 86400 : 60)),
				meta: {
					desc: a.desc,
					conditions: a.conditions,
					action: a.action,
					delay: a.delay,
					icon: a.icon,
					stops,
					dripSteps: steps
				}
			}]
		};
		const done = () => {
			setOpen(false);
			setEditingId(null);
			toast.success(`Automation "${a.title}" saved`);
		};
		const failed = (e) => toast.error(e instanceof Error ? e.message : "Could not save automation");
		if (a.backendId) updateFlow.mutate({
			id: a.backendId,
			input: payload
		}, {
			onSuccess: done,
			onError: failed
		});
		else createFlow.mutate(payload, {
			onSuccess: done,
			onError: failed
		});
	};
	const toggleSeq = (id, v) => {
		toggle(id, v);
	};
	const cols = [
		{
			key: "name",
			label: "Sequence",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.name
			})
		},
		{
			key: "trigger",
			label: "Trigger",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.trigger
			})
		},
		{
			key: "steps",
			label: "Steps",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
				tone: "blue",
				children: [r.steps, " steps"]
			})
		},
		{
			key: "active",
			label: "Active",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
				checked: r.active,
				onCheckedChange: (v) => toggleSeq(r.id, v)
			})
		},
		{
			key: "sent",
			label: "Sent",
			align: "right",
			sortValue: (r) => r.sent,
			render: (r) => r.sent.toLocaleString("en-IN")
		},
		{
			key: "replied",
			label: "Replied",
			align: "right",
			sortValue: (r) => r.replied,
			render: (r) => r.replied.toLocaleString("en-IN")
		},
		{
			key: "replyRate",
			label: "Reply rate",
			className: "w-40",
			sortValue: (r) => r.replyRate,
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
				value: r.replyRate,
				tone: toneForRate(r.replyRate),
				showLabel: true
			})
		},
		{
			key: "act",
			label: "",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => toast(`Opening "${r.name}" sequence editor`),
				children: "Open"
			})
		}
	];
	const current = auto.find((a) => a.id === editingId) ?? (editingId === -1 ? {
		id: -1,
		title: "New WhatsApp automation",
		desc: "",
		trigger: TRIGGERS[0] ?? "",
		conditions: [],
		action: ACTIONS[0] ?? "",
		delay: "Immediately",
		lastRun: "No recorded runs",
		runs: 0,
		replyRate: 0,
		on: true,
		icon: "zap"
	} : null);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "WhatsApp Automation",
			subtitle: `${activeCount} of ${auto.length} automations active · ${totalRuns.toLocaleString("en-IN")} messages triggered · ${avgReply}% avg reply rate`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => {
					setEditingId(-1);
					setOpen(true);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Automation"]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active automations",
					value: `${activeCount}/${auto.length}`,
					tone: "green",
					sub: "Live on WhatsApp"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Messages triggered",
					value: totalRuns.toLocaleString("en-IN"),
					sub: "This month"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg reply rate",
					value: `${avgReply}%`,
					tone: "violet",
					sub: "Across automations"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Drip sequences",
					value: seqs.filter((s) => s.active).length,
					tone: "orange",
					sub: "Currently running"
				})
			]
		}),
		flowsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: "Loading WhatsApp flows…"
		}) }),
		flowsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-destructive",
			children: flowsQuery.error instanceof Error ? flowsQuery.error.message : "Could not load automation flows."
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 lg:grid-cols-2 xl:grid-cols-3",
			children: auto.map((a) => {
				const Icon = ICONS[a.icon];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-10 w-10 place-items-center rounded-lg bg-info-soft text-primary",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold",
								children: a.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: a.on ? "Active" : "Paused" })] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
							checked: a.on,
							onCheckedChange: (v) => toggle(a.id, v)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-muted-foreground",
						children: a.desc
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 space-y-1.5 rounded-lg bg-muted/50 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-1.5 text-xs font-medium text-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-3.5 w-3.5 text-primary" }),
									"IF: ",
									a.trigger
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-1.5 text-xs text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "h-3.5 w-3.5" }), a.conditions.join(" · ")]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-1.5 text-xs text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-3.5 w-3.5" }),
									"THEN: ",
									a.action,
									" (",
									a.delay,
									")"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 grid grid-cols-3 gap-2 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] uppercase text-muted-foreground",
									children: "Runs"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold",
									children: a.runs.toLocaleString("en-IN")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] uppercase text-muted-foreground",
									children: "Reply"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-bold",
									children: [a.replyRate, "%"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] uppercase text-muted-foreground",
									children: "Last run"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold",
									children: a.lastRun
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex justify-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => {
								setEditingId(a.id);
								setOpen(true);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit rule"]
						})
					})
				] }, a.id);
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mb-3 text-sm font-semibold text-foreground",
				children: "Drip Sequences"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols,
				rows: seqs,
				getRowId: (r) => r.id,
				label: "sequences",
				selectable: false,
				toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground",
					children: "Multi-day follow-up sequences delivered over WhatsApp Business API"
				})
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AutomationDrawer, {
			automation: current,
			open,
			onOpenChange: setOpen,
			onSave: persist
		}, current?.backendId ?? current?.id ?? "none")
	] });
}
function toneForRate(v) {
	if (v >= 40) return "green";
	if (v >= 20) return "orange";
	return "red";
}
function AutomationDrawer({ automation, open, onOpenChange, onSave }) {
	const [form, setForm] = (0, import_react.useState)(automation);
	const [steps, setSteps] = (0, import_react.useState)(automation?.dripSteps ?? SEED_STEPS);
	const [stops, setStops] = (0, import_react.useState)(automation?.stopRules ?? {
		"Reply received": true,
		Converted: true,
		"Opted out": true,
		"Negative sentiment": false
	});
	if (!form) return null;
	const addStep = () => setSteps((prev) => [...prev, {
		id: Math.max(0, ...prev.map((s) => s.id)) + 1,
		day: "10",
		msg: ""
	}]);
	const removeStep = (id) => setSteps((prev) => prev.filter((s) => s.id !== id));
	const updateStep = (id, patch) => setSteps((prev) => prev.map((s) => s.id === id ? {
		...s,
		...patch
	} : s));
	const move = (id, dir) => setSteps((prev) => {
		const i = prev.findIndex((s) => s.id === id);
		const j = i + dir;
		if (i < 0 || j < 0 || j >= prev.length) return prev;
		const next = [...prev];
		const a = next[i];
		const b = next[j];
		if (!a || !b) return prev;
		next[i] = b;
		next[j] = a;
		return next;
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, { children: ["Rule Builder — ", form.title] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-3 flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "blue",
										children: "IF"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-sm font-semibold",
										children: "Trigger condition"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Trigger"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: form.trigger,
										onChange: (e) => setForm({
											...form,
											trigger: e.target.value
										}),
										className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none",
										children: TRIGGERS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex flex-wrap gap-2",
									children: [form.conditions.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "gray",
										children: c
									}, c)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setForm({
											...form,
											conditions: [...form.conditions, "New condition"]
										}),
										className: "rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground",
										children: "+ Add condition"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-3 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "green",
									children: "THEN"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-sm font-semibold",
									children: "Action"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 sm:grid-cols-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mb-1 block text-xs font-medium text-muted-foreground",
											children: "Action"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: form.action,
											onChange: (e) => setForm({
												...form,
												action: e.target.value
											}),
											className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none",
											children: ACTIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mb-1 block text-xs font-medium text-muted-foreground",
											children: "Template"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none",
											children: TEMPLATE_OPTIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mb-1 block text-xs font-medium text-muted-foreground",
											children: "Delay before sending"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											value: form.delay,
											onChange: (e) => setForm({
												...form,
												delay: e.target.value
											}),
											className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
										})]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-3 flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
									className: "flex items-center gap-2 text-sm font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4 text-violet" }), "Drip sequence steps"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: addStep,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Add Step"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: steps.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 rounded-lg bg-muted/50 p-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground",
											children: i + 1
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => move(s.id, -1),
												disabled: i === 0,
												className: "grid h-5 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30",
												title: "Move up",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-3 w-3" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => move(s.id, 1),
												disabled: i === steps.length - 1,
												className: "mt-0.5 grid h-5 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30",
												title: "Move down",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-3 w-3" })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											value: s.day,
											onChange: (e) => updateStep(s.id, { day: e.target.value }),
											className: "h-8 w-14 rounded-[10px] border border-input bg-card px-2 text-xs",
											title: "Day offset"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											value: s.msg,
											onChange: (e) => updateStep(s.id, { msg: e.target.value }),
											placeholder: "Message text... use {{name}} {{destination}}",
											className: "h-8 flex-1 rounded-[10px] border border-input bg-card px-2 text-xs"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => removeStep(s.id),
											className: "grid h-7 w-7 shrink-0 place-items-center rounded-md border text-destructive hover:bg-accent",
											title: "Remove step",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
										})
									]
								}, s.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "mb-3 text-sm font-semibold",
								children: "Automatic stop criteria"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid gap-2 sm:grid-cols-2",
								children: STOP_CRITERIA.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: stops[c] ?? false,
										onChange: (e) => setStops((p) => ({
											...p,
											[c]: e.target.checked
										})),
										className: "h-4 w-4 accent-primary"
									}), c]
								}, c))
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => onOpenChange(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => onSave(form, steps, stops),
						children: "Save Rule"
					})]
				})
			]
		})
	});
}
//#endregion
export { WhatsAppAutomation as component };
