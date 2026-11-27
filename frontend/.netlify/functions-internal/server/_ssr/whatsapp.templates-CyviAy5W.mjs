import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Nt as useUpdateMessageTemplate, P as useDeleteMessageTemplate, tt as useMessageTemplates, w as useCreateMessageTemplate } from "./hooks-BX3CM8Hn.mjs";
import { Cn as Copy, T as Trash2, _n as Eye, ot as Plus, q as Send, vt as Pencil } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, k as SheetTitle, n as Card, p as Empty, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/whatsapp.templates-CyviAy5W.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function apiTemplateToTemplate(template) {
	const status = template.status.charAt(0).toUpperCase() + template.status.slice(1);
	const category = template.category === "follow-up" ? "Follow-up" : template.category.charAt(0).toUpperCase() + template.category.slice(1);
	const language = template.language === "hi" ? "Hindi" : template.language === "mr" ? "Marathi" : template.language === "ta" ? "Tamil" : "English";
	return {
		id: numericId(template.id),
		backendId: template.id,
		name: template.name,
		category,
		language,
		header: template.headerText,
		body: template.body,
		footer: template.footerText,
		status
	};
}
function templateToApi(template, status = template.status) {
	const language = template.language === "Hindi" ? "hi" : template.language === "Marathi" ? "mr" : template.language === "Tamil" ? "ta" : "en";
	const category = template.category.toLowerCase();
	return {
		channel: "WhatsApp",
		name: template.name.trim(),
		body: template.body,
		status: status.toLowerCase(),
		category,
		language,
		headerText: template.header,
		footerText: template.footer
	};
}
var CATEGORIES = [
	"Marketing",
	"Utility",
	"Authentication",
	"Follow-up",
	"Reminder",
	"Payment"
];
var LANGUAGES = [
	"English",
	"Hindi",
	"Marathi",
	"Tamil"
];
function catTone(c) {
	if (c === "Marketing") return "violet";
	if (c === "Utility") return "blue";
	if (c === "Authentication") return "gray";
	if (c === "Follow-up") return "orange";
	if (c === "Payment") return "red";
	return "green";
}
var varsOf = (body) => Array.from(new Set(body.match(/\{\{[^}]+\}\}/g) ?? [])).map((v) => v.replace(/[{}]/g, ""));
function PhonePreview({ header, body, footer, className }) {
	const parts = body.split(/(\{\{[^}]+\}\})/g);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `overflow-hidden rounded-[26px] border-4 border-muted bg-success-soft/30 ${className ?? ""}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 bg-success px-3 py-2 text-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid h-7 w-7 place-items-center rounded-full bg-white/25 text-[10px] font-bold",
				children: "TT"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs font-semibold",
					children: "Trevion Travels"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[9px] opacity-80",
					children: "Business Account · online"
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-h-[110px] bg-muted/40 p-3",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl rounded-tl-sm bg-card p-3 shadow-sm",
				children: [
					header && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-bold text-foreground",
						children: header
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 whitespace-pre-wrap text-sm text-foreground",
						children: parts.map((p, i) => /^\{\{[^}]+\}\}$/.test(p) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "rounded bg-primary/10 px-1 font-medium text-primary",
							children: p.replace(/[{}]/g, "")
						}, i) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p }, i))
					}),
					footer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-[11px] text-muted-foreground",
						children: footer
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-right text-[10px] text-muted-foreground",
						children: "11:24 AM"
					})
				]
			})
		})]
	});
}
function WhatsAppTemplates() {
	const templatesQuery = useMessageTemplates("WhatsApp");
	const createTemplate = useCreateMessageTemplate();
	const updateTemplate = useUpdateMessageTemplate();
	const deleteTemplate = useDeleteMessageTemplate();
	const items = (templatesQuery.data ?? []).map(apiTemplateToTemplate);
	const [q, setQ] = (0, import_react.useState)("");
	const [cat, setCat] = (0, import_react.useState)("All");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [open, setOpen] = (0, import_react.useState)(false);
	const rows = (0, import_react.useMemo)(() => items.filter((t) => {
		if (cat !== "All" && t.category !== cat) return false;
		return (t.name + t.body + t.header).toLowerCase().includes(q.toLowerCase());
	}), [
		items,
		cat,
		q
	]);
	const catCount = (c) => items.filter((t) => t.category === c).length;
	const openNew = () => {
		setEditing({
			id: 0,
			name: "",
			category: "Marketing",
			language: "English",
			header: "",
			body: "Hi {{name}}, ",
			footer: "Trevion Travels",
			status: "Draft"
		});
		setOpen(true);
	};
	const openEdit = (t) => {
		setEditing({ ...t });
		setOpen(true);
	};
	const persist = async (t, message) => {
		try {
			if (t.backendId) await updateTemplate.mutateAsync({
				id: t.backendId,
				input: templateToApi(t)
			});
			else await createTemplate.mutateAsync(templateToApi(t));
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save WhatsApp template");
			return;
		}
		setOpen(false);
		toast.success(message);
	};
	const save = async () => {
		if (!editing) return;
		if (!editing.name.trim()) {
			toast.error("Template name is required");
			return;
		}
		persist(editing, `Template "${editing.name}" saved`);
	};
	const saveAndSubmit = async () => {
		if (!editing) return;
		if (!editing.name.trim()) {
			toast.error("Template name is required");
			return;
		}
		const pending = {
			...editing,
			status: "Pending"
		};
		try {
			if (pending.backendId) await updateTemplate.mutateAsync({
				id: pending.backendId,
				input: templateToApi(pending, "Pending")
			});
			else await createTemplate.mutateAsync(templateToApi(pending, "Pending"));
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not submit template");
			return;
		}
		setOpen(false);
		toast.success(`"${editing.name}" submitted for WhatsApp approval`);
	};
	const duplicate = async (t) => {
		const { backendId: _backendId, ...copy } = t;
		try {
			await createTemplate.mutateAsync(templateToApi({
				...copy,
				id: 0,
				name: `${t.name}_copy`,
				status: "Draft"
			}));
			toast.success("Template duplicated");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not duplicate template");
		}
	};
	const remove = async (t) => {
		if (!t.backendId) return;
		try {
			await deleteTemplate.mutateAsync(t.backendId);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not delete template");
			return;
		}
		toast.success(`Template "${t.name}" deleted`);
	};
	const submitForApproval = async (t) => {
		if (!t.backendId) return;
		try {
			await updateTemplate.mutateAsync({
				id: t.backendId,
				input: templateToApi(t, "Pending")
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not submit template");
			return;
		}
		toast.success(`"${t.name}" submitted for WhatsApp approval`);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "WhatsApp Templates",
			subtitle: `${items.length} templates · ${items.filter((t) => t.status === "Approved").length} approved · ${items.filter((t) => t.status === "Pending").length} pending review`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: openNew,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Template"]
			})
		}),
		templatesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading WhatsApp templates from the backend…"
		}),
		templatesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: [
				"Could not load WhatsApp templates:",
				" ",
				templatesQuery.error instanceof Error ? templatesQuery.error.message : "Please try again."
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total templates",
					value: items.length,
					sub: "All categories"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Approved",
					value: items.filter((t) => t.status === "Approved").length,
					tone: "green",
					sub: "Ready to send"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Pending review",
					value: items.filter((t) => t.status === "Pending").length,
					tone: "orange",
					sub: "Awaiting Meta approval"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Rejected / Draft",
					value: items.filter((t) => t.status === "Rejected" || t.status === "Draft").length,
					tone: "red",
					sub: "Needs changes"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search templates...",
				value: q,
				onChange: setQ
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-1",
				children: ["All", ...CATEGORIES].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setCat(c),
					className: `inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${cat === c ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
					children: [c, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `rounded-full px-1 text-[10px] ${cat === c ? "bg-primary-foreground/20" : "bg-muted"}`,
						children: c === "All" ? items.length : catCount(c)
					})]
				}, c))
			})]
		}),
		rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No templates found for this filter" }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4",
			children: rows.map((t) => {
				const vars = varsOf(t.body);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "flex flex-col",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-sm font-semibold",
									children: t.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										t.language,
										" · ",
										t.category
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: t.status })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhonePreview, {
								header: t.header,
								body: t.body,
								footer: t.footer
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: catTone(t.category),
									children: t.category
								}),
								vars.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "gray",
									children: "No variables"
								}),
								vars.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary",
									children: `{{${v}}}`
								}, v))
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap items-center gap-2 border-t pt-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => openEdit(t),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => duplicate(t),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Duplicate"]
								}),
								t.status !== "Approved" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => submitForApproval(t),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Submit"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									size: "sm",
									className: "ml-auto text-destructive",
									onClick: () => remove(t),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
								})
							]
						})
					]
				}, t.id);
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open,
			onOpenChange: setOpen,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-3xl",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: items.some((t) => t.id === editing?.id) ? "Edit Template" : "New Template" }) }),
					editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid gap-5 lg:grid-cols-[1fr_300px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-3 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "mb-1 block text-xs font-medium text-muted-foreground",
												children: ["Template name ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-destructive",
													children: "*"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												value: editing.name,
												onChange: (e) => setEditing({
													...editing,
													name: e.target.value
												}),
												placeholder: "e.g. winter_goa_offer",
												className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mb-1 block text-xs font-medium text-muted-foreground",
												children: "Category"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: editing.category,
												onChange: (e) => setEditing({
													...editing,
													category: e.target.value
												}),
												className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none",
												children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: c }, c))
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mb-1 block text-xs font-medium text-muted-foreground",
												children: "Language"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: editing.language,
												onChange: (e) => setEditing({
													...editing,
													language: e.target.value
												}),
												className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none",
												children: LANGUAGES.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: l }, l))
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mb-1 block text-xs font-medium text-muted-foreground",
												children: "Status"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: editing.status,
												onChange: (e) => setEditing({
													...editing,
													status: e.target.value
												}),
												className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none",
												children: [
													"Draft",
													"Pending",
													"Approved",
													"Rejected"
												].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: s }, s))
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Header (optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: editing.header,
										onChange: (e) => setEditing({
											...editing,
											header: e.target.value
										}),
										placeholder: "🎉 Festive Offer",
										className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: [
											"Body ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-destructive",
												children: "*"
											}),
											" — use ",
											"{{variables}}"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										value: editing.body,
										onChange: (e) => setEditing({
											...editing,
											body: e.target.value
										}),
										rows: 5,
										className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1",
									children: [
										"name",
										"destination",
										"amount",
										"dates",
										"price",
										"expiry"
									].map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setEditing({
											...editing,
											body: `${editing.body}{{${v}}}`
										}),
										className: "rounded border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground",
										children: `{{${v}}}`
									}, v))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Footer (optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: editing.footer,
										onChange: (e) => setEditing({
											...editing,
											footer: e.target.value
										}),
										className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "flex items-center gap-1.5 text-xs font-semibold text-muted-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), "LIVE PREVIEW"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhonePreview, {
									header: editing.header,
									body: editing.body,
									footer: editing.footer
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
										children: "Variables detected"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-2 flex flex-wrap gap-1",
										children: varsOf(editing.body).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-muted-foreground",
											children: "None"
										}) : varsOf(editing.body).map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary",
											children: `{{${v}}}`
										}, v))
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setOpen(false),
								children: "Cancel"
							}),
							editing && editing.status !== "Approved" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								onClick: saveAndSubmit,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), "Submit for approval"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								onClick: save,
								children: "Save Template"
							})
						]
					})
				]
			})
		})
	] });
}
//#endregion
export { WhatsAppTemplates as component };
