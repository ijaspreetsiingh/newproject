import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  ROLE_DEFS,
  ROLE_MAP,
  hasPermission,
  isBranchScoped,
} from "../src/domain/rbac";
import { MODULES } from "../src/domain/modules";
import { requirePermission } from "../src/middlewares/rbac";
import { errorHandler } from "../src/middlewares/error";
import { applyBranchScope, buildRecordWhere } from "../src/services/records";

/**
 * RBAC matrix and tenant-isolation regression tests.
 *
 * These pin the two things that silently ruin a multi-tenant CRM:
 *   1. a role holding a permission it should not have (or a route whose base
 *      is unmapped and fails closed for everyone), and
 *   2. a query losing its `organizationId` or branch scope.
 */

const moduleDef = (id: string) => {
  const found = MODULES.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown module in test: ${id}`);
  return found;
};

/** Minimal Express app whose only route is guarded by `requirePermission`. */
function appForBase(base: string, roleKey: string) {
  const role = ROLE_MAP[roleKey];
  if (!role) throw new Error(`Unknown role in test: ${roleKey}`);
  const app = express();
  app.use((req, _res, next) => {
    req.auth = {
      userId: "user-1",
      organizationId: "org-a",
      roleKey,
      branchId: role.branchScoped ? "branch-a" : null,
      email: "tester@example.com",
      name: "Test User",
      permissions: role.permissions,
    };
    next();
  });
  app.use(`/api/v1/${base}`, requirePermission("view"), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe("built-in role matrix", () => {
  it("gives company_admin every module and action", () => {
    const admin = ROLE_MAP["company_admin"]!;
    for (const module of MODULES) {
      for (const action of ["view", "create", "edit", "approve", "export", "delete"] as const) {
        expect(hasPermission(admin.permissions, module.id, action)).toBe(true);
      }
    }
    expect(isBranchScoped("company_admin")).toBe(false);
  });

  it("pins the action list of every non-admin role", () => {
    const expected: Record<string, string[]> = {
      branch_manager: ["view", "create", "edit", "approve", "export"],
      sales: ["view", "create", "edit", "export"],
      operations: ["view", "create", "edit", "export"],
      finance: ["view", "create", "edit", "approve", "export"],
      support: ["view", "create", "edit", "export"],
    };
    for (const [roleKey, actions] of Object.entries(expected)) {
      const role = ROLE_MAP[roleKey]!;
      expect(role.permissions.actions).toEqual(actions);
    }
  });

  it("keeps money, delete and settings away from roles that do not own them", () => {
    const sales = ROLE_MAP["sales"]!.permissions;
    expect(hasPermission(sales, "leads", "view")).toBe(true);
    expect(hasPermission(sales, "leads", "create")).toBe(true);
    expect(hasPermission(sales, "leads", "edit")).toBe(true);
    expect(hasPermission(sales, "leads", "delete")).toBe(false);
    expect(hasPermission(sales, "finance", "view")).toBe(false);
    expect(hasPermission(sales, "settings", "view")).toBe(false);

    const support = ROLE_MAP["support"]!.permissions;
    expect(hasPermission(support, "support", "create")).toBe(true);
    expect(hasPermission(support, "finance", "view")).toBe(false);
    expect(hasPermission(support, "leads", "view")).toBe(false);
    expect(hasPermission(support, "customers", "delete")).toBe(false);

    const finance = ROLE_MAP["finance"]!.permissions;
    expect(hasPermission(finance, "finance", "approve")).toBe(true);
    expect(hasPermission(finance, "finance", "delete")).toBe(false);
    expect(hasPermission(finance, "leads", "view")).toBe(false);

    const operations = ROLE_MAP["operations"]!.permissions;
    expect(hasPermission(operations, "flights", "view")).toBe(true);
    expect(hasPermission(operations, "hotels", "view")).toBe(true);
    expect(hasPermission(operations, "vouchers", "view")).toBe(true);
    expect(hasPermission(operations, "finance", "view")).toBe(false);
  });
});

describe("route → module resolution", () => {
  // Bases that used to be missing from BASE_MODULE and returned 403 for
  // everyone, including company_admin.
  const adminBases = [
    "corporate",
    "distribution",
    "transfers",
    "einvoice",
    "tags",
    "flights",
    "hotels",
    "finance",
    "reports",
    "organizations",
    "uploads",
  ];

  for (const base of adminBases) {
    it(`allows company_admin on /${base}`, async () => {
      const res = await request(appForBase(base, "company_admin")).get(`/api/v1/${base}`);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  }

  it("routes corporate through companies, einvoice through finance, tags through reports", async () => {
    // Sales can read companies but not finance, so corporate 200 and einvoice 403.
    const salesCorporate = await request(appForBase("corporate", "sales")).get("/api/v1/corporate");
    expect(salesCorporate.status).toBe(200);
    const salesEinvoice = await request(appForBase("einvoice", "sales")).get("/api/v1/einvoice");
    expect(salesEinvoice.status).toBe(403);

    // Finance can read finance (einvoice) but not flights.
    const financeEinvoice = await request(appForBase("einvoice", "finance")).get("/api/v1/einvoice");
    expect(financeEinvoice.status).toBe(200);
    const financeFlights = await request(appForBase("flights", "finance")).get("/api/v1/flights");
    expect(financeFlights.status).toBe(403);

    // Support holds reports (tags) but not settings (organizations).
    const supportTags = await request(appForBase("tags", "support")).get("/api/v1/tags");
    expect(supportTags.status).toBe(200);
    const supportSettings = await request(
      appForBase("organizations", "support"),
    ).get("/api/v1/organizations");
    expect(supportSettings.status).toBe(403);
  });

  it("fails closed when a route base has no module mapping", async () => {
    const res = await request(appForBase("not-a-real-base", "company_admin")).get(
      "/api/v1/not-a-real-base",
    );
    expect(res.status).toBe(403);
    expect(res.body.error?.message ?? res.body.error?.code).toContain("not mapped");
  });
});

describe("tenant isolation in query builders", () => {
  it("always scopes the where clause to the caller's organisation", () => {
    const where = buildRecordWhere("org-a", moduleDef("leads"), {
      // A hand-crafted query string must never be able to pick another tenant.
      organizationId: "org-b",
      status: "New",
    });
    expect(where.organizationId).toBe("org-a");
    expect(where.moduleId).toBe("leads");
    expect(where.deletedAt).toBeNull();
  });

  it("returns nothing for a branch-scoped role with no branch assigned", () => {
    const where = applyBranchScope(
      { organizationId: "org-a", moduleId: "leads" },
      { roleKey: "sales", branchId: null },
    );
    expect(where.id).toBe("__no_branch_assigned__");
    expect(where.AND).toBeUndefined();
  });

  it("never widens a branch-scoped role when it asks for another branch", () => {
    const where = applyBranchScope(
      { organizationId: "org-a" },
      { roleKey: "sales", branchId: "branch-a" },
      "Delhi",
    );
    expect(where.branchName).toBe("Delhi");
    expect(where.branchId).toBe("branch-a");
  });

  it("keeps branch scope separate from a free-text OR search", () => {
    const where = buildRecordWhere(
      "org-a",
      moduleDef("leads"),
      { q: "Priya" },
      { roleKey: "sales", branchId: "branch-a" },
    );
    expect(where.organizationId).toBe("org-a");
    expect(Array.isArray(where.OR)).toBe(true);
    expect(where.AND).toEqual([{ OR: [{ branchId: "branch-a" }, { branchId: null }] }]);
  });

  it("marks every built-in role's branch scope explicitly", () => {
    const scoped = ROLE_DEFS.filter((role) => isBranchScoped(role.key)).map((role) => role.key);
    expect(scoped).toEqual(["branch_manager", "sales", "operations", "support"]);
    // Unknown custom roles default to branch scoped (safe default).
    expect(isBranchScoped("some_custom_role")).toBe(true);
  });
});
