import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage, r as useAuth } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { D as useCreateTask, T as useCreateRecord, b as useCreateCampaign, gt as useSendCampaign, it as useModuleStats, nt as useModuleFacets, rt as useModuleRecords, u as useBulkRecordAction } from "./hooks-BX3CM8Hn.mjs";
import { Cn as Copy, F as SquareKanban, Kt as LayoutList, Mt as MessageCircle, On as Clock, Q as RotateCcw, T as Trash2, W as Share2, Wn as Calendar, Y as Save, Zn as Building2, _ as UserCheck, dt as Phone, et as RefreshCw, h as UserPlus, u as Users, un as Funnel, xn as Download } from "../_libs/lucide-react.mjs";
import { B as toneFor, C as Progress, M as Stat, N as Stats, P as StatusPill, S as Pill, T as SegmentedControl, _ as FormDrawer, b as NativeSelect, c as DropdownMenuContent, d as DropdownMenuSeparator, f as DropdownMenuTrigger, i as DataTablePro, l as DropdownMenuItem, o as DropdownMenu, t as Avatar, u as DropdownMenuLabel, w as SearchBox, x as PageHeader, y as KanbanBoard } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as recordToLead, o as leadStatusToApi } from "./adapters-DrmNjlR3.mjs";
import { c as inr, i as SOURCES, o as STATUSES } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { a as ImportLeadsModal, s as UpdateStatusModal, t as AddLeadWizard } from "./lead-modals-DPC-lvwE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/leads.index-DoP4spKO.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function WaCall({ phone }) {
	const whatsappUrl = phone ? `https://wa.me/${phone.replace(/[^\d]/g, "")}` : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex gap-1",
		onClick: (e) => e.stopPropagation(),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "WhatsApp",
				className: "grid h-7 w-7 place-items-center rounded-md bg-success-soft text-success",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			align: "start",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					disabled: !whatsappUrl,
					onClick: () => whatsappUrl && window.open(whatsappUrl, "_blank", "noopener,noreferrer"),
					children: "Open WhatsApp Web"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					onClick: () => window.location.assign("/whatsapp/chats"),
					children: "Open WhatsApp CRM"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					disabled: !whatsappUrl,
					onClick: () => {
						if (!whatsappUrl) return;
						window.open(`${whatsappUrl}?text=${encodeURIComponent("Hello, thanks for enquiring with our travel team. Please reply with your preferred travel dates and number of travellers.")}`, "_blank", "noopener,noreferrer");
						toast("WhatsApp opened with a draft. Review and send it in WhatsApp.");
					},
					children: "Send Template Message"
				})
			]
		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			title: `Calling${phone ? ` ${phone}` : ""} via Trevion mobile app`,
			disabled: !phone,
			onClick: () => phone && window.location.assign(`tel:${phone.replace(/[^+\d]/g, "")}`),
			className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" })
		})]
	});
}
var QUICK_FILTERS = [
	"All Leads",
	"Fresh / Untouched",
	"My Leads",
	"My Team Leads",
	"Today's Meetings",
	"Overdue Follow-ups",
	"Unread WhatsApp",
	"Unassigned",
	"Hot Leads"
];
var STATUS_TABS = ["All", ...STATUSES];
var SORT_FIELDS = {
	name: "name",
	status: "status",
	budget: "amount",
	created: "createdAt"
};
var KANBAN_COLS = [
	{
		key: "New",
		title: "New",
		tone: "blue"
	},
	{
		key: "Call Back",
		title: "Call Back",
		tone: "orange"
	},
	{
		key: "Interested",
		title: "Interested",
		tone: "green"
	},
	{
		key: "Quotation Sent",
		title: "Quotation Sent",
		tone: "violet"
	},
	{
		key: "Follow Up",
		title: "Follow Up",
		tone: "orange"
	},
	{
		key: "Converted",
		title: "Converted",
		tone: "green"
	},
	{
		key: "Not Interested",
		title: "Not Interested",
		tone: "red"
	}
];
function deriveStats(rows) {
	const total = rows.length;
	const hot = rows.filter((l) => l.stage === "Hot").length;
	const converted = rows.filter((l) => l.status === "Converted").length;
	return {
		total,
		hot,
		converted,
		unassigned: rows.filter((l) => l.assigned === "Unassigned").length,
		convRate: total > 0 ? (converted / total * 100).toFixed(1) : "0.0",
		pipelineValue: rows.reduce((s, l) => s + l.budget, 0)
	};
}
function Leads() {
	const { user } = useAuth();
	const me = user?.name ?? "Unassigned";
	const staffOptions = useStaffOptions();
	const bulk = useBulkRecordAction("leads");
	const createLead = useCreateRecord("leads");
	const createCustomer = useCreateRecord("customers");
	const createCompany = useCreateRecord("companies");
	const createTask = useCreateTask();
	const createMeeting = useCreateRecord("meetings");
	const createCampaign = useCreateCampaign();
	const sendCampaign = useSendCampaign();
	const queryClient = useQueryClient();
	const customersQuery = useModuleRecords("customers", { pageSize: 500 });
	useModuleRecords("companies", { pageSize: 500 });
	useModuleRecords("meetings", { pageSize: 500 });
	const [view, setView] = (0, import_react.useState)("table");
	const [tab, setTab] = (0, import_react.useState)("All");
	const [q, setQ] = (0, import_react.useState)("");
	const [quickFilter, setQuickFilter] = (0, import_react.useState)("All Leads");
	const [fSource, setFSource] = (0, import_react.useState)("All sources");
	const [fStage, setFStage] = (0, import_react.useState)("All stages");
	const [fAssigned, setFAssigned] = (0, import_react.useState)("All staff");
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(0);
	const [perPage, setPerPage] = (0, import_react.useState)(15);
	const [sortField, setSortField] = (0, import_react.useState)("createdAt");
	const [sortOrder, setSortOrder] = (0, import_react.useState)("desc");
	const deferredQ = (0, import_react.useDeferredValue)(q);
	const serverFilters = (0, import_react.useMemo)(() => {
		const quickStatus = quickFilter === "Fresh / Untouched" ? "New" : void 0;
		const quickStage = quickFilter === "Hot Leads" ? "Hot" : fStage !== "All stages" ? fStage : void 0;
		const quickOwner = quickFilter === "My Leads" ? me : void 0;
		return {
			search: deferredQ.trim() || void 0,
			status: tab !== "All" ? leadStatusToApi(tab) : quickStatus,
			stage: quickStage,
			source: fSource === "All sources" ? void 0 : fSource,
			owner: quickOwner ?? (fAssigned === "All staff" ? void 0 : fAssigned),
			unassigned: quickFilter === "Unassigned" ? "1" : void 0,
			from: from || void 0,
			to: to || void 0
		};
	}, [
		deferredQ,
		tab,
		quickFilter,
		fStage,
		fSource,
		fAssigned,
		me,
		from,
		to
	]);
	const wideFetch = view === "kanban" || quickFilter === "My Team Leads" || quickFilter === "Today's Meetings" || quickFilter === "Overdue Follow-ups" || quickFilter === "Unread WhatsApp";
	const recordsQuery = useModuleRecords("leads", wideFetch ? {
		pageSize: 500,
		sort: "createdAt",
		order: "desc"
	} : {
		page: page + 1,
		pageSize: perPage,
		sort: sortField,
		order: sortOrder,
		...serverFilters
	});
	const rows = (0, import_react.useMemo)(() => (recordsQuery.data?.items ?? []).map(recordToLead), [recordsQuery.data]);
	const listTotal = recordsQuery.data?.meta.total ?? 0;
	const statsQuery = useModuleStats("leads", wideFetch ? void 0 : serverFilters);
	const facetsQuery = useModuleFacets("leads");
	(0, import_react.useEffect)(() => {
		setPage(0);
	}, [
		deferredQ,
		tab,
		quickFilter,
		fSource,
		fStage,
		fAssigned,
		from,
		to,
		perPage,
		wideFetch
	]);
	const [workflowLead, setWorkflowLead] = (0, import_react.useState)(null);
	const [workflowStep, setWorkflowStep] = (0, import_react.useState)(null);
	const [contactName, setContactName] = (0, import_react.useState)("");
	const [companyName, setCompanyName] = (0, import_react.useState)("");
	const [fuTitle, setFuTitle] = (0, import_react.useState)("");
	const [fuDate, setFuDate] = (0, import_react.useState)("");
	const [meetingTitle, setMeetingTitle] = (0, import_react.useState)("");
	const [meetingAt, setMeetingAt] = (0, import_react.useState)("");
	const [meetingAgenda, setMeetingAgenda] = (0, import_react.useState)("");
	const [meetingHost, setMeetingHost] = (0, import_react.useState)(me);
	const filtered = (0, import_react.useMemo)(() => {
		if (!wideFetch) return rows;
		return rows.filter((l) => {
			if (tab !== "All" && l.status !== tab) return false;
			if (fSource !== "All sources" && l.source !== fSource) return false;
			if (fStage !== "All stages" && l.stage !== fStage) return false;
			if (fAssigned !== "All staff" && l.assigned !== fAssigned) return false;
			if (quickFilter === "Fresh / Untouched" && l.status !== "New") return false;
			if (quickFilter === "My Leads" && l.assigned !== me) return false;
			if (quickFilter === "Unassigned" && l.assigned !== "Unassigned") return false;
			if (quickFilter === "Hot Leads" && l.stage !== "Hot") return false;
			if (q && !(l.name + l.phone + l.email + l.dest).toLowerCase().includes(q.toLowerCase())) return false;
			return true;
		});
	}, [
		rows,
		tab,
		fSource,
		fStage,
		fAssigned,
		quickFilter,
		q,
		me,
		wideFetch
	]);
	const pageStats = deriveStats(filtered);
	const remoteStats = wideFetch ? void 0 : statsQuery.data;
	const convertedCount = remoteStats?.breakdown.find((b) => b.status === leadStatusToApi("Converted"))?.count ?? 0;
	const stats = remoteStats ? {
		total: remoteStats.total,
		hot: remoteStats.hot,
		converted: convertedCount,
		unassigned: remoteStats.unassigned,
		convRate: remoteStats.total > 0 ? (convertedCount / remoteStats.total * 100).toFixed(1) : "0.0",
		pipelineValue: remoteStats.contractValue
	} : pageStats;
	const statusCounts = facetsQuery.data?.statusCounts;
	const totalAll = statusCounts ? Object.values(statusCounts).reduce((sum, n) => sum + n, 0) : rows.length;
	const tabCounts = STATUS_TABS.map((s) => ({
		key: s,
		count: s === "All" ? totalAll : statusCounts?.[leadStatusToApi(s)] ?? rows.filter((l) => l.status === s).length
	}));
	const refsFor = (ids) => {
		const numeric = new Set(ids.map(Number));
		return rows.filter((l) => numeric.has(l.id) && l.reference).map((l) => l.reference);
	};
	const updateStatus = async (ids, status) => {
		const references = refsFor(ids);
		if (references.length === 0) throw new Error("Select saved leads before changing status");
		await bulk.mutateAsync({
			action: "status",
			value: leadStatusToApi(status),
			references
		});
	};
	const reassign = (ids, staff) => {
		const references = refsFor(ids);
		if (references.length === 0) return;
		bulk.mutate({
			action: "assign",
			value: staff,
			references
		}, {
			onSuccess: () => toast.success(`${ids.length} lead(s) reassigned to ${staff}`),
			onError: (error) => toast.error(errorMessage(error))
		});
	};
	const moveKanban = async (id, toStatus) => {
		try {
			await updateStatus([id], toStatus);
			toast.success(`Lead moved to ${toStatus}`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const exportLeads = (ids) => {
		const selected = ids ? rows.filter((row) => ids.includes(row.id)) : filtered;
		downloadCsv("leads.csv", [
			{
				key: "reference",
				label: "Lead reference"
			},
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
				key: "dest",
				label: "Destination"
			},
			{
				key: "status",
				label: "Status"
			},
			{
				key: "stage",
				label: "Stage"
			},
			{
				key: "assigned",
				label: "Assigned to"
			},
			{
				key: "source",
				label: "Source"
			},
			{
				key: "budget",
				label: "Budget"
			},
			{
				key: "created",
				label: "Created"
			}
		], selected);
		toast.success(`${selected.length} lead${selected.length === 1 ? "" : "s"} exported`);
	};
	const sendWhatsAppCampaign = async (ids, clear) => {
		const selected = rows.filter((row) => ids.includes(row.id) && row.recordId);
		if (!selected.length) {
			toast.error("Only saved leads can be included in a campaign");
			return;
		}
		try {
			const campaign = await createCampaign.mutateAsync({
				name: `Lead follow-up · ${(/* @__PURE__ */ new Date()).toLocaleString("en-IN")}`,
				channel: "whatsapp",
				audienceModule: "leads",
				statuses: [],
				recordIds: selected.map((row) => row.recordId),
				body: "Hello {{name}}, thanks for your travel enquiry. Our team is ready to help with your trip. Please reply with your preferred dates and number of travellers."
			});
			const result = await sendCampaign.mutateAsync(campaign.id);
			toast.success(`WhatsApp campaign queued for ${result.queued ?? selected.length} eligible lead(s). Delivery status is available in Marketing.`);
			clear();
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const duplicateLeads = async (ids, clear) => {
		const selected = rows.filter((row) => ids.includes(row.id));
		try {
			await Promise.all(selected.map((row) => createLead.mutateAsync({
				name: `${row.name} (Copy)`,
				phone: row.phone,
				email: row.email,
				source: row.source,
				destination: row.dest,
				pax: row.pax,
				amount: row.budget,
				status: "New",
				stage: row.stage,
				...row.assigned !== "Unassigned" ? { owner: row.assigned } : {},
				notes: row.notes ?? "",
				detail: row.detail ?? "",
				extra: { duplicatedFrom: row.reference ?? row.recordId ?? "" }
			})));
			toast.success(`${selected.length} lead${selected.length === 1 ? "" : "s"} duplicated as new leads`);
			clear();
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const addLead = async (input) => {
		const owner = input.assigned && input.assigned !== "Unassigned" ? input.assigned : void 0;
		let contact;
		let contactSaved = false;
		let contactCreated = false;
		try {
			const refreshedCustomers = await customersQuery.refetch();
			if (refreshedCustomers.isError) throw refreshedCustomers.error;
			const normalizedEmail = input.email.trim().toLocaleLowerCase();
			const normalizedPhone = input.phone.replace(/\D/g, "");
			contact = (refreshedCustomers.data?.items ?? []).find((candidate) => normalizedEmail && candidate.email?.trim().toLocaleLowerCase() === normalizedEmail || normalizedPhone && candidate.phone?.replace(/\D/g, "") === normalizedPhone);
			contactSaved = Boolean(contact);
			const created = await createLead.mutateAsync({
				name: input.name,
				phone: input.phone,
				email: input.email,
				source: input.source,
				destination: input.dest,
				pax: input.pax,
				amount: input.budget,
				status: "New",
				...owner ? { owner } : {},
				notes: input.notes,
				...input.travelDate ? { date: input.travelDate } : {},
				detail: `${input.tripType} · ${input.pax} travellers · ${input.hotel}`,
				extra: {
					tripType: input.tripType,
					travelDate: input.travelDate,
					hotel: input.hotel,
					meals: input.meals,
					transfers: input.transfers,
					flight: input.flight,
					visa: input.visa
				}
			});
			if (!contact) try {
				contact = await createCustomer.mutateAsync({
					name: input.name,
					phone: input.phone,
					email: input.email,
					source: input.source,
					status: "Prospect",
					notes: `Auto-converted from Lead ${created.reference ?? created.id}`,
					amount: input.budget,
					extra: {
						leadReference: created.reference ?? String(created.id),
						companyName: "",
						designation: "",
						city: "",
						country: "India",
						tags: [],
						preferred: "WhatsApp",
						birthday: "",
						anniversary: "",
						lastContact: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
						leads: 1,
						bookings: 0,
						gstin: ""
					}
				});
				contactSaved = true;
				contactCreated = true;
			} catch {
				contactSaved = false;
			}
			let relationSaved = true;
			if (contact) relationSaved = await api.post("/relations", {
				fromId: created.id,
				toId: contact.id,
				kind: "related"
			}).then(() => true).catch(() => false);
			const tomorrow = /* @__PURE__ */ new Date();
			tomorrow.setDate(tomorrow.getDate() + 1);
			tomorrow.setHours(10, 0, 0, 0);
			let followUpSaved = true;
			try {
				await createTask.mutateAsync({
					title: `Follow up with ${input.name}`,
					date: tomorrow.toISOString(),
					type: "followup",
					priority: "Normal",
					owner: input.assigned ?? "Unassigned",
					contactPhone: input.phone,
					relatedModule: "leads",
					relatedRecordId: created.id,
					notes: `Auto-created from Lead ${created.reference ?? created.id}`
				});
			} catch {
				followUpSaved = false;
			}
			queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
			queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			toast.success(`Lead saved${contactSaved ? contactCreated ? " · customer profile created" : " · existing customer found" : " · customer profile could not be saved"}${followUpSaved ? " · follow-up scheduled" : " · follow-up could not be saved"}`);
			if (contactSaved && !relationSaved) toast.error("The lead and customer were saved, but their related-record link could not be created. You can retry from the lead workflow.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save the lead and customer information");
		}
	};
	const convertLeadToContact = async (lead) => {
		try {
			const refreshed = await customersQuery.refetch();
			if (refreshed.isError) throw refreshed.error;
			const email = lead.email.trim().toLocaleLowerCase();
			const phone = lead.phone.replace(/\D/g, "");
			const existing = (refreshed.data?.items ?? []).find((candidate) => email && candidate.email?.trim().toLocaleLowerCase() === email || phone && candidate.phone?.replace(/\D/g, "") === phone);
			const contact = existing ?? await createCustomer.mutateAsync({
				name: lead.name,
				phone: lead.phone,
				email: lead.email,
				source: lead.source,
				status: "Prospect",
				notes: `Auto-converted from Lead ${lead.reference ?? lead.id}`,
				amount: lead.budget,
				extra: {
					leadReference: lead.reference ?? String(lead.id),
					companyName: "",
					designation: "",
					city: "",
					country: "India",
					tags: [],
					preferred: "WhatsApp",
					birthday: "",
					anniversary: "",
					lastContact: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
					leads: 1,
					bookings: 0,
					gstin: ""
				}
			});
			if (lead.recordId) await api.post("/relations", {
				fromId: lead.recordId,
				toId: contact.id,
				kind: "related"
			});
			queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
			queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
			setWorkflowLead(null);
			setWorkflowStep(null);
			toast.success(`${existing ? "Existing contact linked" : "Contact created"} for "${lead.name}" — now in Contacts page`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create contact");
		}
	};
	const createCompanyFromLead = async (lead) => {
		if (!companyName.trim()) {
			toast.error("Company name is required");
			return;
		}
		try {
			await createCompany.mutateAsync({
				name: companyName,
				phone: lead.phone,
				email: lead.email,
				owner: lead.assigned ?? "Unassigned",
				status: "Prospect",
				notes: `Auto-created from Lead ${lead.reference ?? lead.id}`,
				extra: {
					industry: "Other",
					gstin: "",
					pan: "",
					website: "",
					billingAddress: "",
					city: "",
					state: "",
					country: "India",
					pincode: "",
					size: "11-50",
					tags: [],
					travelPolicy: "",
					costCentres: [],
					gstApplicable: false,
					paymentTerms: "Net 30"
				}
			});
			queryClient.invalidateQueries({ queryKey: ["workspace", "companies"] });
			queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
			setCompanyName("");
			setWorkflowStep(null);
			toast.success(`Company "${companyName}" created and linked`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create company");
		}
	};
	const createFollowUpFromLead = async (lead) => {
		if (!fuTitle.trim()) {
			toast.error("Follow-up title is required");
			return;
		}
		try {
			await createTask.mutateAsync({
				title: fuTitle,
				date: fuDate || new Date(Date.now() + 864e5).toISOString(),
				type: "followup",
				priority: "Normal",
				owner: lead.assigned ?? "Unassigned",
				contactPhone: lead.phone,
				notes: `Auto-created from Lead ${lead.reference ?? lead.id}`
			});
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			setFuTitle("");
			setFuDate("");
			setWorkflowStep(null);
			toast.success("Follow-up scheduled — now in Follow Ups page");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create follow-up");
		}
	};
	const createMeetingFromLead = async (lead) => {
		if (!meetingTitle.trim() || !meetingAt) {
			toast.error("Meeting title and date/time are required");
			return;
		}
		try {
			await createMeeting.mutateAsync({
				name: meetingTitle,
				date: meetingAt,
				reference: lead.reference ?? String(lead.id),
				owner: meetingHost,
				status: "Scheduled",
				notes: meetingAgenda,
				extra: {
					module: "meetings",
					leadReference: lead.reference ?? String(lead.id),
					clientName: lead.name,
					clientPhone: lead.phone,
					destination: lead.dest
				}
			});
			queryClient.invalidateQueries({ queryKey: ["workspace", "meetings"] });
			setMeetingTitle("");
			setMeetingAt("");
			setMeetingAgenda("");
			setMeetingHost(me);
			setWorkflowStep(null);
			toast.success("Meeting scheduled — now in Meetings page");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create meeting");
		}
	};
	const clearFilters = () => {
		setQ("");
		setFSource("All sources");
		setFStage("All stages");
		setFAssigned("All staff");
		setFrom("");
		setTo("");
		setTab("All");
		setQuickFilter("All Leads");
	};
	const cols = [
		{
			key: "sr",
			label: "#",
			render: (_r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: i + 1
			}),
			hideable: false
		},
		{
			key: "name",
			label: "Lead",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: l.name,
					size: 30,
					tone: "blue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/leads/$id",
						params: { id: l.recordId ?? String(l.id) },
						onClick: (e) => e.stopPropagation(),
						className: "truncate font-semibold text-primary hover:underline",
						children: l.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "truncate text-xs text-muted-foreground",
						children: [
							l.dest,
							" · ",
							l.pax,
							" pax"
						]
					})]
				})]
			}),
			sortValue: (l) => l.name
		},
		{
			key: "contact",
			label: "Contact",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: l.phone
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: l.email
			})] }),
			sortValue: (l) => l.phone
		},
		{
			key: "source",
			label: "Source",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: l.source
			}),
			sortValue: (l) => l.source
		},
		{
			key: "status",
			label: "Status",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				onClick: (e) => e.stopPropagation(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdateStatusModal, {
					name: l.name,
					current: l.status,
					trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: l.status })
					}),
					onStatus: (status) => updateStatus([l.id], status)
				})
			}),
			sortValue: (l) => l.status
		},
		{
			key: "stage",
			label: "Stage",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: l.stage }),
			sortValue: (l) => l.stage
		},
		{
			key: "assigned",
			label: "Assigned To",
			render: (l) => l.assigned === "Unassigned" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "gray",
				children: "Unassigned"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: l.assigned
			}),
			sortValue: (l) => l.assigned
		},
		{
			key: "budget",
			label: "Budget",
			align: "right",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: inr(l.budget)
			}),
			sortValue: (l) => l.budget
		},
		{
			key: "created",
			label: "Created",
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: l.created
			}),
			sortValue: (l) => l.created
		},
		{
			key: "act",
			label: "Actions",
			hideable: false,
			render: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				onClick: (e) => e.stopPropagation(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, { phone: l.phone }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								setWorkflowLead(l);
								setWorkflowStep("contact");
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-3 w-3" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								setWorkflowLead(l);
								setWorkflowStep("company");
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-3 w-3" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								setWorkflowLead(l);
								setWorkflowStep("followup");
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3 w-3" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								setWorkflowLead(l);
								setWorkflowStep("meeting");
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3 w-3" })
						})
					]
				})
			})
		}
	];
	const bulkActions = (ids, clear) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-3.5 w-3.5" }), "Assign"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			className: "max-h-64 overflow-y-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "Assign to" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
				staffOptions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					onClick: () => {
						reassign(ids, s);
						clear();
					},
					children: s
				}, s))
			]
		})] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-3.5 w-3.5" }), "Status"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			className: "max-h-64 overflow-y-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "Update status" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
				STATUSES.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					onClick: () => {
						updateStatus(ids, s).then(() => toast.success(`${ids.length} lead(s) → ${s}`)).catch((error) => toast.error(errorMessage(error)));
						clear();
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: s })
				}, s))
			]
		})] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => {
				sendWhatsAppCampaign(ids, clear);
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => toast.error("Choose a saved itinerary first, then share it from the Itineraries page."),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" }), "Share"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => {
				exportLeads(ids);
				clear();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => {
				duplicateLeads(ids, clear);
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Duplicate"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			className: "text-destructive",
			onClick: () => {
				const references = refsFor(ids);
				if (references.length === 0) return;
				bulk.mutate({
					action: "delete",
					references
				}, {
					onSuccess: () => toast.success(`${ids.length} lead(s) deleted`),
					onError: (error) => toast.error(errorMessage(error))
				});
				clear();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), "Delete"]
		})
	] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Manage Leads",
			subtitle: `${stats.total.toLocaleString("en-IN")} leads · ${stats.hot} hot · ${stats.unassigned} unassigned · ${inr(stats.pipelineValue)} pipeline`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => exportLeads(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => {
						clearFilters();
						toast("View reset");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4" }), "Reset"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImportLeadsModal, { trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4" }), "Import"]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddLeadWizard, {
					onCreated: addLead,
					trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-4 w-4" }), "New Lead"]
					})
				})
			] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Leads",
					value: stats.total.toLocaleString("en-IN"),
					sub: "In current filter",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Hot Leads",
					value: stats.hot,
					sub: "Needs immediate action",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" }),
					tone: "red"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Converted",
					value: stats.converted,
					sub: `${stats.convRate}% conversion rate`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Pipeline Value",
					value: inr(stats.pipelineValue),
					sub: "Total budget potential",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-5 w-5" }),
					tone: "violet"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
						options: [{
							value: "table",
							label: "Table",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutList, { className: "h-3.5 w-3.5" })
						}, {
							value: "kanban",
							label: "Kanban",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquareKanban, { className: "h-3.5 w-3.5" })
						}],
						value: view,
						onChange: setView
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-1 flex-wrap justify-end gap-1",
						children: tabCounts.slice(0, 7).map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setTab(t.key),
							className: "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " + (tab === t.key ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]" : "text-muted-foreground hover:bg-muted hover:text-foreground"),
							children: [
								t.key,
								" (",
								t.count,
								")"
							]
						}, t.key))
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 p-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
							placeholder: "Search by name, phone, email, destination...",
							value: q,
							onChange: setQ
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: fSource,
							onChange: setFSource,
							options: ["All sources", ...SOURCES]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: fStage,
							onChange: setFStage,
							options: [
								"All stages",
								"Hot",
								"Warm",
								"Cold"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: fAssigned,
							onChange: setFAssigned,
							options: ["All staff", ...staffOptions]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: quickFilter,
							onChange: (e) => setQuickFilter(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
							children: QUICK_FILTERS.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: from,
							onChange: (e) => setFrom(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground",
							"aria-label": "From date"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: to,
							onChange: (e) => setTo(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground",
							"aria-label": "To date"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ml-auto flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: "outline",
									onClick: clearFilters,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), "Clear all"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: "outline",
									onClick: () => {
										localStorage.setItem("crm:leads:saved-view", JSON.stringify({
											tab,
											view,
											quickFilter,
											fSource,
											fStage,
											fAssigned,
											from,
											to,
											q
										}));
										toast.success("Lead view saved on this device");
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save view"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
									title: "Advanced Filters",
									submit: "Apply Filters",
									trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										size: "sm",
										variant: "outline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "h-4 w-4" }), "Filters"]
									}),
									sections: [{
										title: "Lead Filters",
										fields: [
											{
												label: "Status",
												type: "select",
												options: ["All", ...STATUSES]
											},
											{
												label: "Lead Stage",
												type: "select",
												options: [
													"All",
													"Hot",
													"Warm",
													"Cold"
												]
											},
											{
												label: "Source",
												type: "select",
												options: ["All", ...SOURCES]
											},
											{
												label: "Assigned To",
												type: "select",
												options: ["All", ...staffOptions]
											},
											{
												label: "Destination",
												type: "select",
												options: [
													"All",
													"Manali",
													"Goa",
													"Kashmir",
													"Kerala",
													"Dubai",
													"Bali",
													"Thailand",
													"Ladakh"
												]
											},
											{
												label: "Min Budget (₹)",
												type: "number"
											},
											{
												label: "Max Budget (₹)",
												type: "number"
											},
											{
												label: "From Date",
												type: "date"
											},
											{
												label: "To Date",
												type: "date"
											}
										]
									}]
								})
							]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[13px] font-semibold tracking-[-0.01em]",
							children: "Pipeline health"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11.5px] text-muted-foreground",
							children: [
								stats.converted,
								" of ",
								stats.total,
								" leads converted"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "green",
							children: [stats.convRate, "%"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						className: "mt-3",
						value: stats.converted,
						max: stats.total,
						tone: "green"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 overflow-hidden rounded-[12px] border border-border/70 bg-border/50",
						children: [
							{
								label: "Hot leads",
								value: String(stats.hot)
							},
							{
								label: "Unassigned",
								value: String(stats.unassigned)
							},
							{
								label: "Pipeline value",
								value: inr(stats.pipelineValue)
							},
							{
								label: "Avg budget",
								value: stats.total ? inr(Math.round(stats.pipelineValue / stats.total)) : "—"
							}
						].map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between border-b border-border/50 bg-card px-3 py-2 text-[12px] last:border-b-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted-foreground",
								children: row.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-foreground",
								children: row.value
							})]
						}, row.label))
					})
				]
			})]
		}),
		view === "table" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols,
			rows: filtered,
			getRowId: (l) => l.id,
			onRowClick: (l) => {},
			bulkActions,
			label: "leads",
			total: wideFetch ? filtered.length : listTotal,
			server: wideFetch ? void 0 : {
				page,
				perPage,
				total: listTotal,
				loading: recordsQuery.isFetching,
				onPageChange: setPage,
				onPerPageChange: (n) => {
					setPerPage(n);
					setPage(0);
				},
				onSortChange: (key, dir) => {
					const field = SORT_FIELDS[key];
					if (!field) return;
					setSortField(field);
					setSortOrder(dir);
					setPage(0);
				}
			},
			empty: "No leads match your current filters.",
			toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [(wideFetch ? filtered.length : listTotal).toLocaleString("en-IN"), " leads match"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [inr(filtered.reduce((s, l) => s + l.budget, 0)), " pipeline on this page"] })]
			})
		}),
		view === "kanban" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-3 text-xs text-muted-foreground",
			children: [
				"Drag cards across columns to change lead status. Showing ",
				filtered.length,
				" leads."
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KanbanBoard, {
			columns: KANBAN_COLS,
			items: filtered,
			getColumn: (l) => {
				return KANBAN_COLS.map((c) => c.key).includes(l.status) ? l.status : "New";
			},
			getKey: (l) => l.id,
			onMove: moveKanban,
			renderCard: (l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
							name: l.name,
							size: 26,
							tone: "blue"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "min-w-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/leads/$id",
								params: { id: l.recordId ?? String(l.id) },
								onClick: (e) => e.stopPropagation(),
								className: "truncate text-xs font-semibold text-primary hover:underline",
								children: l.name
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: toneFor(l.stage),
						children: l.stage
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1.5 text-xs text-muted-foreground",
					children: [
						l.dest,
						" · ",
						l.pax,
						" pax · ",
						l.phone
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-semibold",
						children: inr(l.budget)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "violet",
						children: l.assigned === "Unassigned" ? "—" : l.assigned.split(" ")[0]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-[10px] text-muted-foreground",
					children: l.source
				})
			] })
		})] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-3 flex flex-wrap items-center gap-4 rounded-[20px] border border-border/70 bg-card px-4 py-3 text-xs text-muted-foreground",
			children: [
				[
					"Total",
					stats.total.toLocaleString("en-IN"),
					""
				],
				[
					"Hot",
					String(stats.hot),
					"text-destructive"
				],
				[
					"Converted",
					String(stats.converted),
					"text-success"
				],
				[
					"Unassigned",
					String(stats.unassigned),
					"text-warning"
				],
				[
					"Pipeline",
					inr(stats.pipelineValue),
					"text-primary"
				]
			].map(([label, val, cls]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "flex items-center gap-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [label, ":"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `font-semibold text-foreground ${cls}`,
					children: val
				})]
			}, label))
		}),
		workflowStep === "contact" && workflowLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: true,
			onOpenChange: (open) => {
				if (!open) setWorkflowStep(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Convert to Contact" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, { children: [
						"Create a contact record for ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: workflowLead.name }),
						" in the Contacts page."
					] })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.name
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Phone"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.phone
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Email"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.email
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Destination"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.dest
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setWorkflowStep(null),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => void convertLeadToContact(workflowLead),
							children: "Create Contact"
						})]
					})
				]
			})
		}),
		workflowStep === "company" && workflowLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: true,
			onOpenChange: (open) => {
				if (!open) setWorkflowStep(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Link / Create Company" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: "Link this lead to a company. If the company doesn't exist, it will be created." })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Company Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: companyName,
									onChange: (e) => setCompanyName(e.target.value),
									placeholder: "e.g. Acme Corp"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Lead Phone"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.phone
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Lead Email"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.email
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setWorkflowStep(null),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => void createCompanyFromLead(workflowLead),
							children: "Create Company"
						})]
					})
				]
			})
		}),
		workflowStep === "followup" && workflowLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: true,
			onOpenChange: (open) => {
				if (!open) setWorkflowStep(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Schedule Follow-up" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, { children: [
						"Create a follow-up task for ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: workflowLead.name }),
						" in the Follow Ups page."
					] })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Follow-up Title *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: fuTitle,
									onChange: (e) => setFuTitle(e.target.value),
									placeholder: "e.g. Share Manali itinerary"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Due Date & Time"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "datetime-local",
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: fuDate,
									onChange: (e) => setFuDate(e.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Assigned To"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: workflowLead.assigned
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setWorkflowStep(null),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => void createFollowUpFromLead(workflowLead),
							children: "Schedule Follow-up"
						})]
					})
				]
			})
		}),
		workflowStep === "meeting" && workflowLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: true,
			onOpenChange: (open) => {
				if (!open) setWorkflowStep(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Schedule Meeting" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, { children: [
						"Create a meeting for ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: workflowLead.name }),
						" in the Meetings page."
					] })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Meeting Title *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: meetingTitle,
									onChange: (e) => setMeetingTitle(e.target.value),
									placeholder: "e.g. Package Discussion - {workflowLead.name}"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Scheduled At *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "datetime-local",
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: meetingAt,
									onChange: (e) => setMeetingAt(e.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Host"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: meetingHost
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground",
									children: "Agenda"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: "h-24 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: meetingAgenda,
									onChange: (e) => setMeetingAgenda(e.target.value),
									placeholder: "Discussion points..."
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setWorkflowStep(null),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => void createMeetingFromLead(workflowLead),
							children: "Create Meeting"
						})]
					})
				]
			})
		})
	] });
}
//#endregion
export { WaCall, Leads as component };
