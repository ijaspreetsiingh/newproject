import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Loader2,
  MessageSquare,
  Pencil,
  Pause,
  Play,
  Plus,
  Trash2,
  Users,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCreateWorkflow,
  useDeleteWorkflow,
  useMessageTemplates,
  useModuleStatuses,
  useModules,
  useRunWorkflow,
  useUpdateWorkflow,
  useWorkflowRuns,
  useWorkflows,
  type MessageTemplateDto,
  type WorkflowDto,
  type WorkflowInput,
} from "@/lib/api/hooks";
import { formatDateTime } from "@/lib/api/adapters";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  ConfirmDialog,
  DataTablePro,
  PageHeader,
  Pill,
  Stat,
  Stats,
  StatusPill,
  meta,
  type ProCol,
} from "@/components/crm/kit";

export const Route = createFileRoute("/whatsapp/automation")({
  head: () =>
    meta(
      "WhatsApp Automation",
      "Send approved WhatsApp templates or custom messages on real CRM events: new leads, status changes, quotations, invoices, meetings and incoming WhatsApp replies. Build multi-day drip sequences with automatic stop rules.",
    ),
  component: WhatsAppAutomation,
});

/* ------------------------------------------------------------------ */
/* Definitions                                                         */
/* ------------------------------------------------------------------ */

type Unit = "minutes" | "hours" | "days";
type TriggerNodeKind =
  | "lead_created"
  | "record_created"
  | "status_changed"
  | "booking_confirmed"
  | "invoice_overdue"
  | "payment_received"
  | "whatsapp_reply"
  | "meeting_scheduled"
  | "manual";

type TriggerPreset = {
  id: string;
  label: string;
  description: string;
  kind: TriggerNodeKind;
  moduleId: string;
  /** When true the user picks the module (trigger fires on any module's record). */
  requiresModule?: boolean;
  /** Meeting trigger supports "send X minutes before the meeting". */
  meetingBefore?: boolean;
  defaultConditions?: Array<{ kind: string; value: string }>;
};

const TRIGGER_PRESETS: TriggerPreset[] = [
  {
    id: "lead-created",
    label: "New lead created",
    description:
      "Fires for every new lead from any source: website form, WhatsApp, ads, import or manual entry.",
    kind: "lead_created",
    moduleId: "leads",
  },
  {
    id: "lead-status",
    label: "Lead status changed",
    description:
      "Fires when a lead moves to another status. Add a status condition to react to one move, for example Quoted.",
    kind: "status_changed",
    moduleId: "leads",
  },
  {
    id: "wa-reply",
    label: "Incoming WhatsApp message",
    description:
      "Fires for every incoming WhatsApp message. Add conditions to filter by word, phrase or first reply.",
    kind: "whatsapp_reply",
    moduleId: "leads",
  },
  {
    id: "wa-keyword",
    label: "WhatsApp keyword received",
    description:
      "Fires when an incoming WhatsApp message contains a word or phrase, for example price or brochure.",
    kind: "whatsapp_reply",
    moduleId: "leads",
    defaultConditions: [{ kind: "message_contains", value: "" }],
  },
  {
    id: "quotation-sent",
    label: "Quotation marked Sent",
    description:
      "Fires when a quotation moves to Sent. Use a drip sequence to follow up after a few days if the customer stays silent.",
    kind: "status_changed",
    moduleId: "quotations",
    defaultConditions: [{ kind: "status_is", value: "Sent" }],
  },
  {
    id: "booking-confirmed",
    label: "Booking confirmed",
    description: "Fires when a booking moves to Confirmed or Completed.",
    kind: "booking_confirmed",
    moduleId: "bookings",
  },
  {
    id: "invoice-overdue",
    label: "Invoice becomes overdue",
    description:
      "Fires when an invoice turns Overdue — manually or from the daily overdue check.",
    kind: "invoice_overdue",
    moduleId: "finance",
  },
  {
    id: "payment-received",
    label: "Payment received",
    description:
      "Fires when a payment is recorded against a record. Pick the module where you record payments.",
    kind: "payment_received",
    moduleId: "finance",
    requiresModule: true,
  },
  {
    id: "meeting-scheduled",
    label: "Meeting scheduled",
    description:
      "Fires when a meeting is scheduled. Send the reminder a fixed time before the meeting starts.",
    kind: "meeting_scheduled",
    moduleId: "meetings",
    meetingBefore: true,
  },
  {
    id: "record-created",
    label: "Any record created",
    description: "Fires when a new record is created in the chosen module.",
    kind: "record_created",
    moduleId: "leads",
    requiresModule: true,
  },
  {
    id: "record-status",
    label: "Record status changed",
    description:
      "Fires when a record in the chosen module changes status. Add a status condition to narrow it.",
    kind: "status_changed",
    moduleId: "leads",
    requiresModule: true,
  },
  {
    id: "manual",
    label: "Manual / API run",
    description: "Runs only when you press Test / Run now or call the API.",
    kind: "manual",
    moduleId: "leads",
    requiresModule: true,
  },
];

type ConditionOption = {
  kind: string;
  label: string;
  valueLabel: string;
  valueType?: "text" | "number" | "status" | "source" | "origin";
  placeholder?: string;
  needsValue?: boolean;
  /** Only meaningful for the WhatsApp reply trigger. */
  waOnly?: boolean;
};

const CONDITION_OPTIONS: ConditionOption[] = [
  { kind: "status_is", label: "Status is", valueLabel: "Status", valueType: "status", needsValue: true },
  { kind: "status_not", label: "Status is not", valueLabel: "Status", valueType: "status", needsValue: true },
  { kind: "source_is", label: "Lead source is", valueLabel: "Source", valueType: "source", needsValue: true },
  { kind: "origin_is", label: "Lead origin is", valueLabel: "Origin", valueType: "origin", needsValue: true },
  {
    kind: "destination_is",
    label: "Destination contains",
    valueLabel: "Destination",
    placeholder: "Bali",
    needsValue: true,
  },
  { kind: "amount_above", label: "Amount above (₹)", valueLabel: "Amount", valueType: "number", needsValue: true },
  { kind: "amount_below", label: "Amount below (₹)", valueLabel: "Amount", valueType: "number", needsValue: true },
  {
    kind: "form_is",
    label: "Came from form",
    valueLabel: "Form id or slug",
    placeholder: "form_123",
    needsValue: true,
  },
  { kind: "owner_empty", label: "Has no owner", valueLabel: "" },
  {
    kind: "message_contains",
    label: "Message contains",
    valueLabel: "Word or phrase",
    placeholder: "price",
    needsValue: true,
    waOnly: true,
  },
  {
    kind: "message_not_contains",
    label: "Message does not contain",
    valueLabel: "Word or phrase",
    placeholder: "stop",
    needsValue: true,
    waOnly: true,
  },
  { kind: "is_first_inbound", label: "First WhatsApp reply", valueLabel: "", waOnly: true },
];

const LEAD_SOURCES = [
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
  "Import",
];

const FALLBACK_MODULES = [
  { id: "leads", name: "Leads", statuses: ["New", "Contacted", "Qualified", "Quoted", "Won", "Lost"] },
  { id: "meetings", name: "Meetings", statuses: ["Scheduled", "Completed", "Cancelled", "No show"] },
  { id: "quotations", name: "Quotations", statuses: ["Draft", "Sent", "Accepted", "Expired", "Declined"] },
  { id: "bookings", name: "Bookings", statuses: ["Pending", "On hold", "Confirmed", "Completed", "Cancelled"] },
  { id: "finance", name: "Invoices & payments", statuses: ["Draft", "Sent", "Partially paid", "Paid", "Overdue"] },
  { id: "tasks", name: "Tasks", statuses: ["High", "Medium", "Low"] },
];

/* ------------------------------------------------------------------ */
/* Draft model                                                         */
/* ------------------------------------------------------------------ */

type RuleCondition = { key: string; kind: string; value: string };

type DripStepDraft = {
  key: string;
  day: number;
  mode: "template" | "text";
  templateId: string;
  body: string;
};

type RuleDraft = {
  id?: string;
  isDrip: boolean;
  name: string;
  description: string;
  triggerId: string;
  moduleId: string;
  conditions: RuleCondition[];
  delayAmount: string;
  delayUnit: Unit;
  beforeAmount: string;
  beforeUnit: Unit;
  sendMode: "template" | "text";
  templateId: string;
  body: string;
  to: string;
  createTask: boolean;
  taskTitle: string;
  notifyTeam: boolean;
  notifyMessage: string;
  dripSteps: DripStepDraft[];
  stopOnReply: boolean;
  stopOnConverted: boolean;
  isActive: boolean;
};

type GraphNodeLike = {
  id: string;
  type: "trigger" | "condition" | "action";
  kind: string;
  label: string;
  config?: Record<string, string | number | boolean>;
  x?: number;
  y?: number;
};

type GraphLike = {
  nodes: GraphNodeLike[];
  edges: Array<{ from: string; to: string }>;
};

type DraftSummary = {
  title: string;
  description: string;
  trigger: string;
  conditions: string[];
  action: string;
  delay: string;
  steps: number;
  maxDay: number;
};

type ManagedEntry = { flow: WorkflowDto; draft: RuleDraft | null };

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `k-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const approvedOf = (templates: MessageTemplateDto[]) =>
  templates.filter((template) => template.status.toLowerCase() === "approved");

const truthy = (value: unknown) =>
  value === true || value === "true" || value === "1" || value === 1;

function newDraft(isDrip: boolean, templates: MessageTemplateDto[]): RuleDraft {
  const approved = approvedOf(templates);
  const mode: "template" | "text" = approved.length ? "template" : "text";
  return {
    isDrip,
    name: "",
    description: "",
    triggerId: isDrip ? "lead-status" : "lead-created",
    moduleId: isDrip ? "leads" : "leads",
    conditions: [],
    delayAmount: "",
    delayUnit: "minutes",
    beforeAmount: "30",
    beforeUnit: "minutes",
    sendMode: mode,
    templateId: approved[0]?.id ?? "",
    body: "",
    to: "",
    createTask: false,
    taskTitle: "",
    notifyTeam: false,
    notifyMessage: "",
    dripSteps: isDrip
      ? [{ key: newKey(), day: 0, mode, templateId: approved[0]?.id ?? "", body: "" }]
      : [],
    stopOnReply: true,
    stopOnConverted: true,
    isActive: false,
  };
}

function parseGraph(raw: string | null | undefined): GraphLike | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { nodes?: unknown; edges?: unknown };
    if (!Array.isArray(parsed.nodes) || parsed.nodes.length === 0) return null;
    return {
      nodes: parsed.nodes as GraphNodeLike[],
      edges: Array.isArray(parsed.edges) ? (parsed.edges as Array<{ from: string; to: string }>) : [],
    };
  } catch {
    return null;
  }
}

const MANAGED_NODE_KINDS = new Set<string>([
  ...TRIGGER_PRESETS.map((preset) => preset.kind),
  ...CONDITION_OPTIONS.map((option) => option.kind),
  "send_whatsapp",
  "wait",
  "create_task",
  "notify",
]);

function isManagedFlow(flow: WorkflowDto): boolean {
  const graph = parseGraph(flow.graph);
  const trigger = graph?.nodes.find((node) => node.type === "trigger");
  return trigger?.config?.["waSource"] === "whatsapp-automation";
}

function waitToDays(config: Record<string, string | number | boolean> | undefined): number {
  const amount = Number(config?.["amount"] ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const unit = String(config?.["unit"] ?? "days").toLowerCase();
  const days = unit === "days" ? amount : unit === "hours" ? amount / 24 : amount / 1440;
  return Math.round(days * 100) / 100;
}

function templateIdOf(
  config: Record<string, string | number | boolean> | undefined,
  templates: MessageTemplateDto[],
): { id: string; found: boolean } {
  const key = String(config?.["template"] ?? "").trim();
  if (!key) return { id: "", found: false };
  const match = templates.find((template) => template.id === key || template.name === key);
  return match ? { id: match.id, found: true } : { id: "", found: false };
}

function workflowToDraft(flow: WorkflowDto, templates: MessageTemplateDto[]): RuleDraft | null {
  const graph = parseGraph(flow.graph);
  const trigger = graph?.nodes.find((node) => node.type === "trigger");
  if (!graph || !trigger || trigger.config?.["waSource"] !== "whatsapp-automation") return null;
  if (graph.nodes.some((node) => !MANAGED_NODE_KINDS.has(node.kind))) return null;

  const rawConditions = graph.nodes
    .filter((node) => node.type === "condition")
    .map((node) => ({
      key: newKey(),
      kind: node.kind,
      value: String(node.config?.["value"] ?? ""),
    }))
    .filter((condition) => CONDITION_OPTIONS.some((option) => option.kind === condition.kind));
  const conditionKinds = new Set(rawConditions.map((condition) => condition.kind));

  let triggerId = "record-created";
  switch (trigger.kind) {
    case "lead_created":
      triggerId = "lead-created";
      break;
    case "status_changed":
      triggerId = flow.moduleId === "quotations" ? "quotation-sent" : flow.moduleId === "leads" ? "lead-status" : "record-status";
      break;
    case "whatsapp_reply":
      triggerId = conditionKinds.has("message_contains") || conditionKinds.has("message_not_contains") ? "wa-keyword" : "wa-reply";
      break;
    case "booking_confirmed":
      triggerId = "booking-confirmed";
      break;
    case "invoice_overdue":
      triggerId = "invoice-overdue";
      break;
    case "payment_received":
      triggerId = "payment-received";
      break;
    case "meeting_scheduled":
      triggerId = "meeting-scheduled";
      break;
    case "record_created":
      triggerId = "record-created";
      break;
    case "manual":
      triggerId = "manual";
      break;
    default:
      return null;
  }

  // Walk the action chain in edge order.
  const nextMap = new Map<string, string[]>();
  for (const edge of graph.edges) {
    nextMap.set(edge.from, [...(nextMap.get(edge.from) ?? []), edge.to]);
  }
  const ordered: GraphNodeLike[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined = trigger.id;
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    const node = graph.nodes.find((entry) => entry.id === cursor);
    const nexts: string[] = nextMap.get(cursor) ?? [];
    cursor = nexts[0];
    if (!node || node.type !== "action") continue;
    ordered.push(node);
  }
  if (ordered.length === 0) {
    ordered.push(...graph.nodes.filter((node) => node.type === "action"));
  }

  const sendNodes = ordered.filter((node) => node.kind === "send_whatsapp");
  if (sendNodes.length === 0) return null;
  const isDrip = sendNodes.length > 1 || ordered.some((node) => node.kind === "wait");

  const triggerConfig = trigger.config ?? {};
  const base: RuleDraft = {
    id: flow.id,
    isDrip,
    name: flow.name,
    description: String(triggerConfig["desc"] ?? ""),
    triggerId,
    moduleId: flow.moduleId,
    conditions: rawConditions,
    delayAmount:
      Number(triggerConfig["delayAmount"] ?? 0) > 0 ? String(triggerConfig["delayAmount"]) : "",
    delayUnit: (["minutes", "hours", "days"].includes(String(triggerConfig["delayUnit"]))
      ? String(triggerConfig["delayUnit"])
      : "minutes") as Unit,
    beforeAmount:
      Number(triggerConfig["beforeAmount"] ?? 0) > 0 ? String(triggerConfig["beforeAmount"]) : "",
    beforeUnit: (["minutes", "hours", "days"].includes(String(triggerConfig["beforeUnit"]))
      ? String(triggerConfig["beforeUnit"])
      : "minutes") as Unit,
    sendMode: "text",
    templateId: "",
    body: "",
    to: String(sendNodes[0]?.config?.["to"] ?? ""),
    createTask: false,
    taskTitle: "",
    notifyTeam: false,
    notifyMessage: "",
    dripSteps: [],
    stopOnReply: truthy(triggerConfig["stopOnReply"]),
    stopOnConverted: truthy(triggerConfig["stopOnConverted"]),
    isActive: flow.status === "Active",
  };

  if (isDrip) {
    let cumulativeDays = 0;
    const steps: DripStepDraft[] = [];
    for (const node of ordered) {
      if (node.kind === "wait") cumulativeDays += waitToDays(node.config);
      if (node.kind === "send_whatsapp") {
        const template = templateIdOf(node.config, templates);
        if (template.found) {
          steps.push({ key: newKey(), day: cumulativeDays, mode: "template", templateId: template.id, body: "" });
        } else {
          steps.push({
            key: newKey(),
            day: cumulativeDays,
            mode: "text",
            templateId: "",
            body: String(node.config?.["body"] ?? ""),
          });
        }
      }
    }
    return {
      ...base,
      dripSteps: steps.length
        ? steps
        : [{ key: newKey(), day: 0, mode: "text", templateId: "", body: "" }],
    };
  }

  const send = sendNodes[0]!;
  const template = templateIdOf(send.config, templates);
  const task = ordered.find((node) => node.kind === "create_task");
  const notify = ordered.find((node) => node.kind === "notify");
  return {
    ...base,
    sendMode: template.found ? "template" : "text",
    templateId: template.id,
    body: String(send.config?.["body"] ?? ""),
    createTask: Boolean(task),
    taskTitle: String(task?.config?.["title"] ?? ""),
    notifyTeam: Boolean(notify),
    notifyMessage: String(notify?.config?.["message"] ?? ""),
  };
}

function draftProblem(draft: RuleDraft, templates: MessageTemplateDto[]): string | null {
  if (draft.name.trim().length < 2) return "Give the automation a name of at least 2 characters.";
  const preset = TRIGGER_PRESETS.find((item) => item.id === draft.triggerId);
  if (!preset) return "Choose a trigger.";
  const approved = approvedOf(templates);
  const isApproved = (id: string) => approved.some((template) => template.id === id);

  for (const [index, condition] of draft.conditions.entries()) {
    const option = CONDITION_OPTIONS.find((item) => item.kind === condition.kind);
    if (!option) return `Condition ${index + 1} is not supported.`;
    if (option.waOnly && preset.kind !== "whatsapp_reply") {
      return `"${option.label}" works only with a WhatsApp reply trigger.`;
    }
    if (option.needsValue && !condition.value.trim()) {
      return `Condition ${index + 1} (${option.label}) needs a value.`;
    }
  }

  if (draft.isDrip) {
    if (draft.dripSteps.length === 0) return "Add at least one message step to the sequence.";
    for (const [index, step] of draft.dripSteps.entries()) {
      if (!Number.isFinite(step.day) || step.day < 0) {
        return `Step ${index + 1} needs a day offset of 0 or more.`;
      }
      if (step.mode === "template") {
        if (!step.templateId || !isApproved(step.templateId)) {
          return `Step ${index + 1}: choose a Meta-approved WhatsApp template.`;
        }
      } else if (!step.body.trim()) {
        return `Step ${index + 1} needs message text.`;
      }
    }
    return null;
  }

  if (draft.sendMode === "template") {
    if (!draft.templateId || !isApproved(draft.templateId)) {
      return "Choose a Meta-approved WhatsApp template, or switch to a custom message.";
    }
  } else if (!draft.body.trim()) {
    return "Write the WhatsApp message, or choose an approved template.";
  }
  if (draft.delayAmount.trim()) {
    const delay = Number(draft.delayAmount);
    if (!Number.isFinite(delay) || delay < 0) return "Delay must be 0 or more.";
  }
  if (preset.meetingBefore && draft.beforeAmount.trim()) {
    const before = Number(draft.beforeAmount);
    if (!Number.isFinite(before) || before < 0) return "Minutes before the meeting must be 0 or more.";
  }
  return null;
}

function buildWorkflowPayload(
  draft: RuleDraft,
  templates: MessageTemplateDto[],
): { input: WorkflowInput; preset: TriggerPreset } {
  const preset = TRIGGER_PRESETS.find((item) => item.id === draft.triggerId) ?? TRIGGER_PRESETS[0]!;
  const moduleId = preset.requiresModule ? draft.moduleId : preset.moduleId;
  const nodes: GraphNodeLike[] = [];
  const chain: string[] = [];
  let x = 40;
  const pushNode = (node: GraphNodeLike, y: number) => {
    nodes.push({ ...node, x, y });
    x += 250;
    chain.push(node.id);
  };

  const triggerConfig: Record<string, string | number | boolean> = {
    waSource: "whatsapp-automation",
  };
  if (draft.description.trim()) triggerConfig["desc"] = draft.description.trim();
  const delayAmount = Number(draft.delayAmount);
  if (!draft.isDrip && Number.isFinite(delayAmount) && delayAmount > 0) {
    triggerConfig["delayAmount"] = delayAmount;
    triggerConfig["delayUnit"] = draft.delayUnit;
  }
  const beforeAmount = Number(draft.beforeAmount);
  if (preset.meetingBefore && Number.isFinite(beforeAmount) && beforeAmount > 0) {
    triggerConfig["beforeAmount"] = beforeAmount;
    triggerConfig["beforeUnit"] = draft.beforeUnit;
  }
  if (draft.stopOnReply) triggerConfig["stopOnReply"] = true;
  if (draft.stopOnConverted) triggerConfig["stopOnConverted"] = true;

  pushNode(
    {
      id: "t1",
      type: "trigger",
      kind: preset.kind,
      label: preset.label,
      config: triggerConfig,
    },
    120,
  );

  const conditionLabels: string[] = [];
  draft.conditions.forEach((condition, index) => {
    const option = CONDITION_OPTIONS.find((item) => item.kind === condition.kind);
    if (!option) return;
    const value = condition.value.trim();
    if (option.needsValue && !value) return;
    const label = option.valueLabel ? `${option.label} ${value}` : option.label;
    const config: Record<string, string | number | boolean> = {};
    if (option.needsValue) {
      config["value"] = option.valueType === "number" ? Number(value) : value;
    }
    pushNode(
      {
        id: `c${index + 1}`,
        type: "condition",
        kind: option.kind,
        label,
        config,
      },
      260,
    );
    conditionLabels.push(label);
  });

  let actionSummary = "";
  const templateName = (id: string) =>
    templates.find((template) => template.id === id)?.name ?? "template";

  if (draft.isDrip) {
    const sorted = [...draft.dripSteps].sort((a, b) => a.day - b.day);
    let previousDay = 0;
    sorted.forEach((step, index) => {
      const day = Math.max(0, Number.isFinite(step.day) ? step.day : 0);
      const gap = day - previousDay;
      if (gap > 0) {
        pushNode(
          {
            id: `a_wait_${index}`,
            type: "action",
            kind: "wait",
            label: `Wait ${gap} day${gap === 1 ? "" : "s"}`,
            config: { amount: gap, unit: "days" },
          },
          320,
        );
      }
      previousDay = Math.max(previousDay, day);
      const config: Record<string, string | number | boolean> =
        step.mode === "template"
          ? { template: step.templateId }
          : { body: step.body.trim() };
      pushNode(
        {
          id: `a_send_${index}`,
          type: "action",
          kind: "send_whatsapp",
          label: `WhatsApp message · Day ${day}`,
          config,
        },
        400,
      );
    });
    const maxDay = sorted.length ? Math.max(...sorted.map((step) => Math.max(0, step.day || 0))) : 0;
    actionSummary = `Drip sequence: ${sorted.length} WhatsApp message${sorted.length === 1 ? "" : "s"} over ${maxDay} day${maxDay === 1 ? "" : "s"}`;
  } else {
    const config: Record<string, string | number | boolean> =
      draft.sendMode === "template"
        ? { template: draft.templateId }
        : { body: draft.body.trim() };
    if (draft.to.trim()) config["to"] = draft.to.trim();
    pushNode(
      {
        id: "a_send",
        type: "action",
        kind: "send_whatsapp",
        label: "Send WhatsApp",
        config,
      },
      400,
    );
    actionSummary =
      draft.sendMode === "template"
        ? `Send WhatsApp template "${templateName(draft.templateId)}"`
        : "Send WhatsApp message";
    if (draft.createTask) {
      pushNode(
        {
          id: "a_task",
          type: "action",
          kind: "create_task",
          label: "Create follow-up task",
          config: { title: draft.taskTitle.trim() || "Follow up with {{name}}" },
        },
        400,
      );
      actionSummary += " + create task";
    }
    if (draft.notifyTeam) {
      pushNode(
        {
          id: "a_notify",
          type: "action",
          kind: "notify",
          label: "Notify the team",
          config: { message: draft.notifyMessage.trim() || "Automation ran for {{name}}" },
        },
        400,
      );
      actionSummary += " + notify team";
    }
    if (Number.isFinite(delayAmount) && delayAmount > 0) {
      actionSummary += ` (after ${delayAmount} ${draft.delayUnit})`;
    } else {
      actionSummary += " (immediately)";
    }
  }

  const edges = chain.slice(0, -1).map((from, index) => ({ from, to: chain[index + 1]! }));
  const input: WorkflowInput = {
    name: draft.name.trim(),
    moduleId,
    trigger: preset.label,
    condition: conditionLabels.length ? conditionLabels.join(" · ") : "All records",
    action: actionSummary,
    graph: JSON.stringify({ nodes, edges }),
    status: draft.isActive ? "Active" : "Paused",
  };
  return { input, preset };
}

function summarizeDraft(draft: RuleDraft, templates: MessageTemplateDto[]): DraftSummary {
  const preset = TRIGGER_PRESETS.find((item) => item.id === draft.triggerId) ?? TRIGGER_PRESETS[0]!;
  const conditions = draft.conditions.flatMap((condition) => {
    const option = CONDITION_OPTIONS.find((item) => item.kind === condition.kind);
    if (!option) return [];
    const value = condition.value.trim();
    return option.valueLabel ? [`${option.label}${value ? ` ${value}` : ""}`] : [option.label];
  });
  const templateName = (id: string) =>
    templates.find((template) => template.id === id)?.name ?? "template";
  if (draft.isDrip) {
    const sorted = [...draft.dripSteps].sort((a, b) => a.day - b.day);
    const maxDay = sorted.length ? Math.max(...sorted.map((step) => Math.max(0, step.day || 0))) : 0;
    return {
      title: draft.name,
      description: draft.description,
      trigger: preset.label,
      conditions,
      action: `${sorted.length} WhatsApp message${sorted.length === 1 ? "" : "s"} over ${maxDay} day${maxDay === 1 ? "" : "s"}`,
      delay: preset.meetingBefore && Number(draft.beforeAmount) > 0
        ? `${draft.beforeAmount} ${draft.beforeUnit} before the meeting`
        : "",
      steps: sorted.length,
      maxDay,
    };
  }
  const base =
    draft.sendMode === "template"
      ? `Send WhatsApp template "${templateName(draft.templateId)}"`
      : "Send WhatsApp message";
  const extras = [
    draft.createTask ? "create task" : "",
    draft.notifyTeam ? "notify team" : "",
  ].filter(Boolean);
  return {
    title: draft.name,
    description: draft.description || preset.description,
    trigger: preset.label,
    conditions,
    action: `${base}${extras.length ? ` + ${extras.join(" + ")}` : ""}`,
    delay:
      Number(draft.delayAmount) > 0
        ? `after ${draft.delayAmount} ${draft.delayUnit}`
        : "immediately",
    steps: 1,
    maxDay: 0,
  };
}

function summarizeEntry(entry: ManagedEntry, templates: MessageTemplateDto[]): DraftSummary {
  if (entry.draft) return summarizeDraft(entry.draft, templates);
  return {
    title: entry.flow.name,
    description: "Edited in the Workflows canvas.",
    trigger: entry.flow.trigger,
    conditions:
      entry.flow.condition && entry.flow.condition !== "All records" ? [entry.flow.condition] : [],
    action: entry.flow.action,
    delay: "",
    steps: 0,
    maxDay: 0,
  };
}

function presetIcon(triggerId: string | undefined) {
  switch (triggerId) {
    case "booking-confirmed":
    case "meeting-scheduled":
    case "quotation-sent":
      return Clock;
    case "invoice-overdue":
    case "payment-received":
      return Wallet;
    case "wa-reply":
    case "wa-keyword":
      return MessageSquare;
    case "record-created":
    case "record-status":
      return FileText;
    case "lead-status":
      return Users;
    default:
      return Zap;
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function WhatsAppAutomation() {
  const workflowsQuery = useWorkflows();
  const runsQuery = useWorkflowRuns({ pageSize: 50 });
  const templatesQuery = useMessageTemplates("WhatsApp");
  const createWorkflow = useCreateWorkflow();
  const updateWorkflow = useUpdateWorkflow();
  const deleteWorkflow = useDeleteWorkflow();
  const runWorkflow = useRunWorkflow();

  const templates = useMemo(() => templatesQuery.data ?? [], [templatesQuery.data]);
  const managed = useMemo<ManagedEntry[]>(
    () =>
      (workflowsQuery.data ?? [])
        .filter(isManagedFlow)
        .map((flow) => ({ flow, draft: workflowToDraft(flow, templates) })),
    [workflowsQuery.data, templates],
  );
  const automations = useMemo(
    () => managed.filter((entry) => entry.draft?.isDrip !== true),
    [managed],
  );
  const sequences = useMemo(
    () => managed.filter((entry) => entry.draft?.isDrip === true),
    [managed],
  );

  const [editing, setEditing] = useState<ManagedEntry | "new-auto" | "new-drip" | null>(null);
  const [testResult, setTestResult] = useState<{
    name: string;
    status: string;
    log: string;
    nodes?: Array<{ id: string; label: string; status: string; detail: string }>;
  } | null>(null);

  const managedIds = useMemo(() => new Set(managed.map((entry) => entry.flow.id)), [managed]);
  const recentRuns = useMemo(
    () => (runsQuery.data?.items ?? []).filter((run) => managedIds.has(run.workflowId)),
    [runsQuery.data, managedIds],
  );
  const finishedRuns = recentRuns.filter((run) => ["success", "failed", "dead"].includes(run.status));
  const successRate = finishedRuns.length
    ? Math.round(
        (finishedRuns.filter((run) => run.status === "success").length / finishedRuns.length) * 100,
      )
    : null;

  const activeAutomations = automations.filter((entry) => entry.flow.status === "Active").length;
  const activeSequences = sequences.filter((entry) => entry.flow.status === "Active").length;
  const totalRuns = managed.reduce((sum, entry) => sum + entry.flow.runCount, 0);
  const approvedTemplates = approvedOf(templates).length;
  const busy = createWorkflow.isPending || updateWorkflow.isPending;

  const toggle = (flow: WorkflowDto, next: boolean) => {
    updateWorkflow.mutate(
      { id: flow.id, input: { status: next ? "Active" : "Paused" } },
      {
        onSuccess: () => toast.success(next ? "Automation turned ON" : "Automation paused"),
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Could not update automation"),
      },
    );
  };

  const openEdit = (entry: ManagedEntry) => {
    if (!entry.draft) {
      toast.error(
        "This automation has extra steps added in the Workflows canvas. Edit it there instead.",
      );
      return;
    }
    setEditing(entry);
  };

  const saveDraft = (draft: RuleDraft) => {
    const problem = draftProblem(draft, templates);
    if (problem) {
      toast.error(problem);
      return;
    }
    const { input } = buildWorkflowPayload(draft, templates);
    const done = () => {
      setEditing(null);
      toast.success(`"${input.name}" saved`);
    };
    const failed = (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Could not save automation");
    if (draft.id) updateWorkflow.mutate({ id: draft.id, input }, { onSuccess: done, onError: failed });
    else createWorkflow.mutate(input, { onSuccess: done, onError: failed });
  };

  const test = (flow: WorkflowDto) => {
    runWorkflow.mutate(
      { id: flow.id, dryRun: true },
      {
        onSuccess: (result) =>
          setTestResult({
            name: flow.name,
            status: result.status,
            log: result.log,
            ...(result.nodes ? { nodes: result.nodes } : {}),
          }),
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Could not test this automation"),
      },
    );
  };

  const remove = (flow: WorkflowDto) =>
    deleteWorkflow.mutate(flow.id, {
      onSuccess: () => toast.success("Automation deleted"),
      onError: (error) =>
        toast.error(error instanceof Error ? error.message : "Could not delete automation"),
    });

  const editingEntry =
    editing && editing !== "new-auto" && editing !== "new-drip" ? editing : null;
  const drawerDraft =
    editing === "new-drip"
      ? newDraft(true, templates)
      : editing === "new-auto"
        ? newDraft(false, templates)
        : editingEntry?.draft ?? null;
  const drawerKey =
    editing === "new-drip"
      ? `new-drip-${approvedTemplates}`
      : editing === "new-auto"
        ? `new-auto-${approvedTemplates}`
        : editingEntry?.flow.id ?? "none";

  const seqCols: ProCol<ManagedEntry>[] = [
    {
      key: "name",
      label: "Sequence",
      render: (entry) => {
        const summary = summarizeEntry(entry, templates);
        return (
          <div className="min-w-0">
            <p className="truncate font-medium">{summary.title}</p>
            {summary.description && (
              <p className="truncate text-[11px] text-muted-foreground">{summary.description}</p>
            )}
          </div>
        );
      },
    },
    {
      key: "trigger",
      label: "Trigger",
      render: (entry) => (
        <span className="text-xs text-muted-foreground">{summarizeEntry(entry, templates).trigger}</span>
      ),
    },
    {
      key: "steps",
      label: "Messages",
      render: (entry) => {
        const summary = summarizeEntry(entry, templates);
        return (
          <Pill tone="blue">
            {summary.steps} message{summary.steps === 1 ? "" : "s"} · {summary.maxDay} day
            {summary.maxDay === 1 ? "" : "s"}
          </Pill>
        );
      },
    },
    {
      key: "active",
      label: "Active",
      render: (entry) => (
        <Switch
          checked={entry.flow.status === "Active"}
          disabled={updateWorkflow.isPending}
          onCheckedChange={(value) => toggle(entry.flow, value)}
        />
      ),
    },
    {
      key: "runs",
      label: "Runs",
      align: "right",
      sortValue: (entry) => entry.flow.runCount,
      render: (entry) => entry.flow.runCount.toLocaleString("en-IN"),
    },
    {
      key: "last",
      label: "Last run",
      render: (entry) => (
        <span className="text-xs text-muted-foreground">
          {entry.flow.lastRunAt ? formatDateTime(entry.flow.lastRunAt) : "Never"}
        </span>
      ),
    },
    {
      key: "act",
      label: "",
      render: (entry) => (
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => openEdit(entry)}>
            Open
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="sm" className="text-destructive" title="Delete sequence">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
            title={`Delete "${entry.flow.name}"?`}
            description="The drip sequence stops immediately. Its run history is deleted too. This cannot be undone."
            confirmLabel="Delete"
            onConfirm={() => remove(entry.flow)}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="WhatsApp Automation"
        subtitle={`${activeAutomations} of ${automations.length} automations active · ${totalRuns.toLocaleString("en-IN")} runs recorded · ${activeSequences} drip sequences running`}
        help="Automations here fire on real CRM events and send an approved WhatsApp template or a custom message. Keyword chatbots live on Automated Chats."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing("new-drip")}>
              <Clock className="h-4 w-4" />
              New drip sequence
            </Button>
            <Button size="sm" onClick={() => setEditing("new-auto")}>
              <Plus className="h-4 w-4" />
              New Automation
            </Button>
          </>
        }
      />

      <Stats cols={4}>
        <Stat
          label="Active automations"
          value={`${activeAutomations}/${automations.length}`}
          tone="green"
          sub="Live on real events"
        />
        <Stat
          label="Runs recorded"
          value={totalRuns.toLocaleString("en-IN")}
          sub="Since go-live"
        />
        <Stat
          label="Recent success"
          value={successRate === null ? "—" : `${successRate}%`}
          tone="violet"
          sub={finishedRuns.length ? `${finishedRuns.length} recent runs` : "No runs yet"}
        />
        <Stat
          label="Drip sequences"
          value={`${activeSequences}/${sequences.length}`}
          tone="orange"
          sub={`${approvedTemplates} approved template${approvedTemplates === 1 ? "" : "s"}`}
        />
      </Stats>

      {workflowsQuery.isLoading && (
        <Card className="mb-5">
          <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading WhatsApp automations…
          </p>
        </Card>
      )}
      {workflowsQuery.isError && (
        <Card className="mb-5">
          <p className="p-4 text-sm text-destructive">
            {workflowsQuery.error instanceof Error
              ? workflowsQuery.error.message
              : "Could not load automations."}
          </p>
        </Card>
      )}
      {templatesQuery.isError && (
        <Card className="mb-5">
          <p className="p-4 text-sm text-destructive">
            Could not load WhatsApp templates:{" "}
            {templatesQuery.error instanceof Error
              ? templatesQuery.error.message
              : "unknown error"}
          </p>
        </Card>
      )}

      {!workflowsQuery.isLoading && !workflowsQuery.isError && managed.length === 0 && (
        <Card className="mb-5">
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-success-soft text-success">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold">No WhatsApp automations yet</p>
              <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-muted-foreground">
                Create an automation to send an approved template or a custom message when a new
                lead arrives, a lead changes status, a quotation is sent, an invoice is overdue, a
                payment is received or a meeting is booked. A drip sequence sends follow-up
                messages over several days.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={() => setEditing("new-auto")}>
                <Plus className="h-4 w-4" /> Create your first automation
              </Button>
              <Button variant="outline" size="sm" onClick={() => setEditing("new-drip")}>
                <Clock className="h-4 w-4" /> New drip sequence
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {automations.map((entry) => {
          const summary = summarizeEntry(entry, templates);
          const Icon = presetIcon(entry.draft?.triggerId);
          const flowFinished = recentRuns.filter(
            (run) =>
              run.workflowId === entry.flow.id &&
              ["success", "failed", "dead"].includes(run.status),
          );
          const flowSuccess = flowFinished.length
            ? Math.round(
                (flowFinished.filter((run) => run.status === "success").length /
                  flowFinished.length) *
                  100,
              )
            : null;
          return (
            <Card key={entry.flow.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-info-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold" title={summary.title}>
                      {summary.title}
                    </h3>
                    <StatusPill v={entry.flow.status} />
                  </div>
                </div>
                <Switch
                  checked={entry.flow.status === "Active"}
                  disabled={updateWorkflow.isPending}
                  onCheckedChange={(value) => toggle(entry.flow, value)}
                />
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{summary.description}</p>

              <div className="mt-3 space-y-1.5 rounded-lg bg-muted/50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Zap className="h-3.5 w-3.5 text-primary" />
                  IF: {summary.trigger}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Filter className="h-3.5 w-3.5" />
                  {summary.conditions.length ? summary.conditions.join(" · ") : "All records"}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" />
                  THEN: {summary.action}
                  {summary.delay ? ` (${summary.delay})` : ""}
                </p>
                {entry.draft && (entry.draft.stopOnReply || entry.draft.stopOnConverted) && (
                  <p className="text-[11px] text-muted-foreground">
                    Stops:{" "}
                    {[
                      entry.draft.stopOnReply ? "customer replied" : "",
                      entry.draft.stopOnConverted ? "converted" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border p-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Runs</p>
                  <p className="text-sm font-bold">{entry.flow.runCount.toLocaleString("en-IN")}</p>
                </div>
                <div className="rounded-lg border p-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Success</p>
                  <p className="text-sm font-bold">{flowSuccess === null ? "—" : `${flowSuccess}%`}</p>
                </div>
                <div className="rounded-lg border p-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Last run</p>
                  <p className="text-[11px] font-semibold">
                    {entry.flow.lastRunAt ? formatDateTime(entry.flow.lastRunAt) : "Never"}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => test(entry.flow)}
                  disabled={runWorkflow.isPending}
                >
                  <Play className="h-3.5 w-3.5" /> Test
                </Button>
                <Button variant="outline" size="sm" onClick={() => openEdit(entry)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit rule
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-destructive"
                      title="Delete automation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  }
                  title={`Delete "${summary.title}"?`}
                  description="The automation stops immediately and its run history is deleted too. This cannot be undone."
                  confirmLabel="Delete"
                  onConfirm={() => remove(entry.flow)}
                />
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Drip Sequences</h2>
        <DataTablePro
          cols={seqCols}
          rows={sequences}
          getRowId={(entry) => entry.flow.id}
          label="sequences"
          selectable={false}
          empty={
            workflowsQuery.isLoading
              ? "Loading drip sequences…"
              : "No drip sequences yet. Create one with New drip sequence to follow up over several days."
          }
          toolbar={
            <div className="border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Multi-day follow-up sequences sent through your connected WhatsApp number. Reply and
              conversion stop rules are checked before every later message.
            </div>
          }
        />
      </div>

      {drawerDraft && (
        <AutomationDrawer
          key={drawerKey}
          draft={drawerDraft}
          open={Boolean(editing)}
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          onSave={saveDraft}
          busy={busy}
          templates={templates}
          templatesLoading={templatesQuery.isLoading}
          templatesError={
            templatesQuery.isError
              ? templatesQuery.error instanceof Error
                ? templatesQuery.error.message
                : "Could not load templates"
              : null
          }
        />
      )}

      <Dialog open={Boolean(testResult)} onOpenChange={(open) => !open && setTestResult(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Test result — {testResult?.name}</DialogTitle>
          </DialogHeader>
          {testResult && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <StatusPill v={testResult.status} />
                <span className="text-xs text-muted-foreground">
                  Dry run — nothing was sent or changed
                </span>
              </div>
              {(testResult.nodes ?? []).map((node) => (
                <div key={node.id} className="rounded-lg border p-2.5">
                  <div className="flex items-center gap-2">
                    {node.status === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                    {node.status === "skipped" && <Pause className="h-3.5 w-3.5 text-warning" />}
                    {node.status === "failed" && <XCircle className="h-3.5 w-3.5 text-destructive" />}
                    <span className="text-xs font-semibold">{node.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{node.detail}</p>
                </div>
              ))}
              {(testResult.nodes ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">{testResult.log}</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rule builder drawer                                                 */
/* ------------------------------------------------------------------ */

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";
const smallSelectCls =
  "h-8 rounded-[9px] border border-input bg-card px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";

function AutomationDrawer({
  draft,
  open,
  onOpenChange,
  onSave,
  busy,
  templates,
  templatesLoading,
  templatesError,
}: {
  draft: RuleDraft;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  onSave: (draft: RuleDraft) => void;
  busy: boolean;
  templates: MessageTemplateDto[];
  templatesLoading: boolean;
  templatesError: string | null;
}) {
  const [form, setForm] = useState<RuleDraft>(() => ({
    ...draft,
    conditions: draft.conditions.map((condition) => ({ ...condition })),
    dripSteps: draft.dripSteps.map((step) => ({ ...step })),
  }));
  const modulesQuery = useModules();
  const statusesQuery = useModuleStatuses();

  const approved = approvedOf(templates);
  const preset = TRIGGER_PRESETS.find((item) => item.id === form.triggerId) ?? TRIGGER_PRESETS[0]!;
  const moduleOptions = (modulesQuery.data?.modules ?? [])
    .filter((module) => !module.special)
    .map((module) => ({ id: module.id, name: module.name }));
  const modules = moduleOptions.length
    ? moduleOptions
    : FALLBACK_MODULES.map((module) => ({ id: module.id, name: module.name }));
  const currentModule = modules.find((module) => module.id === form.moduleId) ?? modules[0]!;
  const customStatuses =
    statusesQuery.data?.modules.find((module) => module.id === form.moduleId)?.statuses ?? [];
  const fallbackModule =
    FALLBACK_MODULES.find((module) => module.id === form.moduleId) ?? FALLBACK_MODULES[0]!;
  const statusOptions = customStatuses.length
    ? customStatuses
    : (modulesQuery.data?.modules.find((module) => module.id === form.moduleId)?.statuses ??
      fallbackModule.statuses);
  const availableConditions = CONDITION_OPTIONS.filter(
    (option) => !option.waOnly || preset.kind === "whatsapp_reply",
  );
  const selectedTemplate = approved.find((template) => template.id === form.templateId);
  const problem = draftProblem(form, templates);

  const patch = (value: Partial<RuleDraft>) => setForm((current) => ({ ...current, ...value }));

  const changeTrigger = (id: string) => {
    const nextPreset = TRIGGER_PRESETS.find((item) => item.id === id) ?? TRIGGER_PRESETS[0]!;
    setForm((current) => ({
      ...current,
      triggerId: id,
      moduleId: nextPreset.requiresModule ? current.moduleId : nextPreset.moduleId,
      conditions: (nextPreset.defaultConditions ?? []).map((condition) => ({
        key: newKey(),
        kind: condition.kind,
        value: condition.value,
      })),
      beforeAmount: current.beforeAmount || "30",
      beforeUnit: current.beforeUnit || "minutes",
    }));
  };

  const addCondition = () => {
    const option = availableConditions[0];
    if (!option) return;
    patch({
      conditions: [
        ...form.conditions,
        {
          key: newKey(),
          kind: option.kind,
          value: option.valueType === "origin" ? "manual" : option.valueType === "status" ? statusOptions[0] ?? "" : "",
        },
      ],
    });
  };

  const updateCondition = (key: string, value: Partial<RuleCondition>) =>
    patch({
      conditions: form.conditions.map((condition) =>
        condition.key === key ? { ...condition, ...value } : condition,
      ),
    });

  const removeCondition = (key: string) =>
    patch({ conditions: form.conditions.filter((condition) => condition.key !== key) });

  const addDripStep = () =>
    patch({
      dripSteps: [
        ...form.dripSteps,
        {
          key: newKey(),
          day: form.dripSteps.length ? Math.max(...form.dripSteps.map((step) => step.day || 0)) + 1 : 0,
          mode: approved.length ? "template" : "text",
          templateId: approved[0]?.id ?? "",
          body: "",
        },
      ],
    });

  const updateDripStep = (key: string, value: Partial<DripStepDraft>) =>
    patch({
      dripSteps: form.dripSteps.map((step) => (step.key === key ? { ...step, ...value } : step)),
    });

  const removeDripStep = (key: string) =>
    patch({ dripSteps: form.dripSteps.filter((step) => step.key !== key) });

  const sortedDripDays = [...form.dripSteps]
    .sort((a, b) => a.day - b.day)
    .map((step) => `Day ${Number.isFinite(step.day) ? Math.max(0, step.day) : 0}`);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>
            {form.isDrip ? "Drip sequence" : "WhatsApp automation"} —{" "}
            {form.id ? form.name || "Edit" : "New"}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Name</span>
                <input
                  value={form.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  placeholder={form.isDrip ? "30-day enquiry follow-up" : "New lead welcome on WhatsApp"}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Trigger</span>
                <select
                  value={form.triggerId}
                  onChange={(event) => changeTrigger(event.target.value)}
                  className={inputCls}
                >
                  {TRIGGER_PRESETS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Description (optional)
                </span>
                <input
                  value={form.description}
                  onChange={(event) => patch({ description: event.target.value })}
                  placeholder="What this automation does, in one line"
                  className={inputCls}
                />
                <span className="mt-1 block text-[11px] text-muted-foreground">{preset.description}</span>
              </label>
            </div>

            {preset.requiresModule && (
              <label className="mt-3 block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Watches module
                </span>
                <select
                  value={form.moduleId}
                  onChange={(event) => patch({ moduleId: event.target.value })}
                  className={inputCls}
                >
                  {!modules.some((module) => module.id === form.moduleId) && (
                    <option value={form.moduleId}>{currentModule.name}</option>
                  )}
                  {modules.map((module) => (
                    <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {preset.meetingBefore && (
              <div className="mt-3">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Send before the meeting
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={form.beforeAmount}
                    onChange={(event) => patch({ beforeAmount: event.target.value })}
                    placeholder="30"
                    className={inputCls}
                  />
                  <select
                    value={form.beforeUnit}
                    onChange={(event) => patch({ beforeUnit: event.target.value as Unit })}
                    className={inputCls}
                  >
                    <option value="minutes">minutes</option>
                    <option value="hours">hours</option>
                    <option value="days">days</option>
                  </select>
                </div>
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  Timed from the meeting date and time. Leave 0 to run as soon as the meeting is
                  booked.
                </span>
              </div>
            )}

            {!form.isDrip && (
              <div className="mt-3">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Send after
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={form.delayAmount}
                    onChange={(event) => patch({ delayAmount: event.target.value })}
                    placeholder="0 (immediately)"
                    className={inputCls}
                  />
                  <select
                    value={form.delayUnit}
                    onChange={(event) => patch({ delayUnit: event.target.value as Unit })}
                    className={inputCls}
                  >
                    <option value="minutes">minutes</option>
                    <option value="hours">hours</option>
                    <option value="days">days</option>
                  </select>
                </div>
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  Leave empty to send immediately. A delayed run is scheduled and keeps a snapshot
                  of this rule.
                </span>
              </div>
            )}
          </div>

          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pill tone="blue">IF</Pill>
                <h4 className="text-sm font-semibold">Conditions</h4>
              </div>
              <Button variant="outline" size="sm" onClick={addCondition}>
                <Plus className="h-3.5 w-3.5" /> Add condition
              </Button>
            </div>
            {form.conditions.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No extra conditions — this automation runs for every matching event.
              </p>
            )}
            <div className="space-y-2">
              {form.conditions.map((condition, index) => {
                const option =
                  availableConditions.find((item) => item.kind === condition.kind) ??
                  CONDITION_OPTIONS.find((item) => item.kind === condition.kind);
                if (!option) return null;
                return (
                  <div key={condition.key} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      {index + 1}
                    </span>
                    <select
                      value={condition.kind}
                      onChange={(event) => {
                        const nextOption = CONDITION_OPTIONS.find(
                          (item) => item.kind === event.target.value,
                        );
                        updateCondition(condition.key, {
                          kind: event.target.value,
                          value:
                            nextOption?.valueType === "origin"
                              ? "manual"
                              : nextOption?.valueType === "status"
                                ? statusOptions[0] ?? ""
                                : "",
                        });
                      }}
                      className={smallSelectCls}
                    >
                      {availableConditions.map((item) => (
                        <option key={item.kind} value={item.kind}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                    {option.needsValue &&
                      (option.valueType === "status" ? (
                        <select
                          value={condition.value}
                          onChange={(event) => updateCondition(condition.key, { value: event.target.value })}
                          className={`${smallSelectCls} min-w-[140px]`}
                        >
                          <option value="">Choose status</option>
                          {Array.from(new Set([...statusOptions, ...(condition.value ? [condition.value] : [])])).map(
                            (status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ),
                          )}
                        </select>
                      ) : option.valueType === "origin" ? (
                        <select
                          value={condition.value}
                          onChange={(event) => updateCondition(condition.key, { value: event.target.value })}
                          className={smallSelectCls}
                        >
                          {["manual", "form", "import", "api"].map((origin) => (
                            <option key={origin} value={origin}>
                              {origin}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={option.valueType === "number" ? "number" : "text"}
                          list={option.valueType === "source" ? "wa-lead-sources" : undefined}
                          value={condition.value}
                          onChange={(event) => updateCondition(condition.key, { value: event.target.value })}
                          placeholder={option.placeholder}
                          className={`${smallSelectCls} h-8 min-w-[150px] flex-1`}
                        />
                      ))}
                    <button
                      type="button"
                      onClick={() => removeCondition(condition.key)}
                      className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-md border text-destructive hover:bg-accent"
                      title="Remove condition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
            <datalist id="wa-lead-sources">
              {LEAD_SOURCES.map((source) => (
                <option key={source} value={source} />
              ))}
            </datalist>
          </div>

          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <div className="mb-3 flex items-center gap-2">
              <Pill tone="green">THEN</Pill>
              <h4 className="text-sm font-semibold">
                {form.isDrip ? "Drip sequence steps" : "WhatsApp message"}
              </h4>
            </div>

            {templatesLoading && (
              <p className="mb-2 text-xs text-muted-foreground">Loading WhatsApp templates…</p>
            )}
            {templatesError && (
              <p className="mb-2 text-xs text-destructive">
                Could not load WhatsApp templates: {templatesError}
              </p>
            )}

            {form.isDrip ? (
              <>
                <p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">
                  Day 0 is the trigger day. Each step is sent on its day offset; stop rules below
                  are checked before every later step.
                </p>
                <div className="space-y-2">
                  {form.dripSteps.map((step, index) => (
                    <div key={step.key} className="space-y-2 rounded-lg bg-muted/50 p-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                          {index + 1}
                        </span>
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          Day
                          <input
                            type="number"
                            min={0}
                            value={step.day}
                            onChange={(event) =>
                              updateDripStep(step.key, { day: Number(event.target.value) || 0 })
                            }
                            className="h-8 w-16 rounded-[9px] border border-input bg-card px-2 text-xs text-foreground"
                          />
                        </label>
                        <select
                          value={step.mode}
                          onChange={(event) =>
                            updateDripStep(step.key, {
                              mode: event.target.value as "template" | "text",
                            })
                          }
                          className={smallSelectCls}
                        >
                          <option value="template" disabled={!approved.length}>
                            Approved template
                          </option>
                          <option value="text">Custom text</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removeDripStep(step.key)}
                          className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-md border text-destructive hover:bg-accent"
                          title="Remove step"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {step.mode === "template" ? (
                        <select
                          value={step.templateId}
                          onChange={(event) =>
                            updateDripStep(step.key, { templateId: event.target.value })
                          }
                          className={inputCls}
                        >
                          <option value="">Choose an approved template</option>
                          {approved.map((template) => (
                            <option key={template.id} value={template.id}>
                              {template.name} ({template.language || "en"})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <textarea
                          rows={2}
                          value={step.body}
                          onChange={(event) => updateDripStep(step.key, { body: event.target.value })}
                          placeholder="Hi {{name}}, following up on your trip to {{destination}}…"
                          className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-muted-foreground">
                    {sortedDripDays.length ? sortedDripDays.join(" → ") : "No steps yet"}
                  </p>
                  <Button variant="outline" size="sm" onClick={addDripStep}>
                    <Plus className="h-3.5 w-3.5" /> Add step
                  </Button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  Custom text sends as a free-form message (works inside WhatsApp&apos;s 24-hour
                  reply window or with WhatsApp Web connected). For messages days later, use a
                  Meta-approved template.
                </p>
              </>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Message source
                    </span>
                    <select
                      value={form.sendMode}
                      onChange={(event) =>
                        patch({ sendMode: event.target.value as "template" | "text" })
                      }
                      className={inputCls}
                    >
                      <option value="template" disabled={!approved.length}>
                        Approved WhatsApp template{approved.length ? "" : " (none approved yet)"}
                      </option>
                      <option value="text">Custom message text</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Send to (optional)
                    </span>
                    <input
                      value={form.to}
                      onChange={(event) => patch({ to: event.target.value })}
                      placeholder="Leave blank to use the record phone"
                      className={inputCls}
                    />
                  </label>
                </div>

                {form.sendMode === "template" ? (
                  <div className="mt-3 space-y-2">
                    {approved.length === 0 ? (
                      <p className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-muted-foreground">
                        No Meta-approved WhatsApp template yet. Approve one in WhatsApp → Templates,
                        or switch to Custom message text.
                      </p>
                    ) : (
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-muted-foreground">
                          Approved template
                        </span>
                        <select
                          value={form.templateId}
                          onChange={(event) => patch({ templateId: event.target.value })}
                          className={inputCls}
                        >
                          <option value="">Choose a template</option>
                          {approved.map((template) => (
                            <option key={template.id} value={template.id}>
                              {template.name} ({template.language || "en"})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {selectedTemplate && (
                      <div className="rounded-lg border bg-card p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Template preview
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs text-foreground">
                          {selectedTemplate.body}
                        </p>
                        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                          Variables fill automatically: {"{{1}}"} customer name, {"{{2}}"}{" "}
                          destination, {"{{3}}"} phone, {"{{4}}"} email. If the record is missing
                          one, a dash is sent.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3">
                    <textarea
                      rows={4}
                      value={form.body}
                      onChange={(event) => patch({ body: event.target.value })}
                      placeholder="Hi {{name}}, thanks for your enquiry about {{destination}}! When would you like to travel?"
                      className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
                    />
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      Placeholders: {"{{name}}"}, {"{{destination}}"}, {"{{status}}"},{" "}
                      {"{{amount}}"}, {"{{owner}}"}, {"{{phone}}"}. Custom messages send as
                      free-form text — use an approved template for first contact.
                    </p>
                  </div>
                )}

                <div className="mt-3 space-y-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.createTask}
                      onChange={(event) => patch({ createTask: event.target.checked })}
                      className="h-4 w-4 accent-primary"
                    />
                    Also create a follow-up task
                  </label>
                  {form.createTask && (
                    <input
                      value={form.taskTitle}
                      onChange={(event) => patch({ taskTitle: event.target.value })}
                      placeholder="Call the lead about {{destination}}"
                      className={inputCls}
                    />
                  )}
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.notifyTeam}
                      onChange={(event) => patch({ notifyTeam: event.target.checked })}
                      className="h-4 w-4 accent-primary"
                    />
                    Also notify the team in-app
                  </label>
                  {form.notifyTeam && (
                    <textarea
                      rows={2}
                      value={form.notifyMessage}
                      onChange={(event) => patch({ notifyMessage: event.target.value })}
                      placeholder="WhatsApp automation ran for {{name}} ({{destination}})"
                      className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
                    />
                  )}
                </div>
              </>
            )}
          </div>

          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <h4 className="mb-1 text-sm font-semibold">Stop follow-ups automatically</h4>
            <p className="mb-3 text-[11px] text-muted-foreground">
              Checked before every delayed step. The remaining messages are skipped when a rule
              matches.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.stopOnReply}
                  onChange={(event) => patch({ stopOnReply: event.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                Customer replied
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.stopOnConverted}
                  onChange={(event) => patch({ stopOnConverted: event.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                Record is converted / confirmed
              </label>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-[12px] border border-border/70 p-3">
            <Switch
              checked={form.isActive}
              onCheckedChange={(checked) => patch({ isActive: checked })}
            />
            <span>
              <span className="block text-sm font-medium">
                {form.isActive ? "Active" : "Paused"}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Active automations run on live events. Keep paused while you review the copy.
              </span>
            </span>
          </label>

          {problem && (
            <p className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-muted-foreground">
              {problem}
            </p>
          )}
        </div>

        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => onSave(form)}
            disabled={busy || Boolean(problem)}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {form.id ? "Save changes" : form.isDrip ? "Create drip sequence" : "Create automation"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
