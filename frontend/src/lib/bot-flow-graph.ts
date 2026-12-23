import type { Edge, Node } from "@xyflow/react";

/**
 * WhatsApp automated chat flow graph — shared by the visual canvas, the list
 * page and the test simulator. The server compiles the same graph on save, so
 * preview and live runtime follow identical rules.
 */

export type BotNodeType =
  | "trigger"
  | "message"
  | "question"
  | "quick_replies"
  | "list_menu"
  | "condition"
  | "tag"
  | "handoff"
  | "delay"
  | "document";

export type FlowDocumentType = "quotation" | "invoice" | "itinerary" | "package";

export const DOCUMENT_TYPE_OPTIONS: Array<{ value: FlowDocumentType; label: string }> = [
  { value: "quotation", label: "Quotation PDF" },
  { value: "invoice", label: "Invoice PDF" },
  { value: "itinerary", label: "Itinerary PDF" },
  { value: "package", label: "Tour Package PDF" },
];

export type BotOption = {
  label: string;
  value: string;
  description?: string;
};

export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "greater_than"
  | "less_than"
  | "exists";

export type BotNodeData = {
  text?: string;
  options?: BotOption[];
  field?: string;
  validation?: string;
  operator?: ConditionOperator;
  value?: string;
  tag?: string;
  delaySeconds?: number;
  documentType?: FlowDocumentType;
  keywords?: string;
  buttonText?: string;
} & Record<string, unknown>;

export type BotGraphNode = Node<BotNodeData, BotNodeType>;
export type BotGraphEdge = Edge;
export type BotGraph = { nodes: BotGraphNode[]; edges: BotGraphEdge[] };

export type LocalFlowStep = {
  id: string;
  type: Exclude<BotNodeType, "trigger">;
  text?: string;
  options?: BotOption[];
  branches?: Record<string, string>;
  next?: string | null;
  delaySeconds?: number;
  documentType?: FlowDocumentType;
  tag?: string;
  field?: string;
  validation?: string;
  meta?: Record<string, unknown>;
};

export type StageOption = {
  value: string;
  label: string;
  group: string;
};

export const LEAD_FIELD_OPTIONS: StageOption[] = [
  { value: "name", label: "Name", group: "Lead" },
  { value: "phone", label: "Phone", group: "Lead" },
  { value: "email", label: "Email", group: "Lead" },
  { value: "destination", label: "Destination", group: "Trip" },
  { value: "travelerType", label: "Traveller Type", group: "Trip" },
  { value: "adults", label: "Number of Adults", group: "Trip" },
  { value: "children", label: "Number of Children", group: "Trip" },
  { value: "pax", label: "Total Travellers", group: "Trip" },
  { value: "budget", label: "Budget / Amount", group: "Trip" },
  { value: "tripStartDate", label: "Trip Start Date", group: "Trip" },
  { value: "tripEndDate", label: "Trip End Date", group: "Trip" },
  { value: "travelDate", label: "Travel Date", group: "Trip" },
  { value: "source", label: "Lead Source", group: "Lead" },
  { value: "notes", label: "Notes", group: "Other" },
];

export const FIELD_LABELS: Record<string, string> = Object.fromEntries(
  LEAD_FIELD_OPTIONS.map((option) => [option.value, option.label]),
);

export const VALIDATION_OPTIONS = [
  { value: "text", label: "Text (any answer)" },
  { value: "name", label: "Name" },
  { value: "number", label: "Numeric" },
  { value: "amount", label: "Numeric / Amount" },
  { value: "date", label: "Date (Flexible)" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone (8+ digits)" },
];

export const CONDITION_OPERATOR_OPTIONS: Array<{ value: ConditionOperator; label: string }> = [
  { value: "equals", label: "equals" },
  { value: "not_equals", label: "does not equal" },
  { value: "contains", label: "contains" },
  { value: "greater_than", label: "is greater than" },
  { value: "less_than", label: "is less than" },
  { value: "exists", label: "has a value" },
];

export const NODE_DEFS: Record<
  BotNodeType,
  {
    label: string;
    subtitle: string;
    badge: string;
    hint: string;
    color: string;
    bubble: string;
  }
> = {
  trigger: {
    label: "Start",
    subtitle: "Trigger keywords",
    badge: "START",
    hint: "Flow starts when a WhatsApp message contains one of these keywords.",
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    bubble: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  quick_replies: {
    label: "Quick Replies",
    subtitle: "Up to 3 Interactive Buttons",
    badge: "REPLY",
    hint: "Customer taps one button; each button can continue to a different step.",
    color: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    bubble: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  list_menu: {
    label: "Interactive List Menu",
    subtitle: "Up to 10 Options • Menu Picker",
    badge: "LIST MENU",
    hint: "Customer opens a list and picks one row. Great for budgets or packages.",
    color: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    bubble: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  question: {
    label: "Ask Question",
    subtitle: "User Input / Detail Capture",
    badge: "QUESTION",
    hint: "Ask for a detail, validate it, and save the answer to the lead.",
    color: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    bubble: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  message: {
    label: "Standard Text",
    subtitle: "Send a message",
    badge: "TEXT",
    hint: "Send a plain WhatsApp message and continue to the next step.",
    color: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    bubble: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  condition: {
    label: "Condition",
    subtitle: "Branch on lead data",
    badge: "BRANCH",
    hint: "Check a lead field or earlier answer and take the Yes or No path.",
    color: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    bubble: "bg-amber-50 dark:bg-amber-500/10",
  },
  tag: {
    label: "Tag Lead",
    subtitle: "Add a label to the lead",
    badge: "TAG",
    hint: "Add a real tag on the lead record, for example Hot lead.",
    color: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
    bubble: "bg-pink-50 dark:bg-pink-500/10",
  },
  handoff: {
    label: "Handoff",
    subtitle: "Send the chat to a human agent",
    badge: "HANDOFF",
    hint: "Stop the bot, notify the team and keep the lead with full context.",
    color: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
    bubble: "bg-orange-50 dark:bg-orange-500/10",
  },
  delay: {
    label: "Delay",
    subtitle: "Wait before the next step",
    badge: "WAIT",
    hint: "Pause the flow for a set time, then continue automatically.",
    color: "bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300",
    bubble: "bg-slate-50 dark:bg-slate-500/10",
  },
  document: {
    label: "Generate Document",
    subtitle: "Quotation, invoice, itinerary or package PDF",
    badge: "DOCUMENT",
    hint: "Create the PDF from captured answers and send it on WhatsApp.",
    color: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    bubble: "bg-teal-50 dark:bg-teal-500/10",
  },
};

export const ADD_STEP_ORDER: BotNodeType[] = [
  "quick_replies",
  "question",
  "list_menu",
  "message",
  "condition",
  "tag",
  "document",
  "delay",
  "handoff",
];

let idCounter = 0;
export function newId(prefix = "n"): string {
  idCounter += 1;
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}-${idCounter}`;
}

export function optionValue(label: string, value?: string): string {
  const explicit = (value ?? "").trim().toLowerCase();
  if (explicit) return explicit.slice(0, 60);
  const slug = (label ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return (slug || "option").slice(0, 60);
}

export function defaultNodeData(type: BotNodeType): BotNodeData {
  switch (type) {
    case "trigger":
      return { keywords: "" };
    case "quick_replies":
      return {
        text: "Are you Travelling?",
        options: [
          { label: "Solo", value: "solo" },
          { label: "Couple", value: "couple" },
        ],
        field: "",
      };
    case "list_menu":
      return {
        text: "",
        buttonText: "Select one",
        options: [
          { label: "50K", value: "50000" },
          { label: "1 Lac", value: "100000" },
        ],
        field: "",
      };
    case "question":
      return { text: "", field: "notes", validation: "text" };
    case "message":
      return { text: "" };
    case "condition":
      return { field: "destination", operator: "exists", value: "" };
    case "tag":
      return { tag: "Hot lead" };
    case "handoff":
      return { text: "A travel expert will continue with you here." };
    case "delay":
      return { delaySeconds: 3600 };
    case "document":
      return {
        documentType: "quotation",
        text: "Namaste {{lead.name}}, aapka document {{lead.destination}} ke liye taiyar hai. PDF attach kar diya hai.",
      };
  }
}

export function makeNode(
  type: BotNodeType,
  position: { x: number; y: number },
  data?: Partial<BotNodeData>,
  id?: string,
): BotGraphNode {
  return {
    id: id ?? newId(type === "trigger" ? "start" : "step"),
    type,
    position,
    deletable: type !== "trigger",
    data: { ...defaultNodeData(type), ...(data ?? {}) } as BotNodeData,
  };
}

export function makeEdge(source: string, target: string, sourceHandle = "default"): BotGraphEdge {
  return {
    id: `${source}::${sourceHandle}::${target}`,
    source,
    target,
    sourceHandle,
    type: "default",
  };
}

export function keywordsFromText(text: string): string[] {
  return text
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);
}

export function triggerNode(graph: BotGraph): BotGraphNode | undefined {
  return graph.nodes.find((node) => node.type === "trigger");
}

export function graphKeywords(graph: BotGraph): string[] {
  return keywordsFromText(String(triggerNode(graph)?.data.keywords ?? ""));
}

export function graphNodeCount(graph: BotGraph): number {
  return graph.nodes.filter((node) => node.type !== "trigger").length;
}

export function flowNodeCountFromSteps(steps: unknown): number {
  return Array.isArray(steps) ? steps.length : 0;
}

/* ------------------------------------------------------------------ *
 * Templates
 * ------------------------------------------------------------------ */

export type FlowTemplate = {
  id: string;
  name: string;
  category: string;
  description: string;
  flowName: string;
  flowDescription: string;
  build: () => BotGraph;
};

function travelTemplate(): BotGraph {
  const trigger = makeNode("trigger", { x: 0, y: 300 }, { keywords: "trip, travel, holiday, enquiry" }, "start");
  const quick = makeNode(
    "quick_replies",
    { x: 340, y: 190 },
    {
      text: "Are you Travelling?",
      options: [
        { label: "Solo", value: "solo" },
        { label: "Couple", value: "couple" },
        { label: "Group", value: "group" },
      ],
      field: "travelerType",
    },
    "quick-travel",
  );
  const adults = makeNode(
    "question",
    { x: 790, y: 60 },
    {
      text: "{{lead.name}}, aapke group me kitne adults travel kar rahe hai?",
      field: "adults",
      validation: "number",
    },
    "q-adults",
  );
  const children = makeNode(
    "question",
    { x: 790, y: 470 },
    {
      text: "Kitne bache saath jayenge? (0 likhe agar koi nahi)",
      field: "children",
      validation: "number",
    },
    "q-children",
  );
  const destination = makeNode(
    "question",
    { x: 1210, y: 60 },
    {
      text: "Aap kahan travel karna chahte hai? (Destination)",
      field: "destination",
      validation: "text",
    },
    "q-destination",
  );
  const startDate = makeNode(
    "question",
    { x: 1210, y: 470 },
    {
      text: "{{trip.destination}} kab jaane ka plan hai? (Start date)",
      field: "tripStartDate",
      validation: "date",
    },
    "q-start",
  );
  const endDate = makeNode(
    "question",
    { x: 1210, y: 880 },
    {
      text: "{{trip.startDate}} se kab tak trip rahegi? (End date)",
      field: "tripEndDate",
      validation: "date",
    },
    "q-end",
  );
  const budget = makeNode(
    "list_menu",
    { x: 1640, y: 470 },
    {
      text: "{{lead.name}}, aapka budget kya hai?\n{{trip.destination}} · {{trip.startDate}} se {{trip.endDate}} · {{trip.pax}} log",
      buttonText: "Select budget",
      options: [
        { label: "50K", value: "50000" },
        { label: "1 Lac", value: "100000" },
        { label: "3 Lacs", value: "300000" },
      ],
      field: "budget",
    },
    "list-budget",
  );
  const summary = makeNode(
    "message",
    { x: 2060, y: 470 },
    {
      text: "{{lead.name}}, aapki saari requirements note kar li gayi hai. Hamari team {{trip.destination}} trip ke liye {{trip.startDate}} se pehle aapse contact karegi.",
    },
    "msg-summary",
  );
  const handoff = makeNode(
    "handoff",
    { x: 2450, y: 470 },
    { text: "Dhanyavaad! Ek travel expert aapse yahan WhatsApp par baat karenge." },
    "handoff-team",
  );

  const edges = [
    makeEdge("start", "quick-travel"),
    makeEdge("quick-travel", "q-adults", "opt-0"),
    makeEdge("quick-travel", "q-adults", "opt-1"),
    makeEdge("quick-travel", "q-adults", "opt-2"),
    makeEdge("q-adults", "q-children"),
    makeEdge("q-children", "q-destination"),
    makeEdge("q-destination", "q-start"),
    makeEdge("q-start", "q-end"),
    makeEdge("q-end", "list-budget"),
    makeEdge("list-budget", "msg-summary", "opt-0"),
    makeEdge("list-budget", "msg-summary", "opt-1"),
    makeEdge("list-budget", "msg-summary", "opt-2"),
    makeEdge("msg-summary", "handoff-team"),
  ];
  return { nodes: [trigger, quick, adults, children, destination, startDate, endDate, budget, summary, handoff], edges };
}

function leadCaptureTemplate(): BotGraph {
  const trigger = makeNode("trigger", { x: 40, y: 220 }, { keywords: "lead, enquiry, quote" }, "start");
  const name = makeNode("question", { x: 400, y: 180 }, { text: "Aapka naam kya hai?", field: "name", validation: "name" }, "q-name");
  const phone = makeNode("question", { x: 780, y: 180 }, { text: "Aapka WhatsApp number?", field: "phone", validation: "phone" }, "q-phone");
  const email = makeNode("question", { x: 1160, y: 180 }, { text: "Aapka email address?", field: "email", validation: "email" }, "q-email");
  const destination = makeNode("question", { x: 1540, y: 180 }, { text: "Kaunsi destination ka plan hai?", field: "destination", validation: "text" }, "q-destination");
  const handoff = makeNode("handoff", { x: 1920, y: 180 }, { text: "Thank you {{lead.name}}! Hamari team aapse jald contact karegi." }, "handoff");
  return {
    nodes: [trigger, name, phone, email, destination, handoff],
    edges: [
      makeEdge("start", "q-name"),
      makeEdge("q-name", "q-phone"),
      makeEdge("q-phone", "q-email"),
      makeEdge("q-email", "q-destination"),
      makeEdge("q-destination", "handoff"),
    ],
  };
}

function blankTemplate(): BotGraph {
  return {
    nodes: [makeNode("trigger", { x: 80, y: 220 }, { keywords: "" }, "start")],
    edges: [],
  };
}

/** Shared greeting menu used by several company-style flows. */
function welcomeMenuTemplate(): BotGraph {
  const trigger = makeNode("trigger", { x: 0, y: 280 }, { keywords: "hi, hello, hey, menu, start" }, "start");
  const menu = makeNode(
    "quick_replies",
    { x: 360, y: 220 },
    {
      text: "Namaste {{lead.name}}! Welcome to our travel desk. How can we help you today?",
      options: [
        { label: "New Enquiry", value: "new-enquiry" },
        { label: "My Booking", value: "my-booking" },
        { label: "Talk to Agent", value: "agent" },
      ],
    },
    "menu",
  );
  const newEnquiry = makeNode(
    "question",
    { x: 800, y: 40 },
    { text: "Great! Kaunsi destination ka plan hai?", field: "destination", validation: "text" },
    "q-destination",
  );
  const bookingRef = makeNode(
    "question",
    { x: 800, y: 300 },
    { text: "Please share your booking reference number.", validation: "text" },
    "q-booking",
  );
  const handoff = makeNode(
    "handoff",
    { x: 800, y: 560 },
    { text: "Sure, connecting you with a travel expert. Please share your question here." },
    "handoff",
  );
  return {
    nodes: [trigger, menu, newEnquiry, bookingRef, handoff],
    edges: [
      makeEdge("start", "menu"),
      makeEdge("menu", "q-destination", "opt-0"),
      makeEdge("menu", "q-booking", "opt-1"),
      makeEdge("menu", "handoff", "opt-2"),
      makeEdge("q-destination", "handoff"),
      makeEdge("q-booking", "handoff"),
    ],
  };
}

function appointmentTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "appointment, demo, meeting, schedule, book meeting" },
    "start",
  );
  const name = makeNode(
    "question",
    { x: 360, y: 200 },
    { text: "Namaste! Aapka naam kya hai?", field: "name", validation: "name" },
    "q-name",
  );
  const date = makeNode(
    "question",
    { x: 740, y: 200 },
    { text: "{{lead.name}}, kis date ko appointment book karna chahte hai? (e.g. 15 Jan)", validation: "date" },
    "q-date",
  );
  const slot = makeNode(
    "quick_replies",
    { x: 1120, y: 200 },
    {
      text: "Kaunsa time slot aapko suit karta hai?",
      options: [
        { label: "Morning 10-1", value: "morning" },
        { label: "Afternoon 1-4", value: "afternoon" },
        { label: "Evening 4-7", value: "evening" },
      ],
    },
    "quick-slot",
  );
  const confirm = makeNode(
    "message",
    { x: 1500, y: 200 },
    { text: "Thank you {{lead.name}}! Aapki appointment request note ho gayi hai. Hamari team confirmation ke liye jald call karegi." },
    "msg-confirm",
  );
  const tag = makeNode("tag", { x: 1860, y: 200 }, { tag: "Appointment booked" }, "tag-appointment");
  const handoff = makeNode(
    "handoff",
    { x: 2220, y: 200 },
    { text: "Aapki appointment ke liye ek executive aapse yahan baat karega." },
    "handoff",
  );
  return {
    nodes: [trigger, name, date, slot, confirm, tag, handoff],
    edges: [
      makeEdge("start", "q-name"),
      makeEdge("q-name", "q-date"),
      makeEdge("q-date", "quick-slot"),
      makeEdge("quick-slot", "msg-confirm", "opt-0"),
      makeEdge("quick-slot", "msg-confirm", "opt-1"),
      makeEdge("quick-slot", "msg-confirm", "opt-2"),
      makeEdge("msg-confirm", "tag-appointment"),
      makeEdge("tag-appointment", "handoff"),
    ],
  };
}

function pricingTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "price, pricing, cost, package, quote, rate" },
    "start",
  );
  const packages = makeNode(
    "list_menu",
    { x: 360, y: 200 },
    {
      text: "Kaunsi package ke liye price chahiye? Neeche list se select karein.",
      buttonText: "View packages",
      field: "destination",
      options: [
        { label: "Maldives", value: "maldives" },
        { label: "Dubai", value: "dubai" },
        { label: "Thailand", value: "thailand" },
        { label: "Bali", value: "bali" },
        { label: "Europe", value: "europe" },
        { label: "Domestic India", value: "domestic-india" },
      ],
    },
    "list-packages",
  );
  const travelDate = makeNode(
    "question",
    { x: 760, y: 60 },
    { text: "{{lead.destination}} trip kab start karni hai? (e.g. 15 Jan)", field: "travelDate", validation: "date" },
    "q-date",
  );
  const pax = makeNode(
    "question",
    { x: 1120, y: 60 },
    { text: "Kitne log travel kar rahe hai?", field: "pax", validation: "number" },
    "q-pax",
  );
  const budget = makeNode(
    "list_menu",
    { x: 1480, y: 60 },
    {
      text: "Aapka approx budget per person kya hai?",
      buttonText: "Select budget",
      field: "budget",
      options: [
        { label: "Under 50K", value: "under-50k" },
        { label: "50K - 1 Lac", value: "50k-1-lac" },
        { label: "1 - 2 Lac", value: "1-2-lac" },
        { label: "2 Lac+", value: "2-lac-plus" },
      ],
    },
    "list-budget",
  );
  const summary = makeNode(
    "message",
    { x: 1840, y: 60 },
    {
      text: "{{lead.name}}, {{lead.destination}} ke liye {{lead.pax}} travellers, {{lead.travelDate}} travel date aur budget {{lead.budget}} ke saath aapki quote request note kar li hai. Hamari team detailed itinerary bhejegi.",
    },
    "msg-summary",
  );
  const tag = makeNode("tag", { x: 2200, y: 60 }, { tag: "Price enquiry" }, "tag-price");
  const handoff = makeNode(
    "handoff",
    { x: 2560, y: 60 },
    { text: "Ek travel expert aapse quote ke liye jald contact karega." },
    "handoff",
  );
  return {
    nodes: [trigger, packages, travelDate, pax, budget, summary, tag, handoff],
    edges: [
      makeEdge("start", "list-packages"),
      makeEdge("list-packages", "q-date", "opt-0"),
      makeEdge("list-packages", "q-date", "opt-1"),
      makeEdge("list-packages", "q-date", "opt-2"),
      makeEdge("list-packages", "q-date", "opt-3"),
      makeEdge("list-packages", "q-date", "opt-4"),
      makeEdge("list-packages", "q-date", "opt-5"),
      makeEdge("q-date", "q-pax"),
      makeEdge("q-pax", "list-budget"),
      makeEdge("list-budget", "msg-summary", "opt-0"),
      makeEdge("list-budget", "msg-summary", "opt-1"),
      makeEdge("list-budget", "msg-summary", "opt-2"),
      makeEdge("list-budget", "msg-summary", "opt-3"),
      makeEdge("msg-summary", "tag-price"),
      makeEdge("tag-price", "handoff"),
    ],
  };
}

function supportTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 280 },
    { keywords: "help, support, issue, complaint, refund" },
    "start",
  );
  const menu = makeNode(
    "quick_replies",
    { x: 360, y: 220 },
    {
      text: "Hi {{lead.name}}, we are here to help. What do you need assistance with?",
      options: [
        { label: "Booking Status", value: "booking-status" },
        { label: "Refund / Cancel", value: "refund" },
        { label: "Talk to Agent", value: "agent" },
      ],
    },
    "quick-menu",
  );
  const bookingRef = makeNode(
    "question",
    { x: 800, y: 40 },
    { text: "Please share your booking ID or registered phone number.", validation: "text" },
    "q-booking",
  );
  const refundRef = makeNode(
    "question",
    { x: 800, y: 300 },
    { text: "Please share your booking ID and reason for cancellation or refund.", field: "notes", validation: "text" },
    "q-refund",
  );
  const refundTag = makeNode("tag", { x: 1160, y: 300 }, { tag: "Refund requested" }, "tag-refund");
  const handoff = makeNode(
    "handoff",
    { x: 1160, y: 560 },
    { text: "Our support executive will assist you shortly. Please stay on this chat." },
    "handoff",
  );
  return {
    nodes: [trigger, menu, bookingRef, refundRef, refundTag, handoff],
    edges: [
      makeEdge("start", "quick-menu"),
      makeEdge("quick-menu", "q-booking", "opt-0"),
      makeEdge("quick-menu", "q-refund", "opt-1"),
      makeEdge("quick-menu", "handoff", "opt-2"),
      makeEdge("q-booking", "handoff"),
      makeEdge("q-refund", "tag-refund"),
      makeEdge("tag-refund", "handoff"),
    ],
  };
}

function faqTemplate(): BotGraph {
  const trigger = makeNode("trigger", { x: 0, y: 300 }, { keywords: "faq, info, question, help" }, "start");
  const topics = makeNode(
    "list_menu",
    { x: 360, y: 260 },
    {
      text: "Kis baare me jaanna chahte hai? Neeche options me se choose karein.",
      buttonText: "Choose topic",
      options: [
        { label: "Visa Process", value: "visa-process" },
        { label: "Payment Options", value: "payment-options" },
        { label: "Cancellation Policy", value: "cancellation-policy" },
        { label: "Baggage Allowance", value: "baggage" },
        { label: "Travel Insurance", value: "insurance" },
        { label: "Talk to Agent", value: "agent" },
      ],
    },
    "list-topics",
  );
  const visa = makeNode(
    "message",
    { x: 780, y: 20 },
    {
      text: "Visa process: Passport 6+ months valid hona chahiye, 2 photos, bank statement aur itinerary required hoti hai. Hum documents verify karke visa file karte hai.",
    },
    "msg-visa",
  );
  const payment = makeNode(
    "message",
    { x: 780, y: 180 },
    {
      text: "Payment options: UPI, bank transfer, credit/debit card aur EMI available hai. Booking confirm karne ke liye 30% advance dena hota hai.",
    },
    "msg-payment",
  );
  const cancellation = makeNode(
    "message",
    { x: 780, y: 340 },
    {
      text: "Cancellation policy: Travel date se 15+ din pehle cancel karne par 20% charge, 7-15 din par 50%, aur 7 din se kam par non-refundable hota hai.",
    },
    "msg-cancellation",
  );
  const baggage = makeNode(
    "message",
    { x: 780, y: 500 },
    {
      text: "Baggage allowance: Economy class me usually 15-20 kg check-in aur 7 kg cabin baggage milta hai. Exact limit ticket par mention hoti hai.",
    },
    "msg-baggage",
  );
  const insurance = makeNode(
    "message",
    { x: 780, y: 660 },
    {
      text: "Travel insurance: International trips ke liye insurance strongly recommended hai. Hum visa ke saath insurance assist kar sakte hai.",
    },
    "msg-insurance",
  );
  const handoff = makeNode(
    "handoff",
    { x: 1160, y: 420 },
    { text: "Thank you! Koi aur sawaal ho to batayein, hamari team aapki madad karegi." },
    "handoff",
  );
  return {
    nodes: [trigger, topics, visa, payment, cancellation, baggage, insurance, handoff],
    edges: [
      makeEdge("start", "list-topics"),
      makeEdge("list-topics", "msg-visa", "opt-0"),
      makeEdge("list-topics", "msg-payment", "opt-1"),
      makeEdge("list-topics", "msg-cancellation", "opt-2"),
      makeEdge("list-topics", "msg-baggage", "opt-3"),
      makeEdge("list-topics", "msg-insurance", "opt-4"),
      makeEdge("list-topics", "handoff", "opt-5"),
      makeEdge("msg-visa", "handoff"),
      makeEdge("msg-payment", "handoff"),
      makeEdge("msg-cancellation", "handoff"),
      makeEdge("msg-baggage", "handoff"),
      makeEdge("msg-insurance", "handoff"),
    ],
  };
}

function feedbackTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "feedback, review, rating, experience" },
    "start",
  );
  const rating = makeNode(
    "list_menu",
    { x: 360, y: 220 },
    {
      text: "Thank you for travelling with us, {{lead.name}}! How was your experience?",
      buttonText: "Rate your trip",
      options: [
        { label: "5 - Excellent", value: "5" },
        { label: "4 - Good", value: "4" },
        { label: "3 - Okay", value: "3" },
        { label: "2 - Poor", value: "2" },
        { label: "1 - Bad", value: "1" },
      ],
    },
    "list-rating",
  );
  const comments = makeNode(
    "question",
    { x: 760, y: 220 },
    { text: "What did you like most? Any suggestions to improve?", field: "notes", validation: "text" },
    "q-comments",
  );
  const tag = makeNode("tag", { x: 1120, y: 220 }, { tag: "Feedback received" }, "tag-feedback");
  const thanks = makeNode(
    "message",
    { x: 1480, y: 220 },
    { text: "Thank you {{lead.name}}! Aapka feedback hamari team ke liye bahut valuable hai." },
    "msg-thanks",
  );
  return {
    nodes: [trigger, rating, comments, tag, thanks],
    edges: [
      makeEdge("start", "list-rating"),
      makeEdge("list-rating", "q-comments", "opt-0"),
      makeEdge("list-rating", "q-comments", "opt-1"),
      makeEdge("list-rating", "q-comments", "opt-2"),
      makeEdge("list-rating", "q-comments", "opt-3"),
      makeEdge("list-rating", "q-comments", "opt-4"),
      makeEdge("q-comments", "tag-feedback"),
      makeEdge("tag-feedback", "msg-thanks"),
    ],
  };
}

function offerTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "offer, discount, deal, sale, promo" },
    "start",
  );
  const intro = makeNode(
    "message",
    { x: 360, y: 200 },
    {
      text: "{{lead.name}}, hamare paas is season ke special offers hai! Limited seats, aaj hi book karein.",
    },
    "msg-intro",
  );
  const offers = makeNode(
    "list_menu",
    { x: 720, y: 200 },
    {
      text: "Kaunsi offer dekhni hai?",
      buttonText: "View offers",
      options: [
        { label: "Honeymoon Special", value: "honeymoon" },
        { label: "Family Package", value: "family" },
        { label: "Adventure Trip", value: "adventure" },
        { label: "Budget Getaway", value: "budget" },
      ],
    },
    "list-offers",
  );
  const travelDate = makeNode(
    "question",
    { x: 1080, y: 200 },
    { text: "Kab travel karna chahte hai? (e.g. next month)", field: "travelDate", validation: "date" },
    "q-date",
  );
  const tag = makeNode("tag", { x: 1440, y: 200 }, { tag: "Offer lead" }, "tag-offer");
  const handoff = makeNode(
    "handoff",
    { x: 1800, y: 200 },
    { text: "Hamari team aapko best offer ke saath call karegi. Dhanyavaad!" },
    "handoff",
  );
  return {
    nodes: [trigger, intro, offers, travelDate, tag, handoff],
    edges: [
      makeEdge("start", "msg-intro"),
      makeEdge("msg-intro", "list-offers"),
      makeEdge("list-offers", "q-date", "opt-0"),
      makeEdge("list-offers", "q-date", "opt-1"),
      makeEdge("list-offers", "q-date", "opt-2"),
      makeEdge("list-offers", "q-date", "opt-3"),
      makeEdge("q-date", "tag-offer"),
      makeEdge("tag-offer", "handoff"),
    ],
  };
}

function corporateTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "corporate, group, company, office, team outing" },
    "start",
  );
  const name = makeNode(
    "question",
    { x: 360, y: 160 },
    { text: "Namaste! Aapka naam kya hai?", field: "name", validation: "name" },
    "q-name",
  );
  const company = makeNode(
    "question",
    { x: 740, y: 160 },
    { text: "Aapki company ka naam?", validation: "text" },
    "q-company",
  );
  const pax = makeNode(
    "question",
    { x: 1120, y: 160 },
    { text: "Kitne log travel kar rahe hai? (Group size)", field: "pax", validation: "number" },
    "q-pax",
  );
  const destination = makeNode(
    "question",
    { x: 1500, y: 160 },
    { text: "Destination kya hai?", field: "destination", validation: "text" },
    "q-destination",
  );
  const travelDate = makeNode(
    "question",
    { x: 1880, y: 160 },
    { text: "Travel date? (e.g. 15 Jan)", field: "travelDate", validation: "date" },
    "q-date",
  );
  const budget = makeNode(
    "list_menu",
    { x: 2260, y: 160 },
    {
      text: "Approx budget per person?",
      buttonText: "Select budget",
      field: "budget",
      options: [
        { label: "Under 50K", value: "under-50k" },
        { label: "50K - 1 Lac", value: "50k-1-lac" },
        { label: "1 - 2 Lac", value: "1-2-lac" },
        { label: "2 Lac+", value: "2-lac-plus" },
      ],
    },
    "list-budget",
  );
  const summary = makeNode(
    "message",
    { x: 2620, y: 160 },
    {
      text: "{{lead.name}}, {{lead.pax}} travellers ke liye {{lead.destination}} corporate trip ({{lead.travelDate}}, budget {{lead.budget}}) note kar liya hai. Hamari team proposal bhejegi.",
    },
    "msg-summary",
  );
  const tag = makeNode("tag", { x: 2980, y: 160 }, { tag: "Corporate lead" }, "tag-corporate");
  const handoff = makeNode(
    "handoff",
    { x: 3340, y: 160 },
    { text: "Ek corporate travel specialist aapse jald contact karega." },
    "handoff",
  );
  return {
    nodes: [trigger, name, company, pax, destination, travelDate, budget, summary, tag, handoff],
    edges: [
      makeEdge("start", "q-name"),
      makeEdge("q-name", "q-company"),
      makeEdge("q-company", "q-pax"),
      makeEdge("q-pax", "q-destination"),
      makeEdge("q-destination", "q-date"),
      makeEdge("q-date", "list-budget"),
      makeEdge("list-budget", "msg-summary", "opt-0"),
      makeEdge("list-budget", "msg-summary", "opt-1"),
      makeEdge("list-budget", "msg-summary", "opt-2"),
      makeEdge("list-budget", "msg-summary", "opt-3"),
      makeEdge("msg-summary", "tag-corporate"),
      makeEdge("tag-corporate", "handoff"),
    ],
  };
}

function visaTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "visa, passport, documents, immigration" },
    "start",
  );
  const destination = makeNode(
    "list_menu",
    { x: 360, y: 220 },
    {
      text: "Kis country ke liye visa chahiye? Select karein.",
      buttonText: "Choose country",
      options: [
        { label: "Dubai / UAE", value: "dubai" },
        { label: "Schengen Europe", value: "schengen" },
        { label: "Thailand", value: "thailand" },
        { label: "Singapore", value: "singapore" },
        { label: "USA", value: "usa" },
      ],
    },
    "list-country",
  );
  const dubai = makeNode(
    "message",
    { x: 760, y: 20 },
    {
      text: "Dubai/UAE visa checklist: Passport (6+ months valid), photo, PAN card, bank statement (3 months), confirmed return ticket aur hotel booking.",
    },
    "msg-dubai",
  );
  const schengen = makeNode(
    "message",
    { x: 760, y: 180 },
    {
      text: "Schengen visa checklist: Passport, 2 photos, travel insurance, bank statement (6 months), ITR, hotel & flight booking aur cover letter.",
    },
    "msg-schengen",
  );
  const thailand = makeNode(
    "message",
    { x: 760, y: 340 },
    {
      text: "Thailand visa checklist: Passport (6+ months valid), photo, bank statement, return ticket aur hotel booking.",
    },
    "msg-thailand",
  );
  const singapore = makeNode(
    "message",
    { x: 760, y: 500 },
    {
      text: "Singapore visa checklist: Passport, photo, bank statement, return ticket, hotel booking aur visa application form.",
    },
    "msg-singapore",
  );
  const usa = makeNode(
    "message",
    { x: 760, y: 660 },
    {
      text: "USA visa checklist: Passport, DS-160 confirmation, photo, appointment confirmation, bank statement aur employment proof.",
    },
    "msg-usa",
  );
  const expiry = makeNode(
    "question",
    { x: 1140, y: 360 },
    { text: "Aapke passport ki expiry date kya hai? (e.g. 15/03/2030)", validation: "date" },
    "q-expiry",
  );
  const summary = makeNode(
    "message",
    { x: 1500, y: 360 },
    {
      text: "Dhanyavaad! Aapke documents aur passport expiry note kar liye gaye hai. Hamari visa team verify karke aapse contact karegi.",
    },
    "msg-summary",
  );
  const handoff = makeNode(
    "handoff",
    { x: 1860, y: 360 },
    { text: "Visa specialist aapse jald baat karega." },
    "handoff",
  );
  return {
    nodes: [trigger, destination, dubai, schengen, thailand, singapore, usa, expiry, summary, handoff],
    edges: [
      makeEdge("start", "list-country"),
      makeEdge("list-country", "msg-dubai", "opt-0"),
      makeEdge("list-country", "msg-schengen", "opt-1"),
      makeEdge("list-country", "msg-thailand", "opt-2"),
      makeEdge("list-country", "msg-singapore", "opt-3"),
      makeEdge("list-country", "msg-usa", "opt-4"),
      makeEdge("msg-dubai", "q-expiry"),
      makeEdge("msg-schengen", "q-expiry"),
      makeEdge("msg-thailand", "q-expiry"),
      makeEdge("msg-singapore", "q-expiry"),
      makeEdge("msg-usa", "q-expiry"),
      makeEdge("q-expiry", "msg-summary"),
      makeEdge("msg-summary", "handoff"),
    ],
  };
}

function paymentReminderTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "payment, invoice, pending, due, booking" },
    "start",
  );
  const reference = makeNode(
    "question",
    { x: 360, y: 220 },
    { text: "Please share your booking reference number.", validation: "text" },
    "q-ref",
  );
  const status = makeNode(
    "message",
    { x: 720, y: 220 },
    {
      text: "{{lead.name}}, aapki booking ke against payment pending hai. Payment link aapke WhatsApp aur email par bheja gaya hai.",
    },
    "msg-status",
  );
  const paid = makeNode(
    "quick_replies",
    { x: 1080, y: 220 },
    {
      text: "Kya aapne payment complete kar liya hai?",
      options: [
        { label: "Yes, Paid", value: "paid" },
        { label: "Payment Pending", value: "pending" },
        { label: "Need Help", value: "help" },
      ],
    },
    "quick-paid",
  );
  const paidTag = makeNode("tag", { x: 1460, y: 60 }, { tag: "Payment received" }, "tag-paid");
  const paidMsg = makeNode(
    "message",
    { x: 1800, y: 60 },
    { text: "Thank you! Payment confirmation ke baad aapki booking final ho jayegi." },
    "msg-paid",
  );
  const pendingMsg = makeNode(
    "message",
    { x: 1460, y: 220 },
    {
      text: "Koi baat nahi, payment complete karte hi humein batayein. Booking 24 ghante ke liye hold hai.",
    },
    "msg-pending",
  );
  const helpHandoff = makeNode(
    "handoff",
    { x: 1460, y: 400 },
    { text: "Hamari accounts team aapki payment query me madad karegi." },
    "handoff",
  );
  return {
    nodes: [trigger, reference, status, paid, paidTag, paidMsg, pendingMsg, helpHandoff],
    edges: [
      makeEdge("start", "q-ref"),
      makeEdge("q-ref", "msg-status"),
      makeEdge("msg-status", "quick-paid"),
      makeEdge("quick-paid", "tag-paid", "opt-0"),
      makeEdge("quick-paid", "msg-pending", "opt-1"),
      makeEdge("quick-paid", "handoff", "opt-2"),
      makeEdge("tag-paid", "msg-paid"),
    ],
  };
}

function hotLeadTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 260 },
    { keywords: "quote, budget, plan, trip" },
    "start",
  );
  const budget = makeNode(
    "question",
    { x: 360, y: 200 },
    {
      text: "{{lead.name}}, aapka approximate budget kitna hai? (e.g. 150000 or 1.5 Lacs)",
      field: "budget",
      validation: "amount",
    },
    "q-budget",
  );
  const condition = makeNode(
    "condition",
    { x: 740, y: 200 },
    { field: "budget", operator: "greater_than", value: "100000" },
    "cond-budget",
  );
  const hotTag = makeNode("tag", { x: 1120, y: 40 }, { tag: "Hot lead" }, "tag-hot");
  const hotMsg = makeNode(
    "message",
    { x: 1480, y: 40 },
    {
      text: "Great! Aapke budget ke hisaab se hamare best premium packages available hai. Ek travel expert aapse jald baat karega.",
    },
    "msg-hot",
  );
  const hotHandoff = makeNode(
    "handoff",
    { x: 1840, y: 40 },
    { text: "Connecting you with a senior travel consultant." },
    "handoff-hot",
  );
  const nurtureTag = makeNode("tag", { x: 1120, y: 360 }, { tag: "Nurture lead" }, "tag-nurture");
  const nurtureMsg = makeNode(
    "message",
    { x: 1480, y: 360 },
    {
      text: "Thanks! Aapke budget me bhi kaafi achhe options available hai. Hamari team best value packages ke saath contact karegi.",
    },
    "msg-nurture",
  );
  const nurtureHandoff = makeNode(
    "handoff",
    { x: 1840, y: 360 },
    { text: "Hamari team aapse jald contact karegi." },
    "handoff-nurture",
  );
  return {
    nodes: [trigger, budget, condition, hotTag, hotMsg, hotHandoff, nurtureTag, nurtureMsg, nurtureHandoff],
    edges: [
      makeEdge("start", "q-budget"),
      makeEdge("q-budget", "cond-budget"),
      makeEdge("cond-budget", "tag-hot", "true"),
      makeEdge("cond-budget", "tag-nurture", "false"),
      makeEdge("tag-hot", "msg-hot"),
      makeEdge("msg-hot", "handoff-hot"),
      makeEdge("tag-nurture", "msg-nurture"),
      makeEdge("msg-nurture", "handoff-nurture"),
    ],
  };
}

function quotationTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 280 },
    { keywords: "quotation, estimate, price estimate, quotation chahiye" },
    "start",
  );
  const destination = makeNode(
    "question",
    { x: 360, y: 200 },
    { text: "{{lead.name}}, kis destination ke liye quotation chahiye?", field: "destination", validation: "text" },
    "q-destination",
  );
  const pax = makeNode(
    "question",
    { x: 740, y: 200 },
    { text: "Kitne travellers travel kar rahe hain?", field: "pax", validation: "number" },
    "q-pax",
  );
  const budget = makeNode(
    "question",
    { x: 1120, y: 200 },
    { text: "Aapka approximate budget kitna hai? (e.g. 150000)", field: "budget", validation: "amount" },
    "q-budget",
  );
  const document = makeNode(
    "document",
    { x: 1500, y: 200 },
    {
      documentType: "quotation",
      text: "Namaste {{lead.name}}, aapki {{lead.destination}} quotation taiyar hai. PDF attach kar diya hai.",
    },
    "doc-quotation",
  );
  const tag = makeNode("tag", { x: 1880, y: 200 }, { tag: "Quotation sent" }, "tag-quotation");
  const handoff = makeNode(
    "handoff",
    { x: 2260, y: 200 },
    { text: "Quotation ke baare me koi sawal ho to yahin reply karein. Hamari team aapki madad karegi." },
    "handoff",
  );
  return {
    nodes: [trigger, destination, pax, budget, document, tag, handoff],
    edges: [
      makeEdge("start", "q-destination"),
      makeEdge("q-destination", "q-pax"),
      makeEdge("q-pax", "q-budget"),
      makeEdge("q-budget", "doc-quotation"),
      makeEdge("doc-quotation", "tag-quotation"),
      makeEdge("tag-quotation", "handoff"),
    ],
  };
}

function invoiceTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 280 },
    { keywords: "invoice, bill, billing, gst invoice, payment bill" },
    "start",
  );
  const name = makeNode(
    "question",
    { x: 360, y: 200 },
    { text: "Invoice kis naam par banana hai?", field: "name", validation: "name" },
    "q-name",
  );
  const destination = makeNode(
    "question",
    { x: 740, y: 200 },
    { text: "Service ya trip ka naam/destination kya hai?", field: "destination", validation: "text" },
    "q-destination",
  );
  const amount = makeNode(
    "question",
    { x: 1120, y: 200 },
    { text: "Invoice amount kitna hai? (e.g. 25000)", field: "budget", validation: "amount" },
    "q-amount",
  );
  const document = makeNode(
    "document",
    { x: 1500, y: 200 },
    {
      documentType: "invoice",
      text: "Namaste {{lead.name}}, aapka invoice taiyar hai. PDF attach kar diya hai.",
    },
    "doc-invoice",
  );
  const tag = makeNode("tag", { x: 1880, y: 200 }, { tag: "Invoice sent" }, "tag-invoice");
  const handoff = makeNode(
    "handoff",
    { x: 2260, y: 200 },
    { text: "Accounts team aapki billing query ke liye yahan available hai." },
    "handoff",
  );
  return {
    nodes: [trigger, name, destination, amount, document, tag, handoff],
    edges: [
      makeEdge("start", "q-name"),
      makeEdge("q-name", "q-destination"),
      makeEdge("q-destination", "q-amount"),
      makeEdge("q-amount", "doc-invoice"),
      makeEdge("doc-invoice", "tag-invoice"),
      makeEdge("tag-invoice", "handoff"),
    ],
  };
}

function itineraryTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 280 },
    { keywords: "itinerary, trip plan, day plan, travel plan, itinerary chahiye" },
    "start",
  );
  const destination = makeNode(
    "question",
    { x: 360, y: 200 },
    { text: "{{lead.name}}, kis destination ka itinerary chahiye?", field: "destination", validation: "text" },
    "q-destination",
  );
  const start = makeNode(
    "question",
    { x: 740, y: 200 },
    { text: "{{trip.destination}} trip kab start karni hai? (e.g. 15 Jan)", field: "tripStartDate", validation: "date" },
    "q-start",
  );
  const end = makeNode(
    "question",
    { x: 1120, y: 200 },
    { text: "Trip kab tak rahegi? (End date)", field: "tripEndDate", validation: "date" },
    "q-end",
  );
  const pax = makeNode(
    "question",
    { x: 1500, y: 200 },
    { text: "Kitne log travel kar rahe hain?", field: "pax", validation: "number" },
    "q-pax",
  );
  const document = makeNode(
    "document",
    { x: 1880, y: 200 },
    {
      documentType: "itinerary",
      text: "Namaste {{lead.name}}, aapka {{lead.destination}} itinerary taiyar hai. PDF attach kar diya hai.",
    },
    "doc-itinerary",
  );
  const tag = makeNode("tag", { x: 2260, y: 200 }, { tag: "Itinerary sent" }, "tag-itinerary");
  const handoff = makeNode(
    "handoff",
    { x: 2640, y: 200 },
    { text: "Itinerary me changes chahiye? Ek travel expert aapki help karega." },
    "handoff",
  );
  return {
    nodes: [trigger, destination, start, end, pax, document, tag, handoff],
    edges: [
      makeEdge("start", "q-destination"),
      makeEdge("q-destination", "q-start"),
      makeEdge("q-start", "q-end"),
      makeEdge("q-end", "q-pax"),
      makeEdge("q-pax", "doc-itinerary"),
      makeEdge("doc-itinerary", "tag-itinerary"),
      makeEdge("tag-itinerary", "handoff"),
    ],
  };
}

function packageTemplate(): BotGraph {
  const trigger = makeNode(
    "trigger",
    { x: 0, y: 280 },
    { keywords: "package, tour package, holiday package, package chahiye" },
    "start",
  );
  const destination = makeNode(
    "question",
    { x: 360, y: 200 },
    { text: "{{lead.name}}, kis destination ka package chahiye?", field: "destination", validation: "text" },
    "q-destination",
  );
  const pax = makeNode(
    "question",
    { x: 740, y: 200 },
    { text: "Kitne log travel kar rahe hain?", field: "pax", validation: "number" },
    "q-pax",
  );
  const budget = makeNode(
    "question",
    { x: 1120, y: 200 },
    { text: "Aapka approximate budget kitna hai? (e.g. 150000)", field: "budget", validation: "amount" },
    "q-budget",
  );
  const start = makeNode(
    "question",
    { x: 1500, y: 200 },
    { text: "{{trip.destination}} trip kab start karni hai? (e.g. 15 Jan)", field: "tripStartDate", validation: "date" },
    "q-start",
  );
  const document = makeNode(
    "document",
    { x: 1880, y: 200 },
    {
      documentType: "package",
      text: "Namaste {{lead.name}}, aapka {{lead.destination}} package proposal taiyar hai. PDF attach kar diya hai.",
    },
    "doc-package",
  );
  const tag = makeNode("tag", { x: 2260, y: 200 }, { tag: "Package sent" }, "tag-package");
  const handoff = makeNode(
    "handoff",
    { x: 2640, y: 200 },
    { text: "Package customize karna ho to ek travel expert aapse baat karega." },
    "handoff",
  );
  return {
    nodes: [trigger, destination, pax, budget, start, document, tag, handoff],
    edges: [
      makeEdge("start", "q-destination"),
      makeEdge("q-destination", "q-pax"),
      makeEdge("q-pax", "q-budget"),
      makeEdge("q-budget", "q-start"),
      makeEdge("q-start", "doc-package"),
      makeEdge("doc-package", "tag-package"),
      makeEdge("tag-package", "handoff"),
    ],
  };
}

export const FLOW_TEMPLATES: FlowTemplate[] = [
  {
    id: "travel",
    name: "Travel Enquiry Qualification",
    category: "Travel",
    description: "Quick replies, detail capture, date validation, budget list menu and handoff — ready for travel leads.",
    flowName: "Travel Enquiry Qualification",
    flowDescription: "Asks traveller type, adults, children, destination, dates and budget, then hands off to an agent.",
    build: travelTemplate,
  },
  {
    id: "lead-capture",
    name: "Quick Lead Capture",
    category: "Sales",
    description: "Collect name, phone, email and destination with validation, then hand off.",
    flowName: "Quick Lead Capture",
    flowDescription: "Short lead form on WhatsApp with validated phone, email and destination.",
    build: leadCaptureTemplate,
  },
  {
    id: "welcome-menu",
    name: "Welcome & Main Menu",
    category: "General",
    description: "Greets every customer and routes new enquiries, existing bookings and agent requests.",
    flowName: "Welcome & Main Menu",
    flowDescription: "A friendly greeting with three quick reply buttons for new enquiry, booking help and live agent.",
    build: welcomeMenuTemplate,
  },
  {
    id: "appointment",
    name: "Appointment / Demo Booking",
    category: "Sales",
    description: "Collects name, preferred date and time slot, then tags the lead and notifies the team.",
    flowName: "Appointment / Demo Booking",
    flowDescription: "Books a call, demo or office meeting with validated date and time-slot selection.",
    build: appointmentTemplate,
  },
  {
    id: "pricing",
    name: "Pricing & Package Enquiry",
    category: "Travel",
    description: "Package list, travel date, traveller count and budget capture with a quote summary.",
    flowName: "Pricing & Package Enquiry",
    flowDescription: "Customer picks a destination package and shares travel date, pax and budget for a quote.",
    build: pricingTemplate,
  },
  {
    id: "support",
    name: "Customer Support Triage",
    category: "Support",
    description: "Routes booking status, refund/cancellation and live-agent requests to the right queue.",
    flowName: "Customer Support Triage",
    flowDescription: "Support menu that captures booking details and tags refund requests before handoff.",
    build: supportTemplate,
  },
  {
    id: "faq",
    name: "FAQ / Quick Answers",
    category: "Support",
    description: "Answers common questions about visa, payments, cancellation, baggage and insurance.",
    flowName: "FAQ / Quick Answers",
    flowDescription: "Self-service knowledge base with six menu topics and an option to reach an agent.",
    build: faqTemplate,
  },
  {
    id: "feedback",
    name: "Feedback & Review Collector",
    category: "Engagement",
    description: "Collects a 1-5 trip rating and written feedback after the journey.",
    flowName: "Feedback & Review Collector",
    flowDescription: "Post-trip feedback flow with star rating, comments and a Feedback received tag.",
    build: feedbackTemplate,
  },
  {
    id: "offer",
    name: "Offer & Discount Campaign",
    category: "Marketing",
    description: "Promotes seasonal offers, captures travel dates and tags interested leads.",
    flowName: "Offer & Discount Campaign",
    flowDescription: "Campaign flow with an offer menu for honeymoon, family, adventure and budget packages.",
    build: offerTemplate,
  },
  {
    id: "corporate",
    name: "Corporate & Group Travel",
    category: "Travel",
    description: "Captures company, group size, destination, date and budget for corporate proposals.",
    flowName: "Corporate & Group Travel",
    flowDescription: "Group travel enquiry flow for offices, family groups and team outings.",
    build: corporateTemplate,
  },
  {
    id: "visa",
    name: "Visa Documentation Checklist",
    category: "Travel",
    description: "Shares country-wise visa checklists and captures passport expiry for follow-up.",
    flowName: "Visa Documentation Checklist",
    flowDescription: "Country menu with document checklists for Dubai, Schengen, Thailand, Singapore and USA.",
    build: visaTemplate,
  },
  {
    id: "payment-reminder",
    name: "Booking & Payment Reminder",
    category: "Finance",
    description: "Checks payment status, tags received payments and routes pending queries to accounts.",
    flowName: "Booking & Payment Reminder",
    flowDescription: "Payment follow-up flow with booking reference, paid/pending buttons and help handoff.",
    build: paymentReminderTemplate,
  },
  {
    id: "hot-lead",
    name: "Budget-based Lead Routing",
    category: "Sales",
    description: "Uses a budget condition to tag hot leads (> ₹1 Lac) and route them to senior agents.",
    flowName: "Budget-based Lead Routing",
    flowDescription: "Qualifies budget, branches on greater than 100000 and tags Hot lead or Nurture lead.",
    build: hotLeadTemplate,
  },
  {
    id: "quotation-doc",
    name: "Quotation Generator (PDF)",
    category: "Sales",
    description: "Captures destination, travellers and budget, then auto-generates and sends a branded quotation PDF on WhatsApp.",
    flowName: "Quotation Generator",
    flowDescription: "Creates a quotation record and sends the PDF automatically when a customer asks for a quotation.",
    build: quotationTemplate,
  },
  {
    id: "invoice-doc",
    name: "Invoice Generator (PDF)",
    category: "Finance",
    description: "Captures customer name, service and amount, then creates and sends an invoice PDF on WhatsApp.",
    flowName: "Invoice Generator",
    flowDescription: "Generates a real invoice record and sends the PDF automatically when a customer asks for an invoice.",
    build: invoiceTemplate,
  },
  {
    id: "itinerary-doc",
    name: "Itinerary Generator (PDF)",
    category: "Travel",
    description: "Captures destination, dates and travellers, then builds a day-by-day itinerary PDF and sends it on WhatsApp.",
    flowName: "Itinerary Generator",
    flowDescription: "Creates an itinerary record and sends the day-by-day PDF automatically on WhatsApp.",
    build: itineraryTemplate,
  },
  {
    id: "package-doc",
    name: "Tour Package Generator (PDF)",
    category: "Travel",
    description: "Captures destination, travellers, budget and date, then generates and sends a tour package proposal PDF.",
    flowName: "Tour Package Generator",
    flowDescription: "Creates a tour package record and sends the proposal PDF automatically on WhatsApp.",
    build: packageTemplate,
  },
  {
    id: "blank",
    name: "Blank Canvas",
    category: "General",
    description: "Start with a Start step and build your own flow.",
    flowName: "New Chat Flow",
    flowDescription: "",
    build: blankTemplate,
  },
];

/* ------------------------------------------------------------------ *
 * Server graph normalization
 * ------------------------------------------------------------------ */

const NODE_TYPE_SET = new Set<string>([
  "trigger",
  "message",
  "question",
  "quick_replies",
  "list_menu",
  "condition",
  "tag",
  "handoff",
  "delay",
  "document",
]);

export function normalizeGraph(raw: unknown, fallbackTrigger = ""): BotGraph | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(record.nodes) || record.nodes.length === 0) return null;
  const nodes: BotGraphNode[] = [];
  for (let index = 0; index < record.nodes.length; index += 1) {
    const item = record.nodes[index];
    if (!item || typeof item !== "object") continue;
    const nodeRecord = item as Record<string, unknown>;
    const id = String(nodeRecord["id"] ?? "").trim();
    const type = String(nodeRecord["type"] ?? "").trim();
    if (!id || !NODE_TYPE_SET.has(type)) continue;
    const positionRaw = nodeRecord["position"] as { x?: unknown; y?: unknown } | undefined;
    const position = {
      x: Number.isFinite(Number(positionRaw?.x))
        ? Number(positionRaw?.x)
        : 80 + (index % 4) * 380,
      y: Number.isFinite(Number(positionRaw?.y))
        ? Number(positionRaw?.y)
        : 120 + Math.floor(index / 4) * 380,
    };
    const dataRaw =
      nodeRecord["data"] && typeof nodeRecord["data"] === "object"
        ? (nodeRecord["data"] as Record<string, unknown>)
        : {};
    const data = { ...defaultNodeData(type as BotNodeType), ...dataRaw } as BotNodeData;
    if (type === "trigger" && !String(data.keywords ?? "").trim() && fallbackTrigger) {
      data.keywords = fallbackTrigger;
    }
    nodes.push({ id, type: type as BotNodeType, position, deletable: type !== "trigger", data });
  }
  if (!nodes.length) return null;
  if (!nodes.some((node) => node.type === "trigger")) {
    const first = nodes[0]!;
    nodes.unshift({
      id: newId("start"),
      type: "trigger",
      position: { x: first.position.x - 340, y: first.position.y },
      data: { ...defaultNodeData("trigger"), keywords: fallbackTrigger },
    });
  }
  const ids = new Set(nodes.map((node) => node.id));
  const edges: BotGraphEdge[] = [];
  if (Array.isArray(record.edges)) {
    let edgeIndex = 0;
    for (const item of record.edges) {
      if (!item || typeof item !== "object") continue;
      const edgeRecord = item as Record<string, unknown>;
      const source = String(edgeRecord["source"] ?? "");
      const target = String(edgeRecord["target"] ?? "");
      if (!ids.has(source) || !ids.has(target) || source === target) continue;
      const sourceHandle =
        typeof edgeRecord["sourceHandle"] === "string" && edgeRecord["sourceHandle"]
          ? edgeRecord["sourceHandle"]
          : "default";
      const id = String(edgeRecord["id"] ?? `e-${source}-${sourceHandle}-${target}-${edgeIndex}`);
      edgeIndex += 1;
      edges.push({ id, source, target, sourceHandle, type: "default" });
    }
  }
  return { nodes, edges };
}

/** Builds an editable canvas graph from old flat steps (legacy flows). */
export function graphFromFlow(flow: {
  trigger?: string;
  steps?: unknown[];
  graph?: unknown;
}): BotGraph {
  const fromGraph = normalizeGraph(flow.graph, flow.trigger ?? "");
  if (fromGraph) return fromGraph;

  const steps = Array.isArray(flow.steps) ? flow.steps : [];
  const trigger = makeNode("trigger", { x: 40, y: 220 }, { keywords: flow.trigger ?? "" }, "start");
  const nodes: BotGraphNode[] = [trigger];
  const edges: BotGraphEdge[] = [];
  const idMap = new Map<string, string>();
  steps.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") return;
    const step = raw as Record<string, unknown>;
    const oldId = String(step["id"] ?? `step-${index + 1}`);
    const oldType = String(step["type"] ?? "message");
    const type: BotNodeType =
      oldType === "question" ||
      oldType === "quick_replies" ||
      oldType === "list_menu" ||
      oldType === "condition" ||
      oldType === "handoff" ||
      oldType === "tag" ||
      oldType === "delay" ||
      oldType === "document"
        ? oldType
        : "message";
    const nodeId = newId(type);
    idMap.set(oldId, nodeId);
    const rawOptions = Array.isArray(step["options"]) ? step["options"] : [];
    const options = rawOptions
      .map((option): BotOption | null => {
        if (typeof option === "string") {
          return option.trim() ? { label: option.trim(), value: optionValue(option) } : null;
        }
        if (option && typeof option === "object") {
          const record = option as Record<string, unknown>;
          const label = String(record["label"] ?? "").trim();
          if (!label) return null;
          return {
            label,
            value: optionValue(label, String(record["value"] ?? "")),
            ...(record["description"] ? { description: String(record["description"]) } : {}),
          };
        }
        return null;
      })
      .filter((option): option is BotOption => Boolean(option));
    const data: Partial<BotNodeData> = {};
    if (typeof step["text"] === "string") data.text = step["text"];
    if (options.length) data.options = options;
    if (typeof step["field"] === "string") data.field = step["field"];
    if (typeof step["validation"] === "string") data.validation = step["validation"];
    if (typeof step["operator"] === "string") data.operator = step["operator"] as ConditionOperator;
    if (typeof step["value"] === "string") data.value = step["value"];
    if (typeof step["tag"] === "string") data.tag = step["tag"];
    if (step["delaySeconds"] !== undefined) data.delaySeconds = Number(step["delaySeconds"]) || 0;
    if (
      step["documentType"] === "quotation" ||
      step["documentType"] === "invoice" ||
      step["documentType"] === "itinerary" ||
      step["documentType"] === "package"
    ) {
      data.documentType = step["documentType"];
    }
    nodes.push(
      makeNode(
        type,
        { x: 420 + (index % 3) * 380, y: 80 + Math.floor(index / 3) * 380 },
        data,
        nodeId,
      ),
    );
  });
  const stepNodes = steps
    .map((raw, index) => {
      const step = (raw ?? {}) as Record<string, unknown>;
      return { step, index, nodeId: idMap.get(String(step["id"] ?? `step-${index + 1}`)) };
    })
    .filter((item): item is { step: Record<string, unknown>; index: number; nodeId: string } => Boolean(item.nodeId));
  if (stepNodes[0]) edges.push(makeEdge("start", stepNodes[0].nodeId));
  for (const { step, index, nodeId } of stepNodes) {
    const nextOld = step["next"];
    const nextNode =
      typeof nextOld === "string" ? idMap.get(nextOld) : index + 1 < stepNodes.length ? stepNodes[index + 1]!.nodeId : undefined;
    if (typeof nextOld !== "string" && nextNode) edges.push(makeEdge(nodeId, nextNode));
    else if (nextOld === null) {
      // no outgoing
    } else if (nextNode) edges.push(makeEdge(nodeId, nextNode));
    const branches = step["branches"];
    if (branches && typeof branches === "object") {
      for (const [key, target] of Object.entries(branches as Record<string, unknown>)) {
        const targetNode = typeof target === "string" ? idMap.get(target) : undefined;
        if (!targetNode) continue;
        const handle = key === "true" || key === "false" ? key : `opt-${key}`;
        edges.push(makeEdge(nodeId, targetNode, handle));
      }
    }
  }
  return { nodes, edges };
}

/* ------------------------------------------------------------------ *
 * Graph compilation + validation (mirrors server)
 * ------------------------------------------------------------------ */

function clean(value: unknown, max = 2000): string {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);
}

function isDefaultHandle(handle: unknown): boolean {
  return (
    handle === undefined ||
    handle === null ||
    handle === "" ||
    handle === "default" ||
    handle === "next"
  );
}

export type CompileResult = { steps: LocalFlowStep[]; error: string | null };

export function compileGraph(graph: BotGraph): CompileResult {
  const nodes = new Map<string, BotGraphNode>();
  for (const node of graph.nodes) {
    if (nodes.has(node.id)) return { steps: [], error: `Duplicate step id "${node.id}".` };
    nodes.set(node.id, node);
  }
  const triggers = graph.nodes.filter((node) => node.type === "trigger");
  if (triggers.length > 1) return { steps: [], error: "A flow can have only one Start step." };
  if (nodes.size === 0) return { steps: [], error: "Add at least one step before saving the flow." };

  const seenHandles = new Set<string>();
  for (const edge of graph.edges) {
    if (!nodes.has(edge.source) || !nodes.has(edge.target)) {
      return { steps: [], error: "A connection points to a step that does not exist." };
    }
    if (edge.source === edge.target) {
      return { steps: [], error: "A step cannot connect to itself." };
    }
    const handleKey = `${edge.source}::${edge.sourceHandle ?? "default"}`;
    if (seenHandles.has(handleKey)) {
      return { steps: [], error: "Two connections leave the same output. Keep only one." };
    }
    seenHandles.add(handleKey);
  }

  const trigger = triggers[0];
  let startId: string | null = null;
  if (trigger) {
    const out = graph.edges.filter((edge) => edge.source === trigger.id);
    const preferred = out.find((edge) => isDefaultHandle(edge.sourceHandle)) ?? out[0];
    if (!preferred) {
      return { steps: [], error: "Connect the Start step to the first step before saving." };
    }
    startId = preferred.target;
  } else {
    const targets = new Set(graph.edges.map((edge) => edge.target));
    startId = graph.nodes.find((node) => !targets.has(node.id))?.id ?? null;
    if (!startId) return { steps: [], error: "Flow has no start step." };
  }

  const steps: LocalFlowStep[] = [];
  const visited = new Set<string>();
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift()!;
    if (visited.has(id) || id === trigger?.id) continue;
    const node = nodes.get(id);
    if (!node || node.type === "trigger") continue;
    visited.add(id);
    const edgesFrom = graph.edges.filter((edge) => edge.source === id);
    const defaultEdge = edgesFrom.find((edge) => isDefaultHandle(edge.sourceHandle));
    const next = defaultEdge?.target ?? null;
    const data = node.data;
    const step: LocalFlowStep = { id: node.id, type: node.type, next };
    const text = clean(data.text, 2000);

    if (node.type === "message" || node.type === "question" || node.type === "quick_replies" || node.type === "list_menu") {
      if (!text) return { steps: [], error: `Add message text to the ${NODE_DEFS[node.type].label} step.` };
      step.text = text;
    }
    if (node.type === "handoff") {
      if (text) step.text = text;
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "message") {
      step.text = text;
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "question") {
      step.validation = clean(data.validation, 20) || "text";
      if (data.field) step.field = String(data.field);
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "quick_replies" || node.type === "list_menu") {
      const max = node.type === "quick_replies" ? 3 : 10;
      const options = Array.isArray(data.options) ? data.options : [];
      if (options.length === 0) {
        return {
          steps: [],
          error: node.type === "quick_replies" ? "Add at least one quick reply option." : "Add at least one list option.",
        };
      }
      if (options.length > max) {
        return {
          steps: [],
          error:
            node.type === "quick_replies"
              ? "WhatsApp allows up to 3 quick reply buttons per message."
              : "WhatsApp allows up to 10 list options per message.",
        };
      }
      const normalized: BotOption[] = [];
      const seen = new Set<string>();
      for (const option of options) {
        const label = clean(option.label, 120);
        if (!label) return { steps: [], error: "Every option needs a label." };
        if (node.type === "quick_replies" && label.length > 20) {
          return { steps: [], error: `Quick reply "${label}" is longer than 20 characters (WhatsApp button limit).` };
        }
        if (node.type === "list_menu" && label.length > 24) {
          return { steps: [], error: `List option "${label}" is longer than 24 characters (WhatsApp row limit).` };
        }
        const value = optionValue(label, option.value);
        if (seen.has(value)) {
          return { steps: [], error: `Duplicate option keyword "${value}". Each option needs a unique keyword.` };
        }
        seen.add(value);
        normalized.push({ label, value, ...(option.description ? { description: clean(option.description, 120) } : {}) });
      }
      step.options = normalized;
      const branches: Record<string, string> = {};
      normalized.forEach((_, index) => {
        const target = edgesFrom.find((edge) => edge.sourceHandle === `opt-${index}`)?.target;
        if (target) branches[String(index)] = target;
      });
      if (Object.keys(branches).length) step.branches = branches;
      if (data.field) step.field = String(data.field);
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "condition") {
      const field = clean(data.field, 40);
      if (!field || !LEAD_FIELD_OPTIONS.some((option) => option.value === field)) {
        return { steps: [], error: "Choose the lead field (or answer) the condition should check." };
      }
      const operator = (clean(data.operator, 20) || "equals") as ConditionOperator;
      const value = clean(data.value, 200);
      if (operator !== "exists" && !value) {
        return { steps: [], error: "Add a value to compare in the condition step." };
      }
      step.field = field;
      step.validation = operator;
      step.text = value;
      const branches: Record<string, string> = {};
      for (const key of ["true", "false"] as const) {
        const target = edgesFrom.find((edge) => edge.sourceHandle === key)?.target;
        if (target) branches[key] = target;
      }
      if (Object.keys(branches).length) step.branches = branches;
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "tag") {
      const tag = clean(data.tag, 60);
      if (!tag) return { steps: [], error: "Add a tag name to the Tag lead step." };
      step.tag = tag;
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "delay") {
      const seconds = Math.round(Number(data.delaySeconds ?? 0));
      if (!Number.isFinite(seconds) || seconds < 1 || seconds > 2_592_000) {
        return { steps: [], error: "Delay must be between 1 second and 30 days." };
      }
      step.delaySeconds = seconds;
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
    if (node.type === "document") {
      const documentType = clean(data.documentType, 20) || "quotation";
      if (!DOCUMENT_TYPE_OPTIONS.some((option) => option.value === documentType)) {
        return { steps: [], error: "Choose a valid document type for the Generate Document step." };
      }
      step.documentType = documentType as FlowDocumentType;
      if (text) step.text = text;
      steps.push(step);
      for (const edge of edgesFrom) if (!visited.has(edge.target)) queue.push(edge.target);
      continue;
    }
  }

  const unreachable = graph.nodes.filter((node) => node.type !== "trigger" && !visited.has(node.id));
  if (unreachable.length) {
    const names = unreachable
      .slice(0, 3)
      .map((node) => `"${clean(node.data.text, 36) || NODE_DEFS[node.type as BotNodeType]?.label || node.type}"`)
      .join(", ");
    return {
      steps: [],
      error: `These steps are not connected to Start: ${names}${unreachable.length > 3 ? "…" : ""}. Connect them or delete them before saving.`,
    };
  }
  return { steps, error: null };
}

export function validateFlowForSave(input: {
  name: string;
  graph: BotGraph;
  isActive: boolean;
}): string | null {
  if (input.name.trim().length < 2) return "Give the flow a name of at least 2 characters.";
  const trigger = triggerNode(input.graph);
  if (!trigger) return "The Start step is missing.";
  const keywords = graphKeywords(input.graph);
  if (
    input.isActive &&
    !keywords.some((word) => word.length >= 2)
  ) {
    return "Add at least one trigger keyword of 2 or more characters in the Start step before activating the flow.";
  }
  if (keywords.some((word) => word.length > 60)) {
    return "Trigger keywords must be 60 characters or less.";
  }
  const compiled = compileGraph(input.graph);
  return compiled.error;
}

/* ------------------------------------------------------------------ *
 * Preview simulator
 * ------------------------------------------------------------------ */

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

function utcToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function safeUtcDate(year: number, month: number, day: number): Date | null {
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

export function parseNumber(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.replace(/,/g, "").trim().match(/(\d+(?:\.\d+)?)\s*(k|lakh|lac|cr|crore)?/i);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base)) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "k") return Math.round(base * 1_000);
  if (unit === "lakh" || unit === "lac") return Math.round(base * 100_000);
  if (unit === "cr" || unit === "crore") return Math.round(base * 10_000_000);
  return Math.round(base);
}

export function parseFlexibleDate(input: string): Date | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;
  const today = utcToday();
  if (text === "today" || text === "aaj") return today;
  if (text === "tomorrow" || text === "kal") {
    const next = new Date(today);
    next.setUTCDate(next.getUTCDate() + 1);
    return next;
  }
  const relative = text.match(/^(?:in\s+)?(\d+)\s*(day|week|month)s?$/);
  if (relative) {
    const amount = Number(relative[1]);
    const next = new Date(today);
    if (relative[2] === "day") next.setUTCDate(next.getUTCDate() + amount);
    if (relative[2] === "week") next.setUTCDate(next.getUTCDate() + amount * 7);
    if (relative[2] === "month") next.setUTCMonth(next.getUTCMonth() + amount);
    return next;
  }
  if (text === "next week" || text === "next month") {
    const next = new Date(today);
    if (text === "next week") next.setUTCDate(next.getUTCDate() + 7);
    else next.setUTCMonth(next.getUTCMonth() + 1);
    return next;
  }
  let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) return safeUtcDate(Number(match[1]), Number(match[2]), Number(match[3]));
  match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (match) {
    let day = Number(match[1]);
    let month = Number(match[2]);
    let year = Number(match[3]);
    if (year < 100) year += 2000;
    if (day > 12 && month > 12) return null;
    if (month > 12 && day <= 12) {
      const swap = day;
      day = month;
      month = swap;
    }
    return safeUtcDate(year, month, day);
  }
  match = text.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?(?:\s+(\d{4}))?$/);
  if (match) {
    const day = Number(match[1]);
    const month = MONTHS[match[2]!];
    if (!month) return null;
    if (match[3]) return safeUtcDate(Number(match[3]), month, day);
    let candidate = safeUtcDate(today.getUTCFullYear(), month, day);
    if (candidate && candidate.getTime() < today.getTime()) candidate = safeUtcDate(today.getUTCFullYear() + 1, month, day);
    return candidate;
  }
  match = text.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?$/);
  if (match) {
    const month = MONTHS[match[1]!];
    const day = Number(match[2]);
    if (!month) return null;
    if (match[3]) return safeUtcDate(Number(match[3]), month, day);
    let candidate = safeUtcDate(today.getUTCFullYear(), month, day);
    if (candidate && candidate.getTime() < today.getTime()) candidate = safeUtcDate(today.getUTCFullYear() + 1, month, day);
    return candidate;
  }
  return null;
}

export function validationError(validation: string | undefined, raw: string): string | null {
  const text = raw.trim();
  if (!text) return "Please send an answer so I can continue.";
  switch ((validation || "text").toLowerCase()) {
    case "number":
    case "amount":
      return parseNumber(text) === null ? "Please enter a valid number, for example 2 or 50000." : null;
    case "date":
      return parseFlexibleDate(text) === null
        ? "Please enter a valid date, for example 15 Jan, 15/03/2027 or next month."
        : null;
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? null : "Please enter a valid email address, for example name@example.com.";
    case "phone": {
      const digits = text.replace(/\D/g, "");
      return digits.length >= 8 && digits.length <= 15
        ? null
        : "Please enter a valid phone number with country code, for example +91 98765 43210.";
    }
    case "name":
      return text.length >= 2 ? null : "Please enter a valid name.";
    default:
      return null;
  }
}

export type PreviewAnswer = { stepId: string; question: string; answer: string; field?: string };
export type PreviewContact = { name: string; phone: string; email: string };

function buildContext(answers: PreviewAnswer[], contact: PreviewContact): Record<string, string> {
  const ctx: Record<string, string> = {};
  for (const answer of answers) {
    const key = (answer.field ?? "").toLowerCase();
    if (key && answer.answer) ctx[key] = answer.answer;
  }
  const get = (field: string) => ctx[field] ?? "";
  const name = get("name") || contact.name.trim() || "there";
  const email = get("email") || contact.email.trim();
  const phone = get("phone") || contact.phone.trim();
  const destination = get("destination");
  const adults = parseNumber(get("adults"));
  const children = parseNumber(get("children"));
  const computedPax = parseNumber(get("pax")) ?? (adults !== null || children !== null ? (adults ?? 0) + (children ?? 0) : null);
  const pax = computedPax !== null ? String(computedPax) : get("pax");
  const startDate = get("tripstartdate") || get("traveldate");
  const endDate = get("tripenddate") || get("traveldate");
  const travelerType = get("travelertype");
  ctx["name"] = name;
  ctx["email"] = email;
  ctx["phone"] = phone;
  ctx["destination"] = destination;
  ctx["pax"] = pax;
  if (computedPax !== null) ctx["pax"] = String(computedPax);
  ctx["lead.name"] = name;
  ctx["lead.email"] = email;
  ctx["lead.phone"] = phone;
  ctx["lead.destination"] = destination;
  ctx["trip.destination"] = destination || "your destination";
  ctx["trip.startdate"] = startDate;
  ctx["trip.enddate"] = endDate;
  ctx["trip.pax"] = pax || "your group";
  ctx["trip.budget"] = get("budget");
  ctx["trip.travelertype"] = travelerType || "trip";
  ctx["travelertype"] = travelerType || "trip";
  return ctx;
}

export function interpolateText(text: string, ctx: Record<string, string>): string {
  return clean(text)
    .replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_match, key: string) => ctx[key.toLowerCase()] ?? "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function evaluateCondition(step: LocalFlowStep, ctx: Record<string, string>): boolean {
  const key = (step.field ?? "").toLowerCase();
  const actual = (ctx[key] ?? ctx[`trip.${key}`] ?? ctx[`lead.${key}`] ?? "").trim().toLowerCase();
  const expected = clean(step.text, 200).trim().toLowerCase();
  switch ((step.validation ?? "equals").toLowerCase()) {
    case "exists":
      return actual.length > 0;
    case "equals":
      return actual === expected;
    case "not_equals":
      return actual !== expected;
    case "contains":
      return actual.includes(expected);
    case "greater_than":
    case "less_than": {
      const left = parseNumber(actual);
      const right = parseNumber(expected);
      if (left === null || right === null) return false;
      return step.validation === "greater_than" ? left > right : left < right;
    }
    default:
      return false;
  }
}

function resolveNext(steps: LocalFlowStep[], index: number, step: LocalFlowStep, branchKey?: string | null): number {
  if (branchKey !== undefined && branchKey !== null) {
    const targetId = step.branches?.[branchKey];
    if (targetId) {
      const found = steps.findIndex((candidate) => candidate.id === targetId);
      if (found >= 0) return found;
    }
    if (step.branches && step.branches[branchKey] === undefined) return -1;
  }
  if (step.next === null) return -1;
  if (step.next) {
    const found = steps.findIndex((candidate) => candidate.id === step.next);
    if (found >= 0) return found;
  }
  return index + 1;
}

export type SimBubble = {
  id: number;
  role: "bot" | "user" | "system";
  text: string;
  kind?: "text" | "buttons" | "list";
  options?: string[];
};

export type SimWaiting =
  | { stepIndex: number; kind: "question" }
  | { stepIndex: number; kind: "quick_replies" | "list_menu"; options: BotOption[] };

export type SimState = {
  steps: LocalFlowStep[];
  index: number;
  bubbles: SimBubble[];
  answers: PreviewAnswer[];
  waiting: SimWaiting | null;
  finished: boolean;
  statusLabel: string;
  contact: PreviewContact;
};

export function previewLeadSummary(state: SimState): Array<{ label: string; value: string }> {
  const out: Array<{ label: string; value: string }> = [];
  const seen = new Set<string>();
  for (let index = state.answers.length - 1; index >= 0; index -= 1) {
    const answer = state.answers[index]!;
    if (answer.question === "Tag") {
      if (!seen.has("__tags")) {
        seen.add("__tags");
        const tags = state.answers.filter((item) => item.question === "Tag").map((item) => item.answer);
        out.push({ label: "Tags", value: tags.join(", ") });
      }
      continue;
    }
    if (!answer.field) continue;
    const key = answer.field;
    if (seen.has(key)) continue;
    seen.add(key);
    const label = FIELD_LABELS[key] ?? key;
    let value = answer.answer;
    if (key === "tripStartDate" || key === "tripEndDate" || key === "travelDate") {
      const parsed = parseFlexibleDate(answer.answer);
      if (parsed) value = parsed.toISOString().slice(0, 10);
    }
    if (key === "budget") {
      const numeric = parseNumber(answer.answer);
      if (numeric !== null) value = `₹${numeric.toLocaleString("en-IN")}`;
    }
    out.push({ label, value });
  }
  return out.reverse();
}

function runSimulation(
  state: SimState,
  startIndex: number,
  answers: PreviewAnswer[],
  bubbles: SimBubble[],
  branchKey?: string | null,
  fromStep?: LocalFlowStep | null,
  fromIndex?: number,
): SimState {
  let index = startIndex;
  let nextBubbleId = bubbles.reduce((max, bubble) => Math.max(max, bubble.id), 0) + 1;
  const push = (role: SimBubble["role"], text: string, extra?: Partial<SimBubble>) => {
    bubbles.push({ id: nextBubbleId, role, text, ...(extra ?? {}) });
    nextBubbleId += 1;
  };
  if (fromStep && fromIndex !== undefined) {
    index = resolveNext(state.steps, fromIndex, fromStep, branchKey);
  }
  for (let guard = 0; guard < 80; guard += 1) {
    if (index < 0 || index >= state.steps.length) {
      return { ...state, index, bubbles, answers, waiting: null, finished: true, statusLabel: "Completed" };
    }
    const step = state.steps[index];
    if (!step) {
      return { ...state, index, bubbles, answers, waiting: null, finished: true, statusLabel: "Completed" };
    }
    const ctx = buildContext(answers, state.contact);
    if (step.type === "condition") {
      const passed = evaluateCondition(step, ctx);
      index = resolveNext(state.steps, index, step, passed ? "true" : "false");
      continue;
    }
    if (step.type === "message") {
      const body = interpolateText(step.text ?? "", ctx);
      if (body) push("bot", body);
      index = resolveNext(state.steps, index, step);
      continue;
    }
    if (step.type === "question") {
      const body = interpolateText(step.text ?? "", ctx) || clean(step.text);
      push("bot", body);
      return { ...state, index, bubbles, answers, waiting: { stepIndex: index, kind: "question" }, finished: false, statusLabel: "In progress" };
    }
    if (step.type === "quick_replies" || step.type === "list_menu") {
      const options = step.options ?? [];
      const body = interpolateText(step.text ?? "", ctx);
      push("bot", body, {
        kind: step.type === "quick_replies" ? "buttons" : "list",
        options: options.map((option) => option.label),
      });
      return {
        ...state,
        index,
        bubbles,
        answers,
        waiting: { stepIndex: index, kind: step.type, options },
        finished: false,
        statusLabel: "In progress",
      };
    }
    if (step.type === "handoff") {
      const body = interpolateText(step.text ?? "", ctx);
      if (body) push("bot", body);
      push("system", "Chat handed off to a human agent. Lead stays in the CRM with full context.");
      return { ...state, index, bubbles, answers, waiting: null, finished: true, statusLabel: "Handoff" };
    }
    if (step.type === "tag") {
      if (step.tag) answers.push({ stepId: step.id, question: "Tag", answer: step.tag });
      index = resolveNext(state.steps, index, step);
      continue;
    }
    if (step.type === "delay") {
      const seconds = step.delaySeconds ?? 0;
      const label = seconds >= 3600 ? `${Math.round(seconds / 3600)} hour(s)` : seconds >= 60 ? `${Math.round(seconds / 60)} minute(s)` : `${seconds} second(s)`;
      push("system", `Waits ${label} before the next step (skipped in preview).`);
      index = resolveNext(state.steps, index, step);
      continue;
    }
    if (step.type === "document") {
      const body = interpolateText(step.text ?? "", ctx);
      if (body) push("bot", body);
      const label =
        DOCUMENT_TYPE_OPTIONS.find((option) => option.value === step.documentType)?.label ?? "Document";
      push("system", `${label} generated from captured details and sent as a WhatsApp attachment.`);
      index = resolveNext(state.steps, index, step);
      continue;
    }
    index += 1;
  }
  return { ...state, index, bubbles, answers, waiting: null, finished: true, statusLabel: "Completed" };
}

export function startPreview(steps: LocalFlowStep[], contact: PreviewContact): SimState {
  const initial: SimState = {
    steps,
    index: 0,
    bubbles: [],
    answers: [],
    waiting: null,
    finished: false,
    statusLabel: "In progress",
    contact,
  };
  return runSimulation(initial, 0, [], []);
}

export function answerPreview(state: SimState, input: string | number): SimState {
  if (!state.waiting || state.finished) return state;
  const waiting = state.waiting;
  const step = state.steps[waiting.stepIndex];
  if (!step) return state;
  const bubbles = [...state.bubbles];
  const answers = [...state.answers];
  const ctx = buildContext(answers, state.contact);
  const nextId = bubbles.reduce((max, bubble) => Math.max(max, bubble.id), 0) + 1;

  if (waiting.kind === "question") {
    const raw = String(input).trim();
    const error = validationError(step.validation, raw);
    if (error) {
      bubbles.push({ id: nextId, role: "bot", text: `⚠️ ${error}` });
      return { ...state, bubbles };
    }
    bubbles.push({ id: nextId, role: "user", text: raw });
    answers.push({
      stepId: step.id,
      question: interpolateText(step.text ?? "", ctx) || `Step ${waiting.stepIndex + 1}`,
      answer: raw,
      ...(step.field ? { field: step.field } : {}),
    });
    return runSimulation(state, 0, answers, bubbles, null, step, waiting.stepIndex);
  }

  const options = waiting.options;
  let chosenIndex = -1;
  if (typeof input === "number") {
    chosenIndex = input;
  } else {
    const raw = String(input).trim().toLowerCase();
    const numeric = Number(raw);
    if (Number.isInteger(numeric) && numeric >= 1 && numeric <= options.length) {
      chosenIndex = numeric - 1;
    } else {
      chosenIndex = options.findIndex(
        (option) => option.label.toLowerCase() === raw || option.value.toLowerCase() === raw,
      );
    }
  }
  if (chosenIndex < 0 || chosenIndex >= options.length) {
    bubbles.push({ id: nextId, role: "bot", text: "Please choose one of the options." });
    return { ...state, bubbles };
  }
  const chosen = options[chosenIndex]!;
  bubbles.push({ id: nextId, role: "user", text: chosen.label });
  answers.push({
    stepId: step.id,
    question: interpolateText(step.text ?? "", ctx) || `Step ${waiting.stepIndex + 1}`,
    answer: chosen.label,
    ...(step.field ? { field: step.field } : {}),
  });
  return runSimulation(state, 0, answers, bubbles, String(chosenIndex), step, waiting.stepIndex);
}

export function formatNodeTitle(node: BotGraphNode): string {
  if (node.type === "trigger") return String(node.data.keywords ?? "").trim() || "Start";
  return NODE_DEFS[node.type]?.label ?? node.type;
}
