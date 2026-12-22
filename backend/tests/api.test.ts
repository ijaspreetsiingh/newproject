import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { MODULES } from "../src/domain/modules";

const app = createApp();

describe("platform endpoints", () => {
  it("returns a healthy status", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
  });

  it("exposes service metadata with the full module catalogue", async () => {
    const res = await request(app).get("/api/v1/meta");
    expect(res.status).toBe(200);
    // Counted from the catalogue itself, so adding a module does not make this
    // test fail for a reason that has nothing to do with the endpoint.
    expect(res.body.data.moduleCount).toBe(MODULES.length);
    expect(res.body.data.modules).toContain("bookings");
    expect(res.body.data.modules).toContain("meetings");
  });

  it("returns a structured 404 for unknown routes", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("route_not_found");
    expect(res.body.error.requestId).toBeTruthy();
  });

  it("serves Prometheus metrics outside production", async () => {
    const res = await request(app).get("/api/v1/metrics");
    expect(res.status).toBe(200);
    expect(res.text).toContain("traveldesk_http_requests_in_flight");
  });
});

describe("auth guards", () => {
  it("rejects protected routes without a token", async () => {
    const res = await request(app).get("/api/v1/workspace/leads/records");
    expect(res.status).toBe(401);
    // "no_token" (not the generic "unauthorized") tells the web client the
    // session cookie is missing so it can try a silent refresh before
    // bouncing the user to the login screen.
    expect(res.body.error.code).toBe("no_token");
  });

  it("keeps the two-factor status endpoint behind a session", async () => {
    const res = await request(app).get("/api/v1/auth/2fa/status");
    expect(res.status).toBe(401);
  });

  it("rejects invalid credentials with a validation envelope", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("bad_request");
  });
});
