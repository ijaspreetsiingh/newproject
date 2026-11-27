import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as useCurrentOrganization, Gt as useWorkflows, O as useCreateWorkflow, R as useDeleteWorkflow, Ut as useWorkflowRuns, V as useDiscardWorkflowRun, Vt as useUpdateWorkflow, Wt as useWorkflowRunsFor, at as useModuleStatuses, ct as usePersistentValue, ft as useRetryWorkflowRun, mt as useRunWorkflow } from "./hooks-BX3CM8Hn.mjs";
import { B as Smartphone, Cn as Copy, Fn as CircleCheck, Gt as LayoutTemplate, Ht as LoaderCircle, I as Split, L as Sparkles, Mn as CircleX, Ot as Monitor, Pn as CircleDot, Qn as Boxes, T as Trash2, Wt as Link2, Y as Save, Yt as Layers, _n as Eye, b as Undo2, bt as Pause, cn as Globe, ct as Play, dr as ArrowLeft, et as RefreshCw, i as Workflow, j as Tablet, ln as GitBranch, n as X, on as GripVertical, ot as Plus, q as Send, rn as History, s as WandSparkles, t as Zap, tt as Redo2, ur as ArrowRight, vt as Pencil, yn as ExternalLink, zn as Check } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, b as NativeSelect, i as DataTablePro, k as SheetTitle, n as Card, p as Empty, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { t as Switch } from "./switch-CvziVj_V.mjs";
import { a as formatDateTime } from "./adapters-DrmNjlR3.mjs";
import { s as slugify } from "./forms-BRCDUeFV.mjs";
import { f as TOUR_PACKAGES, m as WEB_PACKAGES } from "./data-dI81asCi.mjs";
import { a as formatInr, c as pagePublicPath, i as collectCanvasRefs, n as SITE_BASE_CSS, o as newWebsitePage, r as buildBuilderDocument, s as packagesSectionHtml, t as LandingPageView, u as uniqueSlug } from "./landing-CmYdczo7.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/workflows-CvrVeZQW.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TRIGGER_DEFS = [
	{
		type: "trigger",
		kind: "lead_created",
		label: "New lead created",
		description: "Fires for every lead from any source: website form, WhatsApp, ads, import or manual entry.",
		fields: []
	},
	{
		type: "trigger",
		kind: "record_created",
		label: "Any record created",
		description: "Fires when a record is created in the selected module.",
		fields: []
	},
	{
		type: "trigger",
		kind: "status_changed",
		label: "Status changed",
		description: "Fires when a record status changes. Add a status condition to narrow it.",
		fields: []
	},
	{
		type: "trigger",
		kind: "booking_confirmed",
		label: "Booking confirmed",
		description: "Fires when a booking moves to Confirmed or Completed.",
		fields: []
	},
	{
		type: "trigger",
		kind: "invoice_overdue",
		label: "Invoice becomes overdue",
		description: "Fires when an invoice status becomes Overdue.",
		fields: []
	},
	{
		type: "trigger",
		kind: "payment_received",
		label: "Payment received",
		description: "Fires when a receipt or refund is recorded against an invoice or booking.",
		fields: []
	},
	{
		type: "trigger",
		kind: "whatsapp_reply",
		label: "WhatsApp reply received",
		description: "Fires when a customer sends a message in the shared WhatsApp inbox. Runs against their linked lead when one exists.",
		fields: []
	},
	{
		type: "trigger",
		kind: "manual",
		label: "Manual / API run",
		description: "Runs only when you press Run now or call the API.",
		fields: []
	}
];
var CONDITION_DEFS = [
	{
		type: "condition",
		kind: "always",
		label: "Always continue",
		description: "No filtering — every record continues.",
		fields: []
	},
	{
		type: "condition",
		kind: "status_is",
		label: "Status is",
		description: "Continue only when the record status matches exactly.",
		fields: [{
			key: "value",
			label: "Status",
			placeholder: "New / Quoted / Overdue"
		}]
	},
	{
		type: "condition",
		kind: "status_not",
		label: "Status is not",
		description: "Continue unless the record has this status.",
		fields: [{
			key: "value",
			label: "Status to exclude",
			placeholder: "Lost"
		}]
	},
	{
		type: "condition",
		kind: "amount_above",
		label: "Amount above",
		description: "Compare the record amount in INR.",
		fields: [{
			key: "value",
			label: "Amount (₹)",
			type: "number",
			placeholder: "50000"
		}]
	},
	{
		type: "condition",
		kind: "amount_below",
		label: "Amount below",
		description: "Compare the record amount in INR.",
		fields: [{
			key: "value",
			label: "Amount (₹)",
			type: "number",
			placeholder: "25000"
		}]
	},
	{
		type: "condition",
		kind: "owner_is",
		label: "Owner contains",
		description: "Continue when the record's owner name contains this text.",
		fields: [{
			key: "value",
			label: "Owner name",
			placeholder: "Priya"
		}]
	},
	{
		type: "condition",
		kind: "owner_empty",
		label: "Has no owner",
		description: "Continue only for unassigned records.",
		fields: []
	},
	{
		type: "condition",
		kind: "destination_is",
		label: "Destination contains",
		description: "Match the destination on the record.",
		fields: [{
			key: "value",
			label: "Destination",
			placeholder: "Bali"
		}]
	},
	{
		type: "condition",
		kind: "source_is",
		label: "Lead source is",
		description: "Match the lead source, for example Website, WhatsApp, Google Ads.",
		fields: [{
			key: "value",
			label: "Source",
			placeholder: "Website"
		}]
	},
	{
		type: "condition",
		kind: "origin_is",
		label: "Lead origin is",
		description: "Filter by how the lead was created — manual entry, a form, an import or the API.",
		fields: [{
			key: "value",
			label: "Origin",
			type: "select",
			options: [
				"manual",
				"form",
				"import",
				"api"
			]
		}]
	},
	{
		type: "condition",
		kind: "form_is",
		label: "Lead came from form",
		description: "Match a Form Builder form by its id or slug.",
		fields: [{
			key: "value",
			label: "Form id or slug",
			placeholder: "form_1720000000000"
		}]
	},
	{
		type: "condition",
		kind: "message_contains",
		label: "WhatsApp message contains",
		description: "Continue only when the customer's reply contains this word or phrase (case-insensitive).",
		fields: [{
			key: "value",
			label: "Word or phrase",
			placeholder: "price"
		}]
	},
	{
		type: "condition",
		kind: "message_not_contains",
		label: "WhatsApp message does not contain",
		description: "Skip the branch when the reply contains this word or phrase.",
		fields: [{
			key: "value",
			label: "Word or phrase",
			placeholder: "stop"
		}]
	},
	{
		type: "condition",
		kind: "is_first_inbound",
		label: "First WhatsApp reply",
		description: "Continue only for the customer's first ever inbound WhatsApp message.",
		fields: []
	}
];
var ACTION_DEFS = [
	{
		type: "action",
		kind: "send_whatsapp",
		label: "Send WhatsApp",
		description: "Sends a WhatsApp message to the record's phone through the connected WhatsApp provider.",
		fields: [{
			key: "body",
			label: "Message",
			type: "textarea",
			placeholder: "Hi! Thanks for your enquiry about {{destination}}. When is a good time to talk?"
		}, {
			key: "to",
			label: "Send to (optional)",
			placeholder: "Leave blank to use the record phone"
		}]
	},
	{
		type: "action",
		kind: "send_email",
		label: "Send email",
		description: "Sends an email to the record's email address through the connected mailbox.",
		fields: [
			{
				key: "subject",
				label: "Subject",
				placeholder: "Your quotation is ready"
			},
			{
				key: "body",
				label: "Email body",
				type: "textarea",
				placeholder: "Hi, sharing your quotation…"
			},
			{
				key: "to",
				label: "Send to (optional)",
				placeholder: "Leave blank to use the record email"
			}
		]
	},
	{
		type: "action",
		kind: "create_task",
		label: "Create follow-up task",
		description: "Adds a task to the team's task list so a person follows up.",
		fields: [{
			key: "title",
			label: "Task title",
			placeholder: "Call the lead and confirm travel dates"
		}]
	},
	{
		type: "action",
		kind: "notify",
		label: "Notify the team",
		description: "Creates an in-app notification with context from the run.",
		fields: [{
			key: "message",
			label: "Notification",
			type: "textarea",
			placeholder: "New high-value lead needs a callback"
		}]
	},
	{
		type: "action",
		kind: "assign_owner",
		label: "Assign owner",
		description: "Assigns unowned records (or the triggering record) to the person who ran the automation.",
		fields: []
	},
	{
		type: "action",
		kind: "update_status",
		label: "Update status",
		description: "Moves the triggering record to a new status.",
		fields: [{
			key: "value",
			label: "New status",
			placeholder: "Contacted"
		}]
	},
	{
		type: "action",
		kind: "send_alert",
		label: "Send an alert",
		description: "Alerts the team by email, WhatsApp or in-app notification.",
		fields: [{
			key: "message",
			label: "Alert text",
			type: "textarea",
			placeholder: "Invoice is overdue — call the customer"
		}, {
			key: "channel",
			label: "Channel",
			type: "select",
			options: [
				"email",
				"whatsapp",
				"notification"
			]
		}]
	},
	{
		type: "action",
		kind: "webhook",
		label: "Call a webhook",
		description: "POSTs the record to any URL — your AI service, Zapier, Make or an internal API.",
		fields: [{
			key: "url",
			label: "Webhook URL",
			placeholder: "https://example.com/hooks/lead"
		}]
	},
	{
		type: "action",
		kind: "wait",
		label: "Wait / delay",
		description: "Pauses this branch and resumes the remaining steps after the delay. The graph is snapshotted when it pauses.",
		fields: [{
			key: "amount",
			label: "Wait for",
			type: "number",
			placeholder: "2"
		}, {
			key: "unit",
			label: "Unit",
			type: "select",
			options: [
				"minutes",
				"hours",
				"days"
			]
		}]
	}
];
var ALL_DEFS = [
	...TRIGGER_DEFS,
	...CONDITION_DEFS,
	...ACTION_DEFS
];
function nodeDef(type, kind) {
	return ALL_DEFS.find((def) => def.type === type && def.kind === kind);
}
function defaultConfig(def) {
	const config = {};
	for (const field of def.fields) if (field.type === "select" && field.options?.[0]) config[field.key] = field.options[0];
	if (def.kind === "wait" && config["amount"] === void 0) config["amount"] = 15;
	return config;
}
/** A one-line "what happens" summary, reused on cards and in detail sheets. */
function graphSummary(graph) {
	if (!graph || graph.nodes.length === 0) return "No steps yet";
	const labels = graph.nodes.filter((node) => node.type !== "trigger").map((node) => node.label).slice(0, 4);
	return labels.length ? labels.join(" → ") : "Trigger only";
}
function flow(steps) {
	return {
		nodes: steps.map(([type, kind, label, config], index) => {
			const node = {
				id: `n${index + 1}`,
				type,
				kind,
				label,
				x: 40 + index * 250,
				y: index % 2 === 0 ? 120 : 280
			};
			if (config) node.config = config;
			return node;
		}),
		edges: steps.slice(0, -1).map((_, index) => ({
			from: `n${index + 1}`,
			to: `n${index + 2}`
		}))
	};
}
var SCOPE_NODE_ID = "scope";
function workflowScopeLabel(scope, formName) {
	switch (scope.kind) {
		case "manual": return "Manual entry only";
		case "import": return "Imported leads only";
		case "form": return `Form: ${formName || "selected form"}`;
		case "source": return `Source: ${scope.value || "choose a source"}`;
		case "status": return `Status: ${scope.value || "choose a status"}`;
		default: return "All records";
	}
}
function readWorkflowScope(graph) {
	const node = graph?.nodes.find((entry) => entry.id === SCOPE_NODE_ID);
	if (!node) return {
		kind: "all",
		value: ""
	};
	const value = String(node.config?.["value"] ?? "");
	if (node.kind === "form_is") return {
		kind: "form",
		value
	};
	if (node.kind === "source_is") return {
		kind: "source",
		value
	};
	if (node.kind === "status_is") return {
		kind: "status",
		value
	};
	if (node.kind === "origin_is") return {
		kind: value === "import" ? "import" : "manual",
		value
	};
	return {
		kind: "all",
		value: ""
	};
}
/**
* Inserts, updates or removes the scope condition and keeps the wires intact:
* trigger → scope → (the steps that used to follow the trigger).
*/
function withWorkflowScope(graph, scope) {
	const trigger = graph.nodes.find((node) => node.type === "trigger");
	if (!trigger) return graph;
	const existing = graph.nodes.find((node) => node.id === SCOPE_NODE_ID);
	if (!existing && scope.kind === "all") return graph;
	const value = scope.kind === "manual" || scope.kind === "import" ? scope.kind : scope.value.trim();
	if (scope.kind !== "all" && !value) return graph;
	const targets = existing ? graph.edges.filter((edge) => edge.from === SCOPE_NODE_ID).map((edge) => edge.to) : graph.edges.filter((edge) => edge.from === trigger.id).map((edge) => edge.to);
	const nodes = graph.nodes.filter((node) => node.id !== SCOPE_NODE_ID);
	let edges = graph.edges.filter((edge) => edge.from !== "scope" && edge.to !== "scope");
	if (scope.kind === "all") {
		for (const target of targets) if (!edges.some((edge) => edge.from === trigger.id && edge.to === target)) edges.push({
			from: trigger.id,
			to: target
		});
		return {
			nodes,
			edges
		};
	}
	if (!existing) edges = edges.filter((edge) => edge.from !== trigger.id);
	const kind = scope.kind === "form" ? "form_is" : scope.kind === "source" ? "source_is" : scope.kind === "status" ? "status_is" : "origin_is";
	nodes.push({
		id: SCOPE_NODE_ID,
		type: "condition",
		kind,
		label: `Applies to — ${workflowScopeLabel(scope)}`,
		config: { value },
		x: trigger.x + 280,
		y: trigger.y + 170
	});
	edges.push({
		from: trigger.id,
		to: SCOPE_NODE_ID
	});
	for (const target of targets) edges.push({
		from: SCOPE_NODE_ID,
		to: target
	});
	const seen = /* @__PURE__ */ new Set();
	edges = edges.filter((edge) => {
		const key = `${edge.from}->${edge.to}`;
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
	return {
		nodes,
		edges
	};
}
var WORKFLOW_TEMPLATES = [
	{
		id: "lead-a-to-z",
		name: "New lead — A to Z welcome",
		category: "Leads",
		description: "Every new lead (form, WhatsApp, ads, import) gets an instant WhatsApp, an owner, a callback task and a team alert.",
		moduleId: "leads",
		trigger: "New lead created",
		condition: "All records",
		action: "Send WhatsApp + assign owner + task",
		graph: flow([
			[
				"trigger",
				"lead_created",
				"New lead created"
			],
			[
				"action",
				"send_whatsapp",
				"Welcome message",
				{ body: "Hi! Thank you for your enquiry. I'm your travel consultant and will share options shortly. Which travel dates are you considering?" }
			],
			[
				"action",
				"create_task",
				"Call within 30 minutes",
				{ title: "Call the new lead and confirm destination, dates and pax" }
			],
			[
				"action",
				"notify",
				"Alert the team",
				{ message: "A new lead just arrived and has been contacted on WhatsApp." }
			],
			[
				"condition",
				"owner_empty",
				"Lead is still unassigned"
			],
			[
				"action",
				"assign_owner",
				"Assign to the sales desk"
			]
		])
	},
	{
		id: "lead-ai-qualify",
		name: "AI-style lead qualification",
		category: "Leads",
		description: "Greets the lead, asks the qualifying questions, tags the task for AI-drafted follow-up and alerts the owner.",
		moduleId: "leads",
		trigger: "New lead created",
		condition: "All records",
		action: "Qualify on WhatsApp + task",
		graph: flow([
			[
				"trigger",
				"lead_created",
				"New lead created"
			],
			[
				"action",
				"send_whatsapp",
				"Qualifying questions",
				{ body: "Hi! To design the perfect trip, could you share: 1) destination, 2) travel month, 3) number of travellers, 4) budget per person? Our AI assistant will prepare options right away." }
			],
			[
				"action",
				"create_task",
				"Prepare AI quotation draft",
				{ title: "Use AI Copilot to draft a quotation for this lead" }
			],
			[
				"action",
				"notify",
				"Notify the owner",
				{ message: "A new lead has been qualified on WhatsApp — open the lead to send a quotation." }
			]
		])
	},
	{
		id: "quotation-sent-followup",
		name: "Quotation sent — WhatsApp + email",
		category: "Quotations",
		description: "When a quotation is marked Sent, send the client a WhatsApp and an email nudge, then create a follow-up call task.",
		moduleId: "quotations",
		trigger: "Status changed",
		condition: "Quotation status is Sent",
		action: "WhatsApp + email + task",
		graph: flow([
			[
				"trigger",
				"status_changed",
				"Quotation status changed"
			],
			[
				"condition",
				"status_is",
				"Status is Sent",
				{ value: "Sent" }
			],
			[
				"action",
				"send_whatsapp",
				"WhatsApp the quotation",
				{ body: "Hi! I've just shared your quotation. Please check the itinerary and let me know if you'd like any changes. Happy to hold the hotels for 48 hours." }
			],
			[
				"action",
				"send_email",
				"Email the quotation",
				{
					subject: "Your travel quotation is ready",
					body: "Hi,\n\nYour quotation is attached. It includes the day-wise plan, inclusions and total price.\n\nReply to this email or message us on WhatsApp for any changes.\n\nWarm regards,\nTravel desk"
				}
			],
			[
				"action",
				"create_task",
				"Follow up in 48 hours",
				{ title: "Follow up on the quotation — ask for approval or changes" }
			]
		])
	},
	{
		id: "quotation-no-reply",
		name: "Quotation still open — reminder",
		category: "Quotations",
		description: "Until a quotation is accepted or declined, nudge the client again and escalate with a fresh task.",
		moduleId: "quotations",
		trigger: "Status changed",
		condition: "Not accepted and not declined",
		action: "Reminder + escalation",
		graph: flow([
			[
				"trigger",
				"status_changed",
				"Quotation status changed"
			],
			[
				"condition",
				"status_not",
				"Not accepted yet",
				{ value: "Accepted" }
			],
			[
				"condition",
				"status_not",
				"Not declined",
				{ value: "Declined" }
			],
			[
				"action",
				"send_whatsapp",
				"Gentle reminder",
				{ body: "Hi {{name}}! Just checking in on the quotation for {{destination}}. Seats and hotel rates are changing quickly — shall I hold your dates?" }
			],
			[
				"action",
				"create_task",
				"Call and close",
				{ title: "Call the client about the open quotation" }
			],
			[
				"action",
				"send_alert",
				"Escalate to the manager",
				{
					message: "A quotation is still open — please review and reassign if needed.",
					channel: "notification"
				}
			]
		])
	},
	{
		id: "invoice-overdue",
		name: "Invoice overdue — payment chase",
		category: "Payments",
		description: "Overdue invoices get an email and WhatsApp reminder, a collection task and a manager alert.",
		moduleId: "finance",
		trigger: "Invoice becomes overdue",
		condition: "Amount above ₹0",
		action: "Email + WhatsApp + task",
		graph: flow([
			[
				"trigger",
				"invoice_overdue",
				"Invoice becomes overdue"
			],
			[
				"condition",
				"amount_above",
				"Amount above zero",
				{ value: 0 }
			],
			[
				"action",
				"send_email",
				"Payment reminder email",
				{
					subject: "Payment reminder for your invoice",
					body: "Hi,\n\nThis is a gentle reminder that the invoice for your trip is now due. If you have already paid, please ignore this message.\n\nHappy to share a payment link or UPI details.\n\nThank you,\nAccounts"
				}
			],
			[
				"action",
				"send_whatsapp",
				"WhatsApp reminder",
				{ body: "Hi! A gentle reminder that your travel invoice is due. Shall I send the payment link?" }
			],
			[
				"action",
				"create_task",
				"Collection call",
				{ title: "Call the customer about the overdue invoice" }
			],
			[
				"action",
				"send_alert",
				"Alert accounts",
				{
					message: "An invoice is overdue — collection task created.",
					channel: "notification"
				}
			]
		])
	},
	{
		id: "payment-thankyou",
		name: "Payment received — receipt & thank you",
		category: "Payments",
		description: "A receipt triggers a thank-you WhatsApp and a notification so accounts can reconcile.",
		moduleId: "finance",
		trigger: "Payment received",
		condition: "All records",
		action: "WhatsApp + notify",
		graph: flow([
			[
				"trigger",
				"payment_received",
				"Payment received"
			],
			[
				"action",
				"send_whatsapp",
				"Thank-you message",
				{ body: "Thank you! We've received your payment and updated your booking. Your receipt is on its way." }
			],
			[
				"action",
				"notify",
				"Tell accounts",
				{ message: "A payment was received — receipt recorded and customer thanked." }
			]
		])
	},
	{
		id: "booking-confirmed",
		name: "Booking confirmed — documents & review",
		category: "Bookings",
		description: "On confirmation, send the welcome message, email the document checklist and create the voucher task.",
		moduleId: "bookings",
		trigger: "Booking confirmed",
		condition: "All records",
		action: "WhatsApp + email + task",
		graph: flow([
			[
				"trigger",
				"booking_confirmed",
				"Booking confirmed"
			],
			[
				"action",
				"send_whatsapp",
				"Confirmation message",
				{ body: "Your trip is confirmed! 🎉 We'll share vouchers and the final day-wise plan shortly. Please keep your ID documents handy." }
			],
			[
				"action",
				"send_email",
				"Document checklist",
				{
					subject: "Your booking is confirmed — next steps",
					body: "Hi,\n\nYour booking is confirmed. Please share passport copies and any visa documents so we can complete the formalities.\n\nWe'll send your vouchers 48 hours before departure.\n\nHappy travels!"
				}
			],
			[
				"action",
				"create_task",
				"Prepare vouchers",
				{ title: "Prepare vouchers and share the final itinerary with the guest" }
			]
		])
	},
	{
		id: "website-lead-routing",
		name: "Website form lead routing",
		category: "Leads",
		description: "Enquiries that came from a web form (hosted page or iframe) get assigned, greeted and queued for a same-day call.",
		moduleId: "leads",
		trigger: "New lead created",
		condition: "Came from a web form",
		action: "Assign + WhatsApp + task",
		graph: flow([
			[
				"trigger",
				"lead_created",
				"New lead created"
			],
			[
				"condition",
				"origin_is",
				"Came from a web form",
				{ value: "form" }
			],
			[
				"action",
				"assign_owner",
				"Assign to the website desk"
			],
			[
				"action",
				"send_whatsapp",
				"Instant greeting",
				{ body: "Thanks for enquiring on our website! I'm your travel consultant — when would you like to travel?" }
			],
			[
				"action",
				"create_task",
				"Same-day callback",
				{ title: "Call the website enquiry today" }
			]
		])
	},
	{
		id: "whatsapp-first-reply",
		name: "WhatsApp first reply — welcome & qualify",
		category: "Leads",
		description: "The first time a customer messages on WhatsApp, greet them, ask the dates/destination and give the desk a callback task.",
		moduleId: "leads",
		trigger: "WhatsApp reply received",
		condition: "First WhatsApp reply",
		action: "Welcome + task + notify",
		graph: flow([
			[
				"trigger",
				"whatsapp_reply",
				"WhatsApp reply received"
			],
			[
				"condition",
				"is_first_inbound",
				"First WhatsApp reply"
			],
			[
				"action",
				"send_whatsapp",
				"Welcome the customer",
				{ body: "Hi {{name}}! Thank you for messaging us. To plan the best trip for you, could you share your destination, travel dates and number of travellers?" }
			],
			[
				"action",
				"create_task",
				"Reply within 10 minutes",
				{ title: "Answer the new WhatsApp enquiry and capture destination, dates and pax" }
			],
			[
				"action",
				"notify",
				"Tell the sales desk",
				{ message: "A new WhatsApp conversation started — first reply happens automatically. Please take over the chat." }
			]
		])
	},
	{
		id: "whatsapp-price-keyword",
		name: "WhatsApp price question — send quote info",
		category: "Leads",
		description: "When a customer asks about price or cost on WhatsApp, send the pricing next step and open a task for a tailored quote.",
		moduleId: "leads",
		trigger: "WhatsApp reply received",
		condition: "Message contains price",
		action: "Reply + quote task",
		graph: flow([
			[
				"trigger",
				"whatsapp_reply",
				"WhatsApp reply received"
			],
			[
				"condition",
				"message_contains",
				"Asked about price",
				{ value: "price" }
			],
			[
				"action",
				"send_whatsapp",
				"Answer the price question",
				{ body: "Happy to help with pricing! Packages depend on dates, hotel category and pax. Share those three details and I'll send an exact quote today." }
			],
			[
				"action",
				"create_task",
				"Send a tailored quote",
				{ title: "Prepare a tailored quote after the WhatsApp price question" }
			]
		])
	},
	{
		id: "lead-delayed-welcome",
		name: "New lead — 30 minute WhatsApp follow-up",
		category: "Leads",
		description: "Waits 30 minutes after a lead arrives, then sends a friendly WhatsApp and creates a callback task — useful when the first message needs a human touch.",
		moduleId: "leads",
		trigger: "New lead created",
		condition: "All records",
		action: "Delayed WhatsApp + task",
		graph: flow([
			[
				"trigger",
				"lead_created",
				"New lead created",
				{
					delayAmount: 30,
					delayUnit: "minutes"
				}
			],
			[
				"action",
				"send_whatsapp",
				"Delayed welcome",
				{ body: "Hi {{name}}! Thanks for your enquiry about {{destination}}. I'm your travel consultant — when would you like to travel?" }
			],
			[
				"action",
				"create_task",
				"Call the lead",
				{ title: "Call the new lead and confirm destination, dates and pax" }
			],
			[
				"action",
				"notify",
				"Alert the desk",
				{ message: "A new lead received the delayed WhatsApp welcome — please follow up." }
			]
		])
	},
	{
		id: "quotation-wait-followup",
		name: "Quotation sent — wait 2 days, then follow up",
		category: "Quotations",
		description: "After a quotation is sent it waits two days, then follows up on WhatsApp unless the client already accepted or declined.",
		moduleId: "quotations",
		trigger: "Status changed",
		condition: "Status is Sent",
		action: "Wait 2 days + reminder",
		graph: flow([
			[
				"trigger",
				"status_changed",
				"Quotation status changed"
			],
			[
				"condition",
				"status_is",
				"Status is Sent",
				{ value: "Sent" }
			],
			[
				"action",
				"wait",
				"Wait 2 days",
				{
					amount: 2,
					unit: "days"
				}
			],
			[
				"condition",
				"status_not",
				"Not accepted",
				{ value: "Accepted" }
			],
			[
				"condition",
				"status_not",
				"Not declined",
				{ value: "Declined" }
			],
			[
				"action",
				"send_whatsapp",
				"Follow up on WhatsApp",
				{ body: "Hi {{name}}, just checking in on the quotation for {{destination}}. Would you like me to hold the seats or adjust the hotels?" }
			],
			[
				"action",
				"create_task",
				"Call after the follow-up",
				{ title: "Call the client after the 2-day quotation follow-up" }
			]
		])
	}
];
/**
* Drag & drop page builder powered by GrapesJS (free, BSD-3).
*
* Left panel  : sections, package block, form block, basic elements
* Canvas      : real HTML/CSS you can drag, drop, resize and restyle
* Right panel : styles + element settings (GrapesJS managers)
*
* Dropping the "Packages" block opens a picker: which active web packages to
* show and which published form must open inside the package popup.
*/
var ICON = {
	hero: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="7" rx="1.5"/><path d="M3 15h10M3 19h7"/></svg>`,
	packages: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="8" height="8" rx="1.5"/><rect x="13" y="4" width="8" height="8" rx="1.5"/><rect x="3" y="14" width="8" height="7" rx="1.5"/><rect x="13" y="14" width="8" height="7" rx="1.5"/></svg>`,
	form: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h10M7 12h10M7 16h5"/></svg>`,
	text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6h16M4 11h16M4 16h11"/></svg>`,
	image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>`,
	button: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M9 12h6"/></svg>`,
	columns: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/></svg>`,
	quote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 7h4v5a4 4 0 0 1-4 4M15 7h4v5a4 4 0 0 1-4 4"/></svg>`
};
var BUILDER_BLOCKS = [
	{
		id: "section-hero",
		label: "Hero banner",
		category: "Sections",
		media: ICON.hero,
		content: `<section style="padding:92px 24px;background:linear-gradient(135deg,#0f766e 0%,#0f172a 100%);color:#fff">
  <div style="max-width:760px;margin:0 auto">
    <p style="font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.7)">Your travel company</p>
    <h1 style="margin-top:14px;font-size:48px;line-height:1.08;letter-spacing:-.03em;font-weight:700">Holidays planned by people who travel</h1>
    <p style="margin-top:18px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.85)">Tell us your dates and budget — our travel desk sends a personalised plan with flights, hotels and transfers included.</p>
    <a href="#packages" style="display:inline-flex;margin-top:30px;padding:12px 22px;border-radius:999px;background:#fff;color:#0f172a;font-size:14px;font-weight:600;text-decoration:none">Browse packages</a>
  </div>
</section>`
	},
	{
		id: "section-packages",
		label: "Packages",
		category: "Dynamic blocks",
		media: ICON.packages,
		content: `<div data-trevion="packages"></div>`
	},
	{
		id: "section-form",
		label: "Enquiry form",
		category: "Dynamic blocks",
		media: ICON.form,
		content: `<div data-trevion="form"></div>`
	},
	{
		id: "section-features",
		label: "Why choose us",
		category: "Sections",
		media: ICON.columns,
		content: `<section style="padding:72px 24px;border-bottom:1px solid #e6eaf0">
  <div style="max-width:1160px;margin:0 auto">
    <h2 style="font-size:30px;letter-spacing:-.02em;font-weight:700">Why book with us</h2>
    <div style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:28px">
      <div style="padding:22px;border:1px solid #e6eaf0;border-radius:16px;background:#f8fafc"><strong style="display:block;font-size:15px">Handpicked stays</strong><p style="margin-top:8px;font-size:13.5px;line-height:1.7;color:#5c6b7a">Every hotel is inspected by our team before it goes into a package.</p></div>
      <div style="padding:22px;border:1px solid #e6eaf0;border-radius:16px;background:#f8fafc"><strong style="display:block;font-size:15px">Transparent pricing</strong><p style="margin-top:8px;font-size:13.5px;line-height:1.7;color:#5c6b7a">Flights, stays, transfers and taxes quoted together — no surprises.</p></div>
      <div style="padding:22px;border:1px solid #e6eaf0;border-radius:16px;background:#f8fafc"><strong style="display:block;font-size:15px">On-trip support</strong><p style="margin-top:8px;font-size:13.5px;line-height:1.7;color:#5c6b7a">One consultant on WhatsApp from booking to your last transfer.</p></div>
    </div>
  </div>
</section>`
	},
	{
		id: "section-about",
		label: "Text + image",
		category: "Sections",
		media: ICON.image,
		content: `<section style="padding:80px 24px">
  <div style="max-width:1160px;margin:0 auto;display:grid;gap:40px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));align-items:center">
    <div>
      <p style="font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#0f766e">About us</p>
      <h2 style="margin-top:10px;font-size:32px;line-height:1.15;letter-spacing:-.02em;font-weight:700">One consultant. One plan. Zero guesswork.</h2>
      <p style="margin-top:14px;font-size:14.5px;line-height:1.75;color:#5c6b7a">Add your story here — how long you have been planning holidays, the destinations you specialise in and what makes your itineraries different.</p>
    </div>
    <img src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=70" alt="Travel" style="width:100%;height:320px;object-fit:cover;border-radius:20px" />
  </div>
</section>`
	},
	{
		id: "section-testimonials",
		label: "Testimonials",
		category: "Sections",
		media: ICON.quote,
		content: `<section style="padding:72px 24px;background:#f8fafc;border-top:1px solid #e6eaf0;border-bottom:1px solid #e6eaf0">
  <div style="max-width:1160px;margin:0 auto">
    <h2 style="font-size:30px;letter-spacing:-.02em;font-weight:700">What travellers say</h2>
    <div style="display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:26px">
      <blockquote style="margin:0;padding:24px;border-radius:16px;background:#fff;border:1px solid #e6eaf0;font-size:14px;line-height:1.7;color:#475569">“Everything was arranged exactly as promised. The transfers were on time and the hotel upgrade was a lovely surprise.”<footer style="margin-top:14px;font-size:12px;font-weight:600;color:#0f172a">— Riya &amp; Karan, Pune</footer></blockquote>
      <blockquote style="margin:0;padding:24px;border-radius:16px;background:#fff;border:1px solid #e6eaf0;font-size:14px;line-height:1.7;color:#475569">“We changed our dates twice. Nobody made us feel like a nuisance and the new plan came back the same day.”<footer style="margin-top:14px;font-size:12px;font-weight:600;color:#0f172a">— The Menon family, Kochi</footer></blockquote>
      <blockquote style="margin:0;padding:24px;border-radius:16px;background:#fff;border:1px solid #e6eaf0;font-size:14px;line-height:1.7;color:#475569">“Clear pricing, no last-minute extras, and someone always answered on WhatsApp. Booking again next year.”<footer style="margin-top:14px;font-size:12px;font-weight:600;color:#0f172a">— Aditya S., Delhi</footer></blockquote>
    </div>
  </div>
</section>`
	},
	{
		id: "section-cta",
		label: "Call to action",
		category: "Sections",
		media: ICON.button,
		content: `<section style="padding:64px 24px">
  <div style="max-width:1000px;margin:0 auto;padding:44px;border-radius:24px;background:linear-gradient(135deg,#0f766e,#0f172a);color:#fff;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between">
    <div>
      <h2 style="font-size:28px;letter-spacing:-.02em;font-weight:700">Ready to plan your next trip?</h2>
      <p style="margin-top:8px;font-size:14px;color:rgba(255,255,255,.82)">Share your dates — we reply with options within one working day.</p>
    </div>
    <a href="#contact" style="display:inline-flex;padding:12px 22px;border-radius:999px;background:#fff;color:#0f172a;font-size:14px;font-weight:600;text-decoration:none">Start planning</a>
  </div>
</section>`
	},
	{
		id: "section-footer",
		label: "Footer",
		category: "Sections",
		media: ICON.text,
		content: `<footer style="padding:30px 24px;border-top:1px solid #e6eaf0">
  <div style="max-width:1160px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;font-size:12.5px;color:#5c6b7a">
    <p>© 2026 Your travel company. All rights reserved.</p>
    <p>Prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`
	},
	{
		id: "basic-heading",
		label: "Heading",
		category: "Basic",
		media: ICON.text,
		content: `<h2 style="padding:16px 24px;font-size:30px;letter-spacing:-.02em;font-weight:700">Section heading</h2>`
	},
	{
		id: "basic-text",
		label: "Text",
		category: "Basic",
		media: ICON.text,
		content: `<p style="padding:8px 24px;max-width:760px;font-size:15px;line-height:1.75;color:#5c6b7a">Write anything here. Double-click the text on the canvas to edit it, or use the Styles panel on the right.</p>`
	},
	{
		id: "basic-button",
		label: "Button",
		category: "Basic",
		media: ICON.button,
		content: `<div style="padding:12px 24px"><a href="#contact" style="display:inline-flex;padding:12px 22px;border-radius:999px;background:#0f766e;color:#fff;font-size:14px;font-weight:600;text-decoration:none">Enquire now</a></div>`
	},
	{
		id: "basic-image",
		label: "Image",
		category: "Basic",
		media: ICON.image,
		content: `<img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=70" alt="Travel" style="width:100%;height:300px;object-fit:cover" />`
	}
];
function BuilderCanvas({ page, packages, forms, companyName, onSave, onPublish, onBack }) {
	const holderRef = (0, import_react.useRef)(null);
	const blocksRef = (0, import_react.useRef)(null);
	const layersRef = (0, import_react.useRef)(null);
	const stylesRef = (0, import_react.useRef)(null);
	const traitsRef = (0, import_react.useRef)(null);
	const editorRef = (0, import_react.useRef)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [dirty, setDirty] = (0, import_react.useState)(false);
	const [device, setDevice] = (0, import_react.useState)("desktop");
	const [leftTab, setLeftTab] = (0, import_react.useState)("blocks");
	const [rightTab, setRightTab] = (0, import_react.useState)("styles");
	const [picker, setPicker] = (0, import_react.useState)(null);
	const [previewDoc, setPreviewDoc] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let disposed = false;
		let editor = null;
		const boot = async () => {
			await Promise.resolve({});
			const mod = await import("../_libs/grapesjs.mjs").then((n) => n.t);
			if (disposed || !holderRef.current) return;
			editor = (mod.default ?? mod).init({
				container: holderRef.current,
				height: "100%",
				width: "auto",
				fromElement: false,
				storageManager: false,
				noticeOnUnload: false,
				assetManager: {
					assets: [],
					upload: false
				},
				canvas: {
					styles: [],
					scripts: []
				},
				deviceManager: { devices: [
					{
						id: "desktop",
						name: "Desktop",
						width: ""
					},
					{
						id: "tablet",
						name: "Tablet",
						width: "820px",
						widthMedia: "992px"
					},
					{
						id: "mobile",
						name: "Mobile",
						width: "390px",
						widthMedia: "600px"
					}
				] },
				blockManager: {
					appendTo: blocksRef.current,
					blocks: BUILDER_BLOCKS
				},
				layerManager: { appendTo: layersRef.current },
				traitManager: { appendTo: traitsRef.current },
				styleManager: { appendTo: stylesRef.current },
				selectorManager: { appendTo: stylesRef.current },
				panels: { defaults: [] }
			});
			editorRef.current = editor;
			const openPickerFor = (comp) => {
				if (!comp) return;
				const attrs = comp.getAttributes() ?? {};
				setPicker({
					kind: comp.get("type") === "trevion-form" ? "form" : "packages",
					comp,
					slugs: String(attrs["data-slugs"] ?? "").split(",").map((entry) => entry.trim()).filter(Boolean),
					form: String(attrs["data-form"] ?? ""),
					title: String(attrs["data-title"] ?? ""),
					subtitle: String(attrs["data-subtitle"] ?? "")
				});
			};
			editor.DomComponents.addType("trevion-packages", {
				isComponent: (el) => Boolean(el?.getAttribute && el.getAttribute("data-trevion") === "packages"),
				model: { defaults: {
					tagName: "div",
					attributes: { "data-trevion": "packages" },
					droppable: false,
					toolbar: [{
						attributes: { title: "Choose packages & popup form" },
						label: "⚙",
						command: (ed) => openPickerFor(ed.getSelected())
					}]
				} }
			});
			editor.DomComponents.addType("trevion-form", {
				isComponent: (el) => Boolean(el?.getAttribute && el.getAttribute("data-trevion") === "form"),
				model: { defaults: {
					tagName: "div",
					attributes: { "data-trevion": "form" },
					droppable: false,
					toolbar: [{
						attributes: { title: "Choose the enquiry form" },
						label: "⚙",
						command: (ed) => openPickerFor(ed.getSelected())
					}]
				} }
			});
			const injectBaseCss = () => {
				try {
					const doc = editor.Canvas.getDocument();
					if (!doc || doc.getElementById("tw-base-css")) return;
					const style = doc.createElement("style");
					style.id = "tw-base-css";
					style.textContent = `${SITE_BASE_CSS}\n:root{--tw-accent:${page.accent || "#0f766e"}}`;
					doc.head.appendChild(style);
					const frameDoc = editor.Canvas.getFrameEl()?.contentDocument;
					if (frameDoc && frameDoc.head && !frameDoc.head.querySelector("link[data-tw-font]")) {
						const link = frameDoc.createElement("link");
						link.rel = "stylesheet";
						link.dataset.twFont = "1";
						link.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";
						frameDoc.head.appendChild(link);
					}
				} catch {}
			};
			editor.on("canvas:frame:load", injectBaseCss);
			injectBaseCss();
			if (page.html?.trim()) editor.setComponents(page.html);
			if (page.css?.trim()) editor.setStyle(page.css);
			let booting = true;
			window.setTimeout(() => {
				booting = false;
				injectBaseCss();
			}, 60);
			editor.on("component:add", (comp) => {
				if (booting) return;
				const type = comp?.get?.("type");
				if (type === "trevion-packages" || type === "trevion-form") {
					const attrs = comp.getAttributes() ?? {};
					if (!(type === "trevion-form" ? Boolean(attrs["data-form"]) : Boolean(attrs["data-slugs"]))) window.setTimeout(() => openPickerFor(comp), 30);
				}
			});
			editor.on("update", () => setDirty(true));
			setLoading(false);
		};
		boot();
		return () => {
			disposed = true;
			try {
				editor?.destroy?.();
			} catch {}
			editorRef.current = null;
		};
	}, []);
	function changeDevice(next) {
		setDevice(next);
		editorRef.current?.setDevice(next);
	}
	function handleSave() {
		const editor = editorRef.current;
		if (!editor) return;
		onSave({
			html: editor.getHtml(),
			css: editor.getCss()
		});
		setDirty(false);
	}
	function handlePublish() {
		const editor = editorRef.current;
		if (!editor) return;
		setDirty(false);
		onPublish({
			html: editor.getHtml(),
			css: editor.getCss()
		}, !page.published);
	}
	function handleBack() {
		if (dirty && !window.confirm("Save kiye bina wapas jaana hai? Changes chale jayenge.")) return;
		onBack();
	}
	function openPackagePicker() {
		const editor = editorRef.current;
		if (!editor) return;
		const existing = editor.getWrapper().find("[data-trevion=\"packages\"]")[0];
		if (!existing) {
			toast.error("Pehle left panel se \"Packages\" block canvas me drag karein.");
			return;
		}
		const attrs = existing.getAttributes() ?? {};
		setPicker({
			kind: "packages",
			comp: existing,
			slugs: String(attrs["data-slugs"] ?? "").split(",").map((entry) => entry.trim()).filter(Boolean),
			form: String(attrs["data-form"] ?? ""),
			title: String(attrs["data-title"] ?? ""),
			subtitle: String(attrs["data-subtitle"] ?? "")
		});
	}
	function applyPicker() {
		const current = picker;
		const editor = editorRef.current;
		if (!current || !editor) return;
		const attributes = {
			"data-trevion": current.kind,
			"data-form": current.form,
			"data-title": current.title,
			"data-subtitle": current.subtitle
		};
		if (current.kind === "packages") {
			attributes["data-slugs"] = current.slugs.join(",");
			const selected = current.slugs.map((slug) => packages.find((pkg) => pkg.slug === slug)).filter((pkg) => Boolean(pkg));
			current.comp.addAttributes(attributes);
			current.comp.components(packagesSectionHtml({
				packages: selected,
				formSlug: current.form,
				title: current.title,
				subtitle: current.subtitle
			}));
		} else {
			current.comp.addAttributes(attributes);
			const form = forms.find((entry) => entry.slug === current.form);
			current.comp.components(`<div class="tw-wrap" style="padding:32px 24px"><p class="tw-empty">${form ? `Enquiry form: ${form.title}` : "No form selected"} — visitors see the live form here.</p></div>`);
		}
		editor.select(current.comp);
		setPicker(null);
		setDirty(true);
	}
	function openPreview() {
		const editor = editorRef.current;
		if (!editor) return;
		const doc = buildBuilderDocument({
			page: {
				...page,
				html: editor.getHtml(),
				css: editor.getCss()
			},
			packages: packages.map((pkg) => ({
				...pkg,
				itinerary: [],
				inclusions: [],
				exclusions: []
			})),
			forms: forms.map((form) => ({
				slug: form.slug,
				title: form.title,
				description: form.description
			})),
			companyName,
			origin: window.location.origin
		});
		setPreviewDoc(doc);
	}
	function togglePickerSlug(slug) {
		setPicker((prev) => {
			if (!prev) return prev;
			const exists = prev.slugs.includes(slug);
			return {
				...prev,
				slugs: exists ? prev.slugs.filter((entry) => entry !== slug) : [...prev.slugs, slug]
			};
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid h-[calc(100vh-150px)] min-h-[620px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[18px] border border-border bg-card",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleBack,
						className: "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-3.5 w-3.5" }), " Pages"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-[13px] font-semibold",
							children: page.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "truncate text-[11px] text-muted-foreground",
							children: [
								"/w/",
								page.orgSlug,
								"/",
								page.slug,
								" · drag & drop builder",
								dirty ? " · unsaved" : ""
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1 rounded-full border border-border p-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => editorRef.current?.UndoManager.undo(),
							title: "Undo",
							className: "grid h-7 w-7 place-items-center rounded-full hover:bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "h-3.5 w-3.5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => editorRef.current?.UndoManager.redo(),
							title: "Redo",
							className: "grid h-7 w-7 place-items-center rounded-full hover:bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, { className: "h-3.5 w-3.5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1 rounded-full border border-border p-0.5",
						children: [
							{
								id: "desktop",
								icon: Monitor
							},
							{
								id: "tablet",
								icon: Tablet
							},
							{
								id: "mobile",
								icon: Smartphone
							}
						].map((entry) => {
							const Icon = entry.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => changeDevice(entry.id),
								title: entry.id,
								className: `grid h-7 w-7 place-items-center rounded-full ${device === entry.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3.5 w-3.5" })
							}, entry.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: openPackagePicker,
						className: "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Boxes, { className: "h-3.5 w-3.5" }), " Packages block"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: openPreview,
						className: "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), " Preview"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleSave,
						className: "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-3.5 w-3.5" }), " Save"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handlePublish,
						className: "inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-3.5 w-3.5" }),
							" ",
							page.published ? "Unpublish" : "Publish"
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid min-h-0 grid-cols-[224px_minmax(0,1fr)_264px]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "flex min-h-0 flex-col border-r border-border",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 gap-1 border-b border-border p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setLeftTab("blocks"),
									className: `flex-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${leftTab === "blocks" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`,
									children: "Blocks"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setLeftTab("layers"),
									className: `inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${leftTab === "layers" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "h-3 w-3" }), " Layers"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-h-0 flex-1 overflow-y-auto p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									ref: blocksRef,
									className: leftTab === "blocks" ? "" : "hidden"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									ref: layersRef,
									className: leftTab === "layers" ? "" : "hidden"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "shrink-0 border-t border-border p-2 text-[10.5px] leading-relaxed text-muted-foreground",
								children: "Tip: drop \"Packages\" and choose which active packages show; the popup form is picked in the same step."
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative min-h-0 bg-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: holderRef,
							className: "h-full w-full"
						}), loading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute inset-0 grid place-items-center bg-slate-100 text-slate-500",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-[12.5px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }), " Builder load ho raha hai…"]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "flex min-h-0 flex-col border-l border-border",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex shrink-0 gap-1 border-b border-border p-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setRightTab("styles"),
								className: `flex-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${rightTab === "styles" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`,
								children: "Styles"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setRightTab("settings"),
								className: `flex-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${rightTab === "settings" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`,
								children: "Settings"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-h-0 flex-1 overflow-y-auto p-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								ref: stylesRef,
								className: rightTab === "styles" ? "" : "hidden"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								ref: traitsRef,
								className: rightTab === "settings" ? "" : "hidden"
							})]
						})]
					})
				]
			}),
			picker && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-[60] grid place-items-center bg-slate-950/60 p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3 border-b border-border px-5 py-3.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[13.5px] font-semibold",
								children: picker.kind === "packages" ? "Packages block" : "Enquiry form block"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11.5px] text-muted-foreground",
								children: picker.kind === "packages" ? "Kaunse active packages dikhein aur popup me kaunsa form khule." : "Is section me kaunsa published form dikhe."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setPicker(null),
								className: "rounded-full p-1.5 text-muted-foreground hover:bg-muted",
								"aria-label": "Close",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 py-4",
							children: [picker.kind === "packages" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
									children: [
										"Active packages (",
										packages.length,
										")"
									]
								}),
								packages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-xl border border-dashed border-border bg-muted/30 p-4 text-[12.5px] text-muted-foreground",
									children: "Koi active web package nahi hai. Pehle Packages → Web Packages me package publish karein."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "max-h-[220px] space-y-1.5 overflow-y-auto",
									children: packages.map((pkg) => {
										const index = picker.slugs.indexOf(pkg.slug);
										const selected = index >= 0;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => togglePickerSlug(pkg.slug),
											className: `flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left ${selected ? "border-primary/50 bg-primary/5" : "border-border hover:border-primary/30"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"}`,
												children: index + 1
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block truncate text-[12.5px] font-medium",
													children: pkg.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "block truncate text-[11px] text-muted-foreground",
													children: [
														pkg.destination,
														" · ",
														pkg.duration,
														" · ",
														formatInr(pkg.price)
													]
												})]
											})]
										}) }, pkg.slug);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
										children: "Popup form (package click par)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: picker.form,
										onChange: (event) => setPicker((prev) => prev ? {
											...prev,
											form: event.target.value
										} : prev),
										className: "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "No form"
										}), forms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: form.slug,
											children: form.title
										}, form.id))]
									})]
								})
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
								children: "Published form"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: picker.form,
								onChange: (event) => setPicker((prev) => prev ? {
									...prev,
									form: event.target.value
								} : prev),
								className: "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "No form"
								}), forms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: form.slug,
									children: [
										form.title,
										" — /",
										form.slug
									]
								}, form.id))]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 grid gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
									children: "Section heading"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: picker.title,
									onChange: (event) => setPicker((prev) => prev ? {
										...prev,
										title: event.target.value
									} : prev),
									placeholder: picker.kind === "packages" ? "Our travel packages" : "Enquire now",
									className: "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
									children: "Sub text"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: picker.subtitle,
									onChange: (event) => setPicker((prev) => prev ? {
										...prev,
										subtitle: event.target.value
									} : prev),
									placeholder: "Optional one-line intro",
									className: "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60"
								})] })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 border-t border-border px-5 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setPicker(null),
								className: "rounded-full border border-border px-4 py-2 text-[12.5px] font-medium hover:bg-muted",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: applyPicker,
								className: "rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90",
								children: "Apply to block"
							})]
						})
					]
				})
			}),
			previewDoc !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-[60] flex flex-col bg-slate-900/70 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-t-xl bg-white px-4 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5" }), " Preview — live packages & forms included"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setPreviewDoc(null),
						className: "rounded-full border border-slate-300 px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-100",
						children: "Close preview"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
					title: "Builder preview",
					srcDoc: previewDoc,
					className: "mx-auto h-full w-full max-w-6xl flex-1 rounded-b-xl border-0 bg-white"
				})]
			})
		]
	});
}
var PACKAGES_SLOT = `<div data-trevion="packages"></div>`;
var FORM_SLOT = `<div data-trevion="form"></div>`;
var WEBSITE_TEMPLATES = [
	{
		id: "horizon",
		name: "Horizon",
		tagline: "Bold hero + package grid",
		description: "Deep teal hero, three-card package grid, about strip and a contact form. Best for agencies selling fixed itineraries.",
		swatch: ["#0f766e", "#0f172a"],
		simple: {
			headline: "Holidays planned by people who actually travel",
			subheadline: "Pick a package, tell us your dates and our travel desk sends a personalised plan with flights, hotels and transfers included.",
			about: "We have been designing holidays for Indian families for over a decade — from weekend escapes to multi-country journeys. Every itinerary is handled end to end by a dedicated consultant.",
			accent: "#0f766e",
			heroImage: ""
		},
		builder: {
			css: `.hzn-nav{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.9);border-bottom:1px solid var(--tw-line);backdrop-filter:blur(10px)}
.hzn-nav-in{display:flex;align-items:center;justify-content:space-between;gap:18px;padding-top:14px;padding-bottom:14px}
.hzn-brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15.5px;letter-spacing:-.01em}
.hzn-logo{display:grid;place-items:center;width:34px;height:34px;border-radius:999px;background:var(--tw-accent);color:#fff;font-size:14px;font-weight:700}
.hzn-links{display:flex;align-items:center;gap:24px;font-size:13.5px;font-weight:500;color:var(--tw-muted)}
.hzn-links a:hover{color:var(--tw-ink)}
.hzn-hero{position:relative;overflow:hidden;padding:104px 0 96px;background:linear-gradient(135deg,#0f766e 0%,#0b1220 100%);color:#fff}
.hzn-hero::after{content:"";position:absolute;right:-120px;top:-120px;width:420px;height:420px;border-radius:50%;background:rgba(255,255,255,.08)}
.hzn-hero-in{position:relative;max-width:760px}
.hzn-hero .tw-eyebrow{color:rgba(255,255,255,.72)}
.hzn-hero h1{margin-top:16px;font-size:54px;line-height:1.06;letter-spacing:-.035em;font-weight:700}
.hzn-hero p{margin-top:20px;max-width:600px;font-size:16.5px;line-height:1.65;color:rgba(255,255,255,.85)}
.hzn-hero-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.hzn-hero .tw-btn{background:#fff;color:#0f172a}
.hzn-hero .tw-btn-ghost{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.45)}
.hzn-trust{display:flex;flex-wrap:wrap;gap:34px;margin-top:56px}
.hzn-trust div{display:flex;flex-direction:column}
.hzn-trust strong{font-size:22px;font-weight:700;letter-spacing:-.02em}
.hzn-trust span{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.65)}
.hzn-about{padding:80px 0;border-bottom:1px solid var(--tw-line)}
.hzn-about-in{display:grid;gap:40px;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:center}
.hzn-about h2{font-size:34px;line-height:1.14;letter-spacing:-.025em;font-weight:700;margin-top:10px}
.hzn-about p{margin-top:14px;font-size:14.5px;line-height:1.75;color:var(--tw-muted)}
.hzn-points{display:grid;gap:14px;margin-top:24px}
.hzn-points li{display:flex;gap:10px;font-size:13.5px;color:#334155}
.hzn-tick{display:grid;place-items:center;flex:0 0 20px;width:20px;height:20px;border-radius:999px;background:var(--tw-accent);color:#fff;font-size:11px;font-weight:700}
.hzn-about-card{padding:30px;border-radius:22px;background:var(--tw-soft);border:1px solid var(--tw-line)}
.hzn-about-card h3{font-size:17px;font-weight:650}
.hzn-about-card p{font-size:13.5px;margin-top:8px}
.hzn-foot{padding:34px 0;border-top:1px solid var(--tw-line)}
.hzn-foot-in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--tw-muted)}
@media(max-width:900px){.hzn-about-in{grid-template-columns:1fr}.hzn-hero h1{font-size:38px}.hzn-links{display:none}}`,
			html: `<header class="hzn-nav">
  <div class="tw-wrap hzn-nav-in">
    <a class="hzn-brand" href="#top"><span class="hzn-logo">H</span><span>{{company}}</span></a>
    <nav class="hzn-links"><a href="#packages">Packages</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
    <a class="tw-btn" href="#packages">Plan my trip</a>
  </div>
</header>
<section class="hzn-hero" id="top">
  <div class="tw-wrap hzn-hero-in">
    <p class="tw-eyebrow">{{company}}</p>
    <h1>Holidays planned by people who actually travel</h1>
    <p>Pick a package, tell us your dates and our travel desk sends a personalised plan with flights, hotels and transfers included.</p>
    <div class="hzn-hero-actions">
      <a class="tw-btn" href="#packages">Browse packages</a>
      <a class="tw-btn tw-btn-ghost" href="#contact">Talk to an expert</a>
    </div>
    <div class="hzn-trust">
      <div><strong>12+</strong><span>Years planning</span></div>
      <div><strong>18k</strong><span>Travellers</span></div>
      <div><strong>4.8/5</strong><span>Average rating</span></div>
    </div>
  </div>
</section>
${PACKAGES_SLOT}
<section class="hzn-about" id="about">
  <div class="tw-wrap hzn-about-in">
    <div>
      <p class="tw-eyebrow">Why {{company}}</p>
      <h2>One consultant. One plan. Zero guesswork.</h2>
      <p>We have been designing holidays for Indian families for over a decade — from weekend escapes to multi-country journeys. Every itinerary is handled end to end by a dedicated consultant.</p>
      <ul class="hzn-points">
        <li><span class="hzn-tick">✓</span><span>Handpicked hotels and vetted local partners</span></li>
        <li><span class="hzn-tick">✓</span><span>Transparent pricing with no hidden charges</span></li>
        <li><span class="hzn-tick">✓</span><span>On-trip support on WhatsApp, 24×7</span></li>
      </ul>
    </div>
    <div class="hzn-about-card">
      <h3>Not sure which package fits?</h3>
      <p>Share your travel dates, budget and the kind of holiday you want. We will come back with two or three options that actually work.</p>
      <a class="tw-btn" href="#contact" style="margin-top:18px">Get a free plan</a>
    </div>
  </div>
</section>
${FORM_SLOT}
<footer class="hzn-foot">
  <div class="tw-wrap hzn-foot-in">
    <p>© {{year}} {{company}}. All rights reserved.</p>
    <p>Packages and prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`
		}
	},
	{
		id: "saffron",
		name: "Saffron",
		tagline: "Warm editorial layout",
		description: "Cream and terracotta palette with a centred headline, image band and a soft package grid. Best for boutique and honeymoon specialists.",
		swatch: ["#b45309", "#fdf6ec"],
		simple: {
			headline: "Slow travel, thoughtfully planned",
			subheadline: "Small-group journeys and private escapes designed around the way you like to travel — never a rushed checklist.",
			about: "We are a small team of travel designers who believe the best holidays leave room to breathe. Tell us what you love and we will build the itinerary around it.",
			accent: "#b45309",
			heroImage: ""
		},
		builder: {
			css: `.sf-nav{padding:22px 0;border-bottom:1px solid #f0e3d3;background:#fffdf9}
.sf-nav-in{display:flex;align-items:center;justify-content:space-between;gap:16px}
.sf-brand{display:flex;align-items:baseline;gap:9px;font-weight:700;font-size:16px;letter-spacing:-.01em}
.sf-brand span{font-size:10.5px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--tw-accent)}
.sf-links{display:flex;gap:22px;font-size:13px;color:#7c6a58}
.sf-hero{padding:92px 0 64px;background:linear-gradient(180deg,#fdf6ec 0%,#fffdf9 100%);text-align:center}
.sf-hero .tw-eyebrow{color:#a16207}
.sf-hero h1{max-width:860px;margin:18px auto 0;font-size:56px;line-height:1.04;letter-spacing:-.04em;font-weight:600;font-family:Georgia,"Times New Roman",serif;color:#2a1d10}
.sf-hero p{max-width:620px;margin:22px auto 0;font-size:16px;line-height:1.7;color:#7c6a58}
.sf-hero-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:30px}
.sf-band{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#f0e3d3}
.sf-band div{display:grid;place-items:center;gap:4px;padding:26px 16px;background:#fffdf9;text-align:center}
.sf-band strong{font-size:20px;font-weight:600;color:#2a1d10}
.sf-band span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#a08a72}
.sf-note{padding:64px 0;background:#fffdf9}
.sf-note-in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:44px;align-items:center}
.sf-note h2{font-size:32px;line-height:1.16;letter-spacing:-.02em;font-family:Georgia,"Times New Roman",serif;font-weight:600;color:#2a1d10}
.sf-note p{margin-top:14px;font-size:14.5px;line-height:1.75;color:#7c6a58}
.sf-quote{padding:34px;border-radius:20px;background:#fdf6ec;border:1px solid #f0e3d3;font-family:Georgia,serif;font-size:17px;line-height:1.7;color:#3f2d1a}
.sf-foot{padding:32px 0;border-top:1px solid #f0e3d3;background:#fffdf9}
.sf-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:12px;color:#a08a72}
@media(max-width:880px){.sf-hero h1{font-size:38px}.sf-note-in{grid-template-columns:1fr}.sf-links{display:none}.sf-band{grid-template-columns:1fr}}`,
			html: `<header class="sf-nav">
  <div class="tw-wrap sf-nav-in">
    <div class="sf-brand">{{company}} <span>Travel studio</span></div>
    <nav class="sf-links"><a href="#packages">Journeys</a><a href="#about">Our approach</a><a href="#contact">Enquire</a></nav>
    <a class="tw-btn" href="#packages">See journeys</a>
  </div>
</header>
<section class="sf-hero" id="top">
  <div class="tw-wrap">
    <p class="tw-eyebrow">Small group &amp; private journeys</p>
    <h1>Slow travel, thoughtfully planned</h1>
    <p>Small-group journeys and private escapes designed around the way you like to travel — never a rushed checklist.</p>
    <div class="sf-hero-actions">
      <a class="tw-btn" href="#packages">Explore journeys</a>
      <a class="tw-btn tw-btn-ghost" href="#contact">Ask a question</a>
    </div>
  </div>
</section>
<div class="sf-band">
  <div><strong>Private</strong><span>Just your group</span></div>
  <div><strong>Curated</strong><span>Stays we have stayed in</span></div>
  <div><strong>Supported</strong><span>On-trip concierge</span></div>
</div>
${PACKAGES_SLOT}
<section class="sf-note" id="about">
  <div class="tw-wrap sf-note-in">
    <div>
      <p class="tw-eyebrow">Our approach</p>
      <h2>Fewer places, longer stays</h2>
      <p>We are a small team of travel designers who believe the best holidays leave room to breathe. Tell us what you love and we will build the itinerary around it.</p>
      <p>Every journey is capped in size so local guides, drivers and hosts have time for you.</p>
    </div>
    <div class="sf-quote">“We changed our plans twice before booking. Nobody made us feel like a nuisance — the itinerary that came back was exactly our pace.”<br /><strong style="display:block;margin-top:14px;font-size:13px;font-style:normal">— A travel family, Bengaluru</strong></div>
  </div>
</section>
${FORM_SLOT}
<footer class="sf-foot">
  <div class="tw-wrap sf-foot-in">
    <p>© {{year}} {{company}}. All rights reserved.</p>
    <p>Prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`
		}
	},
	{
		id: "coastal",
		name: "Coastal",
		tagline: "Clean, cool, conversion first",
		description: "Navy split hero with a quick-enquiry card beside it, then packages and contact. Best for beach and international holidays.",
		swatch: ["#1d4ed8", "#0b1b3a"],
		simple: {
			headline: "Beach days, sorted",
			subheadline: "Curated coastal holidays with flights, beachfront stays and airport transfers — everything booked in one place.",
			about: "From Goa weekends to Maldives honeymoons, we build coastal holidays with stays we personally check and transfers that actually show up.",
			accent: "#1d4ed8",
			heroImage: ""
		},
		builder: {
			css: `.co-nav{padding:18px 0;background:#0b1b3a;color:#fff}
.co-nav-in{display:flex;align-items:center;justify-content:space-between;gap:16px}
.co-brand{font-weight:700;font-size:15.5px;letter-spacing:-.01em}
.co-links{display:flex;gap:22px;font-size:13px;color:rgba(255,255,255,.7)}
.co-links a:hover{color:#fff}
.co-hero{padding:76px 0;background:radial-gradient(1200px 420px at 80% -10%,#1e40af 0%,#0b1b3a 60%);color:#fff}
.co-hero-in{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:52px;align-items:center}
.co-hero .tw-eyebrow{color:#93c5fd}
.co-hero h1{margin-top:14px;font-size:50px;line-height:1.06;letter-spacing:-.035em;font-weight:700}
.co-hero p{margin-top:18px;max-width:520px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.8)}
.co-hero-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.co-hero .tw-btn-ghost{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.28);color:#fff}
.co-card{padding:26px;border-radius:20px;background:#fff;color:#0f172a;box-shadow:0 24px 60px rgba(3,10,28,.45)}
.co-card h3{font-size:16px;font-weight:650}
.co-card p{margin-top:6px;font-size:12.5px;color:#64748b}
.co-rows{display:grid;gap:10px;margin-top:16px}
.co-rows li{display:flex;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px dashed var(--tw-line);font-size:12.5px;color:#475569}
.co-rows strong{font-weight:600;color:#0f172a}
.co-strip{padding:64px 0;background:#f8fafc;border-bottom:1px solid var(--tw-line)}
.co-strip-in{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.co-strip h3{font-size:15px;font-weight:650;margin-top:10px}
.co-strip p{margin-top:6px;font-size:13px;color:var(--tw-muted)}
.co-ico{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#e0e7ff;color:#1d4ed8;font-size:16px;font-weight:700}
.co-foot{padding:28px 0;background:#0b1b3a;color:rgba(255,255,255,.65)}
.co-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:12px}
@media(max-width:900px){.co-hero-in{grid-template-columns:1fr}.co-hero h1{font-size:36px}.co-strip-in{grid-template-columns:1fr}.co-links{display:none}}`,
			html: `<header class="co-nav">
  <div class="tw-wrap co-nav-in">
    <div class="co-brand">{{company}}</div>
    <nav class="co-links"><a href="#packages">Holidays</a><a href="#why">Why us</a><a href="#contact">Contact</a></nav>
    <a class="tw-btn" href="#packages">Get a quote</a>
  </div>
</header>
<section class="co-hero" id="top">
  <div class="tw-wrap co-hero-in">
    <div>
      <p class="tw-eyebrow">Coastal holidays</p>
      <h1>Beach days, sorted</h1>
      <p>Curated coastal holidays with flights, beachfront stays and airport transfers — everything booked in one place.</p>
      <div class="co-hero-actions">
        <a class="tw-btn" href="#packages">See packages</a>
        <a class="tw-btn tw-btn-ghost" href="#contact">Talk to us</a>
      </div>
    </div>
    <div class="co-card">
      <h3>Quick enquiry</h3>
      <p>Tell us the dates — we reply within a working day.</p>
      <ul class="co-rows">
        <li><span>Flights</span><strong>Included</strong></li>
        <li><span>Beachfront stay</span><strong>Handpicked</strong></li>
        <li><span>Transfers</span><strong>Private</strong></li>
        <li><span>Support</span><strong>24×7 on WhatsApp</strong></li>
      </ul>
      <a class="tw-btn" href="#contact" style="width:100%;margin-top:18px">Start my plan</a>
    </div>
  </div>
</section>
<section class="co-strip" id="why">
  <div class="tw-wrap co-strip-in">
    <div><span class="co-ico">✓</span><h3>Stays we have checked</h3><p>We only sell beachfront properties we have personally inspected.</p></div>
    <div><span class="co-ico">↺</span><h3>Free date changes</h3><p>Plans move. Reschedule once at no extra planning fee.</p></div>
    <div><span class="co-ico">₹</span><h3>One transparent price</h3><p>Flights, stay, transfers and taxes quoted together.</p></div>
  </div>
</section>
${PACKAGES_SLOT}
${FORM_SLOT}
<footer class="co-foot">
  <div class="tw-wrap co-foot-in">
    <p>© {{year}} {{company}}. All rights reserved.</p>
    <p>Prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`
		}
	}
];
var BLANK_TEMPLATE = {
	id: "blank",
	name: "Blank canvas",
	tagline: "Start from scratch",
	description: "An empty canvas with a simple hero. Drag sections from the left panel and drop packages or forms wherever you want them.",
	swatch: ["#0f172a", "#e2e8f0"],
	simple: {
		headline: "Holidays planned by people who travel",
		subheadline: "Pick a package, tell us your dates and our travel desk will send a personalised plan.",
		about: "",
		accent: "#0f766e",
		heroImage: ""
	},
	builder: {
		css: `.bl-hero{padding:96px 0;background:linear-gradient(135deg,#0f766e 0%,#0f172a 100%);color:#fff}
.bl-hero-in{max-width:720px}
.bl-hero h1{margin-top:14px;font-size:48px;line-height:1.08;letter-spacing:-.03em;font-weight:700}
.bl-hero p{margin-top:18px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.85)}
.bl-hero .tw-eyebrow{color:rgba(255,255,255,.7)}`,
		html: `<section class="bl-hero" id="top">
  <div class="tw-wrap bl-hero-in">
    <p class="tw-eyebrow">Welcome</p>
    <h1>Your headline goes here</h1>
    <p>Add your own headline and intro, then drag sections from the left panel. Drop the Packages block anywhere to show your live web packages.</p>
  </div>
</section>`
	}
};
function templateById(id) {
	return WEBSITE_TEMPLATES.find((entry) => entry.id === id);
}
/** Replaces the few dynamic tokens a template may use. */
function applyTemplateTokens(html, companyName) {
	return html.replace(/\{\{company\}\}/g, companyName || "Your travel company").replace(/\{\{year\}\}/g, String((/* @__PURE__ */ new Date()).getFullYear()));
}
function pageFromTemplate(page, template) {
	return {
		...page,
		templateId: template.id,
		headline: template.simple.headline,
		subheadline: template.simple.subheadline,
		about: template.simple.about,
		accent: template.simple.accent,
		heroImage: template.simple.heroImage,
		html: applyTemplateTokens(template.builder.html, page.companyName),
		css: `:root{--tw-accent:${template.simple.accent}}\n${template.builder.css}`
	};
}
/**
* Website Builder — landing pages that actually publish.
*
* Flow:
*   1. "New landing page" asks for a name and a template.
*        · template selected → "Install in builder" or "Customer template (simple form)"
*        · no template       → "Create landing page" (opens the blank canvas)
*   2. Builder mode  → GrapesJS drag & drop. Drag the "Packages" block and a
*      popup asks which active packages to show and which form opens inside
*      the package details popup.
*      Simple mode   → guided form: content fields, package order, popup form.
*   3. Publish → `/w/<orgSlug>/<slug>` goes live.
*
* Pages live in the `crmWebsite` org dataset, so every teammate sees the same
* list and the public endpoint can read it without a migration.
*/
var inputCls = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/15";
function Label({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
		className: "mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
		children
	});
}
function WebsiteBuilderTab() {
	const [pages, setPages] = usePersistentValue("/website", "pages", []);
	const [webPackages] = usePersistentValue("/inventory", "webPackages", WEB_PACKAGES);
	const [tourPackages] = usePersistentValue("/inventory", "tourPackages", TOUR_PACKAGES);
	const [forms] = usePersistentValue("/forms", "forms", []);
	const orgQuery = useCurrentOrganization();
	const orgSlug = String(orgQuery.data?.["slug"] ?? "");
	const companyName = String(orgQuery.data?.["name"] ?? "Your travel company");
	const [draft, setDraft] = (0, import_react.useState)(null);
	const [previewOpen, setPreviewOpen] = (0, import_react.useState)(false);
	const [search, setSearch] = (0, import_react.useState)("");
	const [newOpen, setNewOpen] = (0, import_react.useState)(false);
	const [newName, setNewName] = (0, import_react.useState)("");
	const [newTemplate, setNewTemplate] = (0, import_react.useState)("");
	const dragIndex = (0, import_react.useRef)(null);
	const origin = typeof window === "undefined" ? "" : window.location.origin;
	const activePackages = (0, import_react.useMemo)(() => webPackages.filter((pkg) => pkg.published), [webPackages]);
	const liveForms = (0, import_react.useMemo)(() => forms.filter((form) => form.published), [forms]);
	const filteredPages = (0, import_react.useMemo)(() => pages.filter((page) => !search || `${page.name} ${page.slug} ${page.headline}`.toLowerCase().includes(search.toLowerCase())), [pages, search]);
	const publishedCount = pages.filter((page) => page.published).length;
	function openNewDialog() {
		if (!orgSlug) {
			toast.error("Workspace load ho raha hai — ek second baad try karein.");
			return;
		}
		setNewName(`Landing page ${pages.length + 1}`);
		setNewTemplate("");
		setNewOpen(true);
	}
	function createPage(templateId, mode) {
		const template = templateById(templateId) ?? BLANK_TEMPLATE;
		const base = newWebsitePage(orgSlug, companyName);
		const name = newName.trim() || base.name;
		const withTemplate = pageFromTemplate(base, template);
		const page = {
			...withTemplate,
			name,
			slug: uniqueSlug(slugify(name), new Set(pages.map((entry) => entry.slug))),
			mode,
			html: mode === "builder" ? withTemplate.html ?? "" : "",
			css: mode === "builder" ? withTemplate.css ?? "" : ""
		};
		if (mode === "builder" && liveForms[0] && page.html) {
			page.html = page.html.replace("<div data-trevion=\"form\"></div>", `<div data-trevion="form" data-form="${liveForms[0].slug}"></div>`);
			page.contactFormSlugs = [liveForms[0].slug];
		}
		setDraft(page);
		setNewOpen(false);
		toast.success(mode === "builder" ? `${template.name} template canvas me install ho gaya` : `${template.name} template ke saath simple editor khul gaya`);
	}
	function startEdit(page) {
		setDraft({
			...page,
			packageSlugs: [...page.packageSlugs],
			contactFormSlugs: [...page.contactFormSlugs]
		});
	}
	function patch(update) {
		setDraft((prev) => prev ? {
			...prev,
			...update
		} : prev);
	}
	function commit(extra, publish) {
		if (!draft) return null;
		const merged = {
			...draft,
			...extra
		};
		if (!merged.name.trim()) {
			toast.error("Page ka naam likhein.");
			return null;
		}
		const slug = slugify(merged.slug || merged.name);
		if (pages.some((page) => page.slug === slug && page.id !== merged.id)) {
			toast.error(`Slug "/w/${orgSlug}/${slug}" already kisi page ka hai.`);
			return null;
		}
		const final = {
			...merged,
			slug,
			orgSlug: merged.orgSlug || orgSlug,
			companyName: merged.companyName || companyName,
			published: publish ?? merged.published,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		setPages((prev) => prev.some((page) => page.id === final.id) ? prev.map((page) => page.id === final.id ? final : page) : [final, ...prev]);
		setDraft(final);
		return final;
	}
	function saveDraft(publish) {
		const final = commit(void 0, publish);
		if (!final) return;
		toast.success(final.published ? `"${final.name}" saved & live` : `"${final.name}" saved as draft`);
	}
	/** Keeps the page-level package/form lists in sync with the canvas blocks. */
	function canvasPatch(content) {
		const refs = collectCanvasRefs(content.html);
		return {
			...content,
			packageSlugs: refs.packageSlugs,
			contactFormSlugs: refs.formSlugs,
			packageFormSlug: refs.packageFormSlug ?? draft?.packageFormSlug ?? null
		};
	}
	function saveCanvas(content) {
		const final = commit(canvasPatch(content));
		if (!final) return;
		toast.success(final.published ? `"${final.name}" updated — live` : `"${final.name}" saved as draft`);
	}
	function publishCanvas(content, published) {
		const final = commit(canvasPatch(content), published);
		if (!final) return;
		toast.success(published ? `"${final.name}" live hai — /w/${final.orgSlug}/${final.slug}` : `"${final.name}" unpublish ho gaya`);
	}
	function switchToBuilder() {
		if (!draft) return;
		const template = templateById(draft.templateId) ?? BLANK_TEMPLATE;
		patch({
			mode: "builder",
			html: draft.html?.trim() ? draft.html : applyTemplateTokens(template.builder.html, companyName),
			css: draft.css?.trim() ? draft.css : `:root{--tw-accent:${draft.accent}}\n${template.builder.css}`
		});
	}
	function removePage(page) {
		if (!window.confirm(`"${page.name}" delete karein? Public link band ho jayega.`)) return;
		setPages((prev) => prev.filter((entry) => entry.id !== page.id));
		if (draft?.id === page.id) setDraft(null);
		toast.success(`"${page.name}" deleted`);
	}
	async function copyLink(page) {
		const url = `${window.location.origin}${pagePublicPath(page)}`;
		try {
			await navigator.clipboard.writeText(url);
			toast.success("Public link copied");
		} catch {
			toast.error(`Copy nahi hua — link: ${url}`);
		}
	}
	function selectedPackage(slug) {
		return activePackages.find((pkg) => pkg.slug === slug);
	}
	function addPackage(slug) {
		if (!draft || draft.packageSlugs.includes(slug)) return;
		patch({ packageSlugs: [...draft.packageSlugs, slug] });
	}
	function removePackage(slug) {
		if (!draft) return;
		patch({ packageSlugs: draft.packageSlugs.filter((entry) => entry !== slug) });
	}
	function reorderPackage(from, to) {
		if (!draft || from === to) return;
		const next = [...draft.packageSlugs];
		const [moved] = next.splice(from, 1);
		if (moved === void 0) return;
		next.splice(to, 0, moved);
		patch({ packageSlugs: next });
	}
	function addContactForm(slug) {
		if (!draft || !slug || draft.contactFormSlugs.includes(slug)) return;
		patch({ contactFormSlugs: [...draft.contactFormSlugs, slug] });
	}
	function removeContactForm(slug) {
		if (!draft) return;
		patch({ contactFormSlugs: draft.contactFormSlugs.filter((entry) => entry !== slug) });
	}
	const previewPackages = (0, import_react.useMemo)(() => {
		if (!draft) return [];
		return draft.packageSlugs.map((slug) => activePackages.find((pkg) => pkg.slug === slug)).filter((pkg) => Boolean(pkg)).map((pkg) => {
			const tour = pkg.tourPackageId ? tourPackages.find((entry) => entry.id === pkg.tourPackageId) : void 0;
			return {
				...pkg,
				...tour ? {
					tourName: tour.name,
					itinerary: tour.itinerary ?? [],
					inclusions: tour.inclusions ?? [],
					exclusions: tour.exclusions ?? []
				} : {}
			};
		});
	}, [
		draft,
		activePackages,
		tourPackages
	]);
	const previewForms = (0, import_react.useMemo)(() => {
		if (!draft) return [];
		return [...draft.packageFormSlug ? [draft.packageFormSlug] : [], ...draft.contactFormSlugs].map((slug) => liveForms.find((form) => form.slug === slug)).filter((form) => Boolean(form)).map((form) => ({
			slug: form.slug,
			title: form.title,
			description: form.description
		}));
	}, [draft, liveForms]);
	if (draft && draft.mode === "builder") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BuilderCanvas, {
		page: draft,
		packages: activePackages,
		forms: liveForms,
		companyName,
		onSave: saveCanvas,
		onPublish: publishCanvas,
		onBack: () => setDraft(null)
	});
	if (!draft) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Website builder",
			subtitle: "Templates install karein ya khaali canvas se shuru karein, packages drag & drop karein, popup form jodiye — publish karte hi public link live ho jaata hai.",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: openNewDialog,
				className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:bg-primary/90",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), " New landing page"]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Landing pages",
					value: pages.length,
					tone: "blue",
					sub: "Is workspace me",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Live",
					value: publishedCount,
					tone: "green",
					sub: "Public links",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active packages",
					value: activePackages.length,
					tone: "violet",
					sub: "Web Packages me published",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Boxes, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Live forms",
					value: liveForms.length,
					tone: "orange",
					sub: "Form Builder se",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "h-4 w-4" })
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 grid gap-2 rounded-[16px] border border-border/70 bg-card p-4 text-[12.5px] text-muted-foreground sm:grid-cols-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-semibold text-foreground",
					children: "1."
				}), " Packages → Web Packages me package bana kar \"Publish\" karein."] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-semibold text-foreground",
					children: "2."
				}), " Template install karein, phir canvas par drag & drop se design karein."] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-semibold text-foreground",
					children: "3."
				}), " Packages block drop karte hi popup form chunein aur publish karein."] })
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mb-3 flex flex-wrap items-center gap-2",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search pages…",
				value: search,
				onChange: setSearch
			})
		}),
		filteredPages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[20px] border border-dashed border-border bg-card p-10 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutTemplate, { className: "mx-auto h-7 w-7 text-muted-foreground" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm font-medium",
					children: "Abhi koi landing page nahi hai"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-[12.5px] text-muted-foreground",
					children: "\"New landing page\" se shuru karein — template install karein ya khaali canvas se banayein."
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3",
			children: filteredPages.map((page) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-3 rounded-[18px] border border-border/70 bg-card p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-semibold",
								children: page.name
							}),
							page.published ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "green",
								children: "Live"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "gray",
								children: "Draft"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "blue",
								children: page.mode === "builder" ? "Drag & drop" : "Simple"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 truncate text-[11.5px] text-muted-foreground",
						children: [
							"/w/",
							page.orgSlug,
							"/",
							page.slug,
							" · ",
							page.packageSlugs.length,
							" packages ·",
							" ",
							page.packageFormSlug ? "popup form set" : "no popup form"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => startEdit(page),
							className: "rounded-full border border-border px-3 py-1.5 text-[12px] font-medium hover:bg-muted",
							children: page.mode === "builder" ? "Edit in builder" : "Edit"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => void copyLink(page),
							className: "rounded-full border border-border px-3 py-1.5 text-[12px] font-medium hover:bg-muted",
							children: "Copy link"
						}),
						page.published && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: pagePublicPath(page),
							target: "_blank",
							rel: "noreferrer",
							className: "rounded-full border border-border px-3 py-1.5 text-[12px] font-medium hover:bg-muted",
							children: "Open"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => removePage(page),
							className: "rounded-full border border-border px-3 py-1.5 text-[12px] font-medium text-destructive hover:bg-destructive/10",
							children: "Delete"
						})
					]
				})]
			}, page.id))
		}),
		newOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 z-[60] overflow-y-auto bg-slate-950/60 p-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto my-8 w-full max-w-3xl rounded-2xl border border-border bg-card shadow-2xl",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3 border-b border-border px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[15px] font-semibold",
							children: "New landing page"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-[12px] text-muted-foreground",
							children: "Naam dijiye, template chunein — phir builder me install karein ya simple form se bharein."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setNewOpen(false),
							className: "rounded-full p-1.5 text-muted-foreground hover:bg-muted",
							"aria-label": "Close",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 py-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Page name" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								autoFocus: true,
								className: inputCls,
								value: newName,
								onChange: (event) => setNewName(event.target.value),
								placeholder: "Goa summer campaign"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1.5 text-[11.5px] text-muted-foreground",
								children: [
									"URL: /w/",
									orgSlug || "org",
									"/",
									slugify(newName) || "page"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-2 mt-5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
								children: "Template (optional)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid gap-2.5 sm:grid-cols-2",
								children: WEBSITE_TEMPLATES.map((template) => {
									const active = newTemplate === template.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setNewTemplate(active ? "" : template.id),
										className: `rounded-xl border p-3 text-left transition-colors ${active ? "border-primary/60 bg-primary/5 ring-2 ring-primary/15" : "border-border hover:border-primary/40"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "h-9 w-9 shrink-0 rounded-lg border border-border/60",
													style: { background: `linear-gradient(135deg, ${template.swatch[0]} 0%, ${template.swatch[1]} 100%)` }
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "truncate text-[12.5px] font-semibold",
														children: template.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "truncate text-[11px] text-muted-foreground",
														children: template.tagline
													})]
												}),
												active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "ml-auto grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3" })
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-[11.5px] leading-relaxed text-muted-foreground",
											children: template.description
										})]
									}, template.id);
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setNewOpen(false),
							className: "rounded-full border border-border px-4 py-2 text-[12.5px] font-medium hover:bg-muted",
							children: "Cancel"
						}), newTemplate ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => createPage(newTemplate, "simple"),
							className: "inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-[12.5px] font-medium hover:bg-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutTemplate, { className: "h-3.5 w-3.5" }), " Customer template — simple"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => createPage(newTemplate, "builder"),
							className: "inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "h-3.5 w-3.5" }), " Customer template — in builder"]
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => createPage("blank", "builder"),
							className: "inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), " Create landing page"]
						})]
					})
				]
			})
		})
	] });
	const takenSlugs = new Set(pages.filter((page) => page.id !== draft.id).map((page) => page.slug));
	const availablePackages = activePackages.filter((pkg) => !draft.packageSlugs.includes(pkg.slug));
	const availableForms = liveForms.filter((form) => form.slug !== draft.packageFormSlug && !draft.contactFormSlugs.includes(form.slug));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: draft.name || "New landing page",
			subtitle: `Public link: ${orgSlug ? `/w/${orgSlug}/${draft.slug || "your-page"}` : "workspace load ho raha hai"} — publish karne par live hoga.`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setDraft(null),
					className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), " Pages"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: switchToBuilder,
					className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "h-4 w-4" }), " Open in builder"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setPreviewOpen(true),
					className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" }), " Preview"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => saveDraft(),
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), " Save"]
				})
			] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "1. Page basics",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-4 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Page name (internal)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.name,
								onChange: (event) => patch({ name: event.target.value }),
								placeholder: "Goa summer campaign"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "URL slug" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "shrink-0 rounded-lg bg-muted px-2 py-2 text-[11.5px] text-muted-foreground",
										children: [
											"/w/",
											orgSlug || "org",
											"/"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.slug,
										onChange: (event) => patch({ slug: event.target.value }),
										placeholder: "goa-summer"
									})]
								}),
								takenSlugs.has(slugify(draft.slug)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-[11.5px] text-destructive",
									children: "Ye slug already use me hai — koi aur naam rakhein."
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Headline (hero title)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.headline,
									onChange: (event) => patch({ headline: event.target.value })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Sub-headline" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: `${inputCls} min-h-[70px]`,
									value: draft.subheadline,
									onChange: (event) => patch({ subheadline: event.target.value })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Hero image URL (optional)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.heroImage,
								onChange: (event) => patch({ heroImage: event.target.value }),
								placeholder: "https://images.unsplash.com/…"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Brand colour" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: draft.accent,
									onChange: (event) => patch({ accent: event.target.value }),
									className: "h-9 w-12 cursor-pointer rounded-lg border border-border bg-background p-1"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.accent,
									onChange: (event) => patch({ accent: event.target.value })
								})]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "About section (optional)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: `${inputCls} min-h-[90px]`,
									value: draft.about,
									onChange: (event) => patch({ about: event.target.value }),
									placeholder: "Company intro, years in business, specialities…"
								})]
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: `2. Packages on this page (${draft.packageSlugs.length})`,
					actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11.5px] text-muted-foreground",
						children: "Drag karke order badlein"
					}),
					children: activePackages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-[12.5px] text-muted-foreground",
						children: "Koi active web package nahi hai. Pehle Packages → Web Packages me package banayein aur \"Publish\" karein — phir wo yahan list hoga."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: draft.packageSlugs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-[12.5px] text-muted-foreground",
							children: "Right side se packages add karein — jo order yahan dikhega, wahi website par dikhega."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "space-y-2",
							children: draft.packageSlugs.map((slug, index) => {
								const pkg = selectedPackage(slug);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									draggable: true,
									onDragStart: () => {
										dragIndex.current = index;
									},
									onDragOver: (event) => event.preventDefault(),
									onDrop: () => {
										if (dragIndex.current !== null) {
											reorderPackage(dragIndex.current, index);
											dragIndex.current = null;
										}
									},
									className: "flex cursor-grab items-center gap-3 rounded-xl border border-border/80 bg-background px-3 py-2.5 active:cursor-grabbing",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GripVertical, { className: "h-4 w-4 shrink-0 text-muted-foreground" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid h-6 w-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold",
											children: index + 1
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate text-[13px] font-medium",
												children: pkg?.name ?? `${slug} (deleted)`
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate text-[11.5px] text-muted-foreground",
												children: pkg ? `${pkg.destination} · ${pkg.duration} · ₹${pkg.price.toLocaleString("en-IN")}` : "Ye package ab active nahi hai"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => removePackage(slug),
											className: "rounded-full p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
											"aria-label": "Remove package",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
										})
									]
								}, slug);
							})
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border/70 bg-muted/20 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mb-2 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground",
								children: [
									"Active packages (",
									availablePackages.length,
									")"
								]
							}), availablePackages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[12px] text-muted-foreground",
								children: "Sab packages add ho chuke hain."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "max-h-[260px] space-y-1.5 overflow-y-auto",
								children: availablePackages.map((pkg) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => addPackage(pkg.slug),
									className: "flex w-full items-center gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-2 text-left text-[12px] hover:border-primary/40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "min-w-0 flex-1 truncate",
										children: pkg.name
									})]
								}) }, pkg.slug))
							})]
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "3. Enquiry forms",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-5 lg:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Package popup form (sirf ek)" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								className: inputCls,
								value: draft.packageFormSlug ?? "",
								onChange: (event) => patch({ packageFormSlug: event.target.value || null }),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "No form"
								}), liveForms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: form.slug,
									children: [
										form.title,
										" — /",
										form.slug
									]
								}, form.id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground",
								children: "Har package ke details popup ke andar yahi form dikhega. Ek page par sirf ek form set hota hai — taaki enquiry kis package se aayi, wo clear rahe."
							}),
							liveForms.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-[11.5px] text-warning",
								children: "Koi live form nahi hai — Form Builder me form publish karein."
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: `Contact section forms (${draft.contactFormSlugs.length})` }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5",
								children: draft.contactFormSlugs.map((slug) => {
									const form = liveForms.find((entry) => entry.slug === slug);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11.5px]",
										children: [form?.title ?? slug, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => removeContactForm(slug),
											className: "text-muted-foreground hover:text-destructive",
											"aria-label": "Remove form",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3 w-3" })
										})]
									}, slug);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								className: `${inputCls} mt-2`,
								value: "",
								onChange: (event) => addContactForm(event.target.value),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "+ Add form to contact section"
								}), availableForms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: form.slug,
									children: form.title
								}, form.id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground",
								children: "Yahan jitne chahe forms laga sakte hain (jaise general enquiry, visa help, corporate travel) — page par har form alag block me dikhta hai."
							})
						] })]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "4. Publish",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[13px] font-medium",
								children: draft.published ? "Page live hai" : "Page draft me hai"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 break-all text-[11.5px] text-muted-foreground",
								children: orgSlug ? `${origin}/w/${orgSlug}/${draft.slug || "your-page"}` : "Public URL workspace load hone par banega"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [
								draft.published && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => void copyLink(draft),
									className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), " Copy link"]
								}),
								draft.published && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: pagePublicPath(draft),
									target: "_blank",
									rel: "noreferrer",
									className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5" }), " Open"]
								}),
								draft.published ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => saveDraft(false),
									className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted",
									children: "Unpublish"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => saveDraft(true),
									className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-3.5 w-3.5" }), " Save & publish"]
								})
							]
						})]
					})
				})
			]
		}),
		previewOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "fixed inset-0 z-50 overflow-y-auto bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-[12.5px] font-medium text-slate-600",
					children: [
						"Preview — ",
						draft.name,
						" ",
						draft.published ? "(live)" : "(draft)"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setPreviewOpen(false),
					className: "rounded-full border border-slate-300 px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-100",
					children: "Close preview"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPageView, {
				page: draft,
				packages: previewPackages,
				forms: previewForms,
				companyName
			})]
		})
	] });
}
var MODULES = [
	{
		id: "leads",
		label: "Leads"
	},
	{
		id: "quotations",
		label: "Quotations"
	},
	{
		id: "bookings",
		label: "Bookings"
	},
	{
		id: "finance",
		label: "Invoices & payments"
	},
	{
		id: "meetings",
		label: "Meetings"
	},
	{
		id: "tasks",
		label: "Tasks"
	}
];
var TABS = [
	"Workflows",
	"Run history",
	"AI copilot",
	"Website builder"
];
var LEAD_SCOPE_OPTIONS = [
	{
		label: "All leads",
		kind: "all"
	},
	{
		label: "Manual entry only",
		kind: "manual"
	},
	{
		label: "Imported leads only",
		kind: "import"
	},
	{
		label: "Specific form",
		kind: "form"
	},
	{
		label: "Lead source",
		kind: "source"
	},
	{
		label: "Lead status",
		kind: "status"
	}
];
var OTHER_SCOPE_OPTIONS = [
	{
		label: "All records",
		kind: "all"
	},
	{
		label: "Source",
		kind: "source"
	},
	{
		label: "Status",
		kind: "status"
	}
];
/** Backend status values. The leads screen has friendly aliases, but an
* automation compares the value stored on the record, so only these match. */
var LEAD_STATUSES = [
	"New",
	"Contacted",
	"Qualified",
	"Quoted",
	"Won",
	"Lost"
];
var LEAD_SOURCES = [
	"Website",
	"WhatsApp",
	"Facebook",
	"Instagram",
	"Google Ads",
	"Justdial",
	"IndiaMART",
	"MakeMyTrip",
	"Booking.com",
	"Yatra",
	"Referral",
	"Walk-in",
	"Import"
];
function parseGraph(raw) {
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed.nodes) || parsed.nodes.length === 0) return null;
		return {
			nodes: parsed.nodes,
			edges: Array.isArray(parsed.edges) ? parsed.edges : []
		};
	} catch {
		return null;
	}
}
function emptyGraph() {
	return {
		nodes: [{
			id: "n1",
			type: "trigger",
			kind: "lead_created",
			label: "New lead created",
			x: 80,
			y: 160
		}],
		edges: []
	};
}
function moduleLabel(id) {
	return MODULES.find((entry) => entry.id === id)?.label ?? id;
}
var TYPE_STYLE = {
	trigger: {
		chip: "bg-info-soft text-primary",
		ring: "border-primary/40",
		dot: "bg-primary",
		icon: Zap
	},
	condition: {
		chip: "bg-warning-soft text-warning",
		ring: "border-warning/40",
		dot: "bg-warning",
		icon: Split
	},
	action: {
		chip: "bg-success-soft text-success",
		ring: "border-success/40",
		dot: "bg-success",
		icon: Play
	}
};
function NodeIcon({ type, className }) {
	const Icon = TYPE_STYLE[type].icon;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: className ?? "h-4 w-4" });
}
function WorkflowsPage() {
	const [tab, setTab] = (0, import_react.useState)("Workflows");
	const [search, setSearch] = (0, import_react.useState)("");
	const [moduleFilter, setModuleFilter] = (0, import_react.useState)("All modules");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [detail, setDetail] = (0, import_react.useState)(null);
	const [templatesOpen, setTemplatesOpen] = (0, import_react.useState)(false);
	const [runResult, setRunResult] = (0, import_react.useState)(null);
	const workflowsQuery = useWorkflows();
	const runsQuery = useWorkflowRuns({ pageSize: 40 });
	const createWorkflow = useCreateWorkflow();
	const updateWorkflow = useUpdateWorkflow();
	const deleteWorkflow = useDeleteWorkflow();
	const runWorkflow = useRunWorkflow();
	const workflows = (0, import_react.useMemo)(() => workflowsQuery.data ?? [], [workflowsQuery.data]);
	const filtered = (0, import_react.useMemo)(() => {
		return workflows.filter((workflow) => {
			if (search.trim() && !workflow.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
			if (moduleFilter !== "All modules" && moduleLabel(workflow.moduleId) !== moduleFilter) return false;
			if (statusFilter === "Active" && workflow.status !== "Active") return false;
			if (statusFilter === "Paused" && workflow.status !== "Paused") return false;
			return true;
		});
	}, [
		workflows,
		search,
		moduleFilter,
		statusFilter
	]);
	const activeCount = workflows.filter((workflow) => workflow.status === "Active").length;
	const totalRuns = workflows.reduce((sum, workflow) => sum + workflow.runCount, 0);
	const recentRuns = runsQuery.data?.items ?? [];
	const failedRuns = recentRuns.filter((run) => run.status === "failed" || run.status === "dead").length;
	const successRuns = recentRuns.filter((run) => run.status === "success").length;
	const successRate = recentRuns.length ? Math.round(successRuns / recentRuns.length * 100) : 100;
	const toggleStatus = (workflow) => {
		const next = workflow.status === "Active" ? "Paused" : "Active";
		updateWorkflow.mutate({
			id: workflow.id,
			input: { status: next }
		}, {
			onSuccess: () => toast.success(`"${workflow.name}" ${next === "Active" ? "resumed" : "paused"}`),
			onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update the automation")
		});
	};
	const runNow = (workflow, dryRun) => {
		runWorkflow.mutate({
			id: workflow.id,
			dryRun
		}, {
			onSuccess: (result) => {
				setRunResult({
					workflow: workflow.name,
					result
				});
				toast.success(dryRun ? "Test finished — nothing was changed" : `Automation finished: ${result.status}`);
			},
			onError: (error) => toast.error(error instanceof Error ? error.message : "Could not run this automation")
		});
	};
	const remove = (workflow) => {
		if (typeof window !== "undefined" && !window.confirm(`Delete "${workflow.name}"? Its run history is removed too.`)) return;
		deleteWorkflow.mutate(workflow.id, {
			onSuccess: () => toast.success("Automation deleted"),
			onError: (error) => toast.error(error instanceof Error ? error.message : "Could not delete the automation")
		});
	};
	const useTemplate = (templateId) => {
		const template = WORKFLOW_TEMPLATES.find((entry) => entry.id === templateId);
		if (!template) return;
		const input = {
			name: template.name,
			moduleId: template.moduleId,
			trigger: template.trigger,
			condition: template.condition,
			action: template.action,
			graph: JSON.stringify(template.graph),
			status: "Paused"
		};
		createWorkflow.mutate(input, {
			onSuccess: (workflow) => {
				setTemplatesOpen(false);
				setEditing(workflow);
				toast.success("Template installed as paused — review the copy, then set it Active");
			},
			onError: (error) => toast.error(error instanceof Error ? error.message : "Could not install the template")
		});
	};
	if (editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkflowEditor, {
		workflow: editing === "new" ? null : editing,
		onClose: () => setEditing(null)
	}, editing === "new" ? "new" : editing.id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Workflows & Automation",
			subtitle: "Every lead, quotation, WhatsApp, email and payment step in one visual canvas — build it once and let the desk run itself.",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => setTemplatesOpen(true),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutTemplate, { className: "h-4 w-4" }), "Templates"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => setEditing("new"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New workflow"]
			})] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Automations",
					value: workflows.length,
					tone: "blue",
					sub: `${activeCount} active`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Workflow, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total runs",
					value: totalRuns.toLocaleString("en-IN"),
					tone: "violet",
					sub: "Since go-live",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Recent success",
					value: `${successRate}%`,
					tone: "green",
					sub: `${recentRuns.length} recent runs`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Needs attention",
					value: failedRuns,
					tone: failedRuns ? "red" : "gray",
					sub: "Failed or dead-lettered",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-4 w-4" })
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: TABS,
			value: tab,
			onChange: setTab
		}),
		tab === "Workflows" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search automations…",
						value: search,
						onChange: setSearch
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: moduleFilter,
						onChange: setModuleFilter,
						options: ["All modules", ...MODULES.map((entry) => entry.label)]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex gap-1",
						children: [
							"All",
							"Active",
							"Paused"
						].map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setStatusFilter(option),
							className: statusFilter === option ? "rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground" : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground",
							children: option
						}, option))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "ml-auto text-xs text-muted-foreground",
						children: [filtered.length, " shown"]
					})
				]
			}),
			workflowsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading automations…"
			}) }),
			workflowsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-destructive",
				children: workflowsQuery.error instanceof Error ? workflowsQuery.error.message : "Could not load automations."
			}) }),
			!workflowsQuery.isLoading && !workflowsQuery.isError && filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No automations match this filter. Start from a template to see how a full lead journey looks." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "What a good automation does",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
						className: "space-y-2 text-sm text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-foreground",
								children: "Trigger"
							}), " — a new lead, a status change, a payment or a manual run."] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-foreground",
								children: "Conditions"
							}), " — only continue for the right source, status or amount."] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-foreground",
								children: "Actions"
							}), " — WhatsApp, email, task, owner, alert or webhook."] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-foreground",
								children: "History"
							}), " — every run is logged; failures can be retried."] })
						]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 lg:grid-cols-2 xl:grid-cols-3",
				children: filtered.map((workflow) => {
					const graph = parseGraph(workflow.graph);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-violet-soft text-violet",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-4 w-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-semibold",
										title: workflow.name,
										children: workflow.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 flex flex-wrap items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: workflow.status }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: "gray",
											children: moduleLabel(workflow.moduleId)
										})]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
								checked: workflow.status === "Active",
								onCheckedChange: () => toggleStatus(workflow)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 flex items-center gap-1.5 text-xs font-medium text-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-3.5 w-3.5 text-primary" }), workflow.trigger]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 line-clamp-2 text-xs text-muted-foreground",
							children: graph ? graphSummary(graph) : workflow.action
						}),
						workflow.condition && workflow.condition !== "All records" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
								tone: "violet",
								children: ["Applies to: ", workflow.condition]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap items-center gap-1.5",
							children: [(graph?.nodes ?? []).slice(0, 5).map((node) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${TYPE_STYLE[node.type].chip}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeIcon, {
									type: node.type,
									className: "h-3 w-3"
								}), node.type]
							}, node.id)), (graph?.nodes.length ?? 0) > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] text-muted-foreground",
								children: [
									"+",
									(graph?.nodes.length ?? 0) - 5,
									" more"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid grid-cols-2 gap-2 text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] uppercase text-muted-foreground",
									children: "Runs"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold",
									children: workflow.runCount.toLocaleString("en-IN")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] uppercase text-muted-foreground",
									children: "Last run"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-semibold",
									children: workflow.lastRunAt ? formatDateTime(workflow.lastRunAt) : "Never"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap items-center gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => setDetail(workflow),
									children: "Details"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => setEditing(workflow),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => runNow(workflow, true),
									disabled: runWorkflow.isPending,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3.5 w-3.5" }), "Test"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "sm",
									className: "ml-auto text-destructive",
									onClick: () => remove(workflow),
									title: "Delete automation",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
								})
							]
						})
					] }, workflow.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 grid gap-4 lg:grid-cols-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Leads, end to end",
					className: "lg:col-span-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-2 text-xs",
						children: [
							"Form / WhatsApp lead",
							"Greet & qualify",
							"Assign owner",
							"Quotation",
							"Follow-up",
							"Invoice",
							"Payment"
						].map((step, index, list) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-full bg-muted px-2.5 py-1 font-medium text-foreground",
								children: step
							}), index < list.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3.5 w-3.5 text-muted-foreground" })]
						}, step))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-xs leading-relaxed text-muted-foreground",
						children: "Any of these steps can be an automation trigger. A workstation that runs lead-created, quotation-sent, payment-received and overdue-invoice automations covers the whole journey without anyone remembering to send the next message."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "How runs happen",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "space-y-2 text-xs text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleDot, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" }), " Fires live when a lead, status or payment changes."]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleDot, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" }),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-foreground",
										children: "Test"
									}), " is a dry run — it shows what would happen and changes nothing."] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleDot, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" }), " Failures are retried automatically, then dead-lettered for a person to fix."]
							})
						]
					})
				})]
			})
		] }),
		tab === "Run history" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RunHistoryTab, {}),
		tab === "Website builder" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WebsiteBuilderTab, {}),
		tab === "AI copilot" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopilotTab, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TemplatesDialog, {
			open: templatesOpen,
			onOpenChange: setTemplatesOpen,
			onUse: useTemplate,
			busy: createWorkflow.isPending
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: Boolean(detail),
			onOpenChange: (open) => !open && setDetail(null),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-xl",
				children: detail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkflowDetail, {
					workflow: detail,
					onRun: (dryRun) => runNow(detail, dryRun),
					busy: runWorkflow.isPending
				})
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: Boolean(runResult),
			onOpenChange: (open) => !open && setRunResult(null),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "max-h-[85vh] overflow-y-auto sm:max-w-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: [
					runResult?.result.dryRun ? "Test result" : "Run result",
					" — ",
					runResult?.workflow
				] }) }), runResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: runResult.result.status }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: runResult.result.dryRun ? "Dry run — nothing was changed" : "Live run"
							})]
						}),
						runResult.result.status === "scheduled" && runResult.result.scheduledFor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-muted-foreground",
							children: [
								"Paused — the remaining steps resume automatically at ",
								formatDateTime(runResult.result.scheduledFor),
								"."
							]
						}),
						(runResult.result.nodes ?? []).map((node) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border p-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									node.status === "done" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5 text-success" }),
									node.status === "skipped" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "h-3.5 w-3.5 text-warning" }),
									node.status === "failed" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-3.5 w-3.5 text-destructive" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold",
										children: node.label
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-muted-foreground",
								children: node.detail
							})]
						}, node.id)),
						(!runResult.result.nodes || runResult.result.nodes.length === 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: runResult.result.log
						})
					]
				})]
			})
		})
	] });
}
function TemplatesDialog({ open, onOpenChange, onUse, busy }) {
	const [category, setCategory] = (0, import_react.useState)("All");
	const categories = [
		"All",
		"Leads",
		"Quotations",
		"Payments",
		"Bookings"
	];
	const templates = WORKFLOW_TEMPLATES.filter((template) => category === "All" || template.category === category);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[88vh] overflow-y-auto sm:max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Automation templates" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5",
					children: categories.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setCategory(entry),
						className: category === entry ? "rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground" : "rounded-full border px-3 py-1 text-xs text-muted-foreground hover:text-foreground",
						children: entry
					}, entry))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: templates.map((template) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col rounded-[16px] border border-border/70 bg-muted/20 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold",
									children: template.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "violet",
									children: template.category
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground",
								children: template.description
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 flex flex-wrap gap-1",
								children: template.graph.nodes.map((node) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `rounded-full px-1.5 py-0.5 text-[10px] ${TYPE_STYLE[node.type].chip}`,
									children: node.label
								}, node.id))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								className: "mt-3 w-full",
								disabled: busy,
								onClick: () => onUse(template.id),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Install template"]
							})
						]
					}, template.id))
				})
			]
		})
	});
}
function WorkflowDetail({ workflow, onRun, busy }) {
	const graph = parseGraph(workflow.graph);
	const runs = useWorkflowRunsFor(workflow.id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-4 w-4 text-violet" }), workflow.name]
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: workflow.status }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "gray",
						children: moduleLabel(workflow.moduleId)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
						tone: "blue",
						children: [workflow.runCount, " runs"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: workflow.lastRunAt ? `Last run ${formatDateTime(workflow.lastRunAt)}` : "Never run"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => onRun(true),
					disabled: busy,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3.5 w-3.5" }), "Test (dry run)"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => onRun(false),
					disabled: busy,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Run now"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
				children: "What happens"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [graph?.nodes.map((node, index) => {
					const config = node.config ?? {};
					const entries = Object.entries(config).filter(([, value]) => String(value).trim() !== "");
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border p-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `grid h-6 w-6 place-items-center rounded-full ${TYPE_STYLE[node.type].chip}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeIcon, {
											type: node.type,
											className: "h-3 w-3"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold",
										children: node.label
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-auto text-[10px] uppercase text-muted-foreground",
										children: node.type
									})
								]
							}),
							node.kind !== node.label && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-muted-foreground",
								children: node.kind
							}),
							entries.map(([key, value]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 line-clamp-2 text-[11px] text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-medium text-foreground",
										children: [key, ":"]
									}),
									" ",
									String(value)
								]
							}, key)),
							index < (graph?.nodes.length ?? 0) - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex items-center gap-1 text-[10px] text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3 w-3" }), " next step"]
							})
						]
					}, node.id);
				}), !graph && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: workflow.action
				})]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
					children: "Recent runs"
				}),
				runs.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Loading history…"
				}),
				runs.data && runs.data.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "No runs yet."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1.5",
					children: (runs.data ?? []).slice(0, 10).map((run) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2 rounded-lg border p-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: run.status }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[11px] text-foreground",
								title: run.log,
								children: run.log || run.trigger
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[10px] text-muted-foreground",
								children: [
									formatDateTime(run.startedAt),
									" · attempt ",
									run.attempts
								]
							})]
						})]
					}, run.id))
				})
			] })
		]
	});
}
function RunHistoryTab() {
	const runsQuery = useWorkflowRuns({ pageSize: 50 });
	const retry = useRetryWorkflowRun();
	const discard = useDiscardWorkflowRun();
	const runs = runsQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "h-4 w-4 text-muted-foreground" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Every live and manual run is recorded. Failed runs retry automatically; dead-lettered runs wait for a person."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					className: "ml-auto",
					onClick: () => void runsQuery.refetch(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Refresh"]
				})
			]
		}),
		runsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-destructive",
			children: runsQuery.error instanceof Error ? runsQuery.error.message : "Could not load run history."
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols: [
				{
					key: "workflow",
					label: "Automation",
					render: (run) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: run.workflow
					})
				},
				{
					key: "status",
					label: "Status",
					render: (run) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: run.status })
				},
				{
					key: "trigger",
					label: "Trigger",
					render: (run) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: run.trigger || "—"
					})
				},
				{
					key: "log",
					label: "What happened",
					render: (run) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block max-w-[420px] truncate text-xs text-muted-foreground",
						title: run.log,
						children: run.log || "—"
					})
				},
				{
					key: "attempts",
					label: "Attempts",
					align: "center",
					render: (run) => run.attempts
				},
				{
					key: "startedAt",
					label: "Started",
					render: (run) => run.status === "scheduled" && run.scheduledFor ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-warning",
						children: ["Resumes ", formatDateTime(run.scheduledFor)]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs",
						children: formatDateTime(run.startedAt)
					})
				},
				{
					key: "actions",
					label: "",
					render: (run) => run.status === "failed" || run.status === "dead" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							disabled: retry.isPending,
							onClick: () => retry.mutate(run.id, {
								onSuccess: () => toast.success("Run retried"),
								onError: (error) => toast.error(error instanceof Error ? error.message : "Retry failed")
							}),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3 w-3" }), "Retry"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							disabled: discard.isPending,
							onClick: () => discard.mutate(run.id, {
								onSuccess: () => toast.success("Run discarded"),
								onError: (error) => toast.error(error instanceof Error ? error.message : "Could not discard")
							}),
							children: "Discard"
						})]
					}) : null
				}
			],
			rows: runs,
			getRowId: (run) => run.id,
			selectable: false,
			label: "runs",
			empty: runsQuery.isLoading ? "Loading run history…" : "No automation has run yet. Test one from the Workflows tab."
		})
	] });
}
function CopilotTab() {
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [input, setInput] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const send = async (text) => {
		const message = text.trim();
		if (!message || busy) return;
		setMessages((current) => [...current, {
			role: "user",
			content: message
		}]);
		setInput("");
		setBusy(true);
		try {
			const response = await api.post("/assistant/chat", {
				message,
				conversationId: "automation-copilot"
			});
			setMessages((current) => [...current, {
				role: "assistant",
				content: response.reply.content
			}]);
			if (!response.live) toast("Answered from workspace rules — connect an AI provider for live drafting.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "The AI assistant is not available right now");
			setMessages((current) => [...current, {
				role: "assistant",
				content: "I could not reach the assistant. Check the AI provider in Settings → Integrations."
			}]);
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 lg:grid-cols-[1fr_320px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			title: "AI copilot",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
				tone: "violet",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "mr-1 h-3 w-3" }), "Live workspace"]
			}),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-h-[420px] space-y-3 overflow-y-auto pr-1",
				children: [
					messages.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-[14px] border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground",
						children: "Ask about a lead, a quotation or what an automation will do. The copilot reads your live workspace and drafts the next message, call script or follow-up plan. It never sends anything without you."
					}),
					messages.map((message, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: message.role === "user" ? "ml-auto max-w-[85%] rounded-[14px] rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground" : "max-w-[90%] whitespace-pre-wrap rounded-[14px] rounded-bl-sm border bg-card px-3 py-2 text-sm text-foreground",
						children: message.content
					}, `${message.role}-${index}`)),
					busy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3.5 w-3.5 animate-spin" }), " Thinking with your live leads…"]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 flex items-end gap-2 border-t pt-3",
				onSubmit: (event) => {
					event.preventDefault();
					send(input);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					value: input,
					onChange: (event) => setInput(event.target.value),
					rows: 2,
					placeholder: "Ask the copilot…",
					className: "min-h-[44px] flex-1 resize-none rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "submit",
					size: "sm",
					disabled: busy || !input.trim(),
					children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), "Ask"]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			title: "Try asking",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: [
					"Which leads should get a follow-up WhatsApp today?",
					"Draft a quotation follow-up message for a Bali enquiry",
					"What happens to a new website lead in my automations?",
					"Which payments are overdue and what should I do next?"
				].map((suggestion) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => void send(suggestion),
					className: "w-full rounded-[10px] border border-border/70 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
					children: suggestion
				}, suggestion))
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 rounded-[12px] bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground",
				children: [
					"AI drafting is used inside the workflow editor too: open any WhatsApp or email step and press",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold text-foreground",
						children: " Draft with AI"
					}),
					". The copy is editable before you save."
				]
			})]
		})]
	});
}
function WorkflowEditor({ workflow, onClose }) {
	const [currentId, setCurrentId] = (0, import_react.useState)(workflow?.id ?? null);
	const [name, setName] = (0, import_react.useState)(workflow?.name ?? "New automation");
	const [moduleId, setModuleId] = (0, import_react.useState)(workflow?.moduleId ?? "leads");
	const [status, setStatus] = (0, import_react.useState)(workflow?.status === "Paused" || !workflow ? "Paused" : "Active");
	const [graph, setGraph] = (0, import_react.useState)(() => parseGraph(workflow?.graph) ?? emptyGraph());
	const [scope, setScope] = (0, import_react.useState)(() => readWorkflowScope(parseGraph(workflow?.graph)));
	const [selectedId, setSelectedId] = (0, import_react.useState)(() => (parseGraph(workflow?.graph) ?? emptyGraph()).nodes[0]?.id ?? "n1");
	const [forms] = usePersistentValue("/forms", "forms", []);
	const [linkingFrom, setLinkingFrom] = (0, import_react.useState)(null);
	const [paletteType, setPaletteType] = (0, import_react.useState)("action");
	const [result, setResult] = (0, import_react.useState)(null);
	const [aiBusy, setAiBusy] = (0, import_react.useState)(false);
	const dragging = (0, import_react.useRef)(null);
	const createWorkflow = useCreateWorkflow();
	const updateWorkflow = useUpdateWorkflow();
	const runWorkflow = useRunWorkflow();
	const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;
	const defs = paletteType === "trigger" ? TRIGGER_DEFS : paletteType === "condition" ? CONDITION_DEFS : ACTION_DEFS;
	const triggerNode = graph.nodes.find((node) => node.type === "trigger");
	const saving = createWorkflow.isPending || updateWorkflow.isPending;
	const scopeOptions = moduleId === "leads" ? LEAD_SCOPE_OPTIONS : OTHER_SCOPE_OPTIONS;
	const scopeForm = forms.find((form) => form.id === scope.value || form.slug === scope.value);
	const moduleStatuses = useModuleStatuses().data?.modules.find((entry) => entry.id === moduleId)?.statuses ?? [];
	const statusOptions = moduleStatuses.length > 0 ? moduleStatuses : LEAD_STATUSES;
	const changeScope = (kind) => {
		if (kind === "form" && forms.length === 0) {
			toast.error("No form exists yet — create one in Form Builder first");
			return;
		}
		const next = {
			kind,
			value: kind === "form" ? forms[0]?.id ?? "" : kind === "status" ? scope.kind === "status" && scope.value ? scope.value : statusOptions[0] ?? "New" : kind === "source" ? scope.kind === "source" ? scope.value : "Website" : ""
		};
		setScope(next);
		setGraph((current) => withWorkflowScope(current, next));
	};
	const changeScopeValue = (value) => {
		const next = {
			...scope,
			value
		};
		setScope(next);
		setGraph((current) => withWorkflowScope(current, next));
	};
	const updateNode = (id, patch) => {
		setGraph((current) => ({
			...current,
			nodes: current.nodes.map((node) => node.id === id ? {
				...node,
				...patch
			} : node)
		}));
	};
	const setConfig = (id, key, value) => {
		setGraph((current) => ({
			...current,
			nodes: current.nodes.map((node) => {
				if (node.id !== id) return node;
				const config = { ...node.config ?? {} };
				if (value.trim() === "") delete config[key];
				else config[key] = value;
				return {
					...node,
					config
				};
			})
		}));
	};
	const addNode = (def) => {
		if (def.type === "trigger" && triggerNode) {
			toast.error("An automation has one trigger. Delete the current trigger first.");
			return;
		}
		const id = `n_${Date.now().toString(36)}`;
		const node = {
			id,
			type: def.type,
			kind: def.kind,
			label: def.label,
			config: defaultConfig(def),
			x: 120 + graph.nodes.length % 3 * 260,
			y: 130 + Math.floor(graph.nodes.length / 3) * 170
		};
		setGraph((current) => ({
			...current,
			nodes: [...current.nodes, node]
		}));
		setSelectedId(id);
	};
	const removeNode = (id) => {
		if (id === "scope") {
			const next = {
				kind: "all",
				value: ""
			};
			setScope(next);
			setGraph((current) => withWorkflowScope(current, next));
			return;
		}
		setGraph((current) => ({
			nodes: current.nodes.filter((node) => node.id !== id),
			edges: current.edges.filter((edge) => edge.from !== id && edge.to !== id)
		}));
		setSelectedId(graph.nodes.find((node) => node.id !== id)?.id ?? "");
	};
	const connect = (to) => {
		if (!linkingFrom || linkingFrom === to) {
			setLinkingFrom(null);
			return;
		}
		const target = graph.nodes.find((node) => node.id === to);
		if (!target || target.type === "trigger") {
			toast.error("Connections point from one step to another — a trigger cannot receive a connection.");
			setLinkingFrom(null);
			return;
		}
		const from = linkingFrom === triggerNode?.id && graph.nodes.some((node) => node.id === "scope") ? SCOPE_NODE_ID : linkingFrom;
		if (graph.edges.some((edge) => edge.from === from && edge.to === to)) {
			setLinkingFrom(null);
			return;
		}
		setGraph((current) => ({
			...current,
			edges: [...current.edges, {
				from,
				to
			}]
		}));
		setLinkingFrom(null);
	};
	const onNodePointerDown = (event, node) => {
		if (event.target.closest("button,input,textarea,select")) return;
		dragging.current = {
			id: node.id,
			pointerX: event.clientX,
			pointerY: event.clientY,
			x: node.x,
			y: node.y
		};
		event.currentTarget.setPointerCapture(event.pointerId);
	};
	const onNodePointerMove = (event) => {
		const drag = dragging.current;
		if (!drag) return;
		const x = Math.max(0, drag.x + event.clientX - drag.pointerX);
		const y = Math.max(0, drag.y + event.clientY - drag.pointerY);
		updateNode(drag.id, {
			x,
			y
		});
	};
	const onNodePointerUp = () => {
		dragging.current = null;
	};
	const draftWithAi = async () => {
		if (!selected) return;
		setAiBusy(true);
		try {
			const response = await api.post("/assistant/chat", {
				message: `You are writing copy for an automation step in a travel agency CRM. Step: "${selected.label}" (${selected.kind}). Write a short, warm, professional ${selected.kind === "send_email" ? "email body" : "WhatsApp message"}. Use placeholders like {{name}} and {{destination}} where useful, no markdown, under 90 words.`,
				conversationId: "workflow-copy"
			});
			setConfig(selected.id, "body", response.reply.content);
			toast.success(response.live ? "AI drafted the message" : "Drafted from workspace rules — review before saving");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "AI drafting is unavailable right now");
		} finally {
			setAiBusy(false);
		}
	};
	const save = (thenTest) => {
		if (!triggerNode) {
			toast.error("Add a trigger before saving");
			return;
		}
		if (name.trim().length < 2) {
			toast.error("Give the automation a name");
			return;
		}
		const actionNode = graph.nodes.find((node) => node.type === "action");
		if (!actionNode) {
			toast.error("Add at least one action step — a trigger alone does nothing");
			return;
		}
		const scopeLabel = workflowScopeLabel(scope, scopeForm?.name);
		const savedGraph = {
			...graph,
			nodes: graph.nodes.map((node) => node.id === "scope" ? {
				...node,
				label: `Applies to — ${scopeLabel}`
			} : node)
		};
		const input = {
			name: name.trim(),
			moduleId,
			trigger: triggerNode.label || triggerNode.kind,
			condition: scope.kind === "all" ? graph.nodes.find((node) => node.type === "condition" && node.id !== "scope")?.label ?? "All records" : scopeLabel,
			action: actionNode.label,
			graph: JSON.stringify(savedGraph),
			status
		};
		const onSuccess = (saved) => {
			toast.success(status === "Active" ? "Automation saved — it is live for new events" : "Automation saved as paused — switch it to Active when ready");
			setCurrentId(saved.id);
			if (thenTest) runWorkflow.mutate({
				id: saved.id,
				dryRun: true
			}, {
				onSuccess: (response) => setResult(response),
				onError: (error) => toast.error(error instanceof Error ? error.message : "Could not test the automation")
			});
		};
		const onError = (error) => toast.error(error instanceof Error ? error.message : "Could not save the automation");
		if (currentId) updateWorkflow.mutate({
			id: currentId,
			input
		}, {
			onSuccess,
			onError
		});
		else createWorkflow.mutate(input, {
			onSuccess,
			onError
		});
	};
	const canvasWidth = Math.max(880, ...graph.nodes.map((node) => node.x + 280));
	const canvasHeight = Math.max(520, ...graph.nodes.map((node) => node.y + 190));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: workflow ? "Edit automation" : "New automation",
			subtitle: "Drag steps to arrange them. Connect a step by clicking its round output, then clicking the next step.",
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
					onClick: () => save(true),
					disabled: saving || runWorkflow.isPending,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-4 w-4" }), "Save & test"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: () => save(false),
					disabled: saving,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save workflow"]
				})
			] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 grid gap-2 rounded-[16px] border border-border/70 bg-card p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:grid-cols-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-[11px] font-medium text-muted-foreground",
						children: "Automation name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: name,
						onChange: (event) => setName(event.target.value),
						className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-[11px] font-medium text-muted-foreground",
						children: "Watches module"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						className: "h-9 w-full",
						value: moduleLabel(moduleId),
						onChange: (label) => {
							const nextModule = MODULES.find((entry) => entry.label === label)?.id ?? "leads";
							setModuleId(nextModule);
							if (nextModule !== "leads" && (scope.kind === "manual" || scope.kind === "import" || scope.kind === "form")) {
								const next = {
									kind: "all",
									value: ""
								};
								setScope(next);
								setGraph((current) => withWorkflowScope(current, next));
							}
						},
						options: MODULES.map((entry) => entry.label)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-[11px] font-medium text-muted-foreground",
						children: "Status"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						className: "h-9 w-full",
						value: status,
						onChange: (value) => setStatus(value === "Paused" ? "Paused" : "Active"),
						options: ["Active", "Paused"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] leading-relaxed text-muted-foreground",
						children: [
							triggerNode ? `Trigger: ${triggerNode.label}` : "No trigger yet — add one from the palette.",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
							graph.nodes.length,
							" steps · ",
							graph.edges.length,
							" connections"
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-2 border-t border-border/60 pt-3 sm:col-span-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "This automation applies to"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								className: "h-9 w-full",
								value: scopeOptions.find((option) => option.kind === scope.kind)?.label ?? scopeOptions[0]?.label ?? "All",
								onChange: (label) => changeScope(scopeOptions.find((option) => option.label === label)?.kind ?? "all"),
								options: scopeOptions.map((option) => option.label)
							})]
						}),
						scope.kind === "form" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Which form"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: scope.value,
								onChange: (event) => changeScopeValue(event.target.value),
								className: "h-9 w-full rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15",
								children: [forms.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "No forms yet — build one first"
								}), forms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: form.id,
									children: [
										form.name,
										" (",
										form.published ? "live" : "draft",
										")"
									]
								}, form.id))]
							})]
						}),
						scope.kind === "source" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-[11px] font-medium text-muted-foreground",
									children: "Lead source"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									list: "workflow-lead-sources",
									value: scope.value,
									onChange: (event) => changeScopeValue(event.target.value),
									placeholder: "Website, WhatsApp, Google Ads…",
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("datalist", {
									id: "workflow-lead-sources",
									children: LEAD_SOURCES.map((source) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: source }, source))
								})
							]
						}),
						scope.kind === "status" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-[11px] font-medium text-muted-foreground",
								children: "Status"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								className: "h-9 w-full",
								value: scope.value,
								onChange: changeScopeValue,
								options: statusOptions
							})]
						}),
						(scope.kind === "all" || scope.kind === "manual" || scope.kind === "import") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "self-end text-[11px] leading-relaxed text-muted-foreground",
							children: [
								scope.kind === "manual" && "Only leads typed into the CRM (or added from a call / walk-in) will run this automation. Form, import and API leads are ignored.",
								scope.kind === "import" && "Only leads created by a CSV / spreadsheet import will run this automation. Manual and form leads are ignored.",
								scope.kind === "all" && "Every record in this module can run this automation. Add a scope to keep it away from forms, imports or other sources."
							]
						})
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 xl:grid-cols-[240px_1fr_320px]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Add steps",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-3 inline-flex w-full rounded-full bg-muted/70 p-0.5",
						children: [
							"trigger",
							"condition",
							"action"
						].map((type) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setPaletteType(type),
							className: paletteType === type ? "flex-1 rounded-full bg-card px-2 py-1.5 text-[11px] font-semibold capitalize text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.10)]" : "flex-1 rounded-full px-2 py-1.5 text-[11px] capitalize text-muted-foreground",
							children: [type, "s"]
						}, type))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "max-h-[430px] space-y-1.5 overflow-y-auto pr-1",
						children: defs.map((def) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => addNode(def),
							className: "w-full rounded-[10px] border border-border/70 p-2 text-left transition-colors hover:bg-accent",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `grid h-5 w-5 place-items-center rounded ${TYPE_STYLE[def.type].chip}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeIcon, {
										type: def.type,
										className: "h-3 w-3"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[12px] font-medium",
									children: def.label
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[10.5px] leading-snug text-muted-foreground",
								children: def.description
							})]
						}, `${def.type}-${def.kind}`))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-4 w-4" }), linkingFrom ? "Now click the step this one should point to" : "Click a step's output dot to connect it"]
						}), linkingFrom && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							onClick: () => setLinkingFrom(null),
							children: "Cancel link"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-auto rounded-[18px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							style: {
								width: canvasWidth,
								height: canvasHeight,
								backgroundColor: "hsl(var(--muted) / 0.25)",
								backgroundImage: "radial-gradient(circle at 1px 1px, hsl(var(--border)) 1px, transparent 0)",
								backgroundSize: "22px 22px"
							},
							onClick: () => setLinkingFrom(null),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
									className: "pointer-events-none absolute inset-0 h-full w-full",
									"aria-hidden": true,
									children: graph.edges.map((edge) => {
										const from = graph.nodes.find((node) => node.id === edge.from);
										const to = graph.nodes.find((node) => node.id === edge.to);
										if (!from || !to) return null;
										const x1 = from.x + 224;
										const y1 = from.y + 44;
										const x2 = to.x;
										const y2 = to.y + 44;
										const mid = Math.max(40, Math.abs(x2 - x1) / 2);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
											d: `M ${x1} ${y1} C ${x1 + mid} ${y1}, ${x2 - mid} ${y2}, ${x2} ${y2}`,
											fill: "none",
											stroke: "currentColor",
											className: "text-border",
											strokeWidth: 2
										}, `${edge.from}-${edge.to}`);
									})
								}),
								graph.nodes.map((node) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onPointerDown: (event) => {
										if (event.button !== 0) return;
										onNodePointerDown(event, node);
									},
									onPointerMove: onNodePointerMove,
									onPointerUp: onNodePointerUp,
									onClick: () => {
										if (linkingFrom) connect(node.id);
										else setSelectedId(node.id);
									},
									style: {
										left: node.x,
										top: node.y
									},
									className: `absolute w-[224px] cursor-grab touch-none select-none rounded-[14px] border-2 bg-card p-2.5 shadow-card active:cursor-grabbing ${selectedId === node.id ? TYPE_STYLE[node.type].ring : "border-border/70"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `grid h-6 w-6 place-items-center rounded-md ${TYPE_STYLE[node.type].chip}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeIcon, {
														type: node.type,
														className: "h-3.5 w-3.5"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-bold uppercase tracking-wide text-muted-foreground",
													children: node.type
												}),
												node.type !== "trigger" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: (event) => {
														event.stopPropagation();
														removeNode(node.id);
													},
													className: "ml-auto grid h-5 w-5 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
													title: "Remove step",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3 w-3" })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1.5 text-[12.5px] font-semibold leading-snug text-foreground",
											children: node.id === "scope" ? `Applies to — ${workflowScopeLabel(scope, scopeForm?.name)}` : node.label
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground",
											children: node.id === "scope" ? scope.kind === "form" ? scopeForm?.name ?? "Choose which form this runs for" : workflowScopeLabel(scope, scopeForm?.name) : node.type === "trigger" ? Number(node.config?.["delayAmount"] ?? 0) > 0 ? `Starts after ${node.config?.["delayAmount"]} ${node.config?.["delayUnit"] ?? "minutes"}` : "Starts the automation" : String(node.config?.["body"] ?? node.config?.["message"] ?? node.config?.["title"] ?? node.config?.["value"] ?? node.config?.["url"] ?? nodeDef(node.type, node.kind)?.description ?? "")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: (event) => {
												event.stopPropagation();
												setLinkingFrom(node.id);
											},
											className: "absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-card bg-primary shadow",
											title: "Connect this step to another"
										}),
										node.type !== "trigger" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-card bg-muted-foreground" })
									]
								}, node.id)),
								linkingFrom && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "pointer-events-none absolute bottom-3 left-3 rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-primary-foreground",
									children: "Select the next step…"
								})
							]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Step settings",
					children: [!selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Select a step on the canvas to edit it."
					}), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `grid h-7 w-7 place-items-center rounded-md ${TYPE_STYLE[selected.type].chip}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeIcon, {
										type: selected.type,
										className: "h-3.5 w-3.5"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold",
									children: nodeDef(selected.type, selected.kind)?.label ?? selected.kind
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] capitalize text-muted-foreground",
									children: selected.type
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-[11px] font-medium text-muted-foreground",
									children: "Step name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: selected.label,
									onChange: (event) => updateNode(selected.id, { label: event.target.value }),
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
								})]
							}),
							selected.type === "trigger" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[10px] border border-border/70 bg-muted/20 p-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1.5 block text-[11px] font-medium text-muted-foreground",
										children: "Wait before running"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											value: String(selected.config?.["delayAmount"] ?? ""),
											onChange: (event) => setConfig(selected.id, "delayAmount", event.target.value),
											placeholder: "0",
											className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											className: "w-full",
											value: String(selected.config?.["delayUnit"] ?? "minutes"),
											onChange: (value) => setConfig(selected.id, "delayUnit", value),
											options: [
												"minutes",
												"hours",
												"days"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 block text-[10px] text-muted-foreground",
										children: "Leave 0 to run immediately. The run is scheduled and the graph is snapshotted when it fires."
									})
								]
							}),
							(nodeDef(selected.type, selected.kind)?.fields ?? []).map((field) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-[11px] font-medium text-muted-foreground",
										children: field.label
									}),
									field.type === "textarea" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 5,
										value: String(selected.config?.[field.key] ?? ""),
										onChange: (event) => setConfig(selected.id, field.key, event.target.value),
										placeholder: field.placeholder,
										className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
									}) : field.type === "select" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										className: "w-full",
										value: String(selected.config?.[field.key] ?? field.options?.[0] ?? ""),
										onChange: (value) => setConfig(selected.id, field.key, value),
										options: field.options ?? []
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: field.type === "number" ? "number" : "text",
										value: String(selected.config?.[field.key] ?? ""),
										onChange: (event) => setConfig(selected.id, field.key, event.target.value),
										placeholder: field.placeholder,
										className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
									}),
									field.help && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-0.5 block text-[10px] text-muted-foreground",
										children: field.help
									})
								]
							}, field.key)),
							(selected.kind === "send_whatsapp" || selected.kind === "send_email") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "w-full",
								onClick: () => void draftWithAi(),
								disabled: aiBusy,
								children: [aiBusy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3.5 w-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5" }), "Draft with AI"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-[10px] bg-muted/40 p-2.5 text-[10.5px] leading-relaxed text-muted-foreground",
								children: nodeDef(selected.type, selected.kind)?.description
							}),
							selected.type !== "trigger" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "w-full text-destructive",
								onClick: () => removeNode(selected.id),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), "Remove this step"]
							})
						]
					})]
				})
			]
		}),
		result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			title: result.dryRun ? "Last test result" : "Last run",
			className: "mt-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: result.status }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted-foreground",
							children: result.dryRun ? "Dry run — nothing was changed" : "Live run"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ml-auto text-xs text-muted-foreground hover:text-foreground",
							onClick: () => setResult(null),
							children: "Dismiss"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-2 sm:grid-cols-2",
					children: (result.nodes ?? []).map((node) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border p-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [
								node.status === "done" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5 text-success" }),
								node.status === "skipped" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "h-3.5 w-3.5 text-warning" }),
								node.status === "failed" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-3.5 w-3.5 text-destructive" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold",
									children: node.label
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-[11px] text-muted-foreground",
							children: node.detail
						})]
					}, node.id))
				}),
				result.status === "scheduled" && result.scheduledFor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-muted-foreground",
					children: [
						"Paused — the remaining steps resume automatically at ",
						formatDateTime(result.scheduledFor),
						"."
					]
				}),
				(result.nodes ?? []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: result.log
				})
			]
		})
	] });
}
//#endregion
export { WorkflowsPage as component };
