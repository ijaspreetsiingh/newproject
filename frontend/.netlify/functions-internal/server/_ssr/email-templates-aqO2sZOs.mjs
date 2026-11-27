import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Nt as useUpdateMessageTemplate, P as useDeleteMessageTemplate, tt as useMessageTemplates, w as useCreateMessageTemplate } from "./hooks-BX3CM8Hn.mjs";
import { Rt as Mail, T as Trash2, _n as Eye, ot as Plus, xn as Download } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, P as StatusPill, b as NativeSelect, h as FilterBar, i as DataTablePro, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { i as formatDate, s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/email-templates-aqO2sZOs.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function emailTemplateFromApi(template) {
	const category = template.category === "marketing" ? "Marketing" : template.category === "follow-up" ? "Follow-up" : template.category === "reminder" || template.category === "payment" ? "Notification" : "Transactional";
	const status = template.status === "approved" ? "Active" : template.status === "archived" ? "Archived" : "Draft";
	let variables = [];
	try {
		variables = Array.isArray(template.variables) ? template.variables : template.variables ? JSON.parse(template.variables) : [];
	} catch {
		variables = [];
	}
	return {
		id: numericId(template.id),
		backendId: template.id,
		name: template.name,
		subject: template.headerText,
		body: template.body,
		category,
		status,
		variables,
		usage: 0,
		created: formatDate(typeof template["createdAt"] === "string" ? template["createdAt"] : void 0)
	};
}
function emailTemplateToApi(template) {
	const category = template.category === "Marketing" ? "marketing" : template.category === "Follow-up" ? "follow-up" : "utility";
	return {
		channel: "Email",
		name: template.name.trim(),
		body: template.body,
		headerText: template.subject,
		footerText: "",
		language: "en",
		category,
		status: template.status === "Active" ? "approved" : template.status === "Archived" ? "archived" : "draft",
		variables: template.variables
	};
}
var CATEGORIES = [
	"Marketing",
	"Transactional",
	"Follow-up",
	"Notification"
];
var STATUSES = [
	"Active",
	"Draft",
	"Archived"
];
function emptyTemplate() {
	return {
		id: 0,
		name: "",
		subject: "",
		body: "",
		category: "Marketing",
		status: "Draft",
		variables: [],
		usage: 0,
		created: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
	};
}
function EmailTemplates() {
	const templatesQuery = useMessageTemplates("Email");
	const createTemplate = useCreateMessageTemplate();
	const updateTemplate = useUpdateMessageTemplate();
	const deleteTemplate = useDeleteMessageTemplate();
	const rows = (templatesQuery.data ?? []).map(emailTemplateFromApi);
	const [tab, setTab] = (0, import_react.useState)("Templates");
	const [search, setSearch] = (0, import_react.useState)("");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("All categories");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyTemplate());
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [previewVars, setPreviewVars] = (0, import_react.useState)({
		name: "Tushar Mohan",
		destination: "Manali",
		validUntil: "30 Nov 2026"
	});
	const filtered = rows.filter((t) => {
		if (categoryFilter !== "All categories" && t.category !== categoryFilter) return false;
		if (statusFilter !== "All statuses" && t.status !== statusFilter) return false;
		if (search && !`${t.name} ${t.subject} ${t.category}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: rows.length,
		active: rows.filter((t) => t.status === "Active").length,
		usage: rows.reduce((s, t) => s + t.usage, 0),
		categories: new Set(rows.map((t) => t.category)).size
	};
	const save = async () => {
		if (!draft.name.trim() || !draft.subject.trim()) {
			toast.error("Name and subject are required");
			return;
		}
		const vars = (draft.body.match(/\{\{(\w+)\}\}/g) || []).map((v) => v.replace(/[{}]/g, ""));
		const final = {
			...draft,
			variables: [...new Set(vars)]
		};
		try {
			if (editing?.backendId) await updateTemplate.mutateAsync({
				id: editing.backendId,
				input: emailTemplateToApi(final)
			});
			else await createTemplate.mutateAsync(emailTemplateToApi(final));
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save email template");
			return;
		}
		toast.success(`Template "${final.name}" ${editing ? "updated" : "created"}`);
		setCreating(false);
		setEditing(null);
		setDraft(emptyTemplate());
		setTab("Templates");
	};
	const openCreate = () => {
		setEditing(null);
		setDraft(emptyTemplate());
		setCreating(true);
		setTab("Add Template");
	};
	const openEdit = (t) => {
		setEditing(t);
		setDraft({ ...t });
		setCreating(true);
		setTab("Add Template");
	};
	const remove = async (t) => {
		if (!t.backendId) return;
		try {
			await deleteTemplate.mutateAsync(t.backendId);
			if (selected?.id === t.id) setSelected(null);
			toast.success(`Template "${t.name}" deleted`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not delete email template");
		}
	};
	const renderPreview = (t) => {
		let body = t.body;
		Object.entries(previewVars).forEach(([k, v]) => {
			body = body.replace(new RegExp(`{{${k}}}`, "g"), v);
		});
		return body;
	};
	const cols = [
		{
			key: "name",
			label: "Template",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: t.name
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: t.category
			})] }),
			sortValue: (t) => t.name
		},
		{
			key: "subject",
			label: "Subject",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: t.subject
			}),
			sortValue: (t) => t.subject
		},
		{
			key: "variables",
			label: "Variables",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: t.variables.join(", ") || "—"
			})
		},
		{
			key: "usage",
			label: "Usage",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: t.usage
			}),
			sortValue: (t) => t.usage,
			align: "right"
		},
		{
			key: "status",
			label: "Status",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: t.status }),
			sortValue: (t) => t.status
		},
		{
			key: "actions",
			label: "Actions",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => {
							setSelected(t);
							setTab("Preview");
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => openEdit(t),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => remove(t),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
					})
				]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Email Templates",
				subtitle: `${rows.length} templates · ${stats.active} active · ${stats.usage} total sends`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Template"]
				})
			}),
			templatesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading email templates from the backend…"
			}),
			templatesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				role: "alert",
				className: "text-sm text-destructive",
				children: ["Could not load email templates: ", templatesQuery.error instanceof Error ? templatesQuery.error.message : "Please try again."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Templates",
					value: stats.total,
					sub: "All",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "Ready to send",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Sends",
					value: stats.usage,
					sub: "All time",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Categories",
					value: stats.categories,
					sub: "Types",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
				tabs: [
					"Templates",
					"Add Template",
					"Preview"
				],
				value: tab,
				onChange: (v) => setTab(v)
			}),
			tab === "Templates" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: categoryFilter,
						onChange: setCategoryFilter,
						options: ["All categories", ...CATEGORIES],
						placeholder: "Category"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: statusFilter,
						onChange: setStatusFilter,
						options: ["All statuses", ...STATUSES],
						placeholder: "Status"
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search templates…",
					value: search,
					onChange: setSearch
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols,
				rows: filtered,
				getRowId: (t) => t.id,
				onRowClick: (t) => {
					setSelected(t);
					setTab("Preview");
				},
				label: "templates",
				total: filtered.length,
				empty: "No templates found."
			})] }),
			tab === "Add Template" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: editing ? `Edit Template — ${editing.name}` : "New Email Template",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "e.g. quotation_followup"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Subject *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.subject,
									onChange: (e) => setDraft({
										...draft,
										subject: e.target.value
									}),
									placeholder: "Your {{destination}} quotation"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Category",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.category,
										onChange: (v) => setDraft({
											...draft,
											category: v
										}),
										options: CATEGORIES
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: STATUSES
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Body (use {{variable}})",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[180px]",
									value: draft.body,
									onChange: (e) => setDraft({
										...draft,
										body: e.target.value
									}),
									placeholder: "Hi {{name}}, ..."
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => {
										setCreating(false);
										setEditing(null);
										setDraft(emptyTemplate());
										setTab("Templates");
									},
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: save,
									children: editing ? "Save Changes" : "Create Template"
								})]
							})
						]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Variable Preview",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Variables are auto-detected from body text."
							}),
							Object.keys(previewVars).map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: k,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: previewVars[k],
									onChange: (e) => setPreviewVars({
										...previewVars,
										[k]: e.target.value
									})
								})
							}, k)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								size: "sm",
								onClick: () => {
									const vars = (draft.body.match(/\{\{(\w+)\}\}/g) || []).map((v) => v.replace(/[{}]/g, ""));
									const next = {};
									vars.forEach((v) => {
										next[v] = previewVars[v] || v;
									});
									setPreviewVars(next);
									toast.success("Variables updated");
								},
								children: "Detect Variables"
							})
						]
					})
				})]
			}),
			tab === "Preview" && selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Template Preview",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold",
								children: selected.subject
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
								className: "whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground",
								children: renderPreview(selected)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "outline",
									onClick: () => openEdit(selected),
									children: "Edit"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: "outline",
									onClick: () => toast.success("Template duplicated"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Duplicate"]
								})]
							})
						]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Variables",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: selected.variables.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-lg border p-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-sm",
								children: `{{${v}}}`
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "h-8 w-40 rounded border bg-card px-2 text-sm",
								value: previewVars[v] || "",
								onChange: (e) => setPreviewVars({
									...previewVars,
									[v]: e.target.value
								})
							})]
						}, v))
					})
				})]
			}),
			tab === "Preview" && !selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Select a template from the list to preview."
			}) })
		]
	});
}
var inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
//#endregion
export { EmailTemplates as component };
