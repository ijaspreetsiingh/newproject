import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { B as useDialerLive, S as useCreateDialerCampaign, et as useMembers, jt as useUpdateDialerCampaign, z as useDialerCampaigns } from "./hooks-BX3CM8Hn.mjs";
import { Vn as ChartColumn, bt as Pause, ct as Play, gt as PhoneCall, ot as Plus } from "../_libs/lucide-react.mjs";
import { P as StatusPill, R as Toolbar, S as Pill, _ as FormDrawer, n as Card, p as Empty, r as DataTable, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/autodialer-BFdYQpmU.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function StatsDialog({ campaign }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const live = useDialerLive(open ? campaign.apiId : void 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "View Stats",
				className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "h-3.5 w-3.5" })
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Campaign Stats — ", campaign.name] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [
						(live.data?.agents ?? []).map(({ agent, total, done }) => {
							const s = agent;
							const pct = total ? Math.round(done / total * 100) : 0;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: s
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-muted-foreground",
										children: [
											done,
											"/",
											total,
											" · ",
											pct,
											"%"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full rounded-full bg-primary",
										style: { width: `${pct}%` }
									})
								})]
							}, s);
						}),
						!live.isLoading && !live.data?.agents.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "No call outcomes recorded yet."
						}),
						live.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-destructive",
							children: "Could not load live agent stats."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end pt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Close"
					})
				})
			]
		})]
	});
}
function LiveCampaign({ campaign }) {
	const live = useDialerLive(campaign.apiId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-2 flex items-center justify-between gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm font-semibold",
			children: campaign.name
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: "Running" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CallNext, { campaign })]
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2",
		children: [
			(live.data?.agents ?? []).map((agent) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-3 rounded-lg border p-2.5 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-28 font-medium",
						children: agent.agent
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted-foreground",
						children: [
							agent.done,
							"/",
							agent.total,
							" completed"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "ml-auto text-xs text-muted-foreground",
						children: [agent.connected, " connected"]
					})
				]
			}, agent.agent)),
			!live.isLoading && !live.data?.agents.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: "No calls assigned yet."
			}),
			live.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-destructive",
				children: "Live agent stats are unavailable."
			})
		]
	})] });
}
function CallNext({ campaign }) {
	const [contact, setContact] = (0, import_react.useState)(null);
	const [open, setOpen] = (0, import_react.useState)(false);
	const [notes, setNotes] = (0, import_react.useState)("");
	const queryClient = useQueryClient();
	const next = async () => {
		try {
			const result = await api.get(`/dialer/${campaign.apiId}/next`);
			if (!result.contact) {
				toast("No pending numbers remain in this campaign.");
				return;
			}
			setContact(result.contact);
			setOpen(true);
			if (typeof window !== "undefined") window.location.href = `tel:${result.contact.phone.replace(/[^+\d*#]/g, "")}`;
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not get next dialer contact");
		}
	};
	const finish = async (status) => {
		if (!contact) return;
		try {
			await api.post(`/dialer/${campaign.apiId}/contacts/${contact.id}/outcome`, {
				status,
				outcome: status.replaceAll("-", " "),
				notes
			});
			toast.success(`Call outcome saved for ${contact.name}`);
			setOpen(false);
			setContact(null);
			setNotes("");
			await queryClient.invalidateQueries({ queryKey: ["dialer"] });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save call outcome");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
		size: "sm",
		onClick: () => void next(),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-3.5 w-3.5" }), "Call Next"]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (value) => {
			if (!value) setOpen(false);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Call outcome · ", contact?.name] }) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted-foreground",
				children: [
					contact?.phone,
					contact?.destination ? ` · ${contact.destination}` : "",
					". Your device phone app was opened; save the result after the call."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				value: notes,
				onChange: (e) => setNotes(e.target.value),
				placeholder: "Call notes (optional)",
				className: "min-h-20 w-full rounded-[10px] border border-input bg-card p-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-2",
				children: [
					["connected", "Connected"],
					["no-answer", "No answer"],
					["busy", "Busy"],
					["callback", "Callback"],
					["not-interested", "Not interested"],
					["done", "Done"]
				].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					onClick: () => void finish(value),
					children: label
				}, value))
			})
		] })
	})] });
}
function AutoDialer() {
	const campaignsQuery = useDialerCampaigns();
	const availableMembers = (useMembers({ active: true }).data ?? []).filter((member) => member.active);
	const createCampaign = useCreateDialerCampaign();
	const updateCampaign = useUpdateDialerCampaign();
	const apiRows = (campaignsQuery.data?.items ?? []).map((c) => ({
		id: numericId(c.id),
		apiId: c.id,
		name: c.name,
		type: c.sourceModule === "cold-data" ? "COLD DATA" : "CRM LEADS",
		total: c.total,
		progress: c.done,
		connected: c.connected,
		pending: c.pending,
		staff: c.assignedTo,
		by: c.by,
		status: c.status
	}));
	const [by, setBy] = (0, import_react.useState)("All creators");
	const [type, setType] = (0, import_react.useState)("All types");
	const [status, setStatus] = (0, import_react.useState)("All statuses");
	const creators = Array.from(new Set(apiRows.map((c) => c.by).filter(Boolean)));
	const effective = (c) => c.status;
	const toggle = (c) => {
		const next = effective(c) === "Running" ? "Paused" : "Running";
		updateCampaign.mutate({
			id: c.apiId,
			input: { status: next }
		}, {
			onSuccess: () => toast.success(next === "Running" ? `Started "${c.name}"` : `Paused "${c.name}"`),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update dialer campaign")
		});
	};
	const rows = apiRows.filter((c) => by === "All creators" || c.by === by).filter((c) => type === "All types" || c.type === type).filter((c) => status === "All statuses" || effective(c) === status);
	const running = apiRows.filter((c) => effective(c) === "Running");
	const cols = [
		{
			key: "sr",
			label: "Sr No",
			render: (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: i + 1
			})
		},
		{
			key: "name",
			label: "Campaign Name",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: c.name
			})
		},
		{
			key: "type",
			label: "Type",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: c.type === "COLD DATA" ? "blue" : "violet",
				children: c.type
			})
		},
		{
			key: "prog",
			label: "Progress",
			render: (c) => {
				const pct = Math.round(c.progress / c.total * 100);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-40",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							c.progress,
							"/",
							c.total
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [pct, "%"] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full rounded-full bg-primary",
							style: { width: `${pct}%` }
						})
					})]
				});
			}
		},
		{
			key: "staff",
			label: "Assigned Staff",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs",
				children: c.staff
			})
		},
		{
			key: "by",
			label: "Created By",
			render: (c) => c.by
		},
		{
			key: "status",
			label: "Status",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: effective(c) })
		},
		{
			key: "act",
			label: "Actions",
			render: (c) => {
				const st = effective(c);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatsDialog, { campaign: c }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "outline",
						onClick: () => toggle(c),
						children: st === "Running" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "h-3.5 w-3.5" }), "Pause"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3.5 w-3.5" }), st === "Completed" ? "Restart" : "Start"] })
					})]
				});
			}
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "AutoDialer",
			subtitle: "Manage a click-to-call queue, save call outcomes and review backend campaign stats. Automatic carrier dialing requires a configured telephony provider."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: "Live Monitoring",
			className: "mb-4",
			children: running.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No campaign is currently running. Start a campaign to monitor dialing live." }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				children: running.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCampaign, { campaign: c }, c.id))
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
				title: "Create Campaign",
				submit: "Create Campaign",
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Create Campaign"]
				}),
				sections: [{
					title: "Campaign",
					fields: [
						{ label: "Campaign Name" },
						{
							label: "Data Type",
							type: "select",
							options: ["CRM LEADS", "COLD DATA"]
						},
						{
							label: "Source",
							type: "select",
							options: [
								"All leads",
								"No answer leads",
								"Fresh leads",
								"Cold import"
							]
						},
						{
							label: "Assigned Staff",
							type: "select",
							options: availableMembers.map((member) => member.name)
						},
						{
							label: "Total Contacts",
							type: "number"
						},
						{
							label: "Start Time",
							type: "datetime-local"
						},
						{
							label: "Status",
							type: "select",
							options: ["Draft", "Paused"]
						}
					]
				}],
				onSubmit: (values) => {
					const sourceModule = values["Data Type"] === "COLD DATA" ? "cold-data" : "leads";
					const source = values["Source"];
					const filter = {};
					if (source === "No answer leads") filter["status"] = "No Answer";
					if (source === "Fresh leads") filter["status"] = "New";
					const limit = Number(values["Total Contacts"] || 200);
					if (!values["Campaign Name"]?.trim()) {
						toast.error("Campaign name is required");
						return;
					}
					if (values["Start Time"]) {
						toast.error("Scheduled start time is not supported by the dialer API yet. Clear it to create a draft campaign.");
						return;
					}
					const assignedMember = availableMembers.find((member) => member.name === values["Assigned Staff"]);
					createCampaign.mutate({
						name: values["Campaign Name"].trim(),
						sourceModule,
						filter,
						...assignedMember ? { assignedTo: assignedMember.id } : {},
						limit
					}, {
						onSuccess: (campaign) => {
							if (values["Status"] === "Paused") updateCampaign.mutate({
								id: campaign.id,
								input: { status: "Paused" }
							});
							toast.success(`Created ${campaign.total} contact dialer campaign`);
						},
						onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create dialer campaign")
					});
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: by,
				onChange: (e) => setBy(e.target.value),
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: ["All creators", ...creators].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: type,
				onChange: (e) => setType(e.target.value),
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: [
					"All types",
					"CRM LEADS",
					"COLD DATA"
				].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: status,
				onChange: (e) => setStatus(e.target.value),
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: [
					"All statuses",
					"Draft",
					"Running",
					"Paused",
					"Completed"
				].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
			})
		] }),
		campaignsQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "p-4 text-sm text-muted-foreground",
			children: "Loading dialer campaigns…"
		}) : campaignsQuery.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "p-4 text-sm text-destructive",
			children: campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load dialer campaigns."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			cols,
			rows,
			total: rows.length,
			label: "campaigns"
		})
	] });
}
//#endregion
export { AutoDialer as component };
