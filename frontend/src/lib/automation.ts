/**
 * Automation catalogue and starter templates.
 *
 * The canvas saves exactly the graph the backend executor understands
 * (`services/workflow-graph.ts`): a trigger node, condition nodes and action
 * nodes with x/y positions. Keeping the catalogue here means the palette, the
 * inspector and the templates can never drift from what actually runs.
 */

export type WorkflowNodeType = "trigger" | "condition" | "action";

export type NodeConfig = Record<string, string | number | boolean>;

export type WorkflowNode = {
  id: string;
  type: WorkflowNodeType;
  kind: string;
  label: string;
  config?: NodeConfig;
  x: number;
  y: number;
};

export type WorkflowEdge = { from: string; to: string };
export type WorkflowGraph = { nodes: WorkflowNode[]; edges: WorkflowEdge[] };

export type NodeField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select";
  options?: string[];
  placeholder?: string;
  help?: string;
};

export type NodeDef = {
  type: WorkflowNodeType;
  kind: string;
  label: string;
  description: string;
  fields: NodeField[];
};

export const TRIGGER_DEFS: NodeDef[] = [
  {
    type: "trigger",
    kind: "lead_created",
    label: "New lead created",
    description: "Fires for every lead from any source: website form, WhatsApp, ads, import or manual entry.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "record_created",
    label: "Any record created",
    description: "Fires when a record is created in the selected module.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "status_changed",
    label: "Status changed",
    description: "Fires when a record status changes. Add a status condition to narrow it.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "booking_confirmed",
    label: "Booking confirmed",
    description: "Fires when a booking moves to Confirmed or Completed.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "invoice_overdue",
    label: "Invoice becomes overdue",
    description: "Fires when an invoice status becomes Overdue.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "payment_received",
    label: "Payment received",
    description: "Fires when a receipt or refund is recorded against an invoice or booking.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "whatsapp_reply",
    label: "WhatsApp reply received",
    description: "Fires when a customer sends a message in the shared WhatsApp inbox. Runs against their linked lead when one exists.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "meeting_scheduled",
    label: "Meeting scheduled",
    description: "Fires when a meeting is scheduled. Optionally send before the meeting time set on the meeting.",
    fields: [],
  },
  {
    type: "trigger",
    kind: "manual",
    label: "Manual / API run",
    description: "Runs only when you press Run now or call the API.",
    fields: [],
  },
];

/**
 * Triggers that only receive events from one module. The editor and the API
 * both refuse to save one of these against another module because it could
 * never fire.
 */
export const TRIGGER_MODULE: Record<string, string> = {
  lead_created: "leads",
  whatsapp_reply: "leads",
  booking_confirmed: "bookings",
  invoice_overdue: "finance",
  meeting_scheduled: "meetings",
};

export const CONDITION_DEFS: NodeDef[] = [
  { type: "condition", kind: "always", label: "Always continue", description: "No filtering — every record continues.", fields: [] },
  {
    type: "condition",
    kind: "status_is",
    label: "Status is",
    description: "Continue only when the record status matches exactly.",
    fields: [{ key: "value", label: "Status", placeholder: "New / Quoted / Overdue" }],
  },
  {
    type: "condition",
    kind: "status_not",
    label: "Status is not",
    description: "Continue unless the record has this status.",
    fields: [{ key: "value", label: "Status to exclude", placeholder: "Lost" }],
  },
  {
    type: "condition",
    kind: "amount_above",
    label: "Amount above",
    description: "Compare the record amount in INR.",
    fields: [{ key: "value", label: "Amount (₹)", type: "number", placeholder: "50000" }],
  },
  {
    type: "condition",
    kind: "amount_below",
    label: "Amount below",
    description: "Compare the record amount in INR.",
    fields: [{ key: "value", label: "Amount (₹)", type: "number", placeholder: "25000" }],
  },
  {
    type: "condition",
    kind: "owner_is",
    label: "Owner contains",
    description: "Continue when the record's owner name contains this text.",
    fields: [{ key: "value", label: "Owner name", placeholder: "Priya" }],
  },
  {
    type: "condition",
    kind: "owner_empty",
    label: "Has no owner",
    description: "Continue only for unassigned records.",
    fields: [],
  },
  {
    type: "condition",
    kind: "destination_is",
    label: "Destination contains",
    description: "Match the destination on the record.",
    fields: [{ key: "value", label: "Destination", placeholder: "Bali" }],
  },
  {
    type: "condition",
    kind: "source_is",
    label: "Lead source is",
    description: "Match the lead source, for example Website, WhatsApp, Google Ads.",
    fields: [{ key: "value", label: "Source", placeholder: "Website" }],
  },
  {
    type: "condition",
    kind: "origin_is",
    label: "Lead origin is",
    description: "Filter by how the lead was created — manual entry, a form, an import or the API.",
    fields: [
      {
        key: "value",
        label: "Origin",
        type: "select",
        options: ["manual", "form", "import", "api"],
      },
    ],
  },
  {
    type: "condition",
    kind: "form_is",
    label: "Lead came from form",
    description: "Match a Form Builder form by its id or slug.",
    fields: [{ key: "value", label: "Form id or slug", placeholder: "form_1720000000000" }],
  },
  {
    type: "condition",
    kind: "message_contains",
    label: "WhatsApp message contains",
    description: "Continue only when the customer's reply contains this word or phrase (case-insensitive).",
    fields: [{ key: "value", label: "Word or phrase", placeholder: "price" }],
  },
  {
    type: "condition",
    kind: "message_not_contains",
    label: "WhatsApp message does not contain",
    description: "Skip the branch when the reply contains this word or phrase.",
    fields: [{ key: "value", label: "Word or phrase", placeholder: "stop" }],
  },
  {
    type: "condition",
    kind: "is_first_inbound",
    label: "First WhatsApp reply",
    description: "Continue only for the customer's first ever inbound WhatsApp message.",
    fields: [],
  },
];

export const ACTION_DEFS: NodeDef[] = [
  {
    type: "action",
    kind: "send_whatsapp",
    label: "Send WhatsApp",
    description: "Sends a WhatsApp message to the record's phone through the connected WhatsApp provider.",
    fields: [
      { key: "body", label: "Message", type: "textarea", placeholder: "Hi! Thanks for your enquiry about {{destination}}. When is a good time to talk?" },
      { key: "to", label: "Send to (optional)", placeholder: "Leave blank to use the record phone" },
    ],
  },
  {
    type: "action",
    kind: "send_email",
    label: "Send email",
    description: "Sends an email to the record's email address through the connected mailbox.",
    fields: [
      { key: "subject", label: "Subject", placeholder: "Your quotation is ready" },
      { key: "body", label: "Email body", type: "textarea", placeholder: "Hi, sharing your quotation…" },
      { key: "to", label: "Send to (optional)", placeholder: "Leave blank to use the record email" },
    ],
  },
  {
    type: "action",
    kind: "create_task",
    label: "Create follow-up task",
    description: "Adds a task to the team's task list so a person follows up.",
    fields: [{ key: "title", label: "Task title", placeholder: "Call the lead and confirm travel dates" }],
  },
  {
    type: "action",
    kind: "notify",
    label: "Notify the team",
    description: "Creates an in-app notification with context from the run.",
    fields: [{ key: "message", label: "Notification", type: "textarea", placeholder: "New high-value lead needs a callback" }],
  },
  {
    type: "action",
    kind: "assign_owner",
    label: "Assign owner",
    description: "Assigns unowned records (or the triggering record) to the person who ran the automation.",
    fields: [],
  },
  {
    type: "action",
    kind: "update_status",
    label: "Update status",
    description: "Moves the triggering record to a new status.",
    fields: [{ key: "value", label: "New status", placeholder: "Contacted" }],
  },
  {
    type: "action",
    kind: "send_alert",
    label: "Send an alert",
    description: "Alerts the team by email, WhatsApp or in-app notification.",
    fields: [
      { key: "message", label: "Alert text", type: "textarea", placeholder: "Invoice is overdue — call the customer" },
      { key: "channel", label: "Channel", type: "select", options: ["email", "whatsapp", "notification"] },
    ],
  },
  {
    type: "action",
    kind: "webhook",
    label: "Call a webhook",
    description: "POSTs the record to any URL — your AI service, Zapier, Make or an internal API.",
    fields: [{ key: "url", label: "Webhook URL", placeholder: "https://example.com/hooks/lead" }],
  },
  {
    type: "action",
    kind: "wait",
    label: "Wait / delay",
    description: "Pauses this branch and resumes the remaining steps after the delay. The graph is snapshotted when it pauses.",
    fields: [
      { key: "amount", label: "Wait for", type: "number", placeholder: "2" },
      { key: "unit", label: "Unit", type: "select", options: ["minutes", "hours", "days"] },
    ],
  },
];

export const ALL_DEFS: NodeDef[] = [...TRIGGER_DEFS, ...CONDITION_DEFS, ...ACTION_DEFS];

export function nodeDef(type: WorkflowNodeType, kind: string): NodeDef | undefined {
  return ALL_DEFS.find((def) => def.type === type && def.kind === kind);
}

export function defaultConfig(def: NodeDef): NodeConfig {
  const config: NodeConfig = {};
  for (const field of def.fields) {
    if (field.type === "select" && field.options?.[0]) config[field.key] = field.options[0];
  }
  // A new Wait step starts at 15 minutes instead of an empty box that never runs.
  if (def.kind === "wait" && config["amount"] === undefined) config["amount"] = 15;
  // A meeting reminder defaults to 30 minutes before the meeting.
  if (def.kind === "meeting_scheduled") {
    if (config["beforeAmount"] === undefined) config["beforeAmount"] = 30;
    if (config["beforeUnit"] === undefined) config["beforeUnit"] = "minutes";
  }
  return config;
}

/** A one-line "what happens" summary, reused on cards and in detail sheets. */
export function graphSummary(graph: WorkflowGraph | null | undefined): string {
  if (!graph || graph.nodes.length === 0) return "No steps yet";
  const labels = graph.nodes
    .filter((node) => node.type !== "trigger")
    .map((node) => node.label)
    .slice(0, 4);
  return labels.length ? labels.join(" → ") : "Trigger only";
}

export type RunNodeResult = {
  id: string;
  label: string;
  status: "done" | "skipped" | "failed";
  detail: string;
};

export type RunResult = {
  status: "success" | "failed" | "skipped" | "scheduled";
  log: string;
  nodes?: RunNodeResult[];
  dryRun?: boolean;
  runId?: string;
  scheduledFor?: string;
};

/* ------------------------------------------------------------------ */
/* Starter templates                                                   */
/* ------------------------------------------------------------------ */

type Step = [WorkflowNodeType, string, string, NodeConfig?];

function flow(steps: Step[]): WorkflowGraph {
  const nodes: WorkflowNode[] = steps.map(([type, kind, label, config], index) => {
    const node: WorkflowNode = {
      id: `n${index + 1}`,
      type,
      kind,
      label,
      x: 40 + index * 250,
      y: index % 2 === 0 ? 120 : 280,
    };
    if (config) node.config = config;
    return node;
  });
  return {
    nodes,
    edges: steps.slice(0, -1).map((_, index) => ({ from: `n${index + 1}`, to: `n${index + 2}` })),
  };
}

/**
 * Scope = which records an automation is allowed to touch.
 *
 * It is stored as a condition node (`origin_is`, `form_is`, `source_is`,
 * `status_is`) so the backend executor filters real records — the label the
 * person sees is only presentation.
 */
export type WorkflowScopeKind = "all" | "manual" | "import" | "form" | "source" | "status";
export type WorkflowScope = { kind: WorkflowScopeKind; value: string };

export const SCOPE_NODE_ID = "scope";

export function workflowScopeLabel(scope: WorkflowScope, formName?: string): string {
  switch (scope.kind) {
    case "manual":
      return "Manual entry only";
    case "import":
      return "Imported leads only";
    case "form":
      return `Form: ${formName || "selected form"}`;
    case "source":
      return `Source: ${scope.value || "choose a source"}`;
    case "status":
      return `Status: ${scope.value || "choose a status"}`;
    default:
      return "All records";
  }
}

export function readWorkflowScope(graph: WorkflowGraph | null | undefined): WorkflowScope {
  const node = graph?.nodes.find((entry) => entry.id === SCOPE_NODE_ID);
  if (!node) return { kind: "all", value: "" };
  const value = String(node.config?.["value"] ?? "");
  if (node.kind === "form_is") return { kind: "form", value };
  if (node.kind === "source_is") return { kind: "source", value };
  if (node.kind === "status_is") return { kind: "status", value };
  if (node.kind === "origin_is") return { kind: value === "import" ? "import" : "manual", value };
  return { kind: "all", value: "" };
}

/**
 * Inserts, updates or removes the scope condition and keeps the wires intact:
 * trigger → scope → (the steps that used to follow the trigger).
 */
export function withWorkflowScope(graph: WorkflowGraph, scope: WorkflowScope): WorkflowGraph {
  const trigger = graph.nodes.find((node) => node.type === "trigger");
  if (!trigger) return graph;
  const existing = graph.nodes.find((node) => node.id === SCOPE_NODE_ID);
  if (!existing && scope.kind === "all") return graph;
  const value = scope.kind === "manual" || scope.kind === "import" ? scope.kind : scope.value.trim();
  if (scope.kind !== "all" && !value) return graph;

  const targets = existing
    ? graph.edges.filter((edge) => edge.from === SCOPE_NODE_ID).map((edge) => edge.to)
    : graph.edges.filter((edge) => edge.from === trigger.id).map((edge) => edge.to);

  const nodes = graph.nodes.filter((node) => node.id !== SCOPE_NODE_ID);
  let edges = graph.edges.filter((edge) => edge.from !== SCOPE_NODE_ID && edge.to !== SCOPE_NODE_ID);

  if (scope.kind === "all") {
    for (const target of targets) {
      if (!edges.some((edge) => edge.from === trigger.id && edge.to === target)) {
        edges.push({ from: trigger.id, to: target });
      }
    }
    return { nodes, edges };
  }

  if (!existing) edges = edges.filter((edge) => edge.from !== trigger.id);

  const kind =
    scope.kind === "form"
      ? "form_is"
      : scope.kind === "source"
        ? "source_is"
        : scope.kind === "status"
          ? "status_is"
          : "origin_is";

  nodes.push({
    id: SCOPE_NODE_ID,
    type: "condition",
    kind,
    label: `Applies to — ${workflowScopeLabel(scope)}`,
    config: { value },
    x: trigger.x + 280,
    y: trigger.y + 170,
  });
  edges.push({ from: trigger.id, to: SCOPE_NODE_ID });
  for (const target of targets) edges.push({ from: SCOPE_NODE_ID, to: target });

  const seen = new Set<string>();
  edges = edges.filter((edge) => {
    const key = `${edge.from}->${edge.to}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { nodes, edges };
}

export type WorkflowTemplate = {
  id: string;
  name: string;
  category: "Leads" | "Quotations" | "Payments" | "Bookings" | "Meetings";
  description: string;
  moduleId: string;
  trigger: string;
  condition: string;
  action: string;
  graph: WorkflowGraph;
};

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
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
      ["trigger", "lead_created", "New lead created"],
      ["action", "send_whatsapp", "Welcome message", { body: "Hi! Thank you for your enquiry. I'm your travel consultant and will share options shortly. Which travel dates are you considering?" }],
      ["action", "create_task", "Call within 30 minutes", { title: "Call the new lead and confirm destination, dates and pax" }],
      ["action", "notify", "Alert the team", { message: "A new lead just arrived and has been contacted on WhatsApp." }],
      ["condition", "owner_empty", "Lead is still unassigned"],
      ["action", "assign_owner", "Assign to the sales desk"],
    ]),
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
      ["trigger", "lead_created", "New lead created"],
      ["action", "send_whatsapp", "Qualifying questions", { body: "Hi! To design the perfect trip, could you share: 1) destination, 2) travel month, 3) number of travellers, 4) budget per person? Our AI assistant will prepare options right away." }],
      ["action", "create_task", "Prepare AI quotation draft", { title: "Use AI Copilot to draft a quotation for this lead" }],
      ["action", "notify", "Notify the owner", { message: "A new lead has been qualified on WhatsApp — open the lead to send a quotation." }],
    ]),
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
      ["trigger", "status_changed", "Quotation status changed"],
      ["condition", "status_is", "Status is Sent", { value: "Sent" }],
      ["action", "send_whatsapp", "WhatsApp the quotation", { body: "Hi! I've just shared your quotation. Please check the itinerary and let me know if you'd like any changes. Happy to hold the hotels for 48 hours." }],
      ["action", "send_email", "Email the quotation", { subject: "Your travel quotation is ready", body: "Hi,\n\nYour quotation is attached. It includes the day-wise plan, inclusions and total price.\n\nReply to this email or message us on WhatsApp for any changes.\n\nWarm regards,\nTravel desk" }],
      ["action", "create_task", "Follow up in 48 hours", { title: "Follow up on the quotation — ask for approval or changes" }],
    ]),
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
      ["trigger", "status_changed", "Quotation status changed"],
      ["condition", "status_not", "Not accepted yet", { value: "Accepted" }],
      ["condition", "status_not", "Not declined", { value: "Declined" }],
      ["action", "send_whatsapp", "Gentle reminder", { body: "Hi {{name}}! Just checking in on the quotation for {{destination}}. Seats and hotel rates are changing quickly — shall I hold your dates?" }],
      ["action", "create_task", "Call and close", { title: "Call the client about the open quotation" }],
      ["action", "send_alert", "Escalate to the manager", { message: "A quotation is still open — please review and reassign if needed.", channel: "notification" }],
    ]),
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
      ["trigger", "invoice_overdue", "Invoice becomes overdue"],
      ["condition", "amount_above", "Amount above zero", { value: 0 }],
      ["action", "send_email", "Payment reminder email", { subject: "Payment reminder for your invoice", body: "Hi,\n\nThis is a gentle reminder that the invoice for your trip is now due. If you have already paid, please ignore this message.\n\nHappy to share a payment link or UPI details.\n\nThank you,\nAccounts" }],
      ["action", "send_whatsapp", "WhatsApp reminder", { body: "Hi! A gentle reminder that your travel invoice is due. Shall I send the payment link?" }],
      ["action", "create_task", "Collection call", { title: "Call the customer about the overdue invoice" }],
      ["action", "send_alert", "Alert accounts", { message: "An invoice is overdue — collection task created.", channel: "notification" }],
    ]),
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
      ["trigger", "payment_received", "Payment received"],
      ["action", "send_whatsapp", "Thank-you message", { body: "Thank you! We've received your payment and updated your booking. Your receipt is on its way." }],
      ["action", "notify", "Tell accounts", { message: "A payment was received — receipt recorded and customer thanked." }],
    ]),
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
      ["trigger", "booking_confirmed", "Booking confirmed"],
      ["action", "send_whatsapp", "Confirmation message", { body: "Your trip is confirmed! 🎉 We'll share vouchers and the final day-wise plan shortly. Please keep your ID documents handy." }],
      ["action", "send_email", "Document checklist", { subject: "Your booking is confirmed — next steps", body: "Hi,\n\nYour booking is confirmed. Please share passport copies and any visa documents so we can complete the formalities.\n\nWe'll send your vouchers 48 hours before departure.\n\nHappy travels!" }],
      ["action", "create_task", "Prepare vouchers", { title: "Prepare vouchers and share the final itinerary with the guest" }],
    ]),
  },
  {
    id: "meeting-reminder",
    name: "Meeting reminder — 30 minutes before",
    category: "Meetings",
    description: "Reminds the guest on WhatsApp 30 minutes before a scheduled meeting and creates a prep task for the host.",
    moduleId: "meetings",
    trigger: "Meeting scheduled",
    condition: "All records",
    action: "WhatsApp reminder + prep task",
    graph: flow([
      ["trigger", "meeting_scheduled", "Meeting scheduled", { beforeAmount: 30, beforeUnit: "minutes" }],
      ["action", "send_whatsapp", "Remind the guest", { body: "Hi {{name}}, a quick reminder about our meeting. Your travel consultant will connect with you as planned. See you shortly!" }],
      ["action", "create_task", "Prepare for the meeting", { title: "Review the meeting agenda and lead notes before the meeting" }],
    ]),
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
      ["trigger", "lead_created", "New lead created"],
      ["condition", "origin_is", "Came from a web form", { value: "form" }],
      ["action", "assign_owner", "Assign to the website desk"],
      ["action", "send_whatsapp", "Instant greeting", { body: "Thanks for enquiring on our website! I'm your travel consultant — when would you like to travel?" }],
      ["action", "create_task", "Same-day callback", { title: "Call the website enquiry today" }],
    ]),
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
      ["trigger", "whatsapp_reply", "WhatsApp reply received"],
      ["condition", "is_first_inbound", "First WhatsApp reply"],
      ["action", "send_whatsapp", "Welcome the customer", { body: "Hi {{name}}! Thank you for messaging us. To plan the best trip for you, could you share your destination, travel dates and number of travellers?" }],
      ["action", "create_task", "Reply within 10 minutes", { title: "Answer the new WhatsApp enquiry and capture destination, dates and pax" }],
      ["action", "notify", "Tell the sales desk", { message: "A new WhatsApp conversation started — first reply happens automatically. Please take over the chat." }],
    ]),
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
      ["trigger", "whatsapp_reply", "WhatsApp reply received"],
      ["condition", "message_contains", "Asked about price", { value: "price" }],
      ["action", "send_whatsapp", "Answer the price question", { body: "Happy to help with pricing! Packages depend on dates, hotel category and pax. Share those three details and I'll send an exact quote today." }],
      ["action", "create_task", "Send a tailored quote", { title: "Prepare a tailored quote after the WhatsApp price question" }],
    ]),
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
      ["trigger", "lead_created", "New lead created", { delayAmount: 30, delayUnit: "minutes" }],
      ["action", "send_whatsapp", "Delayed welcome", { body: "Hi {{name}}! Thanks for your enquiry about {{destination}}. I'm your travel consultant — when would you like to travel?" }],
      ["action", "create_task", "Call the lead", { title: "Call the new lead and confirm destination, dates and pax" }],
      ["action", "notify", "Alert the desk", { message: "A new lead received the delayed WhatsApp welcome — please follow up." }],
    ]),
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
      ["trigger", "status_changed", "Quotation status changed"],
      ["condition", "status_is", "Status is Sent", { value: "Sent" }],
      ["action", "wait", "Wait 2 days", { amount: 2, unit: "days" }],
      ["condition", "status_not", "Not accepted", { value: "Accepted" }],
      ["condition", "status_not", "Not declined", { value: "Declined" }],
      ["action", "send_whatsapp", "Follow up on WhatsApp", { body: "Hi {{name}}, just checking in on the quotation for {{destination}}. Would you like me to hold the seats or adjust the hotels?" }],
      ["action", "create_task", "Call after the follow-up", { title: "Call the client after the 2-day quotation follow-up" }],
    ]),
  },
  {
    id: "unassigned-lead-routing",
    name: "Unassigned lead — route to sales desk",
    category: "Leads",
    description: "Catches leads without an owner, assigns them to the sales desk and creates a clear first-response task.",
    moduleId: "leads",
    trigger: "New lead created",
    condition: "Lead has no owner",
    action: "Assign + task + notify",
    graph: flow([
      ["trigger", "lead_created", "New lead created"],
      ["condition", "owner_empty", "Lead has no owner"],
      ["action", "assign_owner", "Assign to sales desk"],
      ["action", "create_task", "Respond within 15 minutes", { title: "Contact the unassigned lead and confirm their travel requirements" }],
      ["action", "notify", "Alert sales desk", { message: "An unassigned lead has been routed to the sales desk. Please respond within 15 minutes." }],
    ]),
  },
  {
    id: "booking-cancelled-recovery",
    name: "Cancelled booking — recover and review",
    category: "Bookings",
    description: "When a booking is cancelled, create a recovery call task and notify the booking owner so the reason and next steps are recorded.",
    moduleId: "bookings",
    trigger: "Status changed",
    condition: "Booking status is Cancelled",
    action: "Recovery task + team alert",
    graph: flow([
      ["trigger", "status_changed", "Booking status changed"],
      ["condition", "status_is", "Status is Cancelled", { value: "Cancelled" }],
      ["action", "create_task", "Call traveller and record reason", { title: "Contact the traveller, confirm cancellation reason and discuss rebooking options" }],
      ["action", "notify", "Alert booking team", { message: "A booking was cancelled. Review supplier cancellation terms and contact the traveller." }],
    ]),
  },
];
