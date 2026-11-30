import { randomUUID } from "node:crypto";
import type { AuthContext } from "../types/express";
import { prisma } from "../lib/prisma";
import { hasPermission, isBranchScoped, type Action } from "../domain/rbac";
import { MODULES } from "../domain/modules";
import { isReportKey, reportTitle } from "../domain/reports";
import { runReport } from "./analytics";
import { statusesFor } from "./module-statuses";
import { parseJson, stringifyJson } from "../lib/utils";
import {
  applyBranchScope,
  invoiceNumberPrefix,
  nextInvoiceNumber,
  nextReference,
  resolveOwnerBranch,
} from "./records";
import { recordAudit } from "./audit";
import { fireWorkflows } from "./automation";
import { sendEmail } from "./email";
import { sendWhatsApp } from "./whatsapp";
import { runWorkflowNow } from "./workflow-runs";
import { mutateValue } from "./org-dataset";
import type { ToolSpec } from "./ai-provider";

/**
 * The operator's hands.
 *
 * The model chooses a tool; this file decides whether the signed-in person is
 * allowed to run it and then performs it through the same services the UI uses.
 * That is the whole safety model: the AI never gets a database connection, only
 * these scoped, audited operations.
 */

export type AiUiAction = {
  type: "navigate";
  to: string;
  label: string;
};

export type ToolOutcome = {
  ok: boolean;
  summary: string;
  data?: Record<string, unknown>;
  ui?: AiUiAction;
};

export type AiToolContext = {
  auth: AuthContext;
  allowWrites: boolean;
  allowExternalMessages: boolean;
};

class ToolError extends Error {}

const str = (value: unknown, max = 4000): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const optionalStr = (value: unknown, max = 4000): string | undefined => {
  const clean = str(value, max);
  return clean ? clean : undefined;
};

const numArg = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const boolArg = (value: unknown): boolean => value === true || value === "true";

const DAY = 86_400_000;
const addDays = (date: string, days: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const displayDate = (date: Date): string =>
  date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48) || "travel-enquiry";

const ITINERARY_STATUSES = ["Draft", "Sent", "Approved", "Booked"] as const;
const DAY_TITLES = [
  "Arrival & Check-in",
  "Sightseeing & Activities",
  "Excursion Day",
  "Leisure & Shopping",
  "Adventure & Experiences",
  "Cultural Immersion",
  "Relaxation Day",
];

const FORM_FIELD_TYPES = ["text", "email", "tel", "number", "date", "select", "textarea"] as const;
const FORM_MAPPINGS = [
  "name",
  "email",
  "phone",
  "destination",
  "travellers",
  "budget",
  "notes",
  "custom",
] as const;

type FormFieldDoc = {
  id: string;
  key: string;
  label: string;
  type: string;
  required: boolean;
  mapTo: string;
  placeholder?: string;
  options?: string[];
};

/** The same eight questions the Form Builder starts with. */
function defaultFormFields(stamp: number): FormFieldDoc[] {
  const make = (
    index: number,
    label: string,
    key: string,
    type: string,
    mapTo: string,
    required: boolean,
    placeholder?: string,
  ): FormFieldDoc => ({
    id: `fld_${stamp}_${index}`,
    key,
    label,
    type,
    required,
    mapTo,
    ...(placeholder ? { placeholder } : {}),
  });
  return [
    make(1, "Full name", "full_name", "text", "name", true, "Your full name"),
    make(2, "Email", "email", "email", "email", true, "you@example.com"),
    make(3, "Phone / WhatsApp", "phone", "tel", "phone", true, "+91 98765 43210"),
    make(4, "Destination", "destination", "text", "destination", false, "Bali, Dubai, Kashmir…"),
    make(5, "Travellers", "travellers", "number", "travellers", false, "2"),
    make(6, "Travel month", "travel_month", "date", "custom", false),
    make(7, "Budget per person (₹)", "budget", "number", "budget", false, "75000"),
    make(8, "Anything we should know?", "message", "textarea", "notes", false, "Honeymoon, kids, dietary needs…"),
  ];
}

/** Screens an entity opens on, so the assistant can drive the workspace. */
export const MODULE_ROUTE: Record<string, { to: string; label: string }> = {
  leads: { to: "/leads", label: "Leads" },
  customers: { to: "/contacts", label: "Contacts" },
  contacts: { to: "/contacts", label: "Contacts" },
  companies: { to: "/companies", label: "Companies" },
  meetings: { to: "/meetings", label: "Meetings" },
  "cold-data": { to: "/cold-data", label: "Cold data" },
  quotations: { to: "/quotations", label: "Quotations" },
  itineraries: { to: "/itineraries", label: "Itineraries" },
  campaigns: { to: "/email-marketing", label: "Marketing" },
  bookings: { to: "/bookings", label: "Bookings" },
  flights: { to: "/m/flights", label: "Flights" },
  hotels: { to: "/m/hotels", label: "Hotels" },
  packages: { to: "/packages", label: "Packages" },
  transfers: { to: "/m/transfers", label: "Transfers" },
  visa: { to: "/m/visa", label: "Visa" },
  groups: { to: "/m/groups", label: "Groups" },
  operations: { to: "/live-operations", label: "Live operations" },
  suppliers: { to: "/m/suppliers", label: "Suppliers" },
  support: { to: "/m/support", label: "Support" },
  agents: { to: "/m/agents", label: "Agents" },
  finance: { to: "/invoices", label: "Invoices" },
  distribution: { to: "/m/distribution", label: "Distribution" },
  vouchers: { to: "/vouchers", label: "Vouchers" },
  automation: { to: "/workflows", label: "Workflows" },
  inbox: { to: "/whatsapp/chats", label: "WhatsApp" },
  reports: { to: "/reports", label: "Reports" },
};

type AiPage = { to: string; label: string; group: string; aliases: string[] };

/**
 * Every screen in the sidebar, including report tabs and module views.
 *
 * The assistant must be able to reach any section a person can click, so this
 * is deliberately a catalogue rather than a handful of hard-coded routes.
 */
export const AI_PAGES: AiPage[] = [
  { to: "/", label: "Dashboard", group: "General", aliases: ["home", "overview", "main"] },
  { to: "/leads", label: "Leads", group: "General", aliases: ["lead", "enquiry", "enquiries", "pipeline"] },
  { to: "/contacts", label: "Contacts", group: "General", aliases: ["contact", "customer", "customers", "travellers"] },
  { to: "/companies", label: "Companies", group: "General", aliases: ["company", "corporate accounts"] },
  { to: "/follow-ups", label: "Follow Ups", group: "General", aliases: ["follow up", "followup", "follow-ups", "callbacks"] },
  { to: "/deadlines", label: "Deadlines", group: "General", aliases: ["deadline", "due dates"] },
  { to: "/meetings", label: "Meetings", group: "General", aliases: ["meeting", "appointments"] },
  { to: "/cold-data", label: "Cold Data", group: "General", aliases: ["cold data", "cold leads", "cold contacts"] },
  { to: "/autodialer", label: "AutoDialer", group: "General", aliases: ["auto dialer", "dialer", "calling queue"] },
  { to: "/lost-leads", label: "Lost Leads", group: "General", aliases: ["lost leads", "lost enquiries"] },
  { to: "/calendar", label: "Calendar", group: "General", aliases: ["schedule", "month view"] },
  { to: "/tasks", label: "Tasks & Notes", group: "General", aliases: ["tasks", "task", "notes", "todo", "follow up list"] },
  { to: "/reports", label: "Reports", group: "General", aliases: ["report", "analytics"] },
  { to: "/reports/lead", label: "Lead Reports", group: "General", aliases: ["lead report", "leads report"] },
  { to: "/reports/sales", label: "Sales Reports", group: "General", aliases: ["sales report", "revenue report"] },
  { to: "/reports/call", label: "Call Reports", group: "General", aliases: ["call report", "calls report"] },
  { to: "/reports/booking", label: "Booking Reports", group: "General", aliases: ["booking report", "bookings report"] },
  { to: "/reports/voucher", label: "Voucher Reports", group: "General", aliases: ["voucher report"] },
  { to: "/reports/invoice", label: "Invoice & GST", group: "General", aliases: ["invoice report", "gst report", "finance report"] },
  { to: "/reports/customer", label: "Customer Reports", group: "General", aliases: ["customer report", "customers report"] },
  { to: "/reports/supplier", label: "Supplier Reports", group: "General", aliases: ["supplier report"] },
  { to: "/reports/operations", label: "Operations Reports", group: "General", aliases: ["operations report"] },
  { to: "/reports/marketing", label: "Marketing Reports", group: "General", aliases: ["marketing report"] },
  { to: "/reports/staff", label: "Staff Reports", group: "General", aliases: ["staff report", "team report"] },
  { to: "/reports/charts", label: "Charts & Analytics", group: "General", aliases: ["charts", "analytics charts"] },
  { to: "/whatsapp/chats", label: "WhatsApp Chats", group: "Communication", aliases: ["whatsapp", "wa chats", "chats"] },
  { to: "/whatsapp/templates", label: "WhatsApp Templates", group: "Communication", aliases: ["whatsapp template", "wa templates"] },
  { to: "/whatsapp/automation", label: "WhatsApp Automation", group: "Communication", aliases: ["whatsapp automation", "wa automation"] },
  { to: "/whatsapp/marketing", label: "WhatsApp Marketing", group: "Communication", aliases: ["whatsapp marketing", "wa marketing"] },
  { to: "/whatsapp/automated-chats", label: "Automated Chats", group: "Communication", aliases: ["automated chats", "chatbot flows"] },
  { to: "/mailbox", label: "Mailbox", group: "Communication", aliases: ["mail", "inbox", "email inbox"] },
  { to: "/team-chat", label: "Team Chat", group: "Communication", aliases: ["team chat", "internal chat"] },
  { to: "/email-templates", label: "Email Templates", group: "Communication", aliases: ["email template"] },
  { to: "/email-marketing", label: "Email Marketing", group: "Marketing", aliases: ["campaigns", "newsletter", "bulk email"] },
  { to: "/facebook-ads", label: "Facebook Ads", group: "Marketing", aliases: ["facebook ads", "meta ads", "fb ads"] },
  { to: "/workflows", label: "Workflows", group: "Automation", aliases: ["workflow", "automation", "automations", "website builder"] },
  { to: "/builder", label: "Form Builder", group: "Automation", aliases: ["form builder", "forms", "form"] },
  { to: "/attendance/calendar", label: "Attendance Calendar", group: "Business", aliases: ["attendance", "attendance calendar", "hajri"] },
  { to: "/attendance/leaves", label: "Leave Management", group: "Business", aliases: ["leaves", "leave", "leave requests", "chutti"] },
  { to: "/attendance/records", label: "Attendance Records", group: "Business", aliases: ["attendance records", "working hours"] },
  { to: "/track-location", label: "Track Location", group: "Business", aliases: ["track location", "team map", "live location", "location"] },
  { to: "/assets", label: "Assets Library", group: "Business", aliases: ["assets", "asset library", "files", "media library"] },
  { to: "/invoices", label: "Invoices", group: "Business", aliases: ["invoice", "bills", "finance", "gst invoices", "payments"] },
  { to: "/itineraries", label: "Itineraries", group: "Business", aliases: ["itinerary", "day plan"] },
  { to: "/bookings", label: "Travel Bookings", group: "Business", aliases: ["bookings", "booking", "trips"] },
  { to: "/live-operations", label: "Live Operations", group: "Business", aliases: ["live operations", "live ops", "operations board"] },
  { to: "/master-listings", label: "Master Listings", group: "Business", aliases: ["master listings", "listings", "inventory"] },
  { to: "/packages", label: "Packages", group: "Business", aliases: ["package", "tour packages"] },
  { to: "/quotations", label: "Travel Quotations", group: "Business", aliases: ["quotations", "quotation", "quote", "quotes", "proposals"] },
  { to: "/vouchers", label: "Vouchers", group: "Business", aliases: ["voucher", "tickets"] },
  { to: "/staff/sales-executive", label: "Sales Executive", group: "Business", aliases: ["staff", "sales executive", "team members"] },
  { to: "/m/visa", label: "Visa", group: "Business", aliases: ["visa", "visa applications"] },
  { to: "/m/transfers", label: "Transfers", group: "Business", aliases: ["transfers", "transfer", "ground transport", "cab", "cabs", "pickup"] },
  { to: "/m/groups", label: "Groups", group: "Business", aliases: ["groups", "group trips", "mice"] },
  { to: "/m/companies", label: "Corporate", group: "Business", aliases: ["corporate", "corporate module"] },
  { to: "/m/agents", label: "Agents", group: "Business", aliases: ["agents", "agent network", "b2b agents"] },
  { to: "/m/suppliers", label: "Suppliers", group: "Business", aliases: ["suppliers", "supplier", "vendor", "vendors"] },
  { to: "/m/distribution", label: "Distribution", group: "Business", aliases: ["distribution", "website"] },
  { to: "/m/support", label: "Support", group: "Business", aliases: ["support", "complaints", "tickets"] },
  { to: "/m/customers", label: "Customers Module", group: "Business", aliases: ["customers module", "customer module"] },
  { to: "/m/meetings", label: "Meetings Module", group: "Business", aliases: ["meetings module"] },
  { to: "/m/cold-data", label: "Cold Data Module", group: "Business", aliases: ["cold data module"] },
  { to: "/m/operations", label: "Operations", group: "Business", aliases: ["operations module", "trip operations"] },
  { to: "/m/flights", label: "Flights", group: "Business", aliases: ["flights", "flight", "ticketing"] },
  { to: "/m/hotels", label: "Hotels", group: "Business", aliases: ["hotels", "hotel", "stays"] },
  { to: "/onboarding", label: "Setup Wizard", group: "Setup", aliases: ["setup", "setup wizard", "onboarding"] },
  { to: "/integrations", label: "Integrations", group: "Setup", aliases: ["integrations", "integration", "apps", "connections"] },
  { to: "/tools", label: "Tools", group: "Setup", aliases: ["tools", "utilities"] },
  { to: "/about-company", label: "About Company", group: "Setup", aliases: ["about company", "company profile", "about us"] },
  { to: "/profile", label: "Profile", group: "Setup", aliases: ["profile", "my profile", "account"] },
  { to: "/settings", label: "Settings", group: "Setup", aliases: ["settings", "setting", "administration"] },
  { to: "/billing", label: "Billing", group: "Setup", aliases: ["billing", "plan", "subscription"] },
  { to: "/tags", label: "Tags", group: "Setup", aliases: ["tags", "tag", "labels"] },
];

/** Unique labels for the system prompt, so the model knows every section. */
export const AI_PAGE_LABELS = [...new Set(AI_PAGES.map((page) => page.label))];

/** One line the model can use to pick the right module id for generic tools. */
export const AI_MODULE_CATALOG = MODULES.filter((module) => !module.special)
  .map((module) => `${module.id} (${module.name})`)
  .join(" · ");

const normalizePage = (value: string): string =>
  value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const PAGE_FILLER = new Set([
  "open",
  "go",
  "to",
  "the",
  "page",
  "screen",
  "section",
  "tab",
  "please",
  "crm",
  "kholo",
  "khol",
  "dikhao",
  "dikha",
  "par",
  "pe",
  "ka",
  "ki",
]);

const canonicalPage = (value: string): string =>
  normalizePage(value)
    .split("-")
    .filter((part) => part && !PAGE_FILLER.has(part))
    .join("-");

/** Resolve a sidebar label, alias or path; null when nothing is close. */
export function resolvePage(value: string): AiPage | null {
  const raw = value.trim().toLowerCase();
  const path = raw.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!path) return AI_PAGES.find((page) => page.to === "/") ?? null;

  const direct = AI_PAGES.find((page) => page.to.replace(/^\/+/, "") === path);
  if (direct) return direct;

  const input = canonicalPage(value);
  if (!input) return null;

  let bestPage: AiPage | null = null;
  let bestScore = 0;
  for (const page of AI_PAGES) {
    const keys = [normalizePage(page.label), ...page.aliases.map(normalizePage)];
    for (const key of keys) {
      let score = 0;
      if (input === key) score = 100;
      else if (input.startsWith(key) && key.length >= 3) score = 80;
      else if (input.includes(key) && key.length >= 4) score = 60;
      else if (key.startsWith(input) && input.length >= 4) score = 50;
      if (
        score > bestScore ||
        (score > 0 && score === bestScore && page.label.length < (bestPage?.label.length ?? 999))
      ) {
        bestScore = score;
        bestPage = page;
      }
    }
  }
  return bestScore > 0 ? bestPage : null;
}

const recordRoute = (moduleId: string, id?: string): AiUiAction => {
  const route = MODULE_ROUTE[moduleId] ?? { to: "/", label: "Dashboard" };
  if (moduleId === "leads" && id) {
    return { type: "navigate", to: `/leads/${id}`, label: "Open the lead" };
  }
  return { type: "navigate", to: route.to, label: `Open ${route.label}` };
};

function assertPermission(ctx: AiToolContext, moduleId: string, action: Action): void {
  if (!hasPermission(ctx.auth.permissions, moduleId, action)) {
    throw new ToolError(
      `Your role cannot ${action} in "${moduleId}". Ask a workspace admin for access, or do this step yourself.`,
    );
  }
}

function assertWrites(ctx: AiToolContext): void {
  if (!ctx.allowWrites) {
    throw new ToolError(
      "Write actions are turned off for this AI agent. Enable “Allow the agent to change records” in Settings → AI agent.",
    );
  }
}

/** A module the agent may create a normal record in. */
function writableModule(moduleId: string) {
  const module = MODULES.find((entry) => entry.id === moduleId);
  if (!module) throw new ToolError(`Unknown module "${moduleId}".`);
  if (module.special) {
    throw new ToolError(`The "${module.name}" space is not a record module; use its own screen instead.`);
  }
  return module;
}

type CreateInput = {
  moduleId: string;
  name: string;
  detail?: string;
  destination?: string;
  amount?: number;
  status?: string;
  stage?: "Hot" | "Warm" | "Cold";
  pax?: number;
  email?: string;
  phone?: string;
  date?: string;
  owner?: string;
  source?: string;
  notes?: string;
  currency?: string;
  extra?: Record<string, unknown>;
};

async function createRecord(ctx: AiToolContext, input: CreateInput) {
  assertWrites(ctx);
  const module = writableModule(input.moduleId);
  assertPermission(ctx, module.id, "create");

  const organizationId = ctx.auth.organizationId;
  const allowed = await statusesFor(organizationId, module.id);
  const status = input.status && allowed.includes(input.status) ? input.status : allowed[0] ?? "Pending";
  // Default the owner to the person who asked: the work is theirs, and a
  // branch-scoped member must keep seeing the record they just created.
  const resolvedOwner = await resolveOwnerBranch(
    organizationId,
    input.owner ?? ctx.auth.name,
    undefined,
  );
  let branchId = resolvedOwner.branchId;
  let branchName = resolvedOwner.branchName;
  if (!branchId && ctx.auth.branchId) {
    const branch = await prisma.branch.findFirst({
      where: { id: ctx.auth.branchId, organizationId },
      select: { id: true, name: true },
    });
    if (branch) {
      branchId = branch.id;
      branchName = branch.name;
    }
  }
  const date = input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
    ? input.date
    : new Date().toISOString().slice(0, 10);

  const reference =
    module.id === "finance"
      ? await nextInvoiceNumber(organizationId, date, await invoiceNumberPrefix(organizationId))
      : await nextReference(organizationId, module);

  const record = await prisma.record.create({
    data: {
      organizationId,
      moduleId: module.id,
      tab: module.tabs[0] ?? null,
      reference,
      name: input.name,
      detail: input.detail ?? "",
      destination: input.destination ?? "",
      ownerId: resolvedOwner.ownerId,
      ownerName: resolvedOwner.ownerName,
      branchId,
      branchName,
      date,
      amount: input.amount ?? 0,
      currency: input.currency ?? "",
      status,
      stage: input.stage ?? null,
      pax: input.pax ?? null,
      email: input.email ?? "",
      phone: input.phone ?? "",
      source: input.source ?? (module.id === "leads" ? "AI assistant" : "Manual"),
      notes: input.notes ?? "",
      extra: stringifyJson(input.extra ?? {}),
      meta: stringifyJson({ createdByAi: true }),
      createdById: ctx.auth.userId,
    },
  });

  // A record made by the assistant is still a record: automations must fire.
  await fireWorkflows({
    organizationId,
    moduleId: module.id,
    recordId: record.id,
    event: "record.created",
    userId: ctx.auth.userId,
    userName: ctx.auth.name,
  }).catch(() => undefined);

  await recordAudit({
    organizationId,
    action: "Created",
    moduleId: module.id,
    recordId: record.id,
    label: `AI assistant created ${module.noun} ${record.reference}`,
    actorId: ctx.auth.userId,
    actorName: ctx.auth.name,
  });

  return record;
}

async function findRecord(ctx: AiToolContext, moduleId: string, idOrReference: string) {
  const record = await prisma.record.findFirst({
    where: applyBranchScope(
      {
        organizationId: ctx.auth.organizationId,
        moduleId,
        deletedAt: null,
        OR: [{ id: idOrReference }, { reference: idOrReference }],
      },
      ctx.auth,
    ),
  });
  if (!record) throw new ToolError(`No ${moduleId} record matches "${idOrReference}".`);
  return record;
}

/* ── Tool catalogue ────────────────────────────────────────────────────── */

const recordShape = {
  type: "object",
  properties: {
    module: {
      type: "string",
      description:
        "Any record module id (all sidebar modules): leads, customers, companies, meetings, cold-data, quotations, campaigns, bookings, flights, hotels, packages, transfers, visa, groups, operations, suppliers, support, agents, finance, distribution.",
    },
    query: { type: "string", description: "Text to match in the name or reference." },
    status: { type: "string", description: "Exact status filter." },
    limit: { type: "number", description: "How many rows to return (max 25)." },
  },
  required: [],
};

export const AI_TOOL_SPECS: ToolSpec[] = [
  {
    name: "search_records",
    description:
      "Search the workspace for leads, customers, quotations, invoices, bookings, packages or other records. Use this before answering a question about real data.",
    parameters: recordShape,
  },
  {
    name: "get_record",
    description: "Read one record in full by its reference (for example LD-1042) or id.",
    parameters: {
      type: "object",
      properties: {
        module: { type: "string" },
        reference: { type: "string" },
      },
      required: ["module", "reference"],
    },
  },
  {
    name: "create_record",
    description:
      "Create a record in any module (leads, contacts, companies, meetings, cold data, quotations, bookings, flights, hotels, packages, transfers, visa, groups, operations, suppliers, support, agents, finance, distribution). Use create_lead/create_quotation/create_invoice for those three so their wording stays natural; use this for every other section.",
    parameters: {
      type: "object",
      properties: {
        module: { type: "string", description: "Module id, e.g. bookings, visa, suppliers, hotels, operations, distribution." },
        name: { type: "string", description: "Title or customer/company name for the record." },
        detail: { type: "string", description: "What it is for, or a short description." },
        destination: { type: "string" },
        amount: { type: "number", description: "Value in INR (required for finance invoices)." },
        status: { type: "string", description: "Must be one of the module's statuses; omit for the first status." },
        stage: { type: "string", enum: ["Hot", "Warm", "Cold"] },
        pax: { type: "number" },
        email: { type: "string" },
        phone: { type: "string" },
        date: { type: "string", description: "YYYY-MM-DD; defaults to today." },
        owner: { type: "string", description: "Team member name; defaults to the signed-in person." },
        source: { type: "string" },
        notes: { type: "string" },
      },
      required: ["module", "name"],
    },
  },
  {
    name: "create_lead",
    description: "Create a new lead/enquiry. Use the customer's name and every detail they gave you.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Customer or enquiry name." },
        destination: { type: "string" },
        phone: { type: "string" },
        email: { type: "string" },
        amount: { type: "number", description: "Expected deal value in INR." },
        status: { type: "string" },
        stage: { type: "string", enum: ["Hot", "Warm", "Cold"] },
        notes: { type: "string" },
        source: { type: "string" },
      },
      required: ["name"],
    },
  },
  {
    name: "create_quotation",
    description: "Create a travel quotation for a customer, with destination, travellers and total price.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Quotation title, usually the customer name." },
        destination: { type: "string" },
        amount: { type: "number", description: "Total quoted amount in INR." },
        pax: { type: "number" },
        email: { type: "string" },
        phone: { type: "string" },
        date: { type: "string", description: "Travel or quote date YYYY-MM-DD." },
        notes: { type: "string", description: "Itinerary summary, inclusions or terms." },
      },
      required: ["name"],
    },
  },
  {
    name: "create_invoice",
    description:
      "Create an invoice in Finance. The invoice number is generated automatically. Ask for the amount if the user did not give one.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Customer or company being invoiced." },
        detail: { type: "string", description: "What the invoice is for." },
        amount: { type: "number" },
        email: { type: "string" },
        phone: { type: "string" },
        date: { type: "string" },
        notes: { type: "string" },
      },
      required: ["name", "amount"],
    },
  },
  {
    name: "create_itinerary",
    description:
      "Create a day-by-day travel itinerary for a client and save it in Itineraries. Generates the reference and day plans; link a lead by its reference when the enquiry exists.",
    parameters: {
      type: "object",
      properties: {
        client: { type: "string", description: "Traveller or customer name." },
        destination: { type: "string" },
        days: { type: "number", description: "Number of days including arrival and departure (1-30)." },
        pax: { type: "number" },
        price: { type: "number", description: "Selling price in INR." },
        costPrice: { type: "number", description: "Supplier cost in INR; optional." },
        startDate: { type: "string", description: "YYYY-MM-DD; defaults to tomorrow." },
        template: { type: "string", description: "e.g. Premium Honeymoon, Family Delight, Custom." },
        subject: { type: "string" },
        locations: { type: "string", description: "Route summary, e.g. Delhi → Manali → Solang → Delhi." },
        status: { type: "string", enum: ["Draft", "Sent", "Approved", "Booked"] },
        leadReference: { type: "string", description: "Optional lead reference (LD-1042) to link." },
        notes: { type: "string" },
      },
      required: ["client", "destination"],
    },
  },
  {
    name: "create_voucher",
    description:
      "Issue a hotel or travel voucher in Vouchers, with amount, balance and travel dates. The voucher number is generated automatically.",
    parameters: {
      type: "object",
      properties: {
        customer: { type: "string" },
        property: { type: "string", description: "Hotel, room, vehicle or service being vouchered." },
        type: { type: "string", description: "Hotel Voucher, Travel Voucher, Transfer Voucher…" },
        dates: { type: "string", description: "Travel or stay dates as text." },
        amount: { type: "number", description: "Total amount in INR." },
        balance: { type: "number", description: "Balance due; defaults to the total amount." },
        contact: { type: "string" },
        lead: { type: "string", description: "Linked lead name; defaults to the customer." },
        status: { type: "string", description: "Pending, Confirmed or Cancelled." },
      },
      required: ["customer", "property"],
    },
  },
  {
    name: "create_form",
    description:
      "Build a hosted lead-capture form in Form Builder. It is saved as a draft unless publishing is requested, and name/email questions are always kept required for the CRM lead.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Form name, e.g. Website enquiry form." },
        title: { type: "string", description: "Public heading shown to visitors." },
        description: { type: "string" },
        slug: { type: "string", description: "Public link slug; generated from the name when omitted." },
        published: { type: "boolean", description: "Publish immediately; defaults to false (draft)." },
        fields: {
          type: "array",
          description: "Questions to ask. Name and email are added automatically if missing.",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              type: { type: "string", enum: ["text", "email", "tel", "number", "date", "select", "textarea"] },
              required: { type: "boolean" },
              mapTo: {
                type: "string",
                enum: ["name", "email", "phone", "destination", "travellers", "budget", "notes", "custom"],
              },
              options: { type: "array", items: { type: "string" } },
            },
            required: ["label"],
          },
        },
      },
      required: ["name"],
    },
  },
  {
    name: "update_record",
    description:
      "Update any existing record in any module: status, amount, owner, name, date, destination, contact details, notes or stage. Read the record first when unsure of its reference.",
    parameters: {
      type: "object",
      properties: {
        module: { type: "string" },
        reference: { type: "string", description: "Record reference (e.g. LD-1042) or id." },
        name: { type: "string" },
        status: { type: "string", description: "Must be one of the module's configured statuses." },
        amount: { type: "number" },
        owner: { type: "string" },
        notes: { type: "string" },
        date: { type: "string", description: "YYYY-MM-DD." },
        detail: { type: "string" },
        destination: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        source: { type: "string" },
        stage: { type: "string", enum: ["Hot", "Warm", "Cold"] },
        pax: { type: "number" },
      },
      required: ["module", "reference"],
    },
  },
  {
    name: "delete_record",
    description:
      "Delete (archive) a record in any module. This is destructive and always needs the user's confirmation in the UI.",
    parameters: {
      type: "object",
      properties: {
        module: { type: "string" },
        reference: { type: "string" },
      },
      required: ["module", "reference"],
    },
  },
  {
    name: "create_workflow",
    description:
      "Build an automation in the workflow canvas. Provide a trigger step, then condition/action steps in order. The saved workflow is a real graph the user can open and edit.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        moduleId: { type: "string", description: "Module the automation watches, usually leads or finance." },
        steps: {
          type: "array",
          description:
            "Ordered steps. Trigger kinds: lead_created, record_created, status_changed, booking_confirmed, invoice_overdue, payment_received, whatsapp_reply, manual. Condition kinds: always, status_is, status_not, amount_above, amount_below, owner_is, owner_empty, destination_is, source_is, message_contains, is_first_inbound. Action kinds: send_whatsapp, send_email, create_task, notify, assign_owner, update_status, send_alert, webhook, wait.",
          items: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["trigger", "condition", "action"] },
              kind: { type: "string" },
              label: { type: "string" },
              config: { type: "object" },
            },
            required: ["type", "kind", "label"],
          },
        },
        runNow: { type: "boolean", description: "Run the workflow once after saving." },
      },
      required: ["name", "moduleId", "steps"],
    },
  },
  {
    name: "list_workflows",
    description: "List the workspace automations with their status and last run.",
    parameters: { type: "object", properties: {}, required: [] },
  },
  {
    name: "run_workflow",
    description: "Run an automation now by its name or id. This can send real messages, so confirm with the user.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" }, name: { type: "string" } },
      required: [],
    },
  },
  {
    name: "create_task",
    description: "Create a follow-up task or note for the team, optionally linked to a record.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        date: { type: "string", description: "YYYY-MM-DD; defaults to today." },
        priority: { type: "string", enum: ["Low", "Normal", "High", "Urgent"] },
        type: { type: "string", description: "Task type, e.g. Sales follow-up, Call, Document, Payment." },
        owner: { type: "string", description: "Team member name; defaults to the signed-in person." },
        notes: { type: "string" },
        relatedModule: { type: "string" },
        relatedReference: { type: "string" },
      },
      required: ["title"],
    },
  },
  {
    name: "list_tasks",
    description:
      "List follow-up tasks and notes, filtered by open, done, overdue, today or upcoming. Use this for Follow Ups, deadlines and daily work questions.",
    parameters: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["open", "done", "overdue", "today", "upcoming", "all"] },
        owner: { type: "string", description: "Filter by team member name." },
        limit: { type: "number" },
      },
      required: [],
    },
  },
  {
    name: "complete_task",
    description: "Mark a follow-up task as completed by its title or id.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        outcome: { type: "string", description: "Optional call outcome or closing note." },
      },
      required: [],
    },
  },
  {
    name: "send_whatsapp",
    description: "Send a WhatsApp message to a customer's phone. Requires the user's explicit confirmation.",
    parameters: {
      type: "object",
      properties: {
        to: { type: "string", description: "Phone number with country code." },
        message: { type: "string" },
      },
      required: ["to", "message"],
    },
  },
  {
    name: "send_email",
    description: "Send an email to a customer. Requires the user's explicit confirmation.",
    parameters: {
      type: "object",
      properties: {
        to: { type: "string" },
        subject: { type: "string" },
        body: { type: "string" },
      },
      required: ["to", "subject", "body"],
    },
  },
  {
    name: "get_workspace_summary",
    description:
      "Read the live business summary: new leads, bookings, booked revenue, overdue invoices and open tasks.",
    parameters: { type: "object", properties: {}, required: [] },
  },
  {
    name: "list_overdue_invoices",
    description: "List unpaid/overdue invoices with amounts so the user can prioritize collections.",
    parameters: { type: "object", properties: { limit: { type: "number" } }, required: [] },
  },
  {
    name: "get_report",
    description:
      "Read a real analytics report: sales (leads), bookings, finance, operations, marketing, b2b, team, supplier, destination, cancellation, refund, commission, tcs, agent, or a grouped report such as revenue-by-month, leads-by-source, bookings-by-destination, visa-by-country, support-by-status, flight-by-status.",
    parameters: {
      type: "object",
      properties: {
        report: { type: "string" },
        from: { type: "string", description: "YYYY-MM-DD start date; optional." },
        to: { type: "string", description: "YYYY-MM-DD end date; optional." },
        branch: { type: "string", description: "Branch name; optional." },
      },
      required: ["report"],
    },
  },
  {
    name: "list_leaves",
    description:
      "List leave requests — the signed-in person's own, or the whole team for a manager. Use for attendance and leave questions.",
    parameters: {
      type: "object",
      properties: {
        scope: { type: "string", enum: ["me", "team"] },
        status: { type: "string", enum: ["Pending", "Approved", "Rejected", "Cancelled"] },
        limit: { type: "number" },
      },
      required: [],
    },
  },
  {
    name: "apply_leave",
    description:
      "Apply for leave for the signed-in person (or for a teammate when a manager asks). Leave stays pending until a manager approves it.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["Casual", "Sick", "Earned", "Unpaid", "Maternity", "Comp off"] },
        from: { type: "string", description: "YYYY-MM-DD." },
        to: { type: "string", description: "YYYY-MM-DD." },
        reason: { type: "string" },
        member: { type: "string", description: "Teammate name; managers only." },
      },
      required: ["from", "to"],
    },
  },
  {
    name: "review_leave",
    description:
      "Approve or reject a pending leave request as a manager. Approval stamps the attendance calendar for every leave day. Requires the user's confirmation.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string", description: "Leave request id from list_leaves." },
        employee: { type: "string", description: "Employee name when the id is not known." },
        status: { type: "string", enum: ["Approved", "Rejected"] },
        note: { type: "string" },
      },
      required: ["status"],
    },
  },
  {
    name: "list_tags",
    description: "List the workspace tags used to label leads, contacts, companies and packages.",
    parameters: { type: "object", properties: {}, required: [] },
  },
  {
    name: "create_tag",
    description: "Create a workspace tag for leads, contacts, companies, packages or general use.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        type: { type: "string", enum: ["Lead", "Contact", "Company", "Package", "General"] },
        color: { type: "string", enum: ["blue", "green", "orange", "red", "violet", "gray", "pink"] },
      },
      required: ["name"],
    },
  },
  {
    name: "list_integrations",
    description: "List supplier, payment, GDS and business integrations with their connection status.",
    parameters: { type: "object", properties: {}, required: [] },
  },
  {
    name: "get_team_locations",
    description:
      "Read the live team map: each field agent's latest location and whether their ping is stale. Managers only.",
    parameters: { type: "object", properties: {}, required: [] },
  },
  {
    name: "open_page",
    description:
      "Open any screen in the CRM sidebar by its label, alias or path — including every report tab, WhatsApp screen, attendance screen, module view and setup page. Use after creating something or when the user asks to go somewhere.",
    parameters: {
      type: "object",
      properties: {
        page: {
          type: "string",
          description:
            "Sidebar label, alias or path, e.g. Leads, Follow Ups, Lost Leads, Attendance Calendar, Leave Management, Track Location, Invoice & GST, Sales Executive, Visa, Corporate, Setup Wizard, Profile, Tags, /m/hotels.",
        },
      },
      required: ["page"],
    },
  },
];

export const RISKY_TOOLS = new Set([
  "run_workflow",
  "send_whatsapp",
  "send_email",
  "delete_record",
  "review_leave",
]);

/** Human label shown beside the step in the chat trace. */
export const TOOL_LABELS: Record<string, string> = {
  search_records: "Searched records",
  get_record: "Read a record",
  create_record: "Created a record",
  create_lead: "Created a lead",
  create_quotation: "Created a quotation",
  create_invoice: "Created an invoice",
  create_itinerary: "Created an itinerary",
  create_voucher: "Issued a voucher",
  create_form: "Built a form",
  update_record: "Updated a record",
  delete_record: "Deleted a record",
  create_workflow: "Built an automation",
  list_workflows: "Checked automations",
  run_workflow: "Ran an automation",
  create_task: "Created a follow-up task",
  list_tasks: "Checked follow-up tasks",
  complete_task: "Completed a task",
  send_whatsapp: "Sent a WhatsApp message",
  send_email: "Sent an email",
  get_workspace_summary: "Read the workspace summary",
  list_overdue_invoices: "Checked overdue invoices",
  get_report: "Read a report",
  list_leaves: "Checked leave requests",
  apply_leave: "Applied for leave",
  review_leave: "Reviewed a leave request",
  list_tags: "Checked tags",
  create_tag: "Created a tag",
  list_integrations: "Checked integrations",
  get_team_locations: "Read the team map",
  open_page: "Opened a page",
};

const TRIGGER_KINDS = new Set([
  "lead_created",
  "record_created",
  "status_changed",
  "booking_confirmed",
  "invoice_overdue",
  "payment_received",
  "whatsapp_reply",
  "manual",
]);
const CONDITION_KINDS = new Set([
  "always",
  "status_is",
  "status_not",
  "amount_above",
  "amount_below",
  "owner_is",
  "owner_empty",
  "destination_is",
  "source_is",
  "message_contains",
  "message_not_contains",
  "is_first_inbound",
]);
const ACTION_KINDS = new Set([
  "send_whatsapp",
  "send_email",
  "create_task",
  "notify",
  "assign_owner",
  "update_status",
  "send_alert",
  "webhook",
  "wait",
]);

type WorkflowStep = { type: string; kind: string; label?: string; config?: Record<string, unknown> };

function buildWorkflowGraph(steps: WorkflowStep[]) {
  const nodes = steps.map((step, index) => {
    if (step.type === "trigger" && !TRIGGER_KINDS.has(step.kind)) {
      throw new ToolError(`Unknown trigger "${step.kind}".`);
    }
    if (step.type === "condition" && !CONDITION_KINDS.has(step.kind)) {
      throw new ToolError(`Unknown condition "${step.kind}".`);
    }
    if (step.type === "action" && !ACTION_KINDS.has(step.kind)) {
      throw new ToolError(`Unknown action "${step.kind}".`);
    }
    return {
      id: `n${index + 1}`,
      type: step.type as "trigger" | "condition" | "action",
      kind: step.kind,
      label: str(step.label, 120) || step.kind,
      ...(step.config && typeof step.config === "object" ? { config: step.config } : {}),
      x: 40 + index * 250,
      y: index % 2 === 0 ? 120 : 280,
    };
  });
  if (nodes[0]?.type !== "trigger") {
    throw new ToolError("The first step must be a trigger.");
  }
  return {
    nodes,
    edges: nodes.slice(0, -1).map((_, index) => ({ from: `n${index + 1}`, to: `n${index + 2}` })),
  };
}

/* ── Executor ──────────────────────────────────────────────────────────── */

export async function executeAiTool(
  name: string,
  args: Record<string, unknown>,
  ctx: AiToolContext,
): Promise<ToolOutcome> {
  try {
    switch (name) {
      case "search_records": {
        const requested = str(args["module"], 40);
        const query = str(args["query"], 120);
        const status = str(args["status"], 60);
        const limit = Math.min(Math.max(numArg(args["limit"]) ?? 10, 1), 25);
        const modules = requested
          ? [requested]
          : MODULES.filter((entry) => !entry.special && hasPermission(ctx.auth.permissions, entry.id, "view"))
              .map((entry) => entry.id)
              .slice(0, 30);

        const results: Array<Record<string, unknown>> = [];
        for (const moduleId of modules) {
          if (!hasPermission(ctx.auth.permissions, moduleId, "view")) continue;
          const rows = await prisma.record.findMany({
            where: applyBranchScope(
              {
                organizationId: ctx.auth.organizationId,
                moduleId,
                deletedAt: null,
                ...(status ? { status } : {}),
                ...(query
                  ? { OR: [{ name: { contains: query } }, { reference: { contains: query } }] }
                  : {}),
              },
              ctx.auth,
            ),
            orderBy: { updatedAt: "desc" },
            take: limit,
          });
          results.push(
            ...rows.map((row) => ({
              id: row.id,
              module: row.moduleId,
              reference: row.reference,
              name: row.name,
              status: row.status,
              amount: row.amount,
              destination: row.destination,
              owner: row.ownerName,
              phone: row.phone,
              email: row.email,
              date: row.date,
            })),
          );
          if (results.length >= limit) break;
        }

        if (results.length === 0) {
          return { ok: true, summary: query ? `No records match "${query}".` : "No records found.", data: { items: [] } };
        }
        return {
          ok: true,
          summary: `Found ${results.length} record${results.length === 1 ? "" : "s"}.`,
          data: { items: results.slice(0, limit) },
        };
      }

      case "get_record": {
        const moduleId = str(args["module"], 40);
        const reference = str(args["reference"], 80);
        if (!moduleId || !reference) throw new ToolError("A module and reference are required.");
        assertPermission(ctx, moduleId, "view");
        const record = await findRecord(ctx, moduleId, reference);
        return {
          ok: true,
          summary: `${record.reference} — ${record.name} (${record.status}).`,
          data: {
            id: record.id,
            module: record.moduleId,
            reference: record.reference,
            name: record.name,
            status: record.status,
            amount: record.amount,
            destination: record.destination,
            owner: record.ownerName,
            phone: record.phone,
            email: record.email,
            date: record.date,
            notes: record.notes,
            detail: record.detail,
            extra: parseJson<Record<string, unknown>>(record.extra, {}),
          },
          ui: recordRoute(record.moduleId, record.id),
        };
      }

      case "create_record": {
        const moduleId = str(args["module"], 40);
        if (!moduleId) throw new ToolError("A module id is required.");
        const module = writableModule(moduleId);
        const amount = numArg(args["amount"]);
        if (module.id === "finance" && amount === undefined) {
          throw new ToolError("An invoice needs an amount. Ask the user for it.");
        }
        const stage = str(args["stage"]);
        const created = await createRecord(ctx, {
          moduleId: module.id,
          name: str(args["name"], 160) || module.noun,
          detail: optionalStr(args["detail"], 400),
          destination: optionalStr(args["destination"], 160),
          amount,
          status: optionalStr(args["status"], 60),
          stage: stage === "Hot" || stage === "Warm" || stage === "Cold" ? stage : undefined,
          pax: numArg(args["pax"]),
          email: optionalStr(args["email"], 160),
          phone: optionalStr(args["phone"], 40),
          date: optionalStr(args["date"], 40),
          owner: optionalStr(args["owner"], 120),
          source: optionalStr(args["source"], 60),
          notes: optionalStr(args["notes"], 4000),
        });
        return {
          ok: true,
          summary: `${module.noun.charAt(0).toUpperCase() + module.noun.slice(1)} ${created.reference} created — ${created.name}.`,
          data: {
            id: created.id,
            module: module.id,
            reference: created.reference,
            name: created.name,
            status: created.status,
          },
          ui: recordRoute(module.id, created.id),
        };
      }

      case "create_lead": {
        const created = await createRecord(ctx, {
          moduleId: "leads",
          name: str(args["name"], 160) || "New enquiry",
          destination: optionalStr(args["destination"], 160),
          phone: optionalStr(args["phone"], 40),
          email: optionalStr(args["email"], 160),
          amount: numArg(args["amount"]),
          status: optionalStr(args["status"], 60),
          stage: (["Hot", "Warm", "Cold"] as const).includes(str(args["stage"]) as "Hot")
            ? (str(args["stage"]) as "Hot" | "Warm" | "Cold")
            : undefined,
          notes: optionalStr(args["notes"], 4000),
          source: optionalStr(args["source"], 60) ?? "AI assistant",
        });
        return {
          ok: true,
          summary: `Lead ${created.reference} created for ${created.name}.`,
          data: { id: created.id, reference: created.reference, name: created.name },
          ui: recordRoute("leads", created.id),
        };
      }

      case "create_quotation": {
        const created = await createRecord(ctx, {
          moduleId: "quotations",
          name: str(args["name"], 160) || "Travel quotation",
          destination: optionalStr(args["destination"], 160),
          amount: numArg(args["amount"]),
          pax: numArg(args["pax"]),
          email: optionalStr(args["email"], 160),
          phone: optionalStr(args["phone"], 40),
          date: optionalStr(args["date"], 40),
          notes: optionalStr(args["notes"], 4000),
        });
        return {
          ok: true,
          summary: `Quotation ${created.reference} created for ${created.name}.`,
          data: { id: created.id, reference: created.reference, name: created.name, amount: created.amount },
          ui: recordRoute("quotations"),
        };
      }

      case "create_invoice": {
        const amount = numArg(args["amount"]);
        if (amount === undefined) throw new ToolError("An invoice needs an amount. Ask the user for it.");
        const created = await createRecord(ctx, {
          moduleId: "finance",
          name: str(args["name"], 160) || "Tax invoice",
          detail: optionalStr(args["detail"], 400),
          amount,
          email: optionalStr(args["email"], 160),
          phone: optionalStr(args["phone"], 40),
          date: optionalStr(args["date"], 40),
          notes: optionalStr(args["notes"], 4000),
          status: "Draft",
        });
        return {
          ok: true,
          summary: `Invoice ${created.reference} created for ${created.name} (₹${created.amount.toLocaleString("en-IN")}).`,
          data: { id: created.id, reference: created.reference, name: created.name, amount: created.amount },
          ui: recordRoute("finance"),
        };
      }

      case "create_itinerary": {
        assertWrites(ctx);
        const client = str(args["client"], 160);
        const destination = str(args["destination"], 160);
        if (!client) throw new ToolError("Who is the itinerary for? Give the client's name.");
        if (!destination) throw new ToolError("Which destination is this itinerary for?");
        const dayCount = Math.min(Math.max(Math.floor(numArg(args["days"]) ?? 5), 1), 30);
        const pax = Math.max(1, Math.floor(numArg(args["pax"]) ?? 2));
        const startDate = optionalStr(args["startDate"], 10) ?? addDays(new Date().toISOString().slice(0, 10), 1);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) throw new ToolError("Use YYYY-MM-DD for the start date.");
        const endDate = addDays(startDate, dayCount - 1);
        const price = Math.max(0, numArg(args["price"]) ?? 0);
        const costPrice = Math.max(0, numArg(args["costPrice"]) ?? Math.round(price * 0.65));
        const status = str(args["status"], 20) || "Draft";
        if (!ITINERARY_STATUSES.includes(status as (typeof ITINERARY_STATUSES)[number])) {
          throw new ToolError(`Use an itinerary status from: ${ITINERARY_STATUSES.join(", ")}.`);
        }
        const template = optionalStr(args["template"], 120) ?? "Custom";
        const locations = optionalStr(args["locations"], 240) ?? `${destination} circuit`;
        const subject = optionalStr(args["subject"], 200) ?? `${destination} — ${dayCount} Days`;
        const dayPlans = Array.from({ length: dayCount }, (_, index) => ({
          id: index + 1,
          title:
            index === 0
              ? "Arrival & Check-in"
              : index === dayCount - 1
                ? "Departure"
                : DAY_TITLES[index % DAY_TITLES.length],
          desc:
            index === 0
              ? `Arrive in ${destination}, meet the representative and transfer to the hotel.`
              : index === dayCount - 1
                ? "Breakfast, check-out and transfer to the airport or station."
                : `Day ${index + 1} in ${destination} as per the planned route.`,
          hotel: "",
          meals: "Breakfast only",
          transport: "",
          activities: "",
        }));

        const leadReference = optionalStr(args["leadReference"], 80);
        const lead = leadReference ? await findRecord(ctx, "leads", leadReference) : null;
        const created = await createRecord(ctx, {
          moduleId: "itineraries",
          name: client,
          detail: subject,
          destination,
          amount: price,
          currency: "INR",
          pax,
          date: startDate,
          status,
          source: "AI assistant",
          owner: optionalStr(args["owner"], 120),
          email: lead?.email || undefined,
          phone: lead?.phone || undefined,
          notes: optionalStr(args["notes"], 4000),
          extra: {
            nights: dayCount - 1,
            duration: `${dayCount}D / ${dayCount - 1}N`,
            startDate,
            endDate,
            price,
            costPrice,
            template,
            locations,
            dest: destination,
            itineraryDays: dayPlans,
            sourceLeadId: lead?.id ?? "",
          },
        });
        return {
          ok: true,
          summary: `Itinerary ${created.reference} created for ${client} — ${destination}, ${dayCount} days, ${pax} traveller${pax === 1 ? "" : "s"}.`,
          data: {
            id: created.id,
            reference: created.reference,
            client,
            destination,
            startDate,
            endDate,
            days: dayCount,
            price,
            status: created.status,
          },
          ui: { type: "navigate", to: "/itineraries", label: "Open itineraries" },
        };
      }

      case "create_voucher": {
        assertWrites(ctx);
        assertPermission(ctx, "operations", "edit");
        const customer = str(args["customer"], 160);
        const property = str(args["property"], 200);
        if (!customer || !property) throw new ToolError("A voucher needs a customer and the hotel/service being vouchered.");
        const amount = Math.max(0, numArg(args["amount"]) ?? 0);
        const balance = Math.max(0, numArg(args["balance"]) ?? amount);
        const type = str(args["type"], 60) || "Hotel Voucher";
        const status = str(args["status"], 30) || "Pending";
        const contact = optionalStr(args["contact"], 60) ?? "";
        const lead = optionalStr(args["lead"], 160) ?? customer;
        const dates = optionalStr(args["dates"], 120) ?? "To be confirmed";

        const { result: voucher } = await mutateValue<Record<string, unknown>>(
          ctx.auth.organizationId,
          "crmVouchers",
          "vouchers",
          (current) => {
            const list = Array.isArray(current) ? ([...current] as Array<Record<string, unknown>>) : [];
            const maxId = Math.max(0, ...list.map((row) => Number(row["id"])).filter(Number.isFinite));
            const maxNo = Math.max(
              0,
              ...list.map((row) => Number(String(row["no"] ?? "").replace(/\D/g, ""))).filter(Number.isFinite),
            );
            const next = {
              id: maxId + 1,
              no: `VCH-${String(maxNo + 1).padStart(4, "0")}`,
              type,
              status,
              customer,
              contact,
              lead,
              property,
              dates,
              amount,
              balance,
              issued: displayDate(new Date()),
            };
            return { value: [...list, next], result: next };
          },
          ctx.auth.userId,
        );

        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Created",
          moduleId: "operations",
          recordId: String(voucher["id"] ?? ""),
          label: `AI assistant issued voucher ${String(voucher["no"] ?? "")} for ${customer}`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `Voucher ${String(voucher["no"])} issued for ${customer} — ${property}, ₹${amount.toLocaleString("en-IN")}.`,
          data: {
            id: voucher["id"],
            no: voucher["no"],
            customer,
            property,
            amount,
            balance,
            status,
          },
          ui: { type: "navigate", to: "/vouchers", label: "Open vouchers" },
        };
      }

      case "create_form": {
        assertWrites(ctx);
        assertPermission(ctx, "automation", "edit");
        const name = str(args["name"], 120);
        if (name.length < 2) throw new ToolError("Give the form a name.");
        const organization = await prisma.organization.findUnique({
          where: { id: ctx.auth.organizationId },
          select: { slug: true, name: true },
        });
        const orgSlug = (organization?.slug ?? "").trim();
        if (!orgSlug) {
          throw new ToolError("This workspace has no public slug yet. Save the company profile in Settings first.");
        }
        const stamp = Date.now();
        const defaults = defaultFormFields(stamp);
        const rawFields = Array.isArray(args["fields"]) ? (args["fields"] as unknown[]) : [];
        let fields: FormFieldDoc[] = rawFields.length
          ? rawFields.slice(0, 20).map((entry, index) => {
              const item = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
              const label = str(item["label"], 120) || `Question ${index + 1}`;
              const type = str(item["type"], 20);
              const mapTo = str(item["mapTo"], 20);
              const options = Array.isArray(item["options"])
                ? (item["options"] as unknown[]).filter((option): option is string => typeof option === "string").slice(0, 20)
                : undefined;
              return {
                id: `fld_${stamp}_${index + 1}`,
                key: slugify(label).replace(/-/g, "_") || `field_${index + 1}`,
                label,
                type: (FORM_FIELD_TYPES as readonly string[]).includes(type) ? type : "text",
                required: mapTo === "name" || mapTo === "email" ? true : boolArg(item["required"]),
                mapTo: (FORM_MAPPINGS as readonly string[]).includes(mapTo) ? mapTo : "custom",
                ...(options && options.length ? { options } : {}),
              };
            })
          : defaults;
        for (const mapTo of ["name", "email"] as const) {
          if (fields.some((field) => field.mapTo === mapTo)) continue;
          const fallback = defaults.find((field) => field.mapTo === mapTo)!;
          const at = mapTo === "name" ? 0 : Math.min(1, fields.length);
          fields.splice(at, 0, { ...fallback, id: `fld_${stamp}_${mapTo}` });
        }
        const published = boolArg(args["published"]);
        const requestedSlug = slugify(optionalStr(args["slug"], 60) || name);
        const now = new Date().toISOString();
        const description =
          optionalStr(args["description"], 500) ??
          "Tell us where you want to go and our travel consultant will send a personalised plan within one working day.";

        const { result: form } = await mutateValue<Record<string, unknown>>(
          ctx.auth.organizationId,
          "crmForms",
          "forms",
          (current) => {
            const list = Array.isArray(current) ? ([...current] as Array<Record<string, unknown>>) : [];
            const taken = new Set(list.map((row) => String(row["slug"] ?? "")));
            let slug = requestedSlug;
            let counter = 2;
            while (taken.has(slug)) {
              slug = `${requestedSlug}-${counter}`;
              counter += 1;
            }
            const next = {
              id: `form_${stamp}_${Math.random().toString(36).slice(2, 6)}`,
              name,
              slug,
              orgSlug,
              companyName: organization?.name ?? "Travel company",
              title: optionalStr(args["title"], 160) ?? "Plan your next trip with us",
              description,
              submitLabel: "Send my enquiry",
              successMessage: "Thank you! Your enquiry is with our travel desk — we will reply within one working day.",
              accent: "#4f46e5",
              fields,
              published,
              createdAt: now,
              updatedAt: now,
            };
            return { value: [...list, next], result: next };
          },
          ctx.auth.userId,
        );

        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Created",
          moduleId: "automation",
          recordId: String(form["id"] ?? ""),
          label: `AI assistant built form "${name}"`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `Form "${name}" saved as ${published ? "live" : "a draft"} with ${fields.length} questions at /${orgSlug}/${String(form["slug"])}.`,
          data: {
            id: form["id"],
            name,
            slug: form["slug"],
            published,
            fields: fields.length,
            path: `/${orgSlug}/${String(form["slug"])}`,
          },
          ui: { type: "navigate", to: "/builder", label: "Open Form Builder" },
        };
      }

      case "update_record": {
        assertWrites(ctx);
        const moduleId = str(args["module"], 40);
        const reference = str(args["reference"], 80);
        if (!moduleId || !reference) throw new ToolError("A module and reference are required.");
        assertPermission(ctx, moduleId, "edit");
        const record = await findRecord(ctx, moduleId, reference);

        const requestedStatus = optionalStr(args["status"], 60);
        if (requestedStatus) {
          const allowed = await statusesFor(ctx.auth.organizationId, record.moduleId);
          if (!allowed.includes(requestedStatus)) {
            throw new ToolError(
              `"${requestedStatus}" is not a status for ${record.moduleId}. Use one of: ${allowed.join(", ")}.`,
            );
          }
        }
        const owner = optionalStr(args["owner"], 120);
        const ownerResolved = owner ? await resolveOwnerBranch(ctx.auth.organizationId, owner, undefined) : null;
        const amount = numArg(args["amount"]);
        const date = optionalStr(args["date"], 40);
        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ToolError("Use YYYY-MM-DD for the date.");
        const stage = str(args["stage"]);
        const updated = await prisma.record.update({
          where: { id: record.id },
          data: {
            ...(optionalStr(args["name"], 160) ? { name: str(args["name"], 160) } : {}),
            ...(requestedStatus ? { status: requestedStatus } : {}),
            ...(amount !== undefined ? { amount } : {}),
            ...(ownerResolved ? { ownerId: ownerResolved.ownerId, ownerName: ownerResolved.ownerName } : {}),
            ...(args["notes"] !== undefined ? { notes: str(args["notes"], 4000) } : {}),
            ...(date ? { date } : {}),
            ...(args["detail"] !== undefined ? { detail: str(args["detail"], 400) } : {}),
            ...(args["destination"] !== undefined ? { destination: str(args["destination"], 160) } : {}),
            ...(args["email"] !== undefined ? { email: str(args["email"], 160) } : {}),
            ...(args["phone"] !== undefined ? { phone: str(args["phone"], 40) } : {}),
            ...(args["source"] !== undefined ? { source: str(args["source"], 60) } : {}),
            ...(numArg(args["pax"]) !== undefined ? { pax: numArg(args["pax"]) } : {}),
            ...(stage === "Hot" || stage === "Warm" || stage === "Cold" ? { stage } : {}),
            updatedById: ctx.auth.userId,
          },
        });
        if (requestedStatus && requestedStatus !== record.status) {
          await fireWorkflows({
            organizationId: ctx.auth.organizationId,
            moduleId: record.moduleId,
            recordId: record.id,
            event: "record.status_changed",
            status: requestedStatus,
            previousStatus: record.status,
            userId: ctx.auth.userId,
            userName: ctx.auth.name,
          }).catch(() => undefined);
        }
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Updated",
          moduleId: record.moduleId,
          recordId: record.id,
          label: `AI assistant updated ${record.reference}`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
          meta: { status: requestedStatus, amount, owner },
        });
        return {
          ok: true,
          summary: `${updated.reference} updated${requestedStatus ? ` to ${requestedStatus}` : ""}.`,
          data: { id: updated.id, reference: updated.reference, status: updated.status },
          ui: recordRoute(updated.moduleId, updated.id),
        };
      }

      case "delete_record": {
        assertWrites(ctx);
        const moduleId = str(args["module"], 40);
        const reference = str(args["reference"], 80);
        if (!moduleId || !reference) throw new ToolError("A module and reference are required.");
        assertPermission(ctx, moduleId, "delete");
        const record = await findRecord(ctx, moduleId, reference);
        await prisma.record.update({
          where: { id: record.id },
          data: { deletedAt: new Date(), updatedById: ctx.auth.userId },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Deleted",
          moduleId: record.moduleId,
          recordId: record.id,
          label: `AI assistant deleted ${record.reference} — ${record.name}`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `${record.reference} (${record.name}) deleted.`,
          data: { id: record.id, reference: record.reference },
          ui: recordRoute(record.moduleId),
        };
      }

      case "create_workflow": {
        assertWrites(ctx);
        assertPermission(ctx, "automation", "create");
        const steps = Array.isArray(args["steps"]) ? (args["steps"] as WorkflowStep[]) : [];
        if (steps.length === 0) throw new ToolError("An automation needs at least a trigger step.");
        const graph = buildWorkflowGraph(steps);
        const triggerNode = graph.nodes[0]!;
        // Bind the automation to the module its trigger actually fires on, so
        // “invoice becomes overdue” cannot end up watching leads.
        const requestedModule = str(args["moduleId"], 40) || "leads";
        const triggerModule: Record<string, string> = {
          lead_created: "leads",
          whatsapp_reply: "leads",
          booking_confirmed: "bookings",
          invoice_overdue: "finance",
          payment_received: "finance",
        };
        const moduleId = triggerModule[triggerNode.kind] ?? requestedModule;
        const actionLabels = graph.nodes.filter((node) => node.type === "action").map((node) => node.label);
        const conditionLabel = graph.nodes.find((node) => node.type === "condition")?.label ?? "All records";
        const workflow = await prisma.workflow.create({
          data: {
            organizationId: ctx.auth.organizationId,
            name: str(args["name"], 120) || "New automation",
            moduleId,
            trigger: triggerNode.label,
            condition: conditionLabel,
            action: actionLabels.length ? actionLabels.join(" → ") : "No action configured",
            graph: stringifyJson(graph),
            status: "Active",
            createdById: ctx.auth.userId,
          },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Created",
          moduleId: "automation",
          recordId: workflow.id,
          label: `AI assistant built automation "${workflow.name}"`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });

        let runSummary = "";
        if (boolArg(args["runNow"])) {
          const run = await runWorkflowNow({
            workflow,
            actor: {
              organizationId: ctx.auth.organizationId,
              userId: ctx.auth.userId,
              userName: ctx.auth.name,
            },
            trigger: "manual",
            context: { event: "ai" },
          });
          runSummary = ` Test run: ${run.status}.`;
        }

        return {
          ok: true,
          summary: `Automation "${workflow.name}" saved with ${graph.nodes.length} steps.${runSummary}`,
          data: { id: workflow.id, name: workflow.name, steps: graph.nodes.length },
          ui: { type: "navigate", to: "/workflows", label: "Open the workflow canvas" },
        };
      }

      case "list_workflows": {
        assertPermission(ctx, "automation", "view");
        const workflows = await prisma.workflow.findMany({
          where: { organizationId: ctx.auth.organizationId },
          orderBy: { updatedAt: "desc" },
          take: 25,
        });
        return {
          ok: true,
          summary: `${workflows.length} automation${workflows.length === 1 ? "" : "s"} in this workspace.`,
          data: {
            items: workflows.map((workflow) => ({
              id: workflow.id,
              name: workflow.name,
              module: workflow.moduleId,
              trigger: workflow.trigger,
              status: workflow.status,
              runs: workflow.runCount,
              lastRunAt: workflow.lastRunAt?.toISOString() ?? null,
            })),
          },
          ui: { type: "navigate", to: "/workflows", label: "Open workflows" },
        };
      }

      case "run_workflow": {
        assertWrites(ctx);
        assertPermission(ctx, "automation", "edit");
        const id = str(args["id"], 80);
        const name = str(args["name"], 120);
        const workflow = await prisma.workflow.findFirst({
          where: {
            organizationId: ctx.auth.organizationId,
            ...(id ? { id } : name ? { name: { contains: name } } : {}),
          },
        });
        if (!workflow) throw new ToolError("No automation matches that name or id.");
        const run = await runWorkflowNow({
          workflow,
          actor: {
            organizationId: ctx.auth.organizationId,
            userId: ctx.auth.userId,
            userName: ctx.auth.name,
          },
          trigger: "manual",
          context: { event: "ai" },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "WorkflowRun",
          moduleId: "automation",
          recordId: workflow.id,
          label: `AI assistant ran "${workflow.name}" — ${run.status}`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `"${workflow.name}" ran — ${run.status}: ${run.log}`,
          data: { id: workflow.id, status: run.status, log: run.log },
          ui: { type: "navigate", to: "/workflows", label: "Open workflows" },
        };
      }

      case "create_task": {
        assertWrites(ctx);
        const relatedModule = optionalStr(args["relatedModule"], 40);
        const relatedReference = optionalStr(args["relatedReference"], 80);
        let relatedRecordId: string | undefined;
        if (relatedModule && relatedReference) {
          const related = await prisma.record.findFirst({
            where: { organizationId: ctx.auth.organizationId, moduleId: relatedModule, reference: relatedReference },
            select: { id: true },
          });
          relatedRecordId = related?.id;
        }
        const owner = optionalStr(args["owner"], 120);
        const resolvedOwner = owner
          ? await resolveOwnerBranch(ctx.auth.organizationId, owner, undefined)
          : null;
        const date = optionalStr(args["date"], 40);
        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ToolError("Use YYYY-MM-DD for the task date.");
        const priority = str(args["priority"], 20);
        const task = await prisma.task.create({
          data: {
            organizationId: ctx.auth.organizationId,
            title: str(args["title"], 200) || "Follow up",
            type: optionalStr(args["type"], 60) ?? "AI assistant",
            ownerId: resolvedOwner?.ownerId ?? ctx.auth.userId,
            ownerName: resolvedOwner?.ownerName ?? ctx.auth.name,
            date: date ?? new Date().toISOString().slice(0, 10),
            priority: ["Low", "Normal", "High", "Urgent"].includes(priority) ? priority : "Normal",
            notes: optionalStr(args["notes"], 2000) ?? "",
            relatedModule: relatedModule ?? undefined,
            relatedRecordId,
            createdById: ctx.auth.userId,
          },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Created",
          moduleId: "operations",
          recordId: task.id,
          label: `AI assistant created task "${task.title}"`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `Task "${task.title}" added for ${task.date}.`,
          data: { id: task.id, title: task.title, date: task.date, owner: task.ownerName },
          ui: { type: "navigate", to: "/tasks", label: "Open tasks" },
        };
      }

      case "list_tasks": {
        const status = str(args["status"], 20).toLowerCase() || "open";
        const owner = optionalStr(args["owner"], 120);
        const limit = Math.min(Math.max(numArg(args["limit"]) ?? 15, 1), 40);
        const today = new Date().toISOString().slice(0, 10);
        const where = {
          organizationId: ctx.auth.organizationId,
          ...(owner ? { ownerName: { contains: owner } } : {}),
          ...(status === "done" ? { done: true } : {}),
          ...(status === "all" ? {} : status === "done" ? {} : { done: false }),
          ...(status === "overdue" ? { date: { lt: today } } : {}),
          ...(status === "today" ? { date: today } : {}),
          ...(status === "upcoming" ? { date: { gt: today } } : {}),
        };
        const tasks = await prisma.task.findMany({
          where,
          orderBy: { date: status === "done" ? "desc" : "asc" },
          take: limit,
        });
        return {
          ok: true,
          summary: tasks.length
            ? `${tasks.length} ${status} task${tasks.length === 1 ? "" : "s"}${owner ? ` for ${owner}` : ""}.`
            : `No ${status} tasks${owner ? ` for ${owner}` : ""}.`,
          data: {
            items: tasks.map((task) => ({
              id: task.id,
              title: task.title,
              date: task.date,
              priority: task.priority,
              done: task.done,
              owner: task.ownerName,
              type: task.type,
              notes: task.notes,
            })),
          },
          ui: { type: "navigate", to: "/tasks", label: "Open tasks" },
        };
      }

      case "complete_task": {
        assertWrites(ctx);
        const id = str(args["id"], 80);
        const title = str(args["title"], 200);
        if (!id && !title) throw new ToolError("Give the task id or title to complete.");
        const task = await prisma.task.findFirst({
          where: {
            organizationId: ctx.auth.organizationId,
            done: false,
            ...(id ? { id } : { title: { contains: title } }),
          },
          orderBy: { date: "asc" },
        });
        if (!task) throw new ToolError("No open task matches that title or id.");
        const canManage =
          ["company_admin", "branch_manager"].includes(ctx.auth.roleKey) ||
          task.ownerId === ctx.auth.userId ||
          task.createdById === ctx.auth.userId;
        if (!canManage) throw new ToolError("You can only complete your own tasks or tasks you created.");
        const updated = await prisma.task.update({
          where: { id: task.id },
          data: { done: true, ...(optionalStr(args["outcome"], 120) ? { outcome: str(args["outcome"], 120) } : {}) },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Updated",
          moduleId: "operations",
          recordId: updated.id,
          label: `AI assistant completed task "${updated.title}"`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `Task "${updated.title}" marked complete.`,
          data: { id: updated.id, title: updated.title, done: true },
          ui: { type: "navigate", to: "/tasks", label: "Open tasks" },
        };
      }

      case "send_whatsapp": {
        assertWrites(ctx);
        if (!ctx.allowExternalMessages) {
          throw new ToolError(
            "Sending messages is turned off for this AI agent. Enable it in Settings → AI agent, or send it yourself.",
          );
        }
        assertPermission(ctx, "inbox", "create");
        const to = str(args["to"], 40);
        const message = str(args["message"], 4000);
        if (!to || !message) throw new ToolError("A phone number and message are required.");
        const result = await sendWhatsApp({
          organizationId: ctx.auth.organizationId,
          to,
          body: message,
          template: "assistant",
          userId: ctx.auth.userId,
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "MessageSent",
          moduleId: "inbox",
          label: `AI assistant sent WhatsApp to ${to} — ${result.status}`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary:
            result.status === "sent"
              ? `WhatsApp sent to ${to}.`
              : `WhatsApp to ${to} queued — connect a WhatsApp number to deliver it.`,
          data: { status: result.status, to },
          ui: { type: "navigate", to: "/whatsapp/chats", label: "Open WhatsApp" },
        };
      }

      case "send_email": {
        assertWrites(ctx);
        if (!ctx.allowExternalMessages) {
          throw new ToolError(
            "Sending messages is turned off for this AI agent. Enable it in Settings → AI agent, or send it yourself.",
          );
        }
        assertPermission(ctx, "inbox", "create");
        const to = str(args["to"], 160);
        const subject = str(args["subject"], 200);
        const body = str(args["body"], 10_000);
        if (!to || !subject || !body) throw new ToolError("A recipient, subject and body are required.");
        const result = await sendEmail({
          organizationId: ctx.auth.organizationId,
          to,
          subject,
          body,
          template: "assistant",
          userId: ctx.auth.userId,
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "MessageSent",
          moduleId: "inbox",
          label: `AI assistant emailed ${to} — ${result.status}`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary:
            result.status === "sent"
              ? `Email sent to ${to}.`
              : `Email to ${to} queued — connect SMTP in Settings to deliver it.`,
          data: { status: result.status, to },
          ui: { type: "navigate", to: "/mailbox", label: "Open mailbox" },
        };
      }

      case "get_workspace_summary": {
        assertPermission(ctx, "leads", "view");
        const organizationId = ctx.auth.organizationId;
        const [newLeads, bookings, revenue, overdue, openTasks, activeWorkflows] = await Promise.all([
          prisma.record.count({
            where: applyBranchScope(
              { organizationId, moduleId: "leads", status: "New", deletedAt: null },
              ctx.auth,
            ),
          }),
          prisma.record.count({
            where: applyBranchScope({ organizationId, moduleId: "bookings", deletedAt: null }, ctx.auth),
          }),
          prisma.record.aggregate({
            where: applyBranchScope(
              { organizationId, moduleId: "bookings", status: { in: ["Confirmed", "Completed"] }, deletedAt: null },
              ctx.auth,
            ),
            _sum: { amount: true },
          }),
          prisma.record.aggregate({
            where: applyBranchScope(
              { organizationId, moduleId: "finance", status: "Overdue", deletedAt: null },
              ctx.auth,
            ),
            _sum: { amount: true },
            _count: { _all: true },
          }),
          prisma.task.count({ where: { organizationId, done: false } }),
          prisma.workflow.count({ where: { organizationId, status: "Active" } }),
        ]);
        return {
          ok: true,
          summary: `${newLeads} new leads, ${bookings} bookings, ₹${Number(revenue._sum.amount ?? 0).toLocaleString("en-IN")} booked, ${overdue._count._all} overdue invoices.`,
          data: {
            newLeads,
            bookings,
            bookedRevenue: Number(revenue._sum.amount ?? 0),
            overdueInvoices: overdue._count._all,
            overdueAmount: Number(overdue._sum.amount ?? 0),
            openTasks,
            activeWorkflows,
          },
          ui: { type: "navigate", to: "/", label: "Open the dashboard" },
        };
      }

      case "list_overdue_invoices": {
        assertPermission(ctx, "finance", "view");
        const limit = Math.min(Math.max(numArg(args["limit"]) ?? 10, 1), 25);
        const rows = await prisma.record.findMany({
          where: applyBranchScope(
            { organizationId: ctx.auth.organizationId, moduleId: "finance", status: "Overdue", deletedAt: null },
            ctx.auth,
          ),
          orderBy: { date: "asc" },
          take: limit,
        });
        const total = rows.reduce((sum, row) => sum + row.amount, 0);
        return {
          ok: true,
          summary: rows.length
            ? `${rows.length} overdue invoice${rows.length === 1 ? "" : "s"} worth ₹${total.toLocaleString("en-IN")}.`
            : "No overdue invoices right now.",
          data: {
            total,
            items: rows.map((row) => ({
              id: row.id,
              reference: row.reference,
              name: row.name,
              amount: row.amount,
              date: row.date,
              phone: row.phone,
              email: row.email,
            })),
          },
          ui: { type: "navigate", to: "/invoices", label: "Open invoices" },
        };
      }

      case "get_report": {
        assertPermission(ctx, "reports", "view");
        const requested = str(args["report"], 80).toLowerCase().replace(/\s+/g, "-");
        const aliases: Record<string, string> = {
          lead: "sales",
          leads: "sales",
          "lead-report": "sales",
          "sales-report": "sales",
          overview: "sales",
          invoice: "finance",
          invoices: "finance",
          gst: "finance",
          "invoice-report": "finance",
          "gst-report": "finance",
          booking: "bookings",
          "booking-report": "bookings",
          voucher: "bookings",
          vouchers: "bookings",
          customer: "sales",
          customers: "sales",
          "customer-report": "sales",
          call: "team",
          calls: "team",
          "call-report": "team",
          staff: "team",
          "staff-report": "team",
          charts: "revenue-by-month",
          analytics: "revenue-by-month",
          agents: "agent",
        };
        const key = aliases[requested] ?? requested;
        if (!isReportKey(key)) {
          const page = resolvePage(`${requested} reports`) ?? resolvePage("reports");
          return {
            ok: true,
            summary: `There is no computed "${requested}" report. I can open the reports screen instead.`,
            data: {
              available: false,
              supported: [
                "sales",
                "bookings",
                "finance",
                "operations",
                "marketing",
                "b2b",
                "team",
                "supplier",
                "destination",
                "cancellation",
                "refund",
                "commission",
                "tcs",
                "agent",
                "revenue-by-month",
                "leads-by-source",
                "bookings-by-destination",
              ],
            },
            ui: page
              ? { type: "navigate", to: page.to, label: `Open ${page.label}` }
              : { type: "navigate", to: "/reports", label: "Open reports" },
          };
        }
        const from = optionalStr(args["from"], 20);
        const to = optionalStr(args["to"], 20);
        if (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) throw new ToolError("Use YYYY-MM-DD for the start date.");
        if (to && !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new ToolError("Use YYYY-MM-DD for the end date.");
        const branch = optionalStr(args["branch"], 120);
        const data = (await runReport(ctx.auth.organizationId, key, {
          ...(branch ? { branch } : {}),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        })) as unknown as Record<string, unknown>;
        const summary = (data.summary ?? {}) as Record<string, unknown>;
        const records = Number(summary.records ?? 0) || 0;
        const revenue = Number(summary.revenue ?? 0) || 0;
        const conversion = Number(summary.conversionRate ?? 0) || 0;
        const bits = [`${records} record${records === 1 ? "" : "s"}`];
        if (revenue > 0) bits.push(`₹${revenue.toLocaleString("en-IN")} value`);
        if (conversion > 0) bits.push(`${conversion}% conversion`);
        const slim = (value: unknown, cap = 8): unknown[] =>
          Array.isArray(value) ? value.slice(0, cap) : [];
        const reportPage =
          key.startsWith("leads-by")
            ? "/reports/lead"
            : key === "bookings" || key === "destination" || key === "cancellation"
              ? "/reports/booking"
              : key === "finance" || key === "refund" || key === "tcs"
                ? "/reports/invoice"
                : key === "marketing"
                  ? "/reports/marketing"
                  : key === "operations" ||
                      key === "supplier" ||
                      key.startsWith("visa-") ||
                      key.startsWith("support-") ||
                      key.startsWith("flight-")
                    ? "/reports/operations"
                    : key === "team"
                      ? "/reports/staff"
                      : "/reports/sales";
        return {
          ok: true,
          summary: `${reportTitle(key)} — ${bits.join(", ")}.`,
          data: {
            report: key,
            summary,
            series: slim(data.series, 6),
            byStatus: slim(data.byStatus),
            byOwner: slim(data.byOwner),
            byDestination: slim(data.byDestination),
            bySource: slim(data.bySource),
            rows: slim(data.rows, 10),
          },
          ui: { type: "navigate", to: reportPage, label: `Open ${reportTitle(key)}` },
        };
      }

      case "list_leaves": {
        const scope = str(args["scope"], 10).toLowerCase() === "team" ? "team" : "me";
        const manager = ["company_admin", "branch_manager", "operations"].includes(ctx.auth.roleKey);
        const limit = Math.min(Math.max(numArg(args["limit"]) ?? 15, 1), 50);
        const where: Record<string, unknown> = { organizationId: ctx.auth.organizationId };
        if (scope === "team" && manager) {
          if (isBranchScoped(ctx.auth.roleKey) && ctx.auth.branchId) {
            const teammates = await prisma.membership.findMany({
              where: { organizationId: ctx.auth.organizationId, branchId: ctx.auth.branchId },
              select: { userId: true },
            });
            where.userId = { in: teammates.map((row) => row.userId) };
          }
        } else {
          where.userId = ctx.auth.userId;
        }
        const status = optionalStr(args["status"], 20);
        if (status) where.status = status;
        const rows = await prisma.leaveRequest.findMany({
          where,
          orderBy: [{ status: "asc" }, { fromDate: "desc" }],
          take: limit,
        });
        return {
          ok: true,
          summary: rows.length
            ? `${rows.length} leave request${rows.length === 1 ? "" : "s"}${scope === "team" ? " for the team" : ""}.`
            : "No leave requests found.",
          data: {
            items: rows.map((row) => ({
              id: row.id,
              employee: row.userName,
              type: row.type,
              from: row.fromDate,
              to: row.toDate,
              days: row.days,
              status: row.status,
              reason: row.reason,
            })),
          },
          ui: { type: "navigate", to: "/attendance/leaves", label: "Open leave management" },
        };
      }

      case "apply_leave": {
        assertWrites(ctx);
        const leaveType = str(args["type"], 20) || "Casual";
        const leaveTypes = ["Casual", "Sick", "Earned", "Unpaid", "Maternity", "Comp off"];
        if (!leaveTypes.includes(leaveType)) {
          throw new ToolError(`Use one of these leave types: ${leaveTypes.join(", ")}.`);
        }
        const from = str(args["from"], 10);
        const to = str(args["to"], 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
          throw new ToolError("Use YYYY-MM-DD for both leave dates.");
        }
        if (to < from) throw new ToolError("The end date cannot be before the start date.");
        const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;

        let userId = ctx.auth.userId;
        let userName = ctx.auth.name;
        const member = optionalStr(args["member"], 120);
        if (member) {
          if (!["company_admin", "branch_manager", "operations"].includes(ctx.auth.roleKey)) {
            throw new ToolError("Only a manager can apply for someone else's leave.");
          }
          const membership = await prisma.membership.findFirst({
            where: {
              organizationId: ctx.auth.organizationId,
              ...(isBranchScoped(ctx.auth.roleKey) && ctx.auth.branchId ? { branchId: ctx.auth.branchId } : {}),
              user: { name: { contains: member } },
            },
            include: { user: { select: { id: true, name: true } } },
          });
          if (!membership) throw new ToolError(`No teammate matches "${member}".`);
          userId = membership.user.id;
          userName = membership.user.name;
        }

        const overlap = await prisma.leaveRequest.findFirst({
          where: {
            organizationId: ctx.auth.organizationId,
            userId,
            status: { in: ["Pending", "Approved"] },
            fromDate: { lte: to },
            toDate: { gte: from },
          },
        });
        if (overlap) {
          throw new ToolError(`${userName} already has a ${overlap.status.toLowerCase()} leave request for those dates.`);
        }

        const request = await prisma.leaveRequest.create({
          data: {
            organizationId: ctx.auth.organizationId,
            userId,
            userName,
            type: leaveType,
            fromDate: from,
            toDate: to,
            days,
            reason: optionalStr(args["reason"], 1000) ?? "",
          },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Created",
          moduleId: "attendance",
          recordId: request.id,
          label: `AI assistant applied ${leaveType} leave for ${userName} (${from} → ${to})`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `${leaveType} leave requested for ${userName}: ${from} → ${to} (${days} day${days === 1 ? "" : "s"}), pending approval.`,
          data: { id: request.id, employee: userName, from, to, days, status: request.status },
          ui: { type: "navigate", to: "/attendance/leaves", label: "Open leave management" },
        };
      }

      case "review_leave": {
        assertWrites(ctx);
        if (!["company_admin", "branch_manager", "operations"].includes(ctx.auth.roleKey)) {
          throw new ToolError("Only a manager can approve or reject leave.");
        }
        const decision = str(args["status"], 20);
        if (decision !== "Approved" && decision !== "Rejected") {
          throw new ToolError("The decision must be Approved or Rejected.");
        }
        const id = str(args["id"], 80);
        const employee = str(args["employee"], 120);
        if (!id && !employee) throw new ToolError("Give the leave request id or the employee's name.");
        const existing = await prisma.leaveRequest.findFirst({
          where: {
            organizationId: ctx.auth.organizationId,
            ...(id
              ? { id }
              : { userName: { contains: employee }, status: "Pending" }),
          },
          orderBy: { appliedAt: "desc" },
        });
        if (!existing) throw new ToolError("No leave request matches that id or employee.");
        if (existing.status !== "Pending") {
          throw new ToolError(`This request is already ${existing.status.toLowerCase()}.`);
        }

        const request = await prisma.leaveRequest.update({
          where: { id: existing.id },
          data: {
            status: decision,
            decidedById: ctx.auth.userId,
            decidedByName: ctx.auth.name,
            decidedAt: new Date(),
            decisionNote: optionalStr(args["note"], 1000) ?? "",
          },
        });

        if (decision === "Approved") {
          const days: string[] = [];
          for (
            let time = Date.parse(`${request.fromDate}T00:00:00Z`);
            time <= Date.parse(`${request.toDate}T00:00:00Z`);
            time += DAY
          ) {
            days.push(new Date(time).toISOString().slice(0, 10));
          }
          await Promise.all(
            days.map((date) =>
              prisma.attendance.upsert({
                where: {
                  organizationId_userId_date: {
                    organizationId: ctx.auth.organizationId,
                    userId: request.userId,
                    date,
                  },
                },
                create: {
                  organizationId: ctx.auth.organizationId,
                  userId: request.userId,
                  userName: request.userName,
                  date,
                  status: "Leave",
                  notes: `${request.type} leave approved by ${ctx.auth.name}`,
                },
                update: {
                  status: "Leave",
                  notes: `${request.type} leave approved by ${ctx.auth.name}`,
                },
              }),
            ),
          );
        }

        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: decision === "Approved" ? "Approved" : "Rejected",
          moduleId: "attendance",
          recordId: request.id,
          label: `${request.type} leave for ${request.userName} ${decision.toLowerCase()} by AI assistant`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `${request.type} leave for ${request.userName} (${request.fromDate} → ${request.toDate}) ${decision.toLowerCase()}.`,
          data: {
            id: request.id,
            employee: request.userName,
            status: request.status,
            from: request.fromDate,
            to: request.toDate,
          },
          ui: { type: "navigate", to: "/attendance/leaves", label: "Open leave management" },
        };
      }

      case "list_tags": {
        assertPermission(ctx, "reports", "view");
        const organization = await prisma.organization.findUnique({
          where: { id: ctx.auth.organizationId },
          select: { settings: true },
        });
        const settings = parseJson<Record<string, unknown>>(organization?.settings ?? "", {});
        const tags = Array.isArray(settings["crmTags"]) ? (settings["crmTags"] as Array<Record<string, unknown>>) : [];
        return {
          ok: true,
          summary: `${tags.length} tag${tags.length === 1 ? "" : "s"} in this workspace.`,
          data: {
            items: tags.map((tag) => ({
              id: tag["id"],
              name: tag["name"],
              type: tag["type"],
              color: tag["color"],
              status: tag["status"],
            })),
          },
          ui: { type: "navigate", to: "/tags", label: "Open tags" },
        };
      }

      case "create_tag": {
        assertWrites(ctx);
        assertPermission(ctx, "reports", "edit");
        const name = str(args["name"], 80);
        if (!name) throw new ToolError("A tag needs a name.");
        const tagType = str(args["type"], 20) || "General";
        const tagTypes = ["Lead", "Contact", "Company", "Package", "General"];
        if (!tagTypes.includes(tagType)) throw new ToolError(`Use a tag type from: ${tagTypes.join(", ")}.`);
        const color = str(args["color"], 20) || "blue";
        const colors = ["blue", "green", "orange", "red", "violet", "gray", "pink"];
        if (!colors.includes(color)) throw new ToolError(`Use a tag colour from: ${colors.join(", ")}.`);

        const organization = await prisma.organization.findUnique({
          where: { id: ctx.auth.organizationId },
          select: { settings: true },
        });
        const settings = parseJson<Record<string, unknown>>(organization?.settings ?? "", {});
        const tags = Array.isArray(settings["crmTags"]) ? (settings["crmTags"] as Array<Record<string, unknown>>) : [];
        if (tags.some((tag) => String(tag["name"] ?? "").toLowerCase() === name.toLowerCase())) {
          throw new ToolError(`A tag named "${name}" already exists.`);
        }
        const tag = {
          id: randomUUID(),
          name,
          type: tagType,
          color,
          status: "Active" as const,
          created: new Date().toISOString().slice(0, 10),
        };
        await prisma.organization.update({
          where: { id: ctx.auth.organizationId },
          data: { settings: stringifyJson({ ...settings, crmTags: [...tags, tag] }) },
        });
        await recordAudit({
          organizationId: ctx.auth.organizationId,
          action: "Created",
          moduleId: "settings",
          recordId: tag.id,
          label: `AI assistant created tag "${name}"`,
          actorId: ctx.auth.userId,
          actorName: ctx.auth.name,
        });
        return {
          ok: true,
          summary: `Tag "${name}" created for ${tagType}.`,
          data: { id: tag.id, name, type: tagType, color },
          ui: { type: "navigate", to: "/tags", label: "Open tags" },
        };
      }

      case "list_integrations": {
        assertPermission(ctx, "integrations", "view");
        const connections = await prisma.integrationConnection.findMany({
          where: { organizationId: ctx.auth.organizationId },
          orderBy: [{ category: "asc" }, { provider: "asc" }],
          select: {
            id: true,
            provider: true,
            category: true,
            environment: true,
            status: true,
            connectedAt: true,
          },
        });
        const connected = connections.filter((row) => row.status === "Connected").length;
        return {
          ok: true,
          summary: `${connected} of ${connections.length} integration${connections.length === 1 ? "" : "s"} connected.`,
          data: {
            items: connections.map((row) => ({
              provider: row.provider,
              category: row.category,
              environment: row.environment,
              status: row.status,
              connectedAt: row.connectedAt?.toISOString() ?? null,
            })),
          },
          ui: { type: "navigate", to: "/integrations", label: "Open integrations" },
        };
      }

      case "get_team_locations": {
        if (!["company_admin", "branch_manager", "operations"].includes(ctx.auth.roleKey)) {
          throw new ToolError("Only a manager can see the team's live locations.");
        }
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const rows = await prisma.staffLocation.findMany({
          where: { organizationId: ctx.auth.organizationId, recordedAt: { gte: since } },
          orderBy: { recordedAt: "desc" },
          take: 1000,
        });
        const latest = new Map<string, (typeof rows)[number]>();
        for (const row of rows) if (!latest.has(row.userId)) latest.set(row.userId, row);
        const staleAfter = Date.now() - 30 * 60 * 1000;
        const people = [...latest.values()].map((row) => ({
          name: row.userName,
          status: row.recordedAt.getTime() < staleAfter ? "Offline" : row.status,
          address: row.address,
          latitude: row.latitude,
          longitude: row.longitude,
          lastPingAt: row.recordedAt.toISOString(),
          stale: row.recordedAt.getTime() < staleAfter,
        }));
        return {
          ok: true,
          summary: people.length
            ? `${people.length} team member${people.length === 1 ? "" : "s"} on the map, ${people.filter((p) => p.status !== "Offline").length} live.`
            : "No location pings in the last 24 hours.",
          data: { items: people },
          ui: { type: "navigate", to: "/track-location", label: "Open the team map" },
        };
      }

      case "open_page": {
        const page = str(args["page"], 120);
        const match = resolvePage(page);
        if (!match) {
          return {
            ok: false,
            summary: `I could not match "${page}" to a sidebar screen.`,
            data: { pages: AI_PAGE_LABELS },
          };
        }
        return {
          ok: true,
          summary: `Opening ${match.label}.`,
          ui: { type: "navigate", to: match.to, label: `Open ${match.label}` },
        };
      }

      default:
        return { ok: false, summary: `Unknown tool "${name}".` };
    }
  } catch (error) {
    return {
      ok: false,
      summary: error instanceof Error ? error.message : "That action could not be completed.",
    };
  }
}
