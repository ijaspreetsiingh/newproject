import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Q as useMe, b as useCreateCampaign, gt as useSendCampaign, m as useCampaigns, rt as useModuleRecords, tt as useMessageTemplates } from "./hooks-BX3CM8Hn.mjs";
import { Rt as Mail, mn as FileSpreadsheet, q as Send, v as Upload } from "../_libs/lucide-react.mjs";
import { I as TabBar, P as StatusPill, R as Toolbar, S as Pill, j as SrNo, n as Card, r as DataTable, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { c as recordToLead } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/email-marketing-BORtcV78.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var MAPPING = [
	[
		"Full Name",
		"Name",
		"Tushar Mohan"
	],
	[
		"Mobile",
		"Phone",
		"+91 98123 45670"
	],
	[
		"Email",
		"Email",
		"tushar.mohan@gmail.com"
	],
	[
		"City",
		"Destination",
		"Manali"
	],
	[
		"Budget",
		"Budget",
		"45000"
	]
];
var EMAIL_TEMPLATES = [
	"newsletter_default",
	"offer_blast",
	"festive_greetings",
	"feedback_request"
];
function EmailMarketing() {
	const [tab, setTab] = (0, import_react.useState)("Select Leads");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Email Marketing",
			subtitle: "Reach your leads with targeted email campaigns."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: ["Select Leads", "Upload Excel"],
			value: tab,
			onChange: setTab
		}),
		tab === "Select Leads" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectLeads, {}),
		tab === "Upload Excel" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UploadExcel, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mb-3 text-sm font-semibold text-foreground",
				children: "Email Campaign History"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CampaignHistoryTable, {})]
		})
	] });
}
function SelectLeads() {
	const [q, setQ] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const toggle = (id) => setSelected((prev) => {
		const next = new Set(prev);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	});
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const rows = (leadsQuery.data?.items ?? []).map(recordToLead).filter((l) => (l.name + l.phone + l.email).toLowerCase().includes(q.toLowerCase()));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
			placeholder: "Search leads by name, email, phone...",
			value: q,
			onChange: setQ
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
			tone: "violet",
			children: [selected.size, " recipients selected"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComposeEmail, {
			count: selected.size,
			recordIds: rows.filter((lead) => selected.has(lead.id)).flatMap((lead) => lead.recordId ? [lead.recordId] : [])
		})
	] }), leadsQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "p-4 text-sm text-muted-foreground",
		children: "Loading leads…"
	}) : leadsQuery.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "p-4 text-sm text-destructive",
		children: leadsQuery.error instanceof Error ? leadsQuery.error.message : "Could not load leads."
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
		checkbox: false,
		cols: [
			{
				key: "sel",
				label: "",
				render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "checkbox",
					className: "accent-primary",
					checked: selected.has(l.id),
					onChange: () => toggle(l.id)
				})
			},
			{
				key: "name",
				label: "Name",
				render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: l.name
				})
			},
			{
				key: "contact",
				label: "Contact",
				render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: l.phone }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: l.email
				})] })
			},
			{
				key: "source",
				label: "Source",
				render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					tone: "blue",
					children: l.source
				})
			},
			{
				key: "status",
				label: "Status",
				render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: l.status })
			},
			{
				key: "assigned",
				label: "Assigned To",
				render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs",
					children: l.assigned
				})
			}
		],
		rows,
		total: rows.length,
		label: "leads"
	})] });
}
function ComposeEmail({ count, recordIds }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [subject, setSubject] = (0, import_react.useState)("");
	const [templateName, setTemplateName] = (0, import_react.useState)("");
	const [body, setBody] = (0, import_react.useState)("");
	const [testCopy, setTestCopy] = (0, import_react.useState)(false);
	const templatesQuery = useMessageTemplates("Email");
	const createCampaign = useCreateCampaign();
	const sendCampaign = useSendCampaign();
	const me = useMe();
	const send = () => {
		if (!subject.trim() || !body.trim()) {
			toast.error("Subject and email body are required.");
			return;
		}
		if (testCopy) {
			api.post("/campaigns/test-email", {
				subject: subject.trim(),
				body
			}).then(() => {
				toast.success(`Test copy sent to ${me.data?.user.email ?? "your account email"}`);
				setOpen(false);
			}).catch((e) => toast.error(e instanceof Error ? e.message : "Test email failed. Check the email channel setup."));
			return;
		}
		if (recordIds.length === 0) {
			toast.error("Select at least one lead with an email address.");
			return;
		}
		createCampaign.mutate({
			name: subject.trim().slice(0, 120),
			channel: "email",
			subject: subject.trim(),
			body,
			audienceModule: "leads",
			statuses: [],
			recordIds
		}, {
			onSuccess: (campaign) => sendCampaign.mutate(campaign.id, {
				onSuccess: () => {
					toast.success("Email campaign queued");
					setOpen(false);
				},
				onError: (e) => toast.error(e instanceof Error ? e.message : "Campaign saved, but email sending failed. Check SMTP/provider setup.")
			}),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create email campaign")
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Compose Email"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: [
			"Compose Email · ",
			count,
			" recipient(s)"
		] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block text-xs font-medium",
					children: ["Subject", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: subject,
						onChange: (e) => setSubject(e.target.value),
						placeholder: "Your December travel deals are here",
						className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block text-xs font-medium",
					children: ["Template", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: templateName,
						onChange: (e) => {
							setTemplateName(e.target.value);
							const tpl = templatesQuery.data?.find((t) => t.name === e.target.value);
							if (tpl) {
								setSubject(tpl.headerText || tpl.name);
								setBody(tpl.body);
							}
						},
						className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Choose saved template"
							}),
							(templatesQuery.data ?? []).map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t.name }, t.id)),
							!templatesQuery.data?.length && EMAIL_TEMPLATES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block text-xs font-medium",
					children: ["Body", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: body,
						onChange: (e) => setBody(e.target.value),
						placeholder: "Hi {{name}}, ...",
						rows: 6,
						className: "mt-1 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: testCopy,
						onChange: (e) => setTestCopy(e.target.checked),
						className: "h-4 w-4 accent-primary"
					}), "Send a test copy to myself"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: send,
						disabled: createCampaign.isPending || sendCampaign.isPending,
						children: createCampaign.isPending || sendCampaign.isPending ? "Sending…" : "Send Email"
					})
				})
			]
		})] })]
	});
}
function UploadExcel() {
	const [file, setFile] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [result, setResult] = (0, import_react.useState)(null);
	const [mapping, setMapping] = (0, import_react.useState)(MAPPING.map(([source, target, sample]) => ({
		source: source ?? "",
		target: target ?? "skip",
		sample: sample ?? ""
	})));
	const [pendingFile, setPendingFile] = (0, import_react.useState)(null);
	const [subject, setSubject] = (0, import_react.useState)("");
	const [body, setBody] = (0, import_react.useState)("");
	const [testCopy, setTestCopy] = (0, import_react.useState)(false);
	const upload = async (selected) => {
		setBusy(true);
		setFile(selected.name);
		setResult(null);
		try {
			const isCsv = selected.name.toLowerCase().endsWith(".csv");
			const bytes = new Uint8Array(await selected.arrayBuffer());
			let binary = "";
			for (let offset = 0; offset < bytes.length; offset += 32768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
			const filePayload = {
				filename: selected.name,
				...isCsv ? { csv: new TextDecoder().decode(bytes) } : { base64: btoa(binary) }
			};
			const preview = await api.post("/workspace/leads/import/preview", filePayload);
			setPendingFile(filePayload);
			setMapping(preview.columns);
			toast.success(`${selected.name} uploaded · ${preview.columns.length} columns detected; review mappings before import`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not upload Excel file");
		} finally {
			setBusy(false);
		}
	};
	const importFile = async () => {
		if (!pendingFile) return;
		setBusy(true);
		try {
			const fieldMapping = Object.fromEntries(mapping.filter((column) => column.target !== "skip").map((column) => [column.source, column.target]));
			const response = await api.post("/workspace/leads/import", {
				...pendingFile,
				mapping: fieldMapping
			});
			setResult(response);
			toast.success(`${response.created} leads imported${response.skipped ? `; ${response.skipped} skipped` : ""}`);
			if (response.issues.length) toast.warning(`${response.issues.length} rows need review`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not import Excel file");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "grid w-full place-items-center rounded-xl border-2 border-dashed bg-muted/30 py-14 text-sm text-muted-foreground hover:bg-accent/40",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "mb-2 h-7 w-7" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-foreground",
						children: "Drag & drop your Excel / CSV file here"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-1 text-xs",
						children: "or click to browse · columns auto-mapped to CRM fields"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "sr-only",
						type: "file",
						accept: ".csv,.xlsx,.xls",
						disabled: busy,
						onChange: (event) => {
							const selected = event.target.files?.[0];
							if (selected) upload(selected);
							event.target.value = "";
						}
					}),
					busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-2 text-xs",
						children: pendingFile ? "Importing validated rows…" : "Uploading and reading columns…"
					}),
					file && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mt-3 flex items-center gap-2 rounded-lg bg-success-soft px-3 py-1.5 text-xs font-semibold text-success",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "h-3.5 w-3.5" }), file]
					})
				]
			}) }),
			result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Import Result",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm",
					children: [
						result.created,
						" records created · ",
						result.skipped,
						" skipped"
					]
				}), result.issues.slice(0, 8).map((issue) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-xs text-destructive",
					children: [
						"Row ",
						issue.row,
						": ",
						issue.message
					]
				}, `${issue.row}-${issue.message}`))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Column Mapping Preview",
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					tone: "green",
					children: pendingFile ? "Review mappings" : "Auto-mapped"
				}),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b text-left text-xs uppercase tracking-wide text-muted-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-2 pr-2 font-semibold",
									children: "Excel Column"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-2 pr-2 font-semibold",
									children: "Mapped Field"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-2 pr-2 font-semibold",
									children: "Sample Value"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: mapping.map((column, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b last:border-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2 pr-2 font-medium",
									children: column.source
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2 pr-2",
									children: pendingFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: column.target,
										onChange: (event) => setMapping((current) => current.map((item, i) => i === index ? {
											...item,
											target: event.target.value
										} : item)),
										className: "h-8 rounded border bg-card px-2 text-xs",
										children: [
											"skip",
											"name",
											"email",
											"phone",
											"destination",
											"date",
											"amount",
											"status",
											"owner",
											"branch",
											"source",
											"notes",
											"detail",
											"reference"
										].map((field) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: field,
											children: field === "skip" ? "Skip column" : field[0].toUpperCase() + field.slice(1)
										}, field))
									}) : column.target
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2 pr-2 text-muted-foreground",
									children: column.sample
								})
							]
						}, column.source)) })]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex justify-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: !pendingFile || busy || Boolean(result?.recordIds.length),
						onClick: () => void importFile(),
						children: "Import Contacts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						disabled: !testCopy && !result?.recordIds.length || busy,
						onClick: () => {
							if (!subject.trim() || !body.trim()) {
								toast.error("Enter a subject and email body first");
								return;
							}
							if (!testCopy && !result?.recordIds.length) {
								toast.error("Import a contact file first");
								return;
							}
							const importedCount = result?.created ?? 0;
							(testCopy ? api.post("/campaigns/test-email", {
								subject,
								body
							}) : api.post("/campaigns", {
								name: subject.slice(0, 120),
								channel: "email",
								subject,
								body,
								audienceModule: "leads",
								statuses: [],
								recordIds: result?.recordIds ?? []
							}).then((campaign) => api.post(`/campaigns/${campaign.id}/send`, {}))).then(() => toast.success(testCopy ? "Test copy sent to your account email" : `Email queued for ${importedCount} imported leads`)).catch((error) => toast.error(error instanceof Error ? error.message : "Email send failed. Check provider setup."));
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), testCopy ? "Send Test Copy" : "Send Bulk Email"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Bulk Email Content",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-xs font-medium",
							children: ["Subject", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: subject,
								onChange: (event) => setSubject(event.target.value),
								className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
								placeholder: "Your travel offers"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-xs font-medium",
							children: ["Message", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								value: body,
								onChange: (event) => setBody(event.target.value),
								rows: 5,
								className: "mt-1 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
								placeholder: "Hello {{name}}, ..."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: testCopy,
								onChange: (event) => setTestCopy(event.target.checked)
							}), "Send a test copy to myself first"]
						}),
						result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								"This will use the ",
								result.recordIds.length,
								" records imported from ",
								file,
								"."
							]
						})
					]
				})
			})
		]
	});
}
function CampaignHistoryTable() {
	const campaignsQuery = useCampaigns();
	const rows = (campaignsQuery.data ?? []).filter((c) => c.channel === "email").map((c) => ({
		name: c.name,
		recipients: c.total,
		sent: c.sent,
		opened: c.opens,
		clicked: c.clicks,
		bounced: c.failed,
		status: c.status === "sent" ? "Completed" : c.status[0]?.toUpperCase() + c.status.slice(1)
	}));
	const cols = [
		{
			key: "sr",
			label: "Sr No",
			render: SrNo
		},
		{
			key: "name",
			label: "Campaign",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.name
			})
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
			key: "opened",
			label: "Opened",
			render: (r) => r.opened.toLocaleString("en-IN")
		},
		{
			key: "clicked",
			label: "Clicked",
			render: (r) => r.clicked.toLocaleString("en-IN")
		},
		{
			key: "bounced",
			label: "Bounced",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-destructive",
				children: r.bounced.toLocaleString("en-IN")
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		}
	];
	if (campaignsQuery.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-muted-foreground",
		children: "Loading campaign history…"
	});
	if (campaignsQuery.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-destructive",
		children: campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load campaign history."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
		cols,
		rows,
		total: rows.length,
		label: "campaigns"
	});
}
//#endregion
export { EmailMarketing as component };
