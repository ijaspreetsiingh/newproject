/**
 * Workflow state machine — validates status transitions for travel records.
 *
 * Every module has a set of allowed statuses (in domain/modules.ts). This
 * layer adds the *transitions* between them: which status may follow which,
 * who may trigger the change, and which fields must be present first.
 *
 * A transition record looks like:
 *   from: "New" → to: "Contacted"
 *   roles: ["sales_executive", "branch_manager", "company_admin"]
 *   required: ["phone", "email"]          // extra.* fields that must be set
 *   requiredStatuses: []                  // other-module statuses that must exist first
 *   createsTask: true                     // auto-create a follow-up task
 *   taskTitle: "Call the customer back"
 *
 * Example business rule (from the spec):
 *   "A booking must not become travel-ready if mandatory documents or
 *    required supplier confirmations are missing."
 *   → Booking Confirmed requires: travel dates + at least one supplier
 *     confirmation (flight/hotel/transfer/visa).
 */

import { findModule, type ModuleDef } from "../domain/modules";
import { statusesFor } from "./module-statuses";
import { BadRequestError, ForbiddenError } from "../lib/errors";

export type TransitionRule = {
  from: string;
  to: string;
  /** Role keys allowed to perform this transition. Empty = any authenticated user. */
  roles: string[];
  /** Extra.* field keys that must be non-empty before the transition. */
  required?: string[];
  /** Other-module record statuses that must exist first (checked by caller). */
  requiredStatuses?: Array<{ moduleId: string; status: string; recordId?: string }>;
  /** Auto-create a task when this transition happens. */
  createsTask?: boolean;
  taskTitle?: string;
  taskDueDays?: number;
};

/**
 * Valid transitions per module. Each entry is a directed edge in the status
 * graph. Statuses not listed as a `from` are terminal (no outgoing edges).
 *
 * The `from: "*"` wildcard means "from any status" — used for reopening
 * cancelled/lost records back to an active state.
 */
const TRANSITIONS: Record<string, TransitionRule[]> = {
  leads: [
    { from: "New", to: "Contacted", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Follow up with lead", taskDueDays: 1 },
    { from: "New", to: "Qualified", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["destination", "budget"], createsTask: true, taskTitle: "Prepare quotation", taskDueDays: 2 },
    { from: "New", to: "Lost", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Contacted", to: "Qualified", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["destination", "budget"], createsTask: true, taskTitle: "Prepare quotation", taskDueDays: 2 },
    { from: "Contacted", to: "Quoted", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Send quotation to customer", taskDueDays: 1 },
    { from: "Contacted", to: "Lost", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Qualified", to: "Quoted", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Send quotation to customer", taskDueDays: 1 },
    { from: "Qualified", to: "Lost", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Quoted", to: "Won", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Convert quotation to booking", taskDueDays: 1 },
    { from: "Quoted", to: "Lost", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Quoted", to: "New", roles: ["branch_manager", "company_admin"], createsTask: false }, // reactivation
    { from: "Lost", to: "New", roles: ["branch_manager", "company_admin"], createsTask: true, taskTitle: "Re-engage lost lead", taskDueDays: 1 },
    { from: "Won", to: "Lost", roles: ["company_admin"], required: ["notes"], createsTask: false },
  ],
  quotations: [
    { from: "Draft", to: "Sent", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Follow up on sent quotation", taskDueDays: 3 },
    { from: "Draft", to: "Expired", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: false },
    { from: "Sent", to: "Accepted", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Convert accepted quotation to booking", taskDueDays: 1 },
    { from: "Sent", to: "Declined", roles: ["sales_executive", "branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Sent", to: "Expired", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: false },
    { from: "Declined", to: "Draft", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Revise quotation", taskDueDays: 2 },
    { from: "Expired", to: "Draft", roles: ["sales_executive", "branch_manager", "company_admin"], createsTask: true, taskTitle: "Renew expired quotation", taskDueDays: 2 },
  ],
  itineraries: [
    { from: "Draft", to: "Quoted", roles: [], createsTask: false },
    { from: "Sent", to: "Quoted", roles: [], createsTask: false },
  ],
  bookings: [
    { from: "Pending", to: "Confirmed", roles: ["branch_manager", "company_admin"], required: ["date", "pax"], createsTask: true, taskTitle: "Confirm supplier bookings", taskDueDays: 1 },
    { from: "Pending", to: "On hold", roles: ["branch_manager", "company_admin"], createsTask: false },
    { from: "Pending", to: "Cancelled", roles: ["branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "On hold", to: "Confirmed", roles: ["branch_manager", "company_admin"], required: ["date", "pax"], createsTask: true, taskTitle: "Confirm supplier bookings", taskDueDays: 1 },
    { from: "On hold", to: "Cancelled", roles: ["branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Confirmed", to: "Completed", roles: ["branch_manager", "company_admin"], createsTask: true, taskTitle: "Send post-trip feedback request", taskDueDays: 1 },
    { from: "Confirmed", to: "Cancelled", roles: ["branch_manager", "company_admin"], required: ["notes"], createsTask: false },
    { from: "Cancelled", to: "Pending", roles: ["company_admin"], createsTask: false },
  ],
  finance: [
    { from: "Draft", to: "Sent", roles: ["company_admin", "branch_manager"], required: ["dueDate"], createsTask: true, taskTitle: "Follow up on unpaid invoice", taskDueDays: 7 },
    { from: "Draft", to: "Expired", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Sent", to: "Partially paid", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Sent", to: "Paid", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Sent", to: "Overdue", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Send payment reminder", taskDueDays: 1 },
    { from: "Partially paid", to: "Paid", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Partially paid", to: "Overdue", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Send payment reminder", taskDueDays: 1 },
    { from: "Overdue", to: "Paid", roles: ["company_admin", "branch_manager"], createsTask: false },
  ],
  support: [
    { from: "Open", to: "In progress", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Investigate support ticket", taskDueDays: 1 },
    { from: "Open", to: "Escalated", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Escalate to management", taskDueDays: 4 },
    { from: "Open", to: "Resolved", roles: ["company_admin", "branch_manager"], required: ["notes"], createsTask: false },
    { from: "In progress", to: "Resolved", roles: ["company_admin", "branch_manager"], required: ["notes"], createsTask: false },
    { from: "In progress", to: "Escalated", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Escalate to management", taskDueDays: 4 },
    { from: "Escalated", to: "Resolved", roles: ["company_admin"], required: ["notes"], createsTask: false },
    { from: "Resolved", to: "Open", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Re-open support ticket", taskDueDays: 1 },
  ],
  visa: [
    { from: "Documents pending", to: "Submitted", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Track visa application", taskDueDays: 7 },
    { from: "Submitted", to: "In review", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "In review", to: "Approved", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "In review", to: "Rejected", roles: ["company_admin", "branch_manager"], required: ["notes"], createsTask: true, taskTitle: "Handle visa rejection", taskDueDays: 1 },
    { from: "Rejected", to: "Documents pending", roles: ["company_admin", "branch_manager"], createsTask: true, taskTitle: "Re-apply for visa", taskDueDays: 1 },
  ],
  flights: [
    { from: "Held", to: "Queued", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Held", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Queued", to: "Ticketed", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Queued", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Ticketed", to: "Reissued", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Ticketed", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
  ],
  hotels: [
    { from: "Requested", to: "Confirmed", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Requested", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Confirmed", to: "Vouchered", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Confirmed", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
  ],
  transfers: [
    { from: "Requested", to: "Assigned", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Requested", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Assigned", to: "Confirmed", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Assigned", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Confirmed", to: "Completed", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Confirmed", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
  ],
  operations: [
    { from: "Upcoming", to: "In progress", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "Upcoming", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "In progress", to: "Completed", roles: ["company_admin", "branch_manager"], createsTask: false },
    { from: "In progress", to: "Cancelled", roles: ["company_admin", "branch_manager"], createsTask: false },
  ],
};

type RoleKey = string;

/** Result of checking whether a transition is allowed. */
export type TransitionCheck = {
  allowed: boolean;
  /** Human-readable reason when not allowed. */
  reason?: string;
  /** The transition rule that matched, if any. */
  rule?: TransitionRule;
  /** Extra.* fields that must be populated before the transition. */
  requiredFields: string[];
  /** Suggested next actions for the user. */
  suggestions: string[];
};

/**
 * Returns all valid outgoing transitions for a given module + current status.
 */
export function validTransitions(moduleId: string, currentStatus: string): TransitionRule[] {
  const rules = TRANSITIONS[moduleId];
  if (!rules) return [];
  return rules.filter((r) => r.from === currentStatus || r.from === "*");
}

/**
 * Checks whether a specific status transition is allowed for this actor.
 *
 * Validates:
 *  1. The transition edge exists in the state machine.
 *  2. The actor's role is permitted to perform it.
 *  3. Required extra.* fields are present on the record.
 *
 * Does NOT check requiredStatuses (cross-module dependencies) — the caller
 * must pass those via `preconditions` if it wants them enforced.
 */
export function canTransition({
  moduleId,
  fromStatus,
  toStatus,
  roleKey,
  recordExtra,
  preconditions = [],
}: {
  moduleId: string;
  fromStatus: string;
  toStatus: string;
  roleKey: RoleKey;
  recordExtra?: Record<string, unknown>;
  preconditions?: Array<{ satisfied: boolean; description: string }>;
}): TransitionCheck {
  const module = findModule(moduleId);
  if (!module) {
    return { allowed: false, reason: `Unknown module: ${moduleId}`, requiredFields: [], suggestions: [] };
  }

  const allowedStatuses = module.statuses;
  if (!allowedStatuses.includes(toStatus)) {
    return {
      allowed: false,
      reason: `"${toStatus}" is not a valid status for ${module.name}.`,
      requiredFields: [],
      suggestions: [`Valid statuses: ${allowedStatuses.join(", ")}`],
    };
  }

  const edges = validTransitions(moduleId, fromStatus);
  const edge = edges.find((e) => e.to === toStatus);
  if (!edge) {
    const validTargets = edges.map((e) => e.to);
    return {
      allowed: false,
      reason: `Cannot transition ${module.name} from "${fromStatus}" to "${toStatus}".`,
      requiredFields: [],
      suggestions: validTargets.length
        ? [`Valid next statuses: ${validTargets.join(", ")}`]
        : [`"${fromStatus}" is a terminal status for ${module.name}.`],
    };
  }

  // Role check
  if (edge.roles.length > 0 && !edge.roles.includes(roleKey)) {
    return {
      allowed: false,
      reason: `Your role ("${roleKey}") may not transition ${module.name} from "${fromStatus}" to "${toStatus}".`,
      requiredFields: [],
      suggestions: [
        `Allowed roles: ${edge.roles.join(", ")}`,
        "Ask a manager or administrator to perform this transition.",
      ],
    };
  }

  // Required fields check
  const extra = recordExtra ?? {};
  const missing: string[] = [];
  for (const field of edge.required ?? []) {
    const value = extra[field];
    if (value === undefined || value === null || value === "") {
      missing.push(field);
    }
  }

  // Precondition check (cross-module dependencies)
  const failedPreconditions = preconditions.filter((p) => !p.satisfied);

  if (missing.length > 0 || failedPreconditions.length > 0) {
    return {
      allowed: false,
      reason: `Cannot transition to "${toStatus}": missing required information.`,
      requiredFields: missing,
      suggestions: [
        ...missing.map((f) => `Fill in "${f}" before transitioning.`),
        ...failedPreconditions.map((p) => p.description),
      ],
      rule: edge,
    };
  }

  return { allowed: true, rule: edge, requiredFields: [], suggestions: [] };
}

/**
 * Throws if the transition is not allowed. Use this in route handlers.
 */
export function assertTransition(input: {
  moduleId: string;
  fromStatus: string;
  toStatus: string;
  roleKey: RoleKey;
  recordExtra?: Record<string, unknown>;
  preconditions?: Array<{ satisfied: boolean; description: string }>;
}): TransitionRule {
  const check = canTransition(input);
  if (!check.allowed) {
    const detail = [check.reason, ...check.suggestions].filter(Boolean).join(" ");
    throw new BadRequestError(detail);
  }
  return check.rule!;
}

/**
 * Returns a human-readable description of the workflow for a module, useful
 * for rendering progress indicators in the UI.
 */
export function workflowMap(moduleId: string): { status: string; next: string[]; terminal: boolean }[] {
  const module = findModule(moduleId);
  if (!module) return [];
  return module.statuses.map((status) => {
    const edges = validTransitions(moduleId, status).map((e) => e.to);
    return { status, next: edges, terminal: edges.length === 0 };
  });
}
