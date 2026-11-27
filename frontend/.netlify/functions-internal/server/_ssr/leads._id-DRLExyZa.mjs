import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { D as useCreateTask, J as useLogCall, Lt as useUpdateRecord, St as useTimeline, T as useCreateRecord, lt as useRecord, n as useAddTimelineEvent, p as useCallLogs, rt as useModuleRecords, xt as useTasks } from "./hooks-BX3CM8Hn.mjs";
import { Cn as Copy, D as Ticket, Fn as CircleCheck, Jn as CalendarClock, Kn as CalendarPlus, Mt as MessageCircle, Rt as Mail, W as Share2, _ as UserCheck, bn as EllipsisVertical, dr as ArrowLeft, et as RefreshCw, gt as PhoneCall, h as UserPlus, lt as Plane, mt as PhoneIncoming, nt as Receipt, ot as Plus, pn as FileText, pt as PhoneMissed, q as Send, u as Users, vt as Pencil, xn as Download, yt as PenLine } from "../_libs/lucide-react.mjs";
import { B as toneFor, C as Progress, I as TabBar, L as Timeline, P as StatusPill, S as Pill, _ as FormDrawer, a as DescriptionList, c as DropdownMenuContent, d as DropdownMenuSeparator, f as DropdownMenuTrigger, l as DropdownMenuItem, n as Card, o as DropdownMenu, t as Avatar, u as DropdownMenuLabel } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, i as DialogFooter, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { S as useNavigate, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as formatDateTime, c as recordToLead, o as leadStatusToApi, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF, c as inr, r as LEADS, t as DESTS } from "./crm-data-DHnPecvX.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { n as WaCall } from "./leads.index-CNZzpR9i.mjs";
import { a as whatsappWebUrl, n as mailtoUrl, r as sendInCrmWhatsApp, t as logOutboundActivity } from "./messaging-BDKULwJE.mjs";
import { t as Route$1 } from "./leads._id-V2UckMtR.mjs";
import { c as WhatsAppModal, i as FollowUpModal, n as AssignModal, o as MeetingModal, r as CallModal, s as UpdateStatusModal } from "./lead-modals-DPC-lvwE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/leads._id-DRLExyZa.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Controlled channel chooser — same three-way choice as `SendChoice`/`WhatsAppModal`,
* but driven by `open`/`onOpenChange` so callers (meeting scheduler, follow-up
* scheduler, share-lead) can open it programmatically after an action completes.
*/
function ChannelChooserDialog({ open, onOpenChange, name, phone, email, message, subject = "Travel update", recordId }) {
	const [sending, setSending] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Send to ", name] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-[12px] border border-border/70 bg-muted/25 p-3 text-sm",
						children: message
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "CRM WhatsApp sends through your connected WhatsApp provider and keeps the message in the lead timeline. WhatsApp Web opens the chat in your browser."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-end gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								disabled: !email,
								title: email ? `Email ${name}` : "No email address saved",
								onClick: () => {
									const url = mailtoUrl(email, subject, message);
									if (!url) {
										toast.error("Add an email address before sending an email");
										return;
									}
									logOutboundActivity({
										recordId,
										type: "email",
										body: message,
										meta: { subject }
									});
									onOpenChange(false);
									window.location.href = url;
									toast.info("Email draft opened. Review and send it from your mail app.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Email"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								disabled: !phone,
								onClick: () => {
									const url = whatsappWebUrl(phone, message);
									if (!url) {
										toast.error("Add a valid phone number before opening WhatsApp");
										return;
									}
									logOutboundActivity({
										recordId,
										type: "whatsapp",
										body: message,
										meta: { channel: "WhatsApp Web" }
									});
									onOpenChange(false);
									window.open(url, "_blank", "noopener,noreferrer");
									toast.info("WhatsApp Web opened. Review and send the message there.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), "WhatsApp Web"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								disabled: sending || !phone,
								onClick: async () => {
									if (!phone) {
										toast.error("Add a valid phone number before sending");
										return;
									}
									setSending(true);
									try {
										const result = await sendInCrmWhatsApp({
											name,
											phone,
											email,
											message,
											recordId
										});
										onOpenChange(false);
										if (result.delivery === "sent") toast.success(`Message sent to ${name}`);
										else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
									} catch (error) {
										toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
									} finally {
										setSending(false);
									}
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), sending ? "Sending…" : "CRM WhatsApp"]
							})
						]
					})
				]
			})]
		})
	});
}
var priTone = (p) => p === "High" ? "red" : p === "Medium" ? "orange" : "blue";
var TABS = [
	"Overview",
	"Activity Feed",
	"Call Logs",
	"Follow Ups",
	"Meetings",
	"Quotations",
	"Invoices"
];
function LeadDetail() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { id } = Route$1.useParams();
	const recordQuery = useRecord("leads", id);
	const updateRecord = useUpdateRecord("leads");
	const callQuery = useCallLogs({ recordId: id });
	const logCall = useLogCall();
	const addTimelineEvent = useAddTimelineEvent();
	const createTask = useCreateTask();
	const createMeeting = useCreateRecord("meetings");
	const createLead = useCreateRecord("leads");
	const createFinance = useCreateRecord("finance");
	const createCustomer = useCreateRecord("customers");
	const taskQuery = useTasks({
		pageSize: 500,
		relatedModule: "leads"
	});
	const meetingQuery = useModuleRecords("meetings", { pageSize: 500 });
	const quoteQuery = useModuleRecords("quotations", { pageSize: 500 });
	const invoiceQuery = useModuleRecords("finance", {
		pageSize: 500,
		tab: "Invoices"
	});
	const duplicatesQuery = useQuery({
		queryKey: ["leads", "duplicates"],
		queryFn: () => api.get("/workspace/leads/duplicates"),
		staleTime: 6e4
	});
	const timelineQuery = useTimeline(recordQuery.data?.id);
	const baseLead = LEADS.find((x) => String(x.id) === id) ?? LEADS[0] ?? {
		id: Number(id) || 0,
		name: "",
		phone: "",
		email: "",
		source: "",
		status: "New",
		stage: "Warm",
		assigned: "Unassigned",
		created: "",
		dest: "",
		pax: 0,
		budget: 0
	};
	const [lead, setLead] = (0, import_react.useState)(baseLead);
	const duplicateGroup = (0, import_react.useMemo)(() => {
		return (Array.isArray(duplicatesQuery.data?.groups) ? duplicatesQuery.data.groups : []).find((g) => g.records.some((r) => r.reference === lead.reference || r.id === id));
	}, [
		duplicatesQuery.data,
		lead.reference,
		id
	]);
	const [tab, setTab] = (0, import_react.useState)("Overview");
	const [calls, setCalls] = (0, import_react.useState)([]);
	const [followUps, setFollowUps] = (0, import_react.useState)([]);
	const [chooserOpen, setChooserOpen] = (0, import_react.useState)(false);
	const [invoiceDialogOpen, setInvoiceDialogOpen] = (0, import_react.useState)(false);
	const [chooserMessage, setChooserMessage] = (0, import_react.useState)("");
	const [chooserSubject, setChooserSubject] = (0, import_react.useState)("Travel update");
	const [meetings, setMeetings] = (0, import_react.useState)([]);
	const [quotes, setQuotes] = (0, import_react.useState)([]);
	const [invoices, setInvoices] = (0, import_react.useState)([]);
	const [activity, setActivity] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		if (recordQuery.data) setLead(recordToLead(recordQuery.data));
	}, [recordQuery.data]);
	(0, import_react.useEffect)(() => {
		if (callQuery.data) setCalls(callQuery.data.map((call) => ({
			id: numericId(call.id),
			direction: call.direction.toLowerCase() === "inbound" ? "in" : "out",
			outcome: call.outcome,
			duration: `${call.durationMinutes} min`,
			at: formatDateTime(call.calledAt),
			agent: call.owner || "—",
			notes: call.notes
		})));
	}, [callQuery.data]);
	(0, import_react.useEffect)(() => {
		if (!taskQuery.data) return;
		setFollowUps(taskQuery.data.items.filter((task) => task.relatedRecordId === recordQuery.data?.id).map((task) => ({
			id: numericId(task.id),
			title: task.title,
			due: formatDateTime(task.date),
			priority: task.priority === "Urgent" ? "High" : task.priority === "Normal" ? "Medium" : task.priority,
			state: task.state,
			assigned: task.owner || "Unassigned"
		})));
	}, [taskQuery.data, recordQuery.data?.id]);
	(0, import_react.useEffect)(() => {
		if (!meetingQuery.data || !lead.recordId) return;
		setMeetings(meetingQuery.data.items.filter((row) => row.phone === lead.phone || row.email === lead.email || String(row.extra?.["leadRecordId"] ?? "") === lead.recordId).map((row) => {
			const rawStatus = row.status === "No show" ? "No-show" : row.status;
			const status = rawStatus === "Completed" || rawStatus === "Cancelled" || rawStatus === "No-show" ? rawStatus : "Scheduled";
			return {
				id: numericId(row.reference || row.id),
				subject: row.name,
				at: formatDateTime(row.date || row.createdAt),
				mode: row.extra?.["mode"] === "Video" || row.extra?.["mode"] === "Client Place" ? row.extra["mode"] : "Office",
				status,
				host: row.owner || "Unassigned"
			};
		}));
	}, [
		meetingQuery.data,
		lead.recordId,
		lead.phone,
		lead.email
	]);
	(0, import_react.useEffect)(() => {
		if (!quoteQuery.data) return;
		setQuotes(quoteQuery.data.items.filter((row) => row.phone === lead.phone || row.email === lead.email || String(row.extra?.["sourceLeadId"] ?? "") === lead.recordId).map((row) => ({
			id: row.reference || row.id,
			subject: row.detail || row.name,
			amount: row.amount,
			status: row.status,
			date: formatDateTime(row.date || row.createdAt)
		})));
	}, [
		quoteQuery.data,
		lead.recordId,
		lead.phone,
		lead.email
	]);
	(0, import_react.useEffect)(() => {
		if (!invoiceQuery.data) return;
		setInvoices(invoiceQuery.data.items.filter((row) => row.phone === lead.phone || row.email === lead.email || String(row.extra?.["leadRecordId"] ?? "") === lead.recordId).map((row) => ({
			id: row.reference || row.id,
			subject: row.detail || row.name,
			amount: row.amount,
			status: row.status,
			date: formatDateTime(row.date || row.createdAt)
		})));
	}, [
		invoiceQuery.data,
		lead.recordId,
		lead.phone,
		lead.email
	]);
	(0, import_react.useEffect)(() => {
		if (!timelineQuery.data) return;
		setActivity(timelineQuery.data.events.map((event) => ({
			title: String(event.meta?.["title"] ?? event.type.replaceAll("_", " ")),
			description: event.body,
			time: formatDateTime(event.createdAt),
			tone: "blue"
		})));
	}, [timelineQuery.data]);
	const pushActivity = (item) => setActivity((prev) => [item, ...prev]);
	const startQuotation = () => {
		if (!lead.recordId) {
			toast.error("Wait for this lead to load from the workspace before creating a quotation");
			return;
		}
		window.sessionStorage.setItem("crm.leadDraft", JSON.stringify({
			id: lead.recordId,
			name: lead.name,
			phone: lead.phone,
			email: lead.email,
			destination: lead.dest,
			pax: lead.pax,
			budget: lead.budget,
			source: lead.source
		}));
		navigate({ to: "/quotations" });
		toast.info("Lead details carried into a quotation draft. Review the customer, pricing and validity before saving.");
	};
	const startBooking = () => {
		if (!lead.recordId) {
			toast.error("Wait for this lead to load from the workspace before creating a booking");
			return;
		}
		window.sessionStorage.setItem("crm.leadDraft", JSON.stringify({
			id: lead.recordId,
			name: lead.name,
			phone: lead.phone,
			email: lead.email,
			destination: lead.dest,
			pax: lead.pax,
			budget: lead.budget
		}));
		navigate({ to: "/bookings" });
		toast.info("Lead carried into the booking wizard. Confirm travel dates, price and suppliers before saving.");
	};
	const openLeadWhatsApp = () => {
		if (!lead.phone.replace(/\D/g, "")) {
			toast.error("Add a valid phone number before opening WhatsApp");
			return;
		}
		const message = `Hello ${lead.name}, following up on your ${lead.dest || "travel"} enquiry. How can we help?`;
		setChooserMessage(message);
		setChooserSubject(`Lead ${lead.reference || lead.name}`);
		setChooserOpen(true);
	};
	const duplicateLead = async () => {
		if (!lead.recordId) {
			toast.error("Wait for this lead to load from the workspace before duplicating");
			return;
		}
		try {
			const copy = await createLead.mutateAsync({
				name: lead.name,
				phone: lead.phone,
				email: lead.email,
				destination: lead.dest,
				amount: lead.budget,
				pax: lead.pax,
				source: "Manual",
				status: "New",
				notes: `Follow-up copy of ${lead.reference || lead.recordId}`
			});
			await api.post("/relations", {
				fromId: lead.recordId,
				toId: copy.id,
				kind: "related"
			});
			toast.success(`New lead ${copy.reference || copy.name} created and linked`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not duplicate lead");
		}
	};
	const createFromBooking = (kind) => {
		if (!lead.recordId) {
			toast.error("Wait for this lead to load from the workspace first");
			return;
		}
		window.sessionStorage.setItem("crm.leadDraft", JSON.stringify({
			id: lead.recordId,
			name: lead.name,
			phone: lead.phone,
			email: lead.email,
			destination: lead.dest,
			pax: lead.pax,
			budget: lead.budget
		}));
		navigate({ to: "/bookings" });
		toast.info(kind === "invoice" ? "Create or confirm this lead's booking first; invoices are issued from saved bookings." : "Create or confirm this lead's booking first; vouchers are issued from its travel documents.");
	};
	/** Direct invoice creation from lead — creates a finance record linked to this lead */
	const createInvoiceFromLead = async () => {
		if (!lead.recordId) {
			toast.error("Wait for this lead to load from the workspace first");
			return;
		}
		try {
			await createFinance.mutateAsync({
				name: `Invoice — ${lead.name}`,
				reference: `INV-${lead.recordId.slice(-6)}`,
				detail: `${lead.dest} Tour Package — ${lead.pax} pax`,
				destination: lead.dest,
				owner: lead.assigned || "Unassigned",
				amount: lead.budget,
				currency: "INR",
				status: "Pending",
				email: lead.email,
				phone: lead.phone,
				source: "Lead",
				notes: `Auto-created invoice from Lead ${lead.reference || lead.recordId}`,
				extra: {
					leadRecordId: lead.recordId,
					leadName: lead.name,
					clientPhone: lead.phone,
					clientEmail: lead.email,
					travelDate: lead.created,
					pax: lead.pax,
					gst: Math.round(lead.budget * .18),
					paymentMode: "Pending"
				}
			});
			queryClient.invalidateQueries({ queryKey: ["workspace", "finance"] });
			toast.success(`Invoice INV-${lead.recordId.slice(-6)} created for ₹${lead.budget.toLocaleString("en-IN")}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create invoice");
		}
	};
	/** Convert lead to contact in Customers module */
	const convertLeadToContact = async () => {
		if (!lead.recordId) {
			toast.error("Wait for this lead to load from the workspace first");
			return;
		}
		try {
			await createCustomer.mutateAsync({
				name: lead.name,
				phone: lead.phone,
				email: lead.email,
				source: lead.source,
				status: "Prospect",
				notes: `Auto-converted from Lead ${lead.reference || lead.recordId}`,
				amount: lead.budget,
				extra: {
					leadReference: lead.reference ?? String(lead.recordId),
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
			queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
			toast.success(`Contact created for "${lead.name}" — now in Contacts page`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create contact");
		}
	};
	const handleStatusUpdate = async (status, comment) => {
		if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
		try {
			await updateRecord.mutateAsync({
				id: lead.recordId,
				input: {
					status: leadStatusToApi(status),
					...comment ? { notes: comment } : {},
					...status === "Lost" ? { extra: {
						...recordQuery.data?.extra ?? {},
						lostReason: comment.trim() || "Unspecified"
					} } : {}
				}
			});
			await addTimelineEvent.mutateAsync({
				recordId: lead.recordId,
				type: "status_changed",
				body: `Status updated to ${status}${comment ? ` — ${comment}` : ""}`
			});
		} catch (error) {
			const details = error?.details;
			if (details && Array.isArray(details) && details.length > 0) throw new Error(`Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`);
			throw new Error(errorMessage(error));
		}
		setLead((l) => ({
			...l,
			status
		}));
		pushActivity({
			title: `Status updated to ${status}`,
			...comment ? { description: comment } : {},
			time: "Just now",
			tone: toneFor(status),
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3 w-3" })
		});
	};
	const handleAssign = async (staff) => {
		if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
		try {
			await updateRecord.mutateAsync({
				id: lead.recordId,
				input: { owner: staff }
			});
			await addTimelineEvent.mutateAsync({
				recordId: lead.recordId,
				type: "field_change",
				body: `Assigned to ${staff}`,
				meta: {
					field: "owner",
					from: lead.assigned,
					to: staff
				}
			});
		} catch (error) {
			const details = error?.details;
			if (details && Array.isArray(details) && details.length > 0) throw new Error(`Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`);
			throw new Error(errorMessage(error));
		}
		setLead((l) => ({
			...l,
			assigned: staff
		}));
		pushActivity({
			title: `Assigned to ${staff}`,
			time: "Just now",
			tone: "violet",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-3 w-3" })
		});
	};
	const handleCallLog = async (o) => {
		if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
		const durationMinutes = Number.parseInt(o.duration, 10) || 0;
		try {
			const saved = await logCall.mutateAsync({
				contactName: lead.name,
				contactPhone: lead.phone,
				direction: "Outbound",
				outcome: o.outcome,
				durationMinutes,
				notes: o.notes,
				recordId: lead.recordId,
				owner: lead.assigned
			});
			setCalls((current) => [{
				id: numericId(saved.id),
				direction: "out",
				outcome: saved.outcome,
				duration: `${saved.durationMinutes} min`,
				at: formatDateTime(saved.calledAt),
				agent: saved.owner || "—",
				notes: saved.notes
			}, ...current]);
		} catch (error) {
			const details = error?.details;
			if (details && Array.isArray(details) && details.length > 0) throw new Error(`Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`);
			throw new Error(errorMessage(error));
		}
		o.outcome, o.duration, lead.assigned === "Unassigned" ? STAFF[0] : lead.assigned, o.notes;
		pushActivity({
			title: `Call logged — ${o.outcome} · ${o.duration}`,
			...o.notes ? { description: o.notes } : {},
			time: "Just now",
			tone: o.outcome === "Connected" ? "green" : "orange",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-3 w-3" })
		});
	};
	const handleFollowUpScheduled = async (o) => {
		if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
		const normalized = o.at.includes("T") ? o.at : o.at.replace(" ", "T");
		const isoAt = normalized.split(":").length >= 3 ? normalized : `${normalized}:00`;
		const due = new Date(isoAt);
		if (Number.isNaN(due.getTime())) throw new Error("Invalid due date and time");
		try {
			const task = await createTask.mutateAsync({
				title: o.title,
				date: isoAt,
				priority: o.priority === "High" || o.priority === "Urgent" ? o.priority : o.priority === "Low" ? "Low" : "Normal",
				...lead.assigned !== "Unassigned" ? { owner: lead.assigned } : {},
				relatedModule: "leads",
				relatedRecordId: lead.recordId,
				contactPhone: lead.phone,
				notes: `Follow-up for ${lead.name}`
			});
			await addTimelineEvent.mutateAsync({
				recordId: lead.recordId,
				type: "note",
				body: `${o.title} · due ${o.at}`,
				meta: {
					event: "follow_up_scheduled",
					taskId: task.id,
					priority: o.priority
				}
			});
			setFollowUps((f) => [{
				id: numericId(task.id),
				title: task.title,
				due: formatDateTime(task.date),
				priority: task.priority === "Urgent" ? "High" : task.priority === "Normal" ? "Medium" : task.priority,
				state: task.state,
				assigned: task.owner || "Unassigned"
			}, ...f]);
			if (o.sendWa) if (lead.phone.replace(/\\D/g, "")) {
				setChooserMessage(`Hello ${lead.name}, follow-up "${o.title}" is scheduled for ${o.at}.`);
				setChooserSubject(`Follow-up: ${o.title}`);
				setChooserOpen(true);
			} else toast.error("Add a valid phone number before sending WhatsApp");
		} catch (error) {
			const details = error?.details;
			if (details && Array.isArray(details) && details.length > 0) throw new Error(`Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`);
			throw new Error(errorMessage(error));
		}
		pushActivity({
			title: `Follow-up scheduled: ${o.title}`,
			description: `Due ${o.at} · Priority ${o.priority}`,
			time: "Just now",
			tone: "blue",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-3 w-3" })
		});
	};
	const handleWaSent = (_text) => void 0;
	const handleMeetingScheduled = async (title, at, agenda, host, options = {
		sendMail: false,
		sendWa: false
	}) => {
		if (!lead.recordId) throw new Error("Save the lead before scheduling a meeting");
		const normalized = at.includes("T") ? at : at.replace(" ", "T");
		const isoAt = normalized.includes(":") && !normalized.endsWith(":00") ? `${normalized}:00` : normalized;
		const date = new Date(isoAt);
		if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) throw new Error("Choose a future meeting date and time");
		try {
			const meeting = await createMeeting.mutateAsync({
				name: title,
				detail: agenda,
				destination: lead.dest,
				owner: host,
				date: isoAt,
				status: "Scheduled",
				phone: lead.phone,
				email: lead.email,
				extra: {
					lead: lead.name,
					leadRecordId: lead.recordId,
					mode: "Office",
					agenda,
					duration: 30
				}
			});
			await api.post("/relations", {
				fromId: lead.recordId,
				toId: meeting.id,
				kind: "related"
			});
			await addTimelineEvent.mutateAsync({
				recordId: lead.recordId,
				type: "relation_added",
				body: `Meeting scheduled: ${title} · ${formatDateTime(at)}`,
				meta: {
					event: "meeting_scheduled",
					meetingId: meeting.id
				}
			});
			toast.success("Meeting saved and linked to this lead");
			if (options.sendWa) {
				const phone = lead.phone.replace(/\D/g, "");
				const message = `Hello ${lead.name}, your meeting "${title}" is scheduled for ${formatDateTime(at)}. Host: ${host}.`;
				if (phone) {
					setChooserMessage(message);
					setChooserSubject(`Meeting: ${title}`);
					setChooserOpen(true);
				} else toast.error("Add a valid phone number before sending WhatsApp");
			}
			if (options.sendMail && lead.email) {
				const subject = `Meeting scheduled — ${title}`;
				const body = `Hello ${lead.name},\n\nYour meeting "${title}" is scheduled for ${formatDateTime(at)}.\nHost: ${host}\n\n${agenda}`;
				window.location.href = `mailto:${lead.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
			}
		} catch (error) {
			const details = error?.details;
			if (details && Array.isArray(details) && details.length > 0) throw new Error(`Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`);
			throw new Error(errorMessage(error));
		}
	};
	const pendingFups = followUps.filter((f) => f.state !== "Completed").length;
	const overdueFups = followUps.filter((f) => f.state === "Overdue").length;
	if (recordQuery.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rounded-[18px] border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground",
		children: "Loading lead from your workspace…"
	});
	if (recordQuery.error || !recordQuery.data) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-[18px] border border-border/80 bg-card p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold",
				children: "Lead could not be loaded"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "The record may have been removed or your account may not have access."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/leads",
				className: "mt-3 inline-block text-sm font-medium text-primary",
				children: "Back to leads"
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent px-5 py-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 flex-wrap items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/leads",
						className: "mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground",
								children: "Lead record"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "text-[28px] font-semibold leading-tight tracking-[-0.032em]",
										children: lead.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: lead.status }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: lead.stage }),
									overdueFups > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
										tone: "red",
										children: [
											overdueFups,
											" overdue follow-up",
											overdueFups > 1 ? "s" : ""
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-[12.5px] text-muted-foreground",
								children: [
									lead.phone,
									" · ",
									lead.dest,
									" · ",
									lead.pax > 0 ? `${lead.pax} travellers` : "travellers not set"
								]
							})
						]
					})]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 border-t border-border/60 px-3 py-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, { phone: lead.phone }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CallModal, {
						leadName: lead.name,
						phone: lead.phone,
						onLogged: handleCallLog,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-3.5 w-3.5" }), "Log Call"]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppModal, {
						leadName: lead.name,
						phone: lead.phone,
						email: lead.email,
						recordId: lead.recordId,
						onSent: handleWaSent,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						onClick: () => setInvoiceDialogOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-3.5 w-3.5" }), "New Invoice"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						onClick: startBooking,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-3.5 w-3.5" }), "New Booking"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						onClick: convertLeadToContact,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-3.5 w-3.5" }), "Contact"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FollowUpModal, {
						leadName: lead.name,
						onScheduled: handleFollowUpScheduled,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-3.5 w-3.5" }), "Follow Up"]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MeetingModal, {
						leadName: lead.name,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-3.5 w-3.5" }), "Meeting"]
						}),
						onScheduled: handleMeetingScheduled
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdateStatusModal, {
						name: lead.name,
						current: lead.status,
						onStatus: handleStatusUpdate,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Update Status"]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "h-3.5 w-3.5" })
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
						align: "end",
						className: "w-48",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "More actions" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								onClick: startQuotation,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), "New Quotation"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								onClick: () => {
									if (!lead.recordId) {
										toast.error("Wait for this lead to load from the workspace first");
										return;
									}
									window.sessionStorage.setItem("crm.leadDraft", JSON.stringify({
										id: lead.recordId,
										name: lead.name,
										phone: lead.phone,
										email: lead.email,
										destination: lead.dest,
										pax: lead.pax,
										budget: lead.budget,
										source: lead.source
									}));
									navigate({ to: "/invoices" });
									toast.info("Lead details carried into an invoice draft. Review the customer, pricing and GST before saving.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-4 w-4" }), "New Invoice"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								onClick: startBooking,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-4 w-4" }), "Create Booking"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								onClick: () => void duplicateLead(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-4 w-4" }), "Duplicate Lead"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								onClick: openLeadWhatsApp,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-4 w-4" }), "Share Lead"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								onClick: () => {
									downloadCsv(`${lead.reference || "lead"}.csv`, [
										{
											key: "name",
											label: "Lead"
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
											key: "destination",
											label: "Destination"
										},
										{
											key: "status",
											label: "Status"
										},
										{
											key: "assigned",
											label: "Assigned to"
										}
									], [{
										name: lead.name,
										phone: lead.phone,
										email: lead.email,
										destination: lead.dest,
										status: lead.status,
										assigned: lead.assigned
									}]);
									toast.success("Lead record exported to CSV");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export PDF"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
								className: "text-destructive",
								onClick: () => void handleStatusUpdate("Lost", "Marked lost from lead actions").catch((error) => toast.error(error instanceof Error ? error.message : "Could not mark lead lost")),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4" }), "Mark as Lost"]
							})
						]
					})] })
				]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_300px]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Lead Details",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
								cols: 1,
								items: [
									{
										label: "Phone",
										value: lead.phone
									},
									{
										label: "Email",
										value: lead.email
									},
									{
										label: "Source",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: "blue",
											children: lead.source
										})
									},
									{
										label: "Status",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: lead.status })
									},
									{
										label: "Lead Stage",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: lead.stage })
									},
									{
										label: "Created",
										value: lead.created
									}
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Trip Details",
							actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
								title: "Edit Trip Details",
								submit: "Save",
								trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-6 w-6 place-items-center rounded-md border text-muted-foreground hover:bg-accent",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
								}),
								sections: [{
									title: "Trip",
									fields: [
										{
											label: "Destination",
											type: "select",
											options: DESTS,
											value: lead.dest
										},
										{
											label: "Travel Date",
											type: "date"
										},
										{
											label: "Return Date",
											type: "date"
										},
										{
											label: "No. of Pax",
											type: "number",
											value: String(lead.pax)
										},
										{
											label: "Budget (₹)",
											type: "number",
											value: String(lead.budget)
										},
										{
											label: "Hotel Category",
											type: "select",
											options: [
												"3 Star",
												"4 Star",
												"5 Star",
												"Resort",
												"Homestay"
											]
										},
										{
											label: "Meals",
											type: "select",
											options: [
												"Room Only",
												"Breakfast",
												"Half Board",
												"All Inclusive"
											]
										},
										{
											label: "Notes",
											type: "textarea"
										}
									]
								}]
							}),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
								cols: 1,
								items: [
									{
										label: "Destination",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: "blue",
											children: lead.dest
										})
									},
									{
										label: "Travel Dates",
										value: "12 Dec – 17 Dec 2026"
									},
									{
										label: "Travellers",
										value: `${lead.pax} pax`
									},
									{
										label: "Budget",
										value: inr(lead.budget)
									}
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Assigned To",
							actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AssignModal, {
								leadName: lead.name,
								current: lead.assigned,
								onAssign: handleAssign,
								trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-6 w-6 place-items-center rounded-md border text-muted-foreground hover:bg-accent",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" })
								})
							}),
							children: lead.assigned === "Unassigned" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "gray",
									children: "Unassigned"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AssignModal, {
									leadName: lead.name,
									current: lead.assigned,
									onAssign: handleAssign,
									trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										size: "sm",
										variant: "outline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-3.5 w-3.5" }), "Assign"]
									})
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
									name: lead.assigned,
									size: 36,
									tone: "violet"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold",
									children: lead.assigned
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Sales Executive"
								})] })]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Related Leads (same contact)",
							children: duplicateGroup && duplicateGroup.records.filter((r) => r.reference !== lead.reference).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										duplicateGroup.reasons.join(" · "),
										" — ",
										duplicateGroup.records.length,
										" leads share this contact."
									]
								}), duplicateGroup.records.filter((r) => r.reference !== lead.reference).map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 rounded-[10px] border border-border/60 bg-muted/25 px-3 py-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-foreground",
											children: r.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted-foreground",
											children: [
												r.reference,
												" · ",
												r.status,
												" · ",
												r.date
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: "/leads/$id",
											params: { id: r.reference },
											className: "inline-flex h-7 items-center rounded-md border px-2 text-[11px] hover:bg-accent",
											children: "View"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "outline",
											onClick: async () => {
												try {
													await api.post("/workspace/leads/merge", {
														keep: lead.reference,
														merge: [r.reference]
													});
													toast.success(`Merged ${r.reference} into ${lead.reference}`);
													await queryClient.invalidateQueries({ queryKey: ["leads"] });
													await duplicatesQuery.refetch();
												} catch (e) {
													toast.error(e instanceof Error ? e.message : "Could not merge");
												}
											},
											children: "Merge"
										})]
									})]
								}, r.reference))]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: "No other leads share this phone or email."
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
							tabs: TABS,
							value: tab,
							onChange: setTab
						}),
						tab === "Overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OverviewTab, {
							lead,
							followUps,
							meetings,
							quotes,
							invoices
						}),
						tab === "Activity Feed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-semibold text-foreground",
									children: [activity.length, " events"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: "outline",
									onClick: () => {
										downloadCsv(`${lead.reference || "lead"}-activity.csv`, [
											{
												key: "title",
												label: "Activity"
											},
											{
												key: "description",
												label: "Details"
											},
											{
												key: "time",
												label: "Time"
											}
										], activity);
										toast.success(`${activity.length} activity events exported`);
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, { items: activity })]
						}),
						tab === "Call Logs" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CallLogsTab, {
							calls,
							lead,
							onLogged: handleCallLog
						}),
						tab === "Follow Ups" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FollowUpsTab, {
							followUps,
							setFollowUps,
							lead,
							onScheduled: handleFollowUpScheduled
						}),
						tab === "Meetings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MeetingsTab, {
							meetings,
							lead,
							onSchedule: handleMeetingScheduled
						}),
						tab === "Quotations" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuotationsTab, {
							quotes,
							lead,
							onCreate: startQuotation
						}),
						tab === "Invoices" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoicesTab, {
							invoices,
							lead,
							onCreate: () => createFromBooking("invoice")
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Create",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									{
										label: "New Quotation",
										icon: FileText,
										action: startQuotation
									},
									{
										label: "New Invoice",
										icon: Receipt,
										action: () => {
											if (!lead.recordId) {
												toast.error("Wait for this lead to load from the workspace first");
												return;
											}
											window.sessionStorage.setItem("crm.leadDraft", JSON.stringify({
												id: lead.recordId,
												name: lead.name,
												phone: lead.phone,
												email: lead.email,
												destination: lead.dest,
												pax: lead.pax,
												budget: lead.budget,
												source: lead.source
											}));
											navigate({ to: "/invoices" });
											toast.info("Lead details carried into an invoice draft. Review the customer, pricing and GST before saving.");
										}
									},
									{
										label: "Create Booking",
										icon: Plane,
										action: startBooking
									},
									{
										label: "Send Voucher",
										icon: Ticket,
										action: () => createFromBooking("voucher")
									}
								].map((item) => {
									const Icon = item.icon;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: item.action,
										className: "flex flex-col items-start gap-2 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left text-[12.5px] font-medium transition-colors hover:bg-accent",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-primary" }), item.label]
									}, item.label);
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: `Follow Ups (${pendingFups} pending)`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [followUps.filter((f) => f.state !== "Completed").slice(0, 3).map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-[12px] border border-border/70 bg-muted/25 p-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-medium",
											children: f.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-xs text-muted-foreground",
											children: f.due
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1.5 flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: priTone(f.priority),
												children: f.priority
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: f.state })]
										})
									]
								}, f.id)), pendingFups === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "All follow-ups completed."
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Lead Stats",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-1 flex justify-between text-xs text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Budget vs avg market" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-foreground",
											children: inr(lead.budget)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
										value: lead.budget,
										max: 3e5,
										tone: "blue",
										showLabel: true
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-1 flex justify-between text-xs text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Follow-up completion" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-foreground",
											children: [
												followUps.filter((f) => f.state === "Completed").length,
												"/",
												followUps.length
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
										value: followUps.filter((f) => f.state === "Completed").length,
										max: followUps.length,
										tone: "green",
										showLabel: true
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-1 flex justify-between text-xs text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Call connect rate" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-foreground",
											children: [
												calls.filter((c) => c.outcome === "Connected").length,
												"/",
												calls.length
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
										value: calls.filter((c) => c.outcome === "Connected").length,
										max: calls.length,
										tone: "violet",
										showLabel: true
									})] })
								]
							})
						})
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelChooserDialog, {
			open: chooserOpen,
			onOpenChange: setChooserOpen,
			name: lead.name,
			phone: lead.phone,
			email: lead.email,
			message: chooserMessage,
			subject: chooserSubject,
			recordId: lead.recordId
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: invoiceDialogOpen,
			onOpenChange: setInvoiceDialogOpen,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-lg",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["New Invoice — ", lead.name] }) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-muted-foreground",
							children: "Lead details pre-filled. Review before creating."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[12px] border border-border/70 bg-muted/25 p-3 space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Lead:"
									}),
									" ",
									lead.name,
									" (",
									lead.reference,
									")"
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Phone:"
									}),
									" ",
									lead.phone
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Email:"
									}),
									" ",
									lead.email
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Destination:"
									}),
									" ",
									lead.dest
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Pax:"
									}),
									" ",
									lead.pax > 0 ? lead.pax : "—",
									" travellers"
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Budget:"
									}),
									" ",
									inr(lead.budget)
								] })
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setInvoiceDialogOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: async () => {
							await createInvoiceFromLead();
							setInvoiceDialogOpen(false);
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-3.5 w-3.5" }), " Create Invoice"]
					})] })
				]
			})
		})
	] });
}
function OverviewTab({ lead, followUps, meetings, quotes, invoices }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
				className: "mb-3 text-sm font-semibold text-foreground",
				children: "Lead Information"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
				cols: 2,
				items: [
					{
						label: "Lead ID",
						value: `#${lead.id}`
					},
					{
						label: "Full Name",
						value: lead.name
					},
					{
						label: "Phone",
						value: lead.phone
					},
					{
						label: "Email",
						value: lead.email
					},
					{
						label: "Source",
						value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "blue",
							children: lead.source
						})
					},
					{
						label: "Status",
						value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: lead.status })
					},
					{
						label: "Stage",
						value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: lead.stage })
					},
					{
						label: "Assigned To",
						value: lead.assigned
					},
					{
						label: "Created At",
						value: lead.created
					},
					{
						label: "Destination",
						value: lead.dest
					},
					{
						label: "Pax",
						value: lead.pax > 0 ? `${lead.pax} travellers` : "Not set"
					},
					{
						label: "Budget",
						value: inr(lead.budget)
					}
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-3 sm:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-3.5 w-3.5" }),
							"FOLLOW-UPS (",
							followUps.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-1.5",
						children: [
							"Overdue",
							"Due Today",
							"Upcoming",
							"Completed"
						].map((s) => {
							const count = followUps.filter((f) => f.state === s).length;
							if (count === 0) return null;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
								tone: s === "Overdue" ? "red" : s === "Due Today" ? "orange" : s === "Upcoming" ? "blue" : "green",
								children: [
									count,
									" ",
									s
								]
							}, s);
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-3.5 w-3.5" }),
							"MEETINGS (",
							meetings.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1",
						children: meetings.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate font-medium",
								children: m.subject
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status })]
						}, m.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5" }),
							"QUOTATIONS (",
							quotes.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1",
						children: quotes.map((q) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-primary",
								children: q.id
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: inr(q.amount)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: q.status })]
							})]
						}, q.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-3.5 w-3.5" }),
							"INVOICES (",
							invoices.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1",
						children: invoices.map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-primary",
								children: inv.id
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: inr(inv.amount)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: inv.status })]
							})]
						}, inv.id))
					})]
				})
			]
		})]
	});
}
function CallLogsTab({ calls, lead, onLogged }) {
	const connected = calls.filter((c) => c.outcome === "Connected").length;
	const totalTalk = calls.filter((c) => c.outcome === "Connected").reduce((s, c) => {
		const parts = c.duration.split("m ");
		const mins = parseInt(parts[0] ?? "0");
		const secs = parseInt((parts[1] ?? "0s").replace("s", ""));
		return s + mins * 60 + secs;
	}, 0);
	const fmtTotal = `${Math.floor(totalTalk / 60)}m ${totalTalk % 60}s`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-3 text-xs text-muted-foreground",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Total: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
						className: "text-foreground",
						children: calls.length
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Connected: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
						className: "text-success",
						children: connected
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Talk time: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
						className: "text-foreground",
						children: fmtTotal
					})] })
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CallModal, {
				leadName: lead.name,
				phone: lead.phone,
				onLogged,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Log Call"]
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: calls.map((c) => {
				const tone = c.outcome === "Connected" ? "green" : c.outcome === "Busy" ? "orange" : "red";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${tone === "green" ? "bg-success-soft text-success" : tone === "orange" ? "bg-warning-soft text-warning" : "bg-danger-soft text-destructive"}`,
						children: c.direction === "in" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneIncoming, { className: "h-4 w-4" }) : c.outcome === "Connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneMissed, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium",
										children: c.outcome
									}),
									c.duration !== "0s" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone,
										children: c.duration
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "gray",
										children: c.direction === "in" ? "Incoming" : "Outgoing"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-xs text-muted-foreground",
								children: [
									c.at,
									" · ",
									c.agent
								]
							}),
							c.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 rounded bg-muted px-2 py-1 text-xs",
								children: c.notes
							})
						]
					})]
				}, c.id);
			})
		})]
	});
}
function FollowUpsTab({ followUps, setFollowUps, lead, onScheduled }) {
	const markDone = (id) => {
		setFollowUps((prev) => prev.map((f) => f.id === id ? {
			...f,
			state: "Completed"
		} : f));
		toast.success("Follow-up marked complete");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex justify-end",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FollowUpModal, {
				leadName: lead.name,
				onScheduled,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "New Follow Up"]
				})
			})
		}), followUps.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium",
						children: f.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: [
							"Due: ",
							f.due,
							" · ",
							f.assigned
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-1.5 flex flex-wrap items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: priTone(f.priority),
							children: f.priority
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: f.state })]
					})
				]
			}), f.state !== "Completed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				onClick: () => markDone(f.id),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5 text-success" }), "Done"]
			})]
		}, f.id))]
	});
}
function MeetingsTab({ meetings, lead, onSchedule }) {
	const modeColor = {
		Office: "blue",
		Video: "violet",
		"Client Place": "green"
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex justify-end",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MeetingModal, {
				leadName: lead.name,
				onScheduled: onSchedule,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Schedule Meeting"]
				})
			})
		}), meetings.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold",
						children: m.subject
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-xs text-muted-foreground",
					children: [
						m.at,
						" · Host: ",
						m.host
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: modeColor[m.mode] ?? "gray",
						children: m.mode
					}), m.status === "Scheduled" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => toast.info("No video meeting link is saved for this meeting. Add a provider link in the meeting details before joining."),
							children: "Join"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => toast.info("This meeting is already saved in the CRM calendar. External Google Calendar sync is not configured."),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-3.5 w-3.5" })
						})]
					})]
				})
			]
		}, m.id))]
	});
}
function QuotationsTab({ quotes, lead, onCreate }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex justify-end",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: onCreate,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "New Quotation"]
			})
		}), quotes.map((q) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-9 w-9 place-items-center rounded-lg bg-info-soft text-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-primary",
						children: q.id
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [
							q.subject,
							" · ",
							q.date
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-bold",
						children: inr(q.amount)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: q.status })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/quotations",
						className: "inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-accent",
						children: "View"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppModal, {
						leadName: lead.name,
						phone: lead.phone,
						email: lead.email,
						recordId: lead.recordId,
						subject: `Quotation ${q.id}`,
						initialMessage: `Hello ${lead.name}, your travel quotation ${q.id} for ${q.subject} is ready for review. Amount: ${inr(q.amount)}.`,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							title: "Send quotation",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" })
						})
					})]
				})
			]
		}, q.id))]
	});
}
function InvoicesTab({ invoices, lead, onCreate }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex justify-end",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: onCreate,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "New Invoice"]
			})
		}), invoices.map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-9 w-9 place-items-center rounded-lg bg-warning-soft text-warning",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-primary",
						children: inv.id
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [
							inv.subject,
							" · ",
							inv.date
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-bold",
						children: inr(inv.amount)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: inv.status })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/invoices",
						className: "inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-accent",
						children: "View"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppModal, {
						leadName: lead.name,
						phone: lead.phone,
						email: lead.email,
						recordId: lead.recordId,
						subject: `Invoice ${inv.id}`,
						initialMessage: `Hello ${lead.name}, invoice ${inv.id} for ${inv.subject} is available for review. Amount: ${inr(inv.amount)}.`,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							title: "Send invoice",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" })
						})
					})]
				})
			]
		}, inv.id))]
	});
}
//#endregion
export { LeadDetail as component };
