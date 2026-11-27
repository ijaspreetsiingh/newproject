import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { N as useDeleteBotFlow, c as useBotFlows, kt as useUpdateBotFlow, y as useCreateBotFlow } from "./hooks-BX3CM8Hn.mjs";
import { Cn as Copy, L as Sparkles, Rn as ChevronDown, T as Trash2, Y as Save, ln as GitBranch, ot as Plus, vt as Pencil } from "../_libs/lucide-react.mjs";
import { P as StatusPill, S as Pill, _ as FormDrawer, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { s as numericId } from "./adapters-DrmNjlR3.mjs";
import { s as demoOnly } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/whatsapp.automated-chats-7vAk_u9M.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ANSWER_TYPES = [
	"Single choice",
	"Multiple choice",
	"Text",
	"Number input",
	"Date range",
	"Action"
];
var SEED_NODES = demoOnly([
	{
		id: 1,
		question: "Solo / Couple / Group?",
		type: "Single choice"
	},
	{
		id: 2,
		question: "Adults / Children?",
		type: "Number input"
	},
	{
		id: 3,
		question: "Destination?",
		type: "Text"
	},
	{
		id: 4,
		question: "Trip Dates?",
		type: "Date range"
	},
	{
		id: 5,
		question: "Budget?",
		type: "Number input"
	},
	{
		id: 6,
		question: "Send Auto Itinerary",
		type: "Action"
	}
]);
function AutomatedChats() {
	const flowsQuery = useBotFlows();
	const createFlowMutation = useCreateBotFlow();
	const updateFlowMutation = useUpdateBotFlow();
	const deleteFlowMutation = useDeleteBotFlow();
	const flows = (flowsQuery.data ?? []).map((flow) => ({
		id: numericId(flow.id),
		backendId: flow.id,
		name: flow.name,
		trigger: flow.trigger,
		status: flow.isActive ? "Active" : "Paused",
		leads: flow.runs
	}));
	const [nodes, setNodes] = (0, import_react.useState)(SEED_NODES);
	const [flowName, setFlowName] = (0, import_react.useState)("Travel Qualification Flow");
	const [flowTrigger, setFlowTrigger] = (0, import_react.useState)("New WhatsApp lead");
	const [editingFlowId, setEditingFlowId] = (0, import_react.useState)(void 0);
	const addStep = () => {
		setNodes((prev) => [...prev, {
			id: (prev[prev.length - 1]?.id ?? 0) + 1,
			question: "New question",
			type: "Text"
		}]);
		toast.success("Step added to flow");
	};
	const removeNode = (id) => setNodes((prev) => prev.filter((n) => n.id !== id));
	const updateNode = (id, patch) => setNodes((prev) => prev.map((n) => n.id === id ? {
		...n,
		...patch
	} : n));
	const duplicateFlow = (f) => {
		if (!f.backendId) return;
		const source = flowsQuery.data?.find((flow) => flow.id === f.backendId);
		if (!source) return;
		createFlowMutation.mutate({
			name: `${f.name} (Copy)`,
			channel: source.channel,
			trigger: source.trigger,
			steps: source.steps,
			isActive: false
		}, {
			onSuccess: () => toast.success("Flow duplicated"),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not duplicate flow")
		});
	};
	const removeFlow = (f) => {
		if (!f.backendId) return;
		deleteFlowMutation.mutate(f.backendId, {
			onSuccess: () => toast.success(`Flow "${f.name}" deleted`),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete flow")
		});
	};
	const saveCanvas = () => {
		const steps = nodes.map((node, index) => ({
			id: String(node.id),
			type: node.type === "Action" ? "handoff" : node.type === "Single choice" || node.type === "Multiple choice" ? "question" : "message",
			text: node.question,
			next: nodes[index + 1] ? String(nodes[index + 1]?.id) : null,
			meta: { frontendType: node.type }
		}));
		const input = {
			name: flowName.trim() || "Untitled WhatsApp flow",
			channel: "whatsapp",
			trigger: flowTrigger,
			steps,
			isActive: true
		};
		const onSuccess = () => toast.success("Flow saved to backend");
		const onError = (error) => toast.error(error instanceof Error ? error.message : "Could not save flow");
		if (editingFlowId) updateFlowMutation.mutate({
			id: editingFlowId,
			input
		}, {
			onSuccess,
			onError
		});
		else createFlowMutation.mutate(input, {
			onSuccess,
			onError
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Automated Chats",
			subtitle: "Design WhatsApp chat flows that qualify and route leads automatically."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
			children: flows.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-4 w-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: f.name
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: f.status })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-xs text-muted-foreground",
					children: f.trigger
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
						tone: "blue",
						children: [f.leads.toLocaleString("en-IN"), " recorded runs"]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowEditModal, {
							f,
							onSave: (name, trigger, status) => {
								if (f.backendId) updateFlowMutation.mutate({
									id: f.backendId,
									input: {
										name,
										trigger,
										isActive: status === "Active"
									}
								}, {
									onSuccess: () => toast.success("Flow updated"),
									onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update flow")
								});
							},
							onOpen: () => {
								setEditingFlowId(f.backendId);
								setFlowName(f.name);
								setFlowTrigger(f.trigger);
								const source = flowsQuery.data?.find((flow) => flow.id === f.backendId);
								if (source) setNodes(source.steps.map((step) => ({
									id: Number(step.id) || numericId(step.id),
									question: step.text ?? "",
									type: String(step.meta?.["frontendType"] ?? (step.type === "question" ? "Text" : "Action"))
								})));
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => duplicateFlow(f),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Duplicate"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "sm",
							className: "text-destructive",
							onClick: () => removeFlow(f),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
						})
					]
				})
			] }, f.id))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5 grid gap-4 xl:grid-cols-[1fr_340px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Visual Flow Builder Canvas",
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: addStep,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Step"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AIFlowModal, { onGenerate: (generated) => setNodes(generated) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: saveCanvas,
							disabled: createFlowMutation.isPending || updateFlowMutation.isPending,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save Flow"]
						})
					]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center rounded-xl border border-dashed bg-muted/30 p-6",
					children: [nodes.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-8 text-sm text-muted-foreground",
						children: "No steps yet. Click \"Add Step\"."
					}), nodes.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex w-full flex-col items-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full max-w-xs rounded-[18px] border border-border/80 bg-card p-3 text-center shadow-card",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[10px] font-bold uppercase tracking-wide text-primary",
								children: [
									"Step ",
									i + 1,
									" · ",
									n.type
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm font-medium text-foreground",
								children: n.question
							})]
						}), i < nodes.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center py-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-6 w-0.5 bg-border" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-muted-foreground" })]
						})]
					}, n.id))]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Flow Steps",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-3 grid gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: flowName,
						onChange: (e) => setFlowName(e.target.value),
						className: "h-8 rounded-[10px] border border-input bg-card px-2 text-xs",
						"aria-label": "Flow name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: flowTrigger,
						onChange: (e) => setFlowTrigger(e.target.value),
						className: "h-8 rounded-[10px] border border-input bg-card px-2 text-xs",
						"aria-label": "Flow trigger"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: nodes.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border p-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-1 flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground",
									children: i + 1
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: n.question,
									onChange: (e) => updateNode(n.id, { question: e.target.value }),
									className: "h-7 flex-1 rounded-md border bg-card px-2 text-xs"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => removeNode(n.id),
									className: "grid h-6 w-6 place-items-center rounded-md border text-destructive hover:bg-accent",
									title: "Remove step",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3 w-3" })
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: n.type,
							onChange: (e) => updateNode(n.id, { type: e.target.value }),
							className: "h-7 w-full rounded-md border bg-card px-2 text-xs",
							children: ANSWER_TYPES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
						})]
					}, n.id))
				})]
			})]
		}),
		flowsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-muted-foreground",
			children: "Loading saved flows…"
		}),
		flowsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-destructive",
			children: flowsQuery.error instanceof Error ? flowsQuery.error.message : "Could not load saved flows."
		})
	] });
}
function FlowEditModal({ f, onSave, onOpen }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
		title: "Edit Flow",
		submit: "Save Flow",
		sections: [{
			title: "Flow Details",
			fields: [
				{
					label: "Flow Name",
					value: f.name
				},
				{
					label: "Trigger",
					value: f.trigger
				},
				{
					label: "Status",
					type: "select",
					options: [
						"Active",
						"Draft",
						"Paused"
					],
					value: f.status
				}
			]
		}],
		onSubmit: (values) => onSave(values["Flow Name"] ?? f.name, values["Trigger"] ?? f.trigger, values["Status"] ?? f.status),
		trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "outline",
			size: "sm",
			onClick: onOpen,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit"]
		})
	});
}
function AIFlowModal({ onGenerate }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [generated, setGenerated] = (0, import_react.useState)(false);
	const [objective, setObjective] = (0, import_react.useState)("Qualify inbound travel leads by destination, dates and budget");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)([]);
	const generate = async () => {
		if (objective.trim().length < 8) {
			toast.error("Describe the flow goal in at least 8 characters");
			return;
		}
		setBusy(true);
		try {
			const flow = (await api.post("/assistant/generate-flow", { objective })).steps.map((step, index) => ({
				id: index + 1,
				question: step.question,
				type: step.type
			}));
			setDraft(flow);
			setGenerated(true);
			onGenerate(flow);
			toast.success("AI generated an editable flow from your request");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "AI flow generation failed. Check assistant provider configuration.");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), "AI Flow Builder"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-lg",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "AI Flow Builder" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Describe your goal and let AI draft a qualification flow you can edit."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: objective,
						onChange: (event) => setObjective(event.target.value),
						className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						className: "w-full",
						disabled: busy,
						onClick: () => void generate(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), busy ? "Generating…" : "Generate Flow"]
					}),
					generated && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [draft.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground",
									children: i + 1
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex-1",
									children: n.question
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "gray",
									children: n.type
								})
							]
						}, n.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							className: "mt-1 w-full",
							onClick: () => setOpen(false),
							children: "Apply Flow"
						})]
					})
				]
			})]
		})]
	});
}
//#endregion
export { AutomatedChats as component };
