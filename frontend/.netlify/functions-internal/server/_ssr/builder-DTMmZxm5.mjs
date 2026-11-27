import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as useCurrentOrganization, Gt as useWorkflows, ct as usePersistentValue } from "./hooks-BX3CM8Hn.mjs";
import { Cn as Copy, En as CodeXml, T as Trash2, W as Share2, Wt as Link2, _n as Eye, cn as Globe, dr as ArrowLeft, fr as ArrowDown, ot as Plus, q as Send, qt as LayoutGrid, sr as ArrowUp, vt as Pencil, yn as ExternalLink, zn as Check } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, S as Pill, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { t as Switch } from "./switch-CvziVj_V.mjs";
import { a as newField, i as formPublicPath, n as defaultFormFields, o as newForm, r as embedSnippet, s as slugify } from "./forms-BRCDUeFV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/builder-DTMmZxm5.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TABS = ["Forms", "Lead sources"];
var FIELD_TYPES = [
	{
		type: "text",
		label: "Short text"
	},
	{
		type: "email",
		label: "Email"
	},
	{
		type: "tel",
		label: "Phone"
	},
	{
		type: "number",
		label: "Number"
	},
	{
		type: "date",
		label: "Date"
	},
	{
		type: "select",
		label: "Dropdown"
	},
	{
		type: "textarea",
		label: "Long text"
	}
];
var LEAD_SOURCES = [
	{
		name: "Hosted forms & iframe",
		description: "Every form you build here creates a lead with source attribution and can start an automation.",
		icon: LayoutGrid,
		href: "",
		live: "forms"
	},
	{
		name: "WhatsApp",
		description: "Messages and enquiries from the WhatsApp inbox become leads with the chat attached.",
		icon: Send,
		href: "/whatsapp/chats"
	},
	{
		name: "Facebook & Instagram ads",
		description: "Lead-ads webhooks drop enquiries straight into the pipeline with ad attribution.",
		icon: Share2,
		href: "/facebook-ads"
	},
	{
		name: "Google Ads & website chat",
		description: "Website form API keys and Google Ads lead forms post into the CRM.",
		icon: Globe,
		href: "/integrations"
	},
	{
		name: "Marketplaces",
		description: "MakeMyTrip, Booking.com, Yatra, Justdial and IndiaMART enquiries can be ingested as leads.",
		icon: Link2,
		href: "/integrations"
	},
	{
		name: "CSV import & public API",
		description: "Upload a spreadsheet or post from your own app — both land in the same Leads module.",
		icon: CodeXml,
		href: "/leads"
	}
];
function BuilderPage() {
	const [forms, setForms] = usePersistentValue("/forms", "forms", []);
	const workflowsQuery = useWorkflows();
	const orgQuery = useCurrentOrganization();
	const orgSlug = String(orgQuery.data?.["slug"] ?? "");
	const companyName = String(orgQuery.data?.["name"] ?? "Your travel company");
	const [tab, setTab] = (0, import_react.useState)("Forms");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [embed, setEmbed] = (0, import_react.useState)(null);
	const [origin, setOrigin] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setOrigin(window.location.origin);
	}, []);
	const liveForms = (0, import_react.useMemo)(() => forms.filter((form) => form.published).length, [forms]);
	const totalFields = (0, import_react.useMemo)(() => forms.reduce((sum, form) => sum + form.fields.length, 0), [forms]);
	const automationsByForm = (0, import_react.useMemo)(() => {
		const counts = /* @__PURE__ */ new Map();
		for (const workflow of workflowsQuery.data ?? []) try {
			const graph = JSON.parse(workflow.graph);
			for (const node of graph.nodes ?? []) if (node.id === "scope" && node.kind === "form_is" && typeof node.config?.value === "string") counts.set(node.config.value, (counts.get(node.config.value) ?? 0) + 1);
		} catch {}
		return counts;
	}, [workflowsQuery.data]);
	const startNew = () => {
		if (!orgSlug) {
			toast.error("Your workspace has no public slug yet. Open Settings → Company and save the company profile first.");
			return;
		}
		const form = newForm(orgSlug, companyName);
		const taken = new Set(forms.map((entry) => entry.slug));
		let slug = form.slug;
		let counter = 2;
		while (taken.has(slug)) {
			slug = `${form.slug}-${counter}`;
			counter += 1;
		}
		form.slug = slug;
		form.name = "Website enquiry form";
		setEditing(form);
	};
	const saveForm = (form) => {
		if (form.name.trim().length < 2) {
			toast.error("Give the form a name");
			return;
		}
		if (!form.fields.some((field) => field.mapTo === "name") || !form.fields.some((field) => field.mapTo === "email")) {
			toast.error("Keep the name and email fields — the CRM needs both for a lead");
			return;
		}
		if (!form.orgSlug) {
			toast.error("Your workspace has no public slug yet. Save the company profile in Settings first.");
			return;
		}
		if (forms.find((entry) => entry.slug === form.slug && entry.id !== form.id)) {
			toast.error("Another form already uses this link. Choose a different slug.");
			return;
		}
		const saved = {
			...form,
			fields: form.fields.map((field) => field.mapTo === "name" || field.mapTo === "email" ? {
				...field,
				required: true
			} : field),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		setForms((current) => current.some((entry) => entry.id === saved.id) ? current.map((entry) => entry.id === saved.id ? saved : entry) : [...current, saved]);
		setEditing(null);
		toast.success("Form saved");
	};
	const togglePublish = (form) => {
		if (!form.published && !form.orgSlug) {
			toast.error("Set your company slug in Settings before publishing");
			return;
		}
		setForms((current) => current.map((entry) => entry.id === form.id ? {
			...entry,
			published: !entry.published,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		} : entry));
		toast.success(form.published ? "Form unpublished" : "Form is live — share the link or embed it");
	};
	const duplicateForm = (form) => {
		const taken = new Set(forms.map((entry) => entry.slug));
		let slug = `${form.slug}-copy`;
		let counter = 2;
		while (taken.has(slug)) {
			slug = `${form.slug}-copy-${counter}`;
			counter += 1;
		}
		const copy = {
			...form,
			id: `form_${Date.now()}`,
			name: `${form.name} (copy)`,
			slug,
			published: false,
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			fields: form.fields.map((field) => ({
				...field,
				id: `${field.id}_${Date.now()}`
			}))
		};
		setForms((current) => [...current, copy]);
		toast.success("Form duplicated as a draft");
	};
	const removeForm = (form) => {
		if (!window.confirm(`Delete "${form.name}"? Its public link will stop working.`)) return;
		setForms((current) => current.filter((entry) => entry.id !== form.id));
		toast.success("Form deleted");
	};
	const copyText = async (text, message) => {
		try {
			await navigator.clipboard.writeText(text);
			toast.success(message);
		} catch {
			toast.error("Could not copy — select the code and copy it manually");
		}
	};
	if (editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormEditor, {
		form: editing,
		onClose: () => setEditing(null),
		onSave: saveForm,
		onEmbed: (form) => setEmbed(form),
		origin
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Form Builder",
			subtitle: "Give every client a proper enquiry page — as a hosted link or an iframe on their own website. Submissions become leads and can trigger any workflow.",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: startNew,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New form"]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Forms",
					value: forms.length,
					tone: "blue",
					sub: `${liveForms} live`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Live pages",
					value: liveForms,
					tone: "green",
					sub: "Hosted + iframe ready",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Questions",
					value: totalFields,
					tone: "violet",
					sub: "Across all forms",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeXml, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Lead sources",
					value: LEAD_SOURCES.length,
					tone: "orange",
					sub: "Forms, ads, WhatsApp, marketplaces",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "h-4 w-4" })
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: TABS,
			value: tab,
			onChange: setTab
		}),
		tab === "Forms" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [forms.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-[1.2fr_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Start with a working form",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "A form has a hosted public page and an iframe snippet. The client fills it in, the lead appears in the CRM with the destination, budget and notes, and your automations can greet them on WhatsApp instantly."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					className: "mt-3",
					onClick: startNew,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Create your first form"]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "What you get",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "space-y-2 text-sm text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "• A branded hosted page — no website needed." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "• A copy-paste iframe for any website or landing page." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "• Real CRM leads with source attribution." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "• Automatic replies through the workflow page." })
					]
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 lg:grid-cols-2 xl:grid-cols-3",
			children: forms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-sm font-semibold",
							title: form.name,
							children: form.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 truncate text-[11px] text-muted-foreground",
							children: [
								"/",
								form.orgSlug,
								"/",
								form.slug
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
						checked: form.published,
						onCheckedChange: () => togglePublish(form)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 line-clamp-2 text-xs text-muted-foreground",
					children: form.description || form.title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex flex-wrap gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: form.published ? "green" : "gray",
							children: form.published ? "Live" : "Draft"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "blue",
							children: [form.fields.length, " questions"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "violet",
							children: [form.fields.filter((field) => field.required).length, " required"]
						}),
						automationsByForm.get(form.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "green",
							children: [
								automationsByForm.get(form.id),
								" automation",
								automationsByForm.get(form.id) === 1 ? "" : "s"
							]
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 grid grid-cols-2 gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => {
								if (!form.published) {
									toast.error("Publish the form first, then open the live page");
									return;
								}
								window.open(formPublicPath(form), "_blank", "noopener,noreferrer");
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), "Preview"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => setEmbed(form),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeXml, { className: "h-3.5 w-3.5" }), "Embed"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => setEditing(form),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => void copyText(`${origin}${formPublicPath(form)}`, "Public form link copied"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Copy link"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "ghost",
						size: "sm",
						onClick: () => duplicateForm(form),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Duplicate"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "ghost",
						size: "sm",
						className: "ml-auto text-destructive",
						onClick: () => removeForm(form),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), "Delete"]
					})]
				})
			] }, form.id))
		})] }),
		tab === "Lead sources" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 sm:grid-cols-2 xl:grid-cols-3",
			children: [LEAD_SOURCES.map((source) => {
				const Icon = source.icon;
				const live = source.live === "forms" ? liveForms > 0 : false;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-info-soft text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: source.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs leading-relaxed text-muted-foreground",
							children: source.description
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: live ? "green" : "gray",
						children: live ? "Live" : "Configure"
					}), source.href ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: source.href,
						className: "inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline",
						children: ["Open", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3 w-3" })]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "text-xs font-medium text-primary hover:underline",
						onClick: startNew,
						children: "Create a form"
					})]
				})] }, source.name);
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Not sure where a lead came from?",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Every submission stores its source and campaign fields. Leads from forms, ads and imports all appear in the same pipeline, filterable by source, so attribution never gets lost."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: "/leads",
					className: "mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline",
					children: ["Open leads", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3 w-3" })]
				})]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: Boolean(embed),
			onOpenChange: (open) => !open && setEmbed(null),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "max-h-[85vh] overflow-y-auto sm:max-w-xl",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: [
					"Embed “",
					embed?.name,
					"”"
				] }) }), embed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						!embed.published && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning",
							children: "This form is still a draft. Publish it before adding it to a live website."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
							children: "Public link"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								readOnly: true,
								value: `${origin}${formPublicPath(embed)}`,
								className: "h-9 min-w-0 flex-1 rounded-[10px] border border-input bg-muted/30 px-3 text-xs"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								size: "sm",
								onClick: () => void copyText(`${origin}${formPublicPath(embed)}`, "Link copied"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" })
							})]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
								children: "Iframe embed code"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								readOnly: true,
								rows: 7,
								value: embedSnippet(embed, origin || "https://your-crm-domain"),
								className: "w-full rounded-[10px] border border-input bg-muted/30 px-3 py-2 font-mono text-[11px]"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								className: "mt-2 w-full",
								onClick: () => void copyText(embedSnippet(embed, origin || "https://your-crm-domain"), "Embed code copied — paste it into any website"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Copy embed code"]
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] leading-relaxed text-muted-foreground",
							children: "Paste this where the client wants the form on their site. The iframe is responsive, needs no script, and posts the enquiry straight into your CRM."
						})
					]
				})]
			})
		})
	] });
}
function FormEditor({ form, onClose, onSave, onEmbed, origin }) {
	const [draft, setDraft] = (0, import_react.useState)(form);
	const patch = (changes) => setDraft((current) => ({
		...current,
		...changes
	}));
	const updateField = (id, changes) => setDraft((current) => ({
		...current,
		fields: current.fields.map((field) => field.id === id ? {
			...field,
			...changes
		} : field)
	}));
	const moveField = (id, direction) => setDraft((current) => {
		const index = current.fields.findIndex((field) => field.id === id);
		const target = index + direction;
		if (index < 0 || target < 0 || target >= current.fields.length) return current;
		const fields = [...current.fields];
		const a = fields[index];
		const b = fields[target];
		if (!a || !b) return current;
		fields[index] = b;
		fields[target] = a;
		return {
			...current,
			fields
		};
	});
	const removeField = (field) => {
		if (field.mapTo === "name" || field.mapTo === "email") {
			toast.error("Name and email are required for every lead");
			return;
		}
		setDraft((current) => ({
			...current,
			fields: current.fields.filter((entry) => entry.id !== field.id)
		}));
	};
	const addField = (type) => {
		const label = FIELD_TYPES.find((entry) => entry.type === type)?.label ?? "New question";
		setDraft((current) => ({
			...current,
			fields: [...current.fields, newField({
				label: `${label} question`,
				type,
				...type === "select" ? { options: ["Option 1", "Option 2"] } : {}
			})]
		}));
	};
	const resetFields = () => setDraft((current) => ({
		...current,
		fields: defaultFormFields()
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
		title: form.name === "New enquiry form" ? "New form" : `Edit — ${form.name}`,
		subtitle: "Edit the questions on the left and watch the hosted page update on the right. Save to publish a new version.",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: onClose,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), "Back"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => onEmbed(draft),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeXml, { className: "h-4 w-4" }), "Embed code"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => onSave(draft),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }), "Save form"]
			})
		] })
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 xl:grid-cols-[1fr_1fr]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Form details",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Form name (internal)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: draft.name,
								onChange: (event) => patch({ name: event.target.value }),
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Public link slug"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: draft.slug,
								onChange: (event) => patch({ slug: slugify(event.target.value) }),
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Page heading"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: draft.title,
								onChange: (event) => patch({ title: event.target.value }),
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Intro text"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: draft.description,
								onChange: (event) => patch({ description: event.target.value }),
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Submit button"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: draft.submitLabel,
								onChange: (event) => patch({ submitLabel: event.target.value }),
								className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Accent colour"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex h-9 items-center gap-2 rounded-[10px] border border-input bg-card px-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: draft.accent,
									onChange: (event) => patch({ accent: event.target.value }),
									className: "h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-muted-foreground",
									children: draft.accent
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Thank-you message"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: draft.successMessage,
								onChange: (event) => patch({ successMessage: event.target.value }),
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
							})]
						})
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Questions",
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: resetFields,
						children: "Reset"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => addField("text"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Add question"]
					})]
				}),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: draft.fields.map((field, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[12px] border border-border/70 p-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid h-5 w-5 place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground",
										children: index + 1
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: field.label,
										onChange: (event) => updateField(field.id, { label: event.target.value }),
										className: "h-8 min-w-0 flex-1 rounded-[8px] border border-input bg-card px-2 text-xs outline-none focus:border-primary"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: field.type,
										onChange: (event) => updateField(field.id, { type: event.target.value }),
										className: "h-8 rounded-[8px] border border-input bg-card px-1.5 text-[11px] outline-none",
										children: FIELD_TYPES.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: entry.type,
											children: entry.label
										}, entry.type))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-1 text-[10px] text-muted-foreground",
										title: field.mapTo === "name" || field.mapTo === "email" ? "Name and email are always required for a lead" : "Required question",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: field.mapTo === "name" || field.mapTo === "email" ? true : field.required,
											disabled: field.mapTo === "name" || field.mapTo === "email",
											onChange: (event) => updateField(field.id, { required: event.target.checked }),
											className: "h-3.5 w-3.5 accent-primary"
										}), "Req"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => moveField(field.id, -1),
										disabled: index === 0,
										className: "grid h-6 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30",
										title: "Move up",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-3 w-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => moveField(field.id, 1),
										disabled: index === draft.fields.length - 1,
										className: "grid h-6 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30",
										title: "Move down",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-3 w-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => removeField(field),
										className: "grid h-6 w-6 place-items-center rounded border text-destructive hover:bg-accent",
										title: "Remove question",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3 w-3" })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1.5 flex flex-wrap items-center gap-2 pl-7",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: field.placeholder ?? "",
									onChange: (event) => updateField(field.id, { placeholder: event.target.value }),
									placeholder: "Placeholder / helper text",
									className: "h-7 min-w-[160px] flex-1 rounded-[8px] border border-input bg-card px-2 text-[11px] outline-none focus:border-primary"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] text-muted-foreground",
									children: field.mapTo === "custom" ? "Saved to lead notes" : `Maps to lead ${field.mapTo}`
								})]
							}),
							field.type === "select" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: (field.options ?? []).join(", "),
								onChange: (event) => updateField(field.id, { options: event.target.value.split(",").map((option) => option.trim()).filter(Boolean) }),
								placeholder: "Option 1, Option 2",
								className: "mt-1.5 ml-7 h-7 w-[calc(100%-1.75rem)] rounded-[8px] border border-input bg-card px-2 text-[11px] outline-none focus:border-primary"
							})
						]
					}, field.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 flex flex-wrap gap-1.5",
					children: FIELD_TYPES.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => addField(entry.type),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3 w-3" }), entry.label]
					}, entry.type))
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "sticky top-[68px]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-foreground",
						children: "Live preview"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-muted-foreground",
						children: "Updates as you type"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PublicFormPreview, { form: draft }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => {
							if (!origin) return;
							window.open(formPublicPath(draft), "_blank", "noopener,noreferrer");
						},
						disabled: !draft.published,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5" }), "Open live page"]
					}), !draft.published && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-muted-foreground",
						children: "Publish from the Forms tab to open the live page."
					})]
				})
			]
		}) })]
	})] });
}
/** Local preview: the same markup the hosted page renders, without a network round trip. */
function PublicFormPreview({ form }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_10px_30px_-18px_rgba(0,0,0,0.35)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-6 py-7 text-white",
			style: { background: `linear-gradient(135deg, ${form.accent}, #0f172a)` },
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid h-8 w-8 place-items-center rounded-full bg-white/15",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[12px] font-semibold uppercase tracking-[0.18em] text-white/80",
						children: form.companyName || "Travel desk"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-[26px] font-semibold leading-tight tracking-[-0.02em]",
					children: form.title
				}),
				form.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-[13px] leading-relaxed text-white/80",
					children: form.description
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3 px-6 py-5",
			children: [
				form.fields.map((field) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mb-1 text-[12px] font-medium text-foreground",
					children: [field.label, field.required && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ml-0.5 text-destructive",
						children: "*"
					})]
				}), field.type === "textarea" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 rounded-[10px] border border-input bg-muted/20" }) : field.type === "select" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-9 items-center justify-between rounded-[10px] border border-input bg-card px-3 text-[12px] text-muted-foreground",
					children: [field.options?.[0] ?? "Select an option", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px]",
						children: "▾"
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-9 items-center rounded-[10px] border border-input bg-card px-3 text-[12px] text-muted-foreground",
					children: field.placeholder || field.label
				})] }, field.id)),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "mt-1 h-10 w-full rounded-[10px] text-sm font-semibold text-white",
					style: { background: form.accent },
					children: form.submitLabel || "Send my enquiry"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-center text-[10px] text-muted-foreground",
					children: "We reply within one working day. Your details are only used to plan your trip."
				})
			]
		})]
	});
}
//#endregion
export { BuilderPage as component };
