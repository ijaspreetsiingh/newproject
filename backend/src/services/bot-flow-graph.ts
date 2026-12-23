import { BadRequestError } from "../lib/errors";

/**
 * Visual WhatsApp chat flow graph — shared contract between the canvas builder
 * and the runtime.
 *
 * The canvas owns nodes (what the customer sees) and edges (where each answer
 * goes). Saving compiles those nodes into the ordered `FlowStep[]` the runtime
 * walks. Keeping the compiler here (instead of trusting a pre-compiled list
 * from the browser) means a bad edge can never half-save a flow.
 */

export type FlowStepType =
  | "message"
  | "question"
  | "quick_replies"
  | "list_menu"
  | "condition"
  | "handoff"
  | "tag"
  | "delay"
  | "document";

export const DOCUMENT_TYPES = ["quotation", "invoice", "itinerary", "package"] as const;
export type FlowDocumentType = (typeof DOCUMENT_TYPES)[number];

export type FlowOption = {
  label: string;
  value: string;
  description?: string;
};

export type FlowStep = {
  id: string;
  type: FlowStepType;
  text?: string;
  options?: FlowOption[];
  /** Branch targets keyed by option index (0, 1, 2...) or "true"/"false". */
  branches?: Record<string, string>;
  next?: string | null;
  delaySeconds?: number;
  tag?: string;
  /** Document generated and sent to the customer (quotation, invoice, itinerary, package). */
  documentType?: FlowDocumentType;
  /** Lead field the answer is saved to (name, email, destination, pax...). */
  field?: string;
  /** Validation applied to a free-text question answer. */
  validation?: string;
  meta?: Record<string, unknown>;
};

export const LEAD_FIELDS = [
  "name",
  "email",
  "phone",
  "destination",
  "source",
  "pax",
  "adults",
  "children",
  "budget",
  "tripStartDate",
  "tripEndDate",
  "travelDate",
  "travelerType",
  "notes",
] as const;

export type LeadField = (typeof LEAD_FIELDS)[number];

export const VALIDATIONS = ["text", "name", "number", "amount", "date", "email", "phone"] as const;

export const CONDITION_OPERATORS = [
  "equals",
  "not_equals",
  "contains",
  "greater_than",
  "less_than",
  "exists",
] as const;

const NODE_TYPES = new Set([
  "trigger",
  "message",
  "question",
  "quick_replies",
  "list_menu",
  "condition",
  "handoff",
  "tag",
  "delay",
  "document",
]);

const clean = (value: unknown, max = 2000) =>
  String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);

export function optionValue(label: string, value?: string): string {
  const explicit = clean(value, 60).toLowerCase();
  if (explicit) return explicit;
  const slug = clean(label, 120)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "option";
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

type GraphNode = { id: string; type: string; data: Record<string, unknown> };
type GraphEdge = { source: string; target: string; sourceHandle: string | null };

function normalizeNodeOptions(raw: unknown, max: number): FlowOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, max + 1)
    .map((item): FlowOption | null => {
      if (typeof item === "string") {
        const label = clean(item, 120);
        if (!label) return null;
        return { label, value: optionValue(label) };
      }
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const label = clean(record["label"], 120);
      if (!label) return null;
      const description = clean(record["description"], 120);
      return {
        label,
        value: optionValue(label, typeof record["value"] === "string" ? record["value"] : undefined),
        ...(description ? { description } : {}),
      };
    })
    .filter((option): option is FlowOption => Boolean(option));
}

function compileNode(
  node: GraphNode,
  edgesFrom: GraphEdge[],
): FlowStep {
  const data = node.data ?? {};
  const defaultEdge = edgesFrom.find((edge) => isDefaultHandle(edge.sourceHandle));
  const next = defaultEdge?.target ?? null;
  const base: FlowStep = {
    id: node.id,
    type: node.type as FlowStepType,
    next,
  };

  const text = clean(data["text"], 2000);
  const fieldRaw = clean(data["field"], 40);
  const field = fieldRaw && (LEAD_FIELDS as readonly string[]).includes(fieldRaw) ? fieldRaw : undefined;

  if (node.type === "message" || node.type === "question" || node.type === "quick_replies" || node.type === "list_menu") {
    if (!text) {
      throw new BadRequestError(`Add message text to the ${node.type.replace("_", " ")} step.`);
    }
    base.text = text;
  }

  if (node.type === "handoff") {
    if (text) base.text = text;
    return base;
  }

  if (node.type === "message") {
    return base;
  }

  if (node.type === "question") {
    const validationRaw = clean(data["validation"], 20) || "text";
    if (!(VALIDATIONS as readonly string[]).includes(validationRaw)) {
      throw new BadRequestError(`Step "${node.id}" has an unknown validation rule "${validationRaw}".`);
    }
    base.validation = validationRaw;
    if (field) base.field = field;
    return base;
  }

  if (node.type === "quick_replies" || node.type === "list_menu") {
    const max = node.type === "quick_replies" ? 3 : 10;
    const options = normalizeNodeOptions(data["options"], max);
    if (options.length === 0) {
      throw new BadRequestError(
        node.type === "quick_replies"
          ? "Add at least one quick reply option."
          : "Add at least one list option.",
      );
    }
    if (options.length > max) {
      throw new BadRequestError(
        node.type === "quick_replies"
          ? "WhatsApp allows up to 3 quick reply buttons per message."
          : "WhatsApp allows up to 10 list options per message.",
      );
    }
    const seen = new Set<string>();
    for (const option of options) {
      if (seen.has(option.value)) {
        throw new BadRequestError(`Duplicate option keyword "${option.value}". Each option needs a unique keyword.`);
      }
      seen.add(option.value);
    }
    base.options = options;
    const branches: Record<string, string> = {};
    options.forEach((_, index) => {
      const target = edgesFrom.find((edge) => edge.sourceHandle === `opt-${index}`)?.target;
      if (target) branches[String(index)] = target;
    });
    if (Object.keys(branches).length) base.branches = branches;
    if (field) base.field = field;
    return base;
  }

  if (node.type === "condition") {
    if (!field) {
      throw new BadRequestError("Choose the lead field (or answer) the condition should check.");
    }
    const operator = clean(data["operator"], 20) || "equals";
    if (!(CONDITION_OPERATORS as readonly string[]).includes(operator)) {
      throw new BadRequestError(`Unknown condition operator "${operator}".`);
    }
    const value = clean(data["value"], 200);
    if (operator !== "exists" && !value) {
      throw new BadRequestError("Add a value to compare in the condition step.");
    }
    const branches: Record<string, string> = {};
    for (const key of ["true", "false"] as const) {
      const target = edgesFrom.find((edge) => edge.sourceHandle === key)?.target;
      if (target) branches[key] = target;
    }
    base.field = field;
    base.validation = operator;
    base.text = value;
    if (Object.keys(branches).length) base.branches = branches;
    return base;
  }

  if (node.type === "tag") {
    const tag = clean(data["tag"], 60);
    if (!tag) throw new BadRequestError("Add a tag name to the Tag lead step.");
    base.tag = tag;
    return base;
  }

  if (node.type === "delay") {
    const delaySeconds = Math.round(Number(data["delaySeconds"] ?? 0));
    if (!Number.isFinite(delaySeconds) || delaySeconds < 1 || delaySeconds > 2_592_000) {
      throw new BadRequestError("Delay must be between 1 second and 30 days.");
    }
    base.delaySeconds = delaySeconds;
    return base;
  }

  if (node.type === "document") {
    const documentTypeRaw = clean(data["documentType"], 20) || "quotation";
    if (!(DOCUMENT_TYPES as readonly string[]).includes(documentTypeRaw)) {
      throw new BadRequestError(`Unknown document type "${documentTypeRaw}".`);
    }
    base.documentType = documentTypeRaw as FlowDocumentType;
    if (text) base.text = text;
    return base;
  }

  throw new BadRequestError(`Unknown step type "${node.type}".`);
}

function nodeTypeLabel(type: string): string {
  return type
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function compileBotGraph(input: unknown): FlowStep[] {
  if (!input || typeof input !== "object") {
    throw new BadRequestError("Flow graph is missing.");
  }
  const raw = input as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(raw.nodes)) {
    throw new BadRequestError("Flow graph nodes must be a list.");
  }
  if (raw.nodes.length > 150) {
    throw new BadRequestError("A flow can have at most 150 steps.");
  }

  const nodes = new Map<string, GraphNode>();
  for (const item of raw.nodes) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const id = clean(record["id"], 60);
    const type = clean(record["type"], 30);
    if (!id) throw new BadRequestError("Every step needs an id.");
    if (nodes.has(id)) throw new BadRequestError(`Duplicate step id "${id}".`);
    if (!NODE_TYPES.has(type)) throw new BadRequestError(`Unknown step type "${type}".`);
    const data =
      record["data"] && typeof record["data"] === "object"
        ? (record["data"] as Record<string, unknown>)
        : {};
    nodes.set(id, { id, type, data });
  }
  if (nodes.size === 0) {
    throw new BadRequestError("Add at least one step before saving the flow.");
  }

  const triggers = [...nodes.values()].filter((node) => node.type === "trigger");
  if (triggers.length > 1) {
    throw new BadRequestError("A flow can have only one Start step.");
  }

  const edges: GraphEdge[] = [];
  const seenHandles = new Set<string>();
  if (Array.isArray(raw.edges)) {
    if (raw.edges.length > 300) throw new BadRequestError("A flow can have at most 300 connections.");
    for (const item of raw.edges) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      const source = clean(record["source"], 60);
      const target = clean(record["target"], 60);
      if (!source || !target) continue;
      if (!nodes.has(source) || !nodes.has(target)) {
        throw new BadRequestError("A connection points to a step that does not exist.");
      }
      if (source === target) {
        throw new BadRequestError("A step cannot connect to itself.");
      }
      const sourceHandle =
        record["sourceHandle"] === undefined || record["sourceHandle"] === null
          ? null
          : clean(record["sourceHandle"], 60) || null;
      const handleKey = `${source}::${sourceHandle ?? "default"}`;
      if (seenHandles.has(handleKey)) {
        throw new BadRequestError("Two connections leave the same output. Keep only one.");
      }
      seenHandles.add(handleKey);
      edges.push({ source, target, sourceHandle });
    }
  }

  let startId: string | null = null;
  const trigger = triggers[0];
  if (trigger) {
    const out = edges.filter((edge) => edge.source === trigger.id);
    const preferred = out.find((edge) => isDefaultHandle(edge.sourceHandle)) ?? out[0];
    if (!preferred) {
      throw new BadRequestError("Connect the Start step to the first step before saving.");
    }
    startId = preferred.target;
  } else {
    const targets = new Set(edges.map((edge) => edge.target));
    startId = [...nodes.values()].find((node) => !targets.has(node.id))?.id ?? null;
    if (!startId) {
      throw new BadRequestError("Flow has no start step. Connect the steps from the beginning.");
    }
  }
  if (!startId || startId === trigger?.id) {
    throw new BadRequestError("Connect the Start step to the first step before saving.");
  }

  const steps: FlowStep[] = [];
  const visited = new Set<string>();
  const queue: string[] = [startId];
  while (queue.length) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    const node = nodes.get(id);
    if (!node || node.type === "trigger") continue;
    visited.add(id);
    const edgesFrom = edges.filter((edge) => edge.source === id);
    const step = compileNode(node, edgesFrom);
    steps.push(step);
    // Walk every outgoing branch so all reachable steps are compiled.
    for (const edge of edgesFrom) {
      if (!visited.has(edge.target)) queue.push(edge.target);
    }
  }

  const unreachable = [...nodes.values()].filter(
    (node) => node.type !== "trigger" && !visited.has(node.id),
  );
  if (unreachable.length) {
    const names = unreachable
      .slice(0, 3)
      .map((node) => `"${clean(node.data["text"], 40) || nodeTypeLabel(node.type)}"`)
      .join(", ");
    throw new BadRequestError(
      `These steps are not connected to Start: ${names}${unreachable.length > 3 ? "…" : ""}. Connect them or delete them before saving.`,
    );
  }

  return steps;
}

/** Human readable label for a lead field. */
export const LEAD_FIELD_LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  destination: "Destination",
  source: "Lead Source",
  pax: "Total Travellers",
  adults: "Number of Adults",
  children: "Number of Children",
  budget: "Budget / Amount",
  tripStartDate: "Trip Start Date",
  tripEndDate: "Trip End Date",
  travelDate: "Travel Date",
  travelerType: "Traveller Type",
  notes: "Notes",
};
