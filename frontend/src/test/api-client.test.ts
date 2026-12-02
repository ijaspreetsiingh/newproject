/**
 * Transport tests for the API client.
 *
 * Every screen reaches the server through this one module, so the contract it
 * implements — unwrap the `{ success, data }` envelope, echo the CSRF token on
 * writes, refresh an expired session once and replay the request — is the
 * contract the whole product depends on. These tests pin it against a stubbed
 * `fetch`, so they need no server and no network.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";

import { API_BASE_URL, AUTH_EVENT, ApiError, api, authApi } from "@/lib/api/client";

type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function ok<T>(data: T): Response {
  return jsonResponse({ success: true, data });
}

function failed(code: string, message: string, status: number): Response {
  return jsonResponse({ success: false, error: { code, message } }, status);
}

function sentUrl(mock: Mock<FetchFn>, index: number): string {
  return String(mock.mock.calls[index]?.[0] ?? "");
}

function sentHeaders(mock: Mock<FetchFn>, index: number): Record<string, string> {
  const init = mock.mock.calls[index]?.[1];
  return (init?.headers ?? {}) as Record<string, string>;
}

function sentBody(mock: Mock<FetchFn>, index: number): unknown {
  const init = mock.mock.calls[index]?.[1];
  return init?.body ? JSON.parse(String(init.body)) : undefined;
}

function asApiError(error: unknown): ApiError {
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe("api client", () => {
  beforeEach(() => {
    // A readable CSRF cookie is the normal state right after a page load.
    document.cookie = "csrf_token=test-csrf";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("unwraps the success envelope and sends session cookies", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(ok({ id: "lead_1" }));
    vi.stubGlobal("fetch", fetchMock);

    const record = await api.get<{ id: string }>("/workspace/leads/records/lead_1");

    expect(record).toEqual({ id: "lead_1" });
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/workspace/leads/records/lead_1`);
    expect(fetchMock.mock.calls[0]?.[1]?.credentials).toBe("include");
  });

  it("turns a failure envelope into a typed ApiError", async () => {
    const fetchMock = vi
      .fn<FetchFn>()
      .mockResolvedValue(failed("not_found", "That lead no longer exists", 404));
    vi.stubGlobal("fetch", fetchMock);

    const error = asApiError(
      await api.get("/workspace/leads/records/gone").catch((e: unknown) => e),
    );

    expect(error.status).toBe(404);
    expect(error.code).toBe("not_found");
    expect(error.friendly).toBe("That lead no longer exists");
  });

  it("echoes the CSRF token and the JSON body on writes", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(ok({ id: "lead_1" }));
    vi.stubGlobal("fetch", fetchMock);

    await api.post("/workspace/leads/records", { name: "Ravi Sharma", destination: "Bali" });

    expect(sentHeaders(fetchMock, 0)["x-csrf-token"]).toBe("test-csrf");
    expect(sentBody(fetchMock, 0)).toEqual({ name: "Ravi Sharma", destination: "Bali" });
  });

  it("refreshes an expired session and replays the request once", async () => {
    const fetchMock = vi
      .fn<FetchFn>()
      .mockResolvedValueOnce(failed("unauthorized", "Access token expired", 401))
      .mockResolvedValueOnce(ok({ refreshed: true }))
      .mockResolvedValueOnce(ok({ id: "lead_1" }));
    vi.stubGlobal("fetch", fetchMock);

    const record = await api.post<{ id: string }>("/workspace/leads/records", { name: "Ravi" });

    expect(record).toEqual({ id: "lead_1" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(sentUrl(fetchMock, 1)).toContain("/auth/refresh");
    expect(sentUrl(fetchMock, 2)).toContain("/workspace/leads/records");
  });

  it("signs the person out and reports the failure when the refresh is refused", async () => {
    const events: string[] = [];
    const listener = (event: Event) =>
      events.push((event as CustomEvent<{ type: string }>).detail.type);
    window.addEventListener(AUTH_EVENT, listener);

    const fetchMock = vi
      .fn<FetchFn>()
      .mockResolvedValueOnce(failed("unauthorized", "Access token expired", 401))
      .mockResolvedValueOnce(failed("unauthorized", "Refresh token expired", 401));
    vi.stubGlobal("fetch", fetchMock);

    const error = asApiError(
      await api.get("/workspace/leads/records").catch((e: unknown) => e),
    );

    expect(error.status).toBe(401);
    expect(events).toContain("signed-out");

    window.removeEventListener(AUTH_EVENT, listener);
  });

  it("fetches a fresh CSRF token and replays a write the server rejected", async () => {
    document.cookie = "csrf_token=stale-csrf";
    let attempt = 0;
    const fetchMock = vi.fn<FetchFn>(async (input) => {
      attempt += 1;
      if (attempt === 1) return failed("csrf_failed", "CSRF token missing or invalid", 403);
      if (String(input).includes("/auth/csrf")) {
        // A real browser stores the Set-Cookie the endpoint returns; jsdom does
        // not, so the test stores it the way the browser would.
        document.cookie = "csrf_token=fresh-csrf";
        return ok({ csrfToken: "fresh-csrf" });
      }
      return ok({ id: "lead_1" });
    });
    vi.stubGlobal("fetch", fetchMock);

    const record = await api.post<{ id: string }>("/workspace/leads/records", { name: "Ravi" });

    expect(record).toEqual({ id: "lead_1" });
    expect(attempt).toBe(3);
    expect(sentUrl(fetchMock, 1)).toContain("/auth/csrf");
    expect(sentHeaders(fetchMock, 2)["x-csrf-token"]).toBe("fresh-csrf");
  });

  it("reports a dropped connection as a network error", async () => {
    const fetchMock = vi.fn<FetchFn>().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);

    const error = asApiError(
      await api.get("/workspace/leads/records").catch((e: unknown) => e),
    );

    expect(error.code).toBe("network_error");
    expect(error.status).toBe(0);
  });

  it("surfaces a failed sign-in without trying to refresh", async () => {
    const fetchMock = vi
      .fn<FetchFn>()
      .mockResolvedValue(failed("invalid_credentials", "Email or password is incorrect", 401));
    vi.stubGlobal("fetch", fetchMock);

    const error = asApiError(
      await authApi.login("owner@horizon.in", "wrong-password").catch((e: unknown) => e),
    );

    expect(error.code).toBe("invalid_credentials");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/auth/login`);
  });

  it("announces the new session when a sign-in succeeds", async () => {
    const events: string[] = [];
    const listener = (event: Event) =>
      events.push((event as CustomEvent<{ type: string }>).detail.type);
    window.addEventListener(AUTH_EVENT, listener);

    // The session arrives as cookies; the body carries the identity only.
    const fetchMock = vi
      .fn<FetchFn>()
      .mockResolvedValue(ok({ user: { id: "user_1", name: "Owner" } }));
    vi.stubGlobal("fetch", fetchMock);

    const session = await authApi.login("owner@horizon.in", "secret-password");

    expect(session.user?.id).toBe("user_1");
    expect(events).toContain("refreshed");

    window.removeEventListener(AUTH_EVENT, listener);
  });
});
