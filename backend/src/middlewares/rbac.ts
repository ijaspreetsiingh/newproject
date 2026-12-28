import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError } from "../lib/errors";
import { hasPermission, type Action } from "../domain/rbac";

/**
 * Routers that do not carry a `:module` parameter are still tied to a module.
 * Without this map a route like `/finance/invoices/:ref/invoice.pdf` would
 * find no module and skip the permission check entirely.
 */
const BASE_MODULE: Record<string, string> = {
  packages: "packages",
  "hotel-rates": "hotels",
  "activity-rates": "hotels",
  "transport-rates": "hotels",
  "hotel-allotments": "hotels",
  quotes: "quotations",
  "itinerary-catalog": "quotations",
  hotels: "hotels",
  groups: "groups",
  visa: "visa",
  operations: "operations",
  "operations-ext": "operations",
  agents: "agents",
  corporate: "companies",
  distribution: "distribution",
  // Promotional flyers are marketing collateral and live with the assets they
  // are saved into, so they share the distribution module's permissions.
  flyers: "distribution",
  transfers: "transfers",
  einvoice: "finance",
  tags: "reports",
  campaigns: "campaigns",
  suppliers: "suppliers",
  "suppliers-ext": "suppliers",
  finance: "finance",
  "finance-ext": "finance",
  "assistant-ext": "assistant",
  "team-chat-ext": "team-chat",
  reports: "reports",
  integrations: "integrations",
  pnr: "flights",
  flights: "flights",
  comms: "inbox",
  conversations: "inbox",
  gst: "finance",
  payments: "finance",
  payables: "finance",
  expenses: "finance",
  reconciliation: "finance",
  tally: "finance",
  dashboard: "reports",
  assistant: "assistant",
  "ai-agent": "assistant",
  workflows: "automation",
  forms: "automation",
  // Website-builder landing pages live next to Forms under Workflows.
  website: "automation",
  channels: "settings",
  domains: "settings",
  "custom-fields": "settings",
  organizations: "settings",
  uploads: "settings",
  // Module-less workspace routes (the sign-in cache, the attention list) are a
  // cross-module read; `reports` is the one module every built-in role holds.
  workspace: "reports",
  // Frontend-parity datasets map to the module that owns them.
  deadlines: "operations",
  itineraries: "quotations",
  "master-listings": "packages",
  vouchers: "operations",
  inventory: "packages",
  mailbox: "inbox",
  staff: "settings",
};

/**
 * Works out which module a request belongs to.
 *
 * 1. An explicit `:module` param (workspace record routes) wins.
 * 2. A module id in the body (record writes).
 * 3. A path prefix, for routers that host more than one module (quotation
 *    PDFs live under /finance but belong to quotations).
 * 4. The router's base name, via BASE_MODULE.
 */
function moduleForRequest(req: Request, moduleParam: string): string {
  const queryModule = typeof req.query?.module === "string" ? req.query.module : "";
  const explicit =
    (req.params[moduleParam] as string) ||
    (req.body?.moduleId as string) ||
    (req.body?.module as string) ||
    queryModule ||
    "";
  if (explicit) return explicit;

  const path = req.path || "";
  if (path.startsWith("/quotations")) return "quotations";

  const base = (req.baseUrl || "").split("/").filter(Boolean).pop() ?? "";

  // `/ext` hosts one router for several modules (`/ext/packages/departures`,
  // `/ext/visa/insurance`). The first path segment is the module, so resolve it
  // there instead of failing closed and locking every extension tab with 403.
  if (base === "ext") {
    const first = path.split("/").filter(Boolean)[0] ?? "";
    return BASE_MODULE[first] ?? first;
  }

  return BASE_MODULE[base] ?? "";
}

/**
 * Guards a route with the caller's role permissions.
 * `:module` param is respected automatically when present; otherwise the
 * module is derived from the route so the check is never silently skipped.
 */
export function requirePermission(action: Action, moduleParam = "module") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth) return next(new UnauthorizedError());

    const moduleId = moduleForRequest(req, moduleParam);
    // Fail closed: a route whose module cannot be resolved must never silently
    // skip the permission check.
    if (!moduleId) {
      return next(new ForbiddenError("This route is not mapped to a permission"));
    }
    if (!hasPermission(auth.permissions, moduleId, action)) {
      return next(new ForbiddenError(`Your role cannot ${action} records in "${moduleId}"`));
    }
    next();
  };
}

/** Requires a permission on a fixed module (used by non-module routes). */
export function requireModulePermission(moduleId: string, action: Action) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth) return next(new UnauthorizedError());
    if (!hasPermission(auth.permissions, moduleId, action)) {
      return next(new ForbiddenError(`Your role cannot ${action} in "${moduleId}"`));
    }
    next();
  };
}

/** Restricts a route to one or more role keys (e.g. settings administration). */
export function requireRole(...roleKeys: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth) return next(new UnauthorizedError());
    if (!roleKeys.includes(auth.roleKey)) {
      return next(new ForbiddenError("This action requires a different role"));
    }
    next();
  };
}
