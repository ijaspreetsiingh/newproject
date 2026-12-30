/**
 * The one HTTP client the whole frontend talks to.
 *
 * Everything the Express API returns arrives inside an envelope:
 *   { success: true, data: ... }
 * This module unwraps it once, normalises failures into `ApiError`, keeps the
 * access token fresh, and retries one time after a refresh. Screens never call
 * `fetch` directly, so error handling, auth and the base URL stay in one place.
 */

import type {
  ApiFailure,
  ApiSuccess,
  LoginResponse,
  MeResponse,
  PaginatedQuery,
} from "./types";

/**
 * Where this build talks to the API.
 *
 * A development build may fall back to localhost; a production build may not.
 * Shipping a bundle that silently points at localhost is a release failure we
 * refuse at startup rather than let a user hit "cannot connect" in production.
 * `scripts/check-env.mjs` runs the same rules before `vite build`.
 */
function resolveApiBaseUrl(): string {
  const configured = (import.meta.env["VITE_API_URL"] as string | undefined)?.trim();
  const isProduction = Boolean(import.meta.env.PROD);
  const isLocalhost = (host: string) => /^(localhost|127\.|0\.0\.0\.0|\[::1\]|::1)/i.test(host);

  if (!configured) {
    if (isProduction) {
      throw new Error(
        "VITE_API_URL is not set. A production build must name its HTTPS API origin (for example https://api.example.com/api/v1).",
      );
    }
    return "http://localhost:4000/api/v1";
  }

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error(`VITE_API_URL is not a valid absolute URL: ${configured}`);
  }

  if (isProduction) {
    if (url.protocol !== "https:") {
      throw new Error(`VITE_API_URL must use HTTPS in production (got ${url.protocol}//${url.host}).`);
    }
    if (isLocalhost(url.hostname)) {
      throw new Error(`VITE_API_URL must not point at localhost in production (got ${url.hostname}).`);
    }
  }

  return configured.replace(/\/+$/, "");
}

export const API_BASE_URL: string = resolveApiBaseUrl();

/**
 * Socket.IO origin for live inbox/team-chat events.
 *
 * The realtime server is mounted at `/ws` on the API origin, so this strips the
 * `/api/v1` suffix from the REST base unless an explicit `VITE_WS_URL` is set.
 */
export const WS_URL: string =
  (import.meta.env["VITE_WS_URL"] as string | undefined)?.trim().replace(/\/+$/, "") ||
  API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const datasetVersions = new Map<string, number>();

export function getDatasetVersion(path: string): number | undefined {
  return datasetVersions.get(path);
}

export function setDatasetVersion(path: string, version: number | undefined): void {
  if (version === undefined) datasetVersions.delete(path);
  else datasetVersions.set(path, version);
}

/*
 * Sessions live in HttpOnly cookies set by the API (`access_token` /
 * `refresh_token`), never in browser storage. Nothing in this module can read
 * or copy a token, so a script-injection bug cannot exfiltrate a session the
 * way it could with `localStorage`. Writes use the API's double-submit CSRF
 * cookie, and every request carries `credentials: "include"`.
 */
export const AUTH_EVENT = "trevion:auth";
export type AuthEventDetail = { type: "signed-out" } | { type: "refreshed" };

const hasWindow = () => typeof window !== "undefined";

function emit(detail: AuthEventDetail) {
  if (!hasWindow()) return;
  window.dispatchEvent(new CustomEvent<AuthEventDetail>(AUTH_EVENT, { detail }));
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly requestId: string | undefined;

  constructor(
    message: string,
    status: number,
    code = "request_failed",
    details?: unknown,
    requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }

  /** A human sentence for a toast — server messages are already written for people. */
  get friendly(): string {
    if (this.code === "csrf_failed") {
      return "Your session security token expired. Refresh the page and try again.";
    }
    return this.message || "Something went wrong. Please try again.";
  }
}

export function buildQuery(params?: Record<string, unknown> | object): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry !== undefined && entry !== null && entry !== "") {
          search.append(key, String(entry));
        }
      }
      continue;
    }
    search.append(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, unknown> | PaginatedQuery;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Set false for the public login/register endpoints. */
  auth?: boolean;
  /** Raw FormData for uploads. Do not set `body` as well. */
  formData?: FormData;
  timeoutMs?: number;
};

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function errorFromResponse(response: Response, payload: unknown): ApiError {
  const failure = payload as ApiFailure | null;
  const error = failure && typeof failure === "object" ? failure.error : undefined;
  return new ApiError(
    error?.message ?? `Request failed (${response.status})`,
    response.status,
    error?.code ?? "request_failed",
    error?.details,
    error?.requestId ?? response.headers.get("x-request-id") ?? undefined,
  );
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function csrfCookie(): string | null {
  if (!hasWindow()) return null;
  const token = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("csrf_token="))
    ?.slice("csrf_token=".length);
  return token ? decodeURIComponent(token) : null;
}

let csrfInFlight: Promise<string | null> | null = null;

/**
 * Returns a CSRF token to echo on a write.
 *
 * Normally the readable `csrf_token` cookie is trusted. `force` skips it and
 * asks the API for a fresh one — used after a write was rejected, when the
 * copy the browser holds is known to be bad.
 */
async function getCsrfToken(force = false): Promise<string | null> {
  if (!force) {
    const existing = csrfCookie();
    if (existing) return existing;
  }
  if (csrfInFlight) return csrfInFlight;
  csrfInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: "include" });
      const payload = (await parseBody(response)) as ApiSuccess<{ csrfToken: string }> | null;
      return response.ok ? payload?.data?.csrfToken ?? csrfCookie() : null;
    } catch {
      return null;
    } finally {
      csrfInFlight = null;
    }
  })();
  return csrfInFlight;
}

function isCsrfFailure(payload: unknown): boolean {
  const failure = payload as ApiFailure | null;
  return Boolean(failure && typeof failure === "object" && failure.error?.code === "csrf_failed");
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Rotates the HttpOnly refresh cookie into a fresh session.
 *
 * The refresh cookie is scoped to `/auth`, so this is the only call that can
 * present it. One attempt runs at a time: ten parallel 401s must not fire ten
 * rotations, which the backend would treat as token reuse.
 */
async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  if (!hasWindow()) return false;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
      });
      // The rotated pair arrives as HttpOnly cookies, so a 2xx is the whole
      // signal: there is no token in the body for this module to read.
      if (!response.ok) return false;
      emit({ type: "refreshed" });
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function send(
  path: string,
  options: RequestOptions,
  allowRefresh: boolean,
  allowCsrfRetry = true,
): Promise<unknown> {
  const {
    method = "GET",
    body,
    query,
    headers = {},
    signal,
    auth = true,
    formData,
    timeoutMs = 30_000,
  } = options;

  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) signal.addEventListener("abort", onAbort);

  const finalHeaders: Record<string, string> = { accept: "application/json", ...headers };
  if (!formData && body !== undefined) finalHeaders["content-type"] = "application/json";

  // Browser sessions use the backend's double-submit CSRF cookie on writes.
  // Bearer-only server clients remain exempt, but this app sends cookies so it
  // must echo the token for every state-changing non-auth request.
  if (!SAFE_METHODS.has(method) && !path.startsWith("/auth")) {
    const csrf = await getCsrfToken();
    if (csrf) finalHeaders["x-csrf-token"] = csrf;
  }

  // Optimistic concurrency for organisation datasets: echo the last known
  // version so the server can reject stale writes with 409 instead of
  // silently overwriting a concurrent edit.
  if (!SAFE_METHODS.has(method)) {
    const known = datasetVersions.get(path);
    if (known !== undefined && !finalHeaders["if-match"]) {
      finalHeaders["if-match"] = String(known);
    }
  }

  try {
    const response = await fetch(url, {
      method,
      headers: finalHeaders,
      ...(formData ? { body: formData } : body !== undefined ? { body: JSON.stringify(body) } : {}),
      credentials: "include",
      signal: controller.signal,
    });

    // Read the body once; we need it for both the 401 handler and the normal flow.
    const payload = await parseBody(response);

    if (response.status === 401 && auth && allowRefresh) {
      // Skip a pointless refresh round-trip when there is no session cookie at
      // all.  This happens on every cold page load (the AuthProvider probes
      // /auth/me before any login) and spams the console with two 401s instead
      // of one.  The /auth/refresh endpoint itself signals "no cookie" with the
      // message "No refresh session"; we also recognise the absence of any
      // token-hint in the 401 body as an indication that the access_token
      // cookie never arrived (which is what readToken() returns null for).
      const failure = payload as ApiFailure | null;
      // "no_token" is sent by the backend when no access_token cookie is present at all
      // (i.e. the user is not logged in, not just expired). No point attempting refresh.
      // "No refresh session" covers the /auth/refresh path where the cookie is absent.
      const isNoSession =
        failure?.error?.code === "no_token" ||
        failure?.error?.code === "no_session" ||
        failure?.error?.message === "No refresh session" ||
        (failure?.error?.message ?? "").toLowerCase().includes("no refresh");

      if (!isNoSession) {
        const refreshed = await refreshSession();
        if (refreshed) return send(path, options, false);
      }
      emit({ type: "signed-out" });
    }

    // A rejected CSRF token used to mean "refresh the page and lose your work".
    // The cookie is readable by script and expires on its own 24-hour clock, so
    // a copy the browser still holds can be stale. Fetch a fresh token once and
    // replay the same write instead of surfacing the failure.
    if (
      response.status === 403 &&
      allowCsrfRetry &&
      !SAFE_METHODS.has(method) &&
      !path.startsWith("/auth") &&
      isCsrfFailure(payload)
    ) {
      const fresh = await getCsrfToken(true);
      if (fresh) return send(path, options, allowRefresh, false);
    }

    const versionHeader = response.headers.get("x-dataset-version");
    if (versionHeader) {
      const v = Number(versionHeader);
      if (Number.isFinite(v)) datasetVersions.set(path, v);
    }
    // A combined read (`GET /inventory`) returns one counter per collection,
    // so a later save from that screen can still send If-Match.
    const versionsHeader = response.headers.get("x-dataset-versions");
    if (versionsHeader) {
      try {
        const versions = JSON.parse(versionsHeader) as Record<string, unknown>;
        for (const [collection, raw] of Object.entries(versions)) {
          const v = Number(raw);
          if (Number.isFinite(v)) datasetVersions.set(`${path}/${collection}`, v);
        }
      } catch {
        // Malformed helper header: individual reads still populate versions.
      }
    }
    if (!response.ok) throw errorFromResponse(response, payload);

    if (payload && typeof payload === "object" && "success" in payload) {
      const envelope = payload as { success: boolean; data?: unknown };
      if (!envelope.success) throw errorFromResponse(response, payload);
      return envelope.data;
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request took too long. Check your connection and try again.", 0, "timeout");
    }
    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed",
      0,
      "network_error",
    );
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener("abort", onAbort);
  }
}

export const api = {
  get<T>(path: string, options: Omit<RequestOptions, "method" | "body"> = {}): Promise<T> {
    return send(path, { ...options, method: "GET" }, true) as Promise<T>;
  },
  post<T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) {
    return send(path, { ...options, method: "POST", body }, true) as Promise<T>;
  },
  patch<T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) {
    return send(path, { ...options, method: "PATCH", body }, true) as Promise<T>;
  },
  put<T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) {
    return send(path, { ...options, method: "PUT", body }, true) as Promise<T>;
  },
  delete<T>(path: string, options: Omit<RequestOptions, "method" | "body"> = {}) {
    return send(path, { ...options, method: "DELETE" }, true) as Promise<T>;
  },
  upload<T>(path: string, formData: FormData, options: Omit<RequestOptions, "method"> = {}) {
    return send(path, { ...options, method: "POST", formData }, true) as Promise<T>;
  },
  /** Fetches a protected file as a Blob for previewing in the CRM. */
  async blob(path: string, query?: Record<string, unknown>) {
    const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`;
    const response = await fetch(url, { credentials: "include" });
    if (!response.ok) {
      const payload = await parseBody(response);
      throw errorFromResponse(response, payload);
    }
    return response.blob();
  },
  /**
   * Posts a body and returns the raw response as a Blob.
   *
   * Used where a document is generated from a submitted form rather than a
   * stored id — the flyer studio renders its preview this way, so what the
   * person sees is the exact PDF they will download.
   */
  async postBlob(path: string, body: unknown, signal?: AbortSignal) {
    const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
    const headers: Record<string, string> = { "content-type": "application/json" };
    const csrf = await getCsrfToken();
    if (csrf) headers["x-csrf-token"] = csrf;
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      credentials: "include",
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) {
      const payload = await parseBody(response);
      throw errorFromResponse(response, payload);
    }
    return response.blob();
  },
  /**
   * Downloads a file (PDF / XLSX / CSV) as a Blob and triggers the browser's
   * save dialog. Used by invoices, reports and voucher exports.
   */
  async download(path: string, filename: string, query?: Record<string, unknown>) {
    const blob = await api.blob(path, query);
    if (hasWindow()) {
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(href);
    }
    return blob;
  },
};

/* ── Auth endpoints (the only unauth calls) ────────────────────────────── */

export const authApi = {
  async login(email: string, password: string, totp?: string) {
    const data = await api.post<LoginResponse>(
      "/auth/login",
      { email, password, ...(totp ? { totp } : {}) },
      { auth: false },
    );
    if (!data?.user) {
      throw new ApiError("The server did not return a session", 500, "invalid_session");
    }
    // The tokens in the body are already set as HttpOnly cookies by the API;
    // this module deliberately keeps no copy of them.
    emit({ type: "refreshed" });
    return data;
  },
  me() {
    return api.get<MeResponse>("/auth/me");
  },
  async logout() {
    try {
      await api.post("/auth/logout", {});
    } finally {
      emit({ type: "signed-out" });
    }
  },
  register(payload: {
    organizationName: string;
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) {
    return api.post<LoginResponse>("/auth/register", payload, { auth: false });
  },
  forgotPassword(email: string) {
    return api.post<{ requested: boolean; resetToken?: string; link?: string }>(
      "/auth/forgot-password",
      { email },
      { auth: false },
    );
  },
  resetPassword(token: string, password: string) {
    return api.post<{ reset: boolean }>("/auth/reset-password", { token, password }, { auth: false });
  },
  resendVerification(email: string) {
    return api.post<{ sent: boolean }>("/auth/resend-verification", { email }, { auth: false });
  },
  verifyEmail(token: string) {
    return api.post<{ verified: boolean; email: string }>("/auth/verify-email", { token }, { auth: false });
  },
};

