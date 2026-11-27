import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Ht as useWhatsAppAnalytics, b as useCreateCampaign, gt as useSendCampaign, m as useCampaigns, nt as useModuleFacets, tt as useMessageTemplates } from "./hooks-BX3CM8Hn.mjs";
import { Pt as Megaphone, Vn as ChartColumn, ot as Plus, rn as History, u as Users, v as Upload } from "../_libs/lucide-react.mjs";
import { P as StatusPill, S as Pill, j as SrNo, m as FieldInput, n as Card, r as DataTable, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as formatDateTime, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { a as XAxis, c as Bar, d as ResponsiveContainer, f as Tooltip, i as YAxis, l as Pie, n as PieChart, p as Legend, r as BarChart, s as CartesianGrid, u as Cell } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/whatsapp.marketing-BYIpN1xT.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var COLORS = [
	"var(--chart-1)",
	"var(--success)",
	"var(--chart-3)",
	"var(--chart-4)"
];
var TEMPLATES = [
	"diwali_offer_2026",
	"no_answer_retargeting",
	"kashmir_winter_special",
	"followup_quotation"
];
function WhatsAppMarketing() {
	const campaignsQuery = useCampaigns();
	const analyticsQuery = useWhatsAppAnalytics();
	const rows = (campaignsQuery.data ?? []).filter((c) => c.channel === "whatsapp").map((c) => ({
		id: numericId(c.id),
		name: c.name,
		status: c.status,
		recipients: c.total,
		sent: c.sent,
		delivered: analyticsQuery.data?.campaigns[c.id]?.delivered ?? 0,
		read: analyticsQuery.data?.campaigns[c.id]?.read ?? 0,
		replied: analyticsQuery.data?.campaigns[c.id]?.replied ?? 0,
		failed: analyticsQuery.data?.campaigns[c.id]?.failed ?? c.failed,
		by: "—",
		time: formatDateTime(c.lastSentAt ?? c.createdAt)
	}));
	const cols = [
		{
			key: "sr",
			label: "Sr No",
			render: SrNo
		},
		{
			key: "name",
			label: "Campaign Name",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.name
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "recipients",
			label: "Recipients",
			render: (r) => r.recipients.toLocaleString("en-IN")
		},
		{
			key: "sent",
			label: "Sent",
			render: (r) => r.sent.toLocaleString("en-IN")
		},
		{
			key: "delivered",
			label: "Delivered",
			render: (r) => r.delivered.toLocaleString("en-IN")
		},
		{
			key: "read",
			label: "Read",
			render: (r) => r.read.toLocaleString("en-IN")
		},
		{
			key: "replied",
			label: "Replied",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold text-success",
				children: r.replied.toLocaleString("en-IN")
			})
		},
		{
			key: "failed",
			label: "Failed",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-destructive",
				children: r.failed.toLocaleString("en-IN")
			})
		},
		{
			key: "by",
			label: "Created By"
		},
		{
			key: "time",
			label: "Timeline",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.time
			})
		},
		{
			key: "act",
			label: "Actions",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnalyticsModal, { c: r })
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
		title: "WhatsApp Marketing",
		subtitle: "Broadcast campaigns and track engagement at scale."
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-w-0",
			children: campaignsQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading WhatsApp campaigns…"
			}) }) : campaignsQuery.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-destructive",
				children: campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load campaigns."
			}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
				cols,
				rows,
				total: rows.length,
				label: "campaigns"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-success-soft text-success",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "h-5 w-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[13px] font-semibold tracking-[-0.01em]",
							children: "Daily Messaging Usage"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11.5px] text-muted-foreground",
							children: analyticsQuery.isLoading ? "Loading provider usage…" : `${(analyticsQuery.data?.usedToday ?? 0).toLocaleString("en-IN")} messages sent today${analyticsQuery.data?.limit ? ` · ${analyticsQuery.data.remaining?.toLocaleString("en-IN")} remaining of ${analyticsQuery.data.limit.toLocaleString("en-IN")}` : " · Daily cap is managed by Meta and is not exposed by this account API"}`
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 h-2 w-full overflow-hidden rounded-full bg-muted",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full rounded-full bg-success",
						style: { width: `${Math.min(100, analyticsQuery.data?.limit ? analyticsQuery.data.usedToday / analyticsQuery.data.limit * 100 : 0)}%` }
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CampaignWizard, { campaigns: campaignsQuery.data ?? [] })
				})
			]
		})]
	})] });
}
function AnalyticsModal({ c }) {
	const data = [
		{
			n: "Delivered",
			v: c.delivered
		},
		{
			n: "Read",
			v: c.read
		},
		{
			n: "Replied",
			v: c.replied
		},
		{
			n: "Failed",
			v: c.failed
		}
	];
	const funnel = [
		{
			n: "Sent",
			v: c.sent
		},
		{
			n: "Delivered",
			v: c.delivered
		},
		{
			n: "Read",
			v: c.read
		},
		{
			n: "Replied",
			v: c.replied
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "outline",
			size: "sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "h-3.5 w-3.5" }), "Analytics"]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
		className: "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: [c.name, " — Analytics"] }) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 sm:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-56",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PieChart, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pie, {
							data,
							dataKey: "v",
							nameKey: "n",
							innerRadius: 45,
							outerRadius: 80,
							children: data.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: COLORS[i] }, i))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { wrapperStyle: { fontSize: 11 } })
					] }) })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-56",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
						data: funnel,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
								strokeDasharray: "3 3",
								stroke: "var(--border)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
								dataKey: "n",
								fontSize: 10
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { fontSize: 10 }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
								dataKey: "v",
								fill: "var(--primary)",
								radius: [
									6,
									6,
									0,
									0
								]
							})
						]
					}) })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-4 gap-2 text-center",
				children: [
					["Delivered", c.delivered],
					["Read", c.read],
					["Replied", c.replied],
					["Failed", c.failed]
				].map(([l, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-muted p-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: l
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-bold",
						children: Number(v).toLocaleString("en-IN")
					})]
				}, String(l)))
			})
		]
	})] });
}
var STEPS = [
	"Basic Details",
	"Recipients",
	"Template & Schedule"
];
function CampaignWizard({ campaigns }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [step, setStep] = (0, import_react.useState)(0);
	const [mode, setMode] = (0, import_react.useState)("Select Leads");
	const [name, setName] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [template, setTemplate] = (0, import_react.useState)(TEMPLATES[0] ?? "");
	const [schedule, setSchedule] = (0, import_react.useState)("Send now");
	const [sendDate, setSendDate] = (0, import_react.useState)("");
	const [sendTime, setSendTime] = (0, import_react.useState)("10:00");
	const [fallback, setFallback] = (0, import_react.useState)("off");
	const [uploadFile, setUploadFile] = (0, import_react.useState)("");
	const [uploadRecordIds, setUploadRecordIds] = (0, import_react.useState)([]);
	const [selectedPastIds, setSelectedPastIds] = (0, import_react.useState)([]);
	const leadFacets = useModuleFacets("leads");
	const templatesQuery = useMessageTemplates("WhatsApp");
	const createCampaign = useCreateCampaign();
	const sendCampaign = useSendCampaign();
	const close = () => {
		setOpen(false);
		setStep(0);
	};
	const submitCampaign = () => {
		if (mode === "Upload File" && uploadRecordIds.length === 0) {
			toast.error("Upload and import a recipient CSV/XLSX first");
			return;
		}
		if (!name.trim()) {
			toast.error("Campaign name is required");
			setStep(0);
			return;
		}
		const selectedTemplate = (templatesQuery.data ?? []).find((t) => t.name === template);
		if (!selectedTemplate) {
			toast.error("Choose a saved WhatsApp template before sending.");
			setStep(2);
			return;
		}
		let scheduledFor = null;
		if (schedule === "Schedule for later") {
			const parsed = /* @__PURE__ */ new Date(`${sendDate}T${sendTime}:00`);
			if (!sendDate || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
				toast.error("Choose a future send date and time.");
				setStep(2);
				return;
			}
			scheduledFor = parsed.toISOString();
		}
		const selectedPast = campaigns.filter((campaign) => selectedPastIds.includes(campaign.id));
		if (mode === "Past Campaigns" && selectedPast.length === 0) {
			toast.error("Select at least one previous campaign audience");
			setStep(1);
			return;
		}
		if (mode === "Past Campaigns" && new Set(selectedPast.map((campaign) => campaign.audienceModule)).size > 1) {
			toast.error("Previous campaigns must use the same CRM audience module");
			setStep(1);
			return;
		}
		const audienceModule = mode === "Past Campaigns" ? selectedPast[0]?.audienceModule ?? "leads" : "leads";
		const statuses = mode === "Select Leads" ? ["No Answer"] : mode === "Past Campaigns" ? [...new Set(selectedPast.flatMap((campaign) => campaign.statuses))] : [];
		const recordIds = mode === "Upload File" ? uploadRecordIds : mode === "Past Campaigns" ? [...new Set(selectedPast.flatMap((campaign) => campaign.recordIds))] : [];
		createCampaign.mutate({
			name: name.trim(),
			channel: "whatsapp",
			subject: "",
			body: selectedTemplate.body || description,
			audienceModule,
			statuses,
			recordIds,
			scheduledFor,
			fallbackSms: fallback === "on"
		}, {
			onSuccess: (campaign) => {
				if (scheduledFor) {
					toast.success("Campaign scheduled");
					close();
					return;
				}
				sendCampaign.mutate(campaign.id, {
					onSuccess: () => {
						toast.success(fallback === "on" ? "Campaign queued with SMS fallback; SMS consent and provider configuration are enforced by the backend." : "Campaign queued for delivery");
						close();
					},
					onError: (error) => toast.error(error instanceof Error ? error.message : "Campaign created, but sending failed. Check WhatsApp provider setup.")
				});
			},
			onError: (error) => toast.error(error instanceof Error ? error.message : "Could not create campaign")
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: (v) => v ? setOpen(true) : close(),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Campaign"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "New WhatsApp Campaign" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-2",
					children: STEPS.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-1 items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`,
								children: i + 1
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `hidden text-xs font-medium sm:block ${i <= step ? "text-foreground" : "text-muted-foreground"}`,
								children: s
							}),
							i < STEPS.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-0.5 flex-1 ${i < step ? "bg-primary" : "bg-muted"}` })
						]
					}, s))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						step === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Campaign Name",
									placeholder: "e.g. December Goa Offer",
									value: name,
									onChange: setName
								} }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Sender Number",
									type: "select",
									options: ["+91 98111 22001", "+91 98111 22002"]
								} }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Description",
									type: "textarea",
									full: true,
									placeholder: "Internal note about this campaign",
									value: description,
									onChange: setDescription
								} })
							]
						}),
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										{
											n: "Upload File",
											icon: Upload
										},
										{
											n: "Select Leads",
											icon: Users
										},
										{
											n: "Past Campaigns",
											icon: History
										}
									].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setMode(m.n),
										className: `flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${mode === m.n ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(m.icon, { className: "h-4 w-4" }), m.n]
									}, m.n))
								}),
								mode === "Upload File" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "grid w-full cursor-pointer place-items-center rounded-xl border border-dashed bg-card py-10 text-sm text-muted-foreground hover:bg-accent/40",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "mb-2 h-6 w-6" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Click to upload a CSV / XLSX file of recipients" }),
										uploadFile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "mt-2 text-xs text-foreground",
											children: [
												uploadFile,
												" · ",
												uploadRecordIds.length,
												" imported contacts"
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: "sr-only",
											type: "file",
											accept: ".csv,.xlsx,.xls",
											onChange: (event) => {
												const file = event.target.files?.[0];
												if (!file) return;
												setUploadFile(file.name);
												setUploadRecordIds([]);
												(async () => {
													try {
														const bytes = new Uint8Array(await file.arrayBuffer());
														let binary = "";
														for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
														const csv = file.name.toLowerCase().endsWith(".csv");
														const result = await api.post("/workspace/leads/import", {
															filename: file.name,
															...csv ? { csv: new TextDecoder().decode(bytes) } : { base64: btoa(binary) }
														});
														setUploadRecordIds(result.recordIds);
														toast.success(`${result.created} WhatsApp recipients imported${result.skipped ? `; ${result.skipped} skipped` : ""}`);
													} catch (error) {
														toast.error(error instanceof Error ? error.message : "Could not import WhatsApp recipients");
													}
												})();
												event.target.value = "";
											}
										})
									]
								}),
								mode === "Select Leads" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-medium",
											children: [leadFacets.data?.statusCounts["No Answer"]?.toLocaleString("en-IN") ?? "—", " \"No Answer\" leads available"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-muted-foreground",
											children: "These leads did not pick up and are eligible for a WhatsApp retargeting bulk send."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-3 flex flex-wrap gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
													tone: "orange",
													children: [
														"No Answer:",
														" ",
														leadFacets.data?.statusCounts["No Answer"]?.toLocaleString("en-IN") ?? "—"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
													tone: "blue",
													children: [
														"Call Back:",
														" ",
														leadFacets.data?.statusCounts["Call Back"]?.toLocaleString("en-IN") ?? "—"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
													tone: "green",
													children: [
														"Interested:",
														" ",
														leadFacets.data?.statusCounts["Interested"]?.toLocaleString("en-IN") ?? "—"
													]
												})
											]
										})
									]
								}),
								mode === "Past Campaigns" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y rounded-xl border",
									children: campaigns.filter((c) => c.channel === "whatsapp").map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-3 p-3 text-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: selectedPastIds.includes(c.id),
												onChange: (event) => setSelectedPastIds((ids) => event.target.checked ? [...ids, c.id] : ids.filter((id) => id !== c.id)),
												className: "h-4 w-4 accent-primary"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "flex-1 font-medium",
												children: c.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs text-muted-foreground",
												children: [c.total.toLocaleString("en-IN"), " recipients"]
											})
										]
									}, c.id))
								})
							]
						}),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Template",
									type: "select",
									options: templatesQuery.data?.map((t) => t.name) ?? TEMPLATES,
									value: template,
									onChange: setTemplate
								} }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Schedule",
									type: "select",
									options: ["Send now", "Schedule for later"],
									value: schedule,
									onChange: setSchedule
								} }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Send Date",
									type: "date",
									value: sendDate,
									onChange: setSendDate
								} }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Send Time",
									type: "text",
									value: sendTime,
									onChange: setSendTime
								} }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
									label: "Fallback to SMS if not read in 24h",
									type: "checkbox",
									value: fallback,
									onChange: setFallback
								} })
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						disabled: step === 0,
						onClick: () => setStep((s) => Math.max(0, s - 1)),
						children: "Back"
					}), step < STEPS.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => setStep((s) => Math.min(STEPS.length - 1, s + 1)),
						children: "Next"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: submitCampaign,
						disabled: createCampaign.isPending || sendCampaign.isPending,
						children: "Create Campaign"
					})]
				})
			]
		})]
	});
}
//#endregion
export { WhatsAppMarketing as component };
