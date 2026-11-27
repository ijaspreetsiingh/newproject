import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Lt as useUpdateRecord, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Gn as CalendarX, Q as RotateCcw, Tn as Columns3, _ as UserCheck, c as Wallet, p as UserX, xn as Download } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, P as StatusPill, R as Toolbar, S as Pill, c as DropdownMenuContent, f as DropdownMenuTrigger, j as SrNo, o as DropdownMenu, r as DataTable, s as DropdownMenuCheckboxItem, v as IconBtn, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as formatDateTime, r as extraString, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { r as LEADS } from "./crm-data-DHnPecvX.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { n as WaCall } from "./leads.index-CNZzpR9i.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/lost-leads-Bhv-GR5x.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function recordToLostLead(record) {
	const extraLostReason = extraString(record, "lostReason", "");
	const extraReason = extraString(record, "reason", "");
	const notesReason = record.notes?.match(/^lost[:\-–]\s*(.+)/i)?.[1]?.trim() ?? "";
	const reason = extraLostReason || extraReason || notesReason || record.source || "Not specified";
	return {
		id: numericId(record.id),
		recordId: record.id,
		name: record.name,
		phone: record.phone,
		email: record.email,
		status: record.status,
		stage: record.stage || "—",
		source: record.source || "—",
		assigned: record.owner || "Unassigned",
		created: formatDateTime(record.createdAt),
		reason
	};
}
var REASONS = [
	"Budget",
	"Not Interested",
	"No Response",
	"Date Mismatch",
	"Booked Elsewhere",
	"High Price"
];
LEADS.map((l, i) => ({
	id: l.id,
	name: l.name,
	phone: l.phone,
	email: l.email,
	status: l.status,
	stage: l.stage,
	source: l.source,
	assigned: l.assigned,
	created: l.created,
	reason: REASONS[i % REASONS.length]
}));
function LostLeads() {
	const leadsQuery = useModuleRecords("leads", {
		status: "Lost",
		pageSize: 500
	});
	const updateLead = useUpdateRecord("leads");
	const leads = (leadsQuery.data?.items ?? []).map(recordToLostLead);
	const [q, setQ] = (0, import_react.useState)("");
	const [reason, setReason] = (0, import_react.useState)("All reasons");
	const [cols, setCols] = (0, import_react.useState)({});
	const reasonOptions = Array.from(new Set(leads.map((lead) => lead.reason).filter((value) => value !== "—"))).sort();
	const all = [
		{
			key: "sr",
			label: "Sr No",
			render: SrNo
		},
		{
			key: "name",
			label: "Name",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.name
			})
		},
		{
			key: "contact",
			label: "Contact",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: r.phone }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: r.email
			})] })
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "source",
			label: "Source",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: r.source
			})
		},
		{
			key: "stage",
			label: "Lead Stage",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.stage })
		},
		{
			key: "reason",
			label: "Lost Reason",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "red",
				children: r.reason
			})
		},
		{
			key: "assigned",
			label: "Assigned To",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: r.assigned
			})
		},
		{
			key: "created",
			label: "Timeline",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.created
			})
		},
		{
			key: "act",
			label: "Actions",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
					title: "Re-open as Lead",
					onClick: () => {
						if (!r.recordId) return;
						updateLead.mutateAsync({
							id: r.recordId,
							input: { status: "New" }
						}).then(() => toast.success(`${r.name} re-opened as a new lead`)).catch((error) => toast.error(error instanceof Error ? error.message : "Could not reopen lead"));
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, { phone: r.phone })]
			})
		}
	];
	const shown = all.filter((c) => cols[c.key] !== false);
	const rows = leads.filter((r) => (reason === "All reasons" || r.reason === reason) && (r.name + r.phone + r.reason).toLowerCase().includes(q.toLowerCase()));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Lost Leads",
			subtitle: "Lost leads stay separate from the active pipeline so they are not called repeatedly."
		}),
		leadsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading lost leads from the backend…"
		}),
		leadsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load lost leads: ", leadsQuery.error instanceof Error ? leadsQuery.error.message : "Please try again."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Lost Leads",
				value: leads.length.toLocaleString("en-IN"),
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "h-5 w-5" }),
				tone: "red"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Lost This Month",
				value: leads.filter((lead) => lead.created.includes((/* @__PURE__ */ new Date()).toLocaleString("en-IN", { month: "short" }))).length,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarX, { className: "h-5 w-5" }),
				tone: "orange"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Top Reason",
				value: leads.map((lead) => lead.reason).filter((reason) => reason !== "—").sort((a, b) => leads.filter((x) => x.reason === b).length - leads.filter((x) => x.reason === a).length)[0] ?? "—",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-5 w-5" }),
				tone: "violet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Recovered",
				value: "—",
				sub: "Tracked when reopened",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" }),
				tone: "green"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search lost leads...",
				value: q,
				onChange: setQ
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: reason,
				onChange: (e) => setReason(e.target.value),
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: ["All reasons", ...reasonOptions].map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: r }, r))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
				asChild: true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Columns3, { className: "h-4 w-4" }), "Columns"]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent, { children: all.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuCheckboxItem, {
				checked: cols[c.key] !== false,
				onCheckedChange: (v) => setCols({
					...cols,
					[c.key]: !!v
				}),
				children: c.label
			}, c.key)) })] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => {
					downloadCsv("lost-leads.csv", [
						{
							key: "name",
							label: "Name"
						},
						{
							key: "phone",
							label: "Phone"
						},
						{
							key: "email",
							label: "Email"
						},
						{
							key: "reason",
							label: "Lost reason"
						},
						{
							key: "source",
							label: "Source"
						},
						{
							key: "stage",
							label: "Last stage"
						},
						{
							key: "assigned",
							label: "Assigned to"
						},
						{
							key: "created",
							label: "Updated at"
						}
					], rows);
					toast.success(`${rows.length} lost leads exported`);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			checkbox: true,
			cols: shown,
			rows,
			total: rows.length,
			label: "lost leads"
		})
	] });
}
//#endregion
export { LostLeads as component };
