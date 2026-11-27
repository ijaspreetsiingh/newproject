//#region node_modules/.nitro/vite/services/ssr/assets/client-DkmsE4TM.js
/**
* Where this build talks to the API.
*
* A development build may fall back to localhost; a production build may not.
* Shipping a bundle that silently points at localhost is a release failure we
* refuse at startup rather than let a user hit "cannot connect" in production.
* `scripts/check-env.mjs` runs the same rules before `vite build`.
*/
function resolveApiBaseUrl() {
	const configured = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_API_URL": "https://api.ci.invalid/api/v1"
	}["VITE_API_URL"]?.trim();
	const isProduction = Boolean(true);
	const isLocalhost = (host) => /^(localhost|127\.|0\.0\.0\.0|\[::1\]|::1)/i.test(host);
	if (!configured) {
		if (isProduction) throw new Error("VITE_API_URL is not set. A production build must name its HTTPS API origin (for example https://api.example.com/api/v1).");
		return "http://localhost:4000/api/v1";
	}
	let url;
	try {
		url = new URL(configured);
	} catch {
		throw new Error(`VITE_API_URL is not a valid absolute URL: ${configured}`);
	}
	if (isProduction) {
		if (url.protocol !== "https:") throw new Error(`VITE_API_URL must use HTTPS in production (got ${url.protocol}//${url.host}).`);
		if (isLocalhost(url.hostname)) throw new Error(`VITE_API_URL must not point at localhost in production (got ${url.hostname}).`);
	}
	return configured.replace(/\/+$/, "");
}
var API_BASE_URL = resolveApiBaseUrl();
/**
* Socket.IO origin for live inbox/team-chat events.
*
* The realtime server is mounted at `/ws` on the API origin, so this strips the
* `/api/v1` suffix from the REST base unless an explicit `VITE_WS_URL` is set.
*/
var WS_URL = {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": true,
	"TSS_DEV_SERVER": "false",
	"TSS_DEV_SSR_STYLES_BASEPATH": "/",
	"TSS_DEV_SSR_STYLES_ENABLED": "true",
	"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
	"TSS_INLINE_CSS_ENABLED": "false",
	"TSS_ROUTER_BASEPATH": "",
	"TSS_SERVER_FN_BASE": "/_serverFn/",
	"VITE_API_URL": "https://api.ci.invalid/api/v1"
}["VITE_WS_URL"]?.trim().replace(/\/+$/, "") || API_BASE_URL.replace(/\/api\/v1\/?$/, "");
var datasetVersions = /* @__PURE__ */ new Map();
function getDatasetVersion(path) {
	return datasetVersions.get(path);
}
var AUTH_EVENT = "trevion:auth";
var hasWindow = () => typeof window !== "undefined";
function emit(detail) {
	if (!hasWindow()) return;
	window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail }));
}
var ApiError = class extends Error {
	status;
	code;
	details;
	requestId;
	constructor(message, status, code = "request_failed", details, requestId) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.code = code;
		this.details = details;
		this.requestId = requestId;
	}
	/** A human sentence for a toast — server messages are already written for people. */
	get friendly() {
		if (this.code === "csrf_failed") return "Your session security token expired. Refresh the page and try again.";
		return this.message || "Something went wrong. Please try again.";
	}
};
function buildQuery(params) {
	if (!params) return "";
	const search = new URLSearchParams();
	for (const [key, value] of Object.entries(params)) {
		if (value === void 0 || value === null || value === "") continue;
		if (Array.isArray(value)) {
			for (const entry of value) if (entry !== void 0 && entry !== null && entry !== "") search.append(key, String(entry));
			continue;
		}
		search.append(key, String(value));
	}
	const qs = search.toString();
	return qs ? `?${qs}` : "";
}
async function parseBody(response) {
	const text = await response.text();
	if (!text) return null;
	try {
		return JSON.parse(text);
	} catch {
		return text;
	}
}
function errorFromResponse(response, payload) {
	const failure = payload;
	const error = failure && typeof failure === "object" ? failure.error : void 0;
	return new ApiError(error?.message ?? `Request failed (${response.status})`, response.status, error?.code ?? "request_failed", error?.details, error?.requestId ?? response.headers.get("x-request-id") ?? void 0);
}
var SAFE_METHODS = /* @__PURE__ */ new Set([
	"GET",
	"HEAD",
	"OPTIONS"
]);
function csrfCookie() {
	if (!hasWindow()) return null;
	const token = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("csrf_token="))?.slice(11);
	return token ? decodeURIComponent(token) : null;
}
var csrfInFlight = null;
/**
* Returns a CSRF token to echo on a write.
*
* Normally the readable `csrf_token` cookie is trusted. `force` skips it and
* asks the API for a fresh one — used after a write was rejected, when the
* copy the browser holds is known to be bad.
*/
async function getCsrfToken(force = false) {
	if (!force) {
		const existing = csrfCookie();
		if (existing) return existing;
	}
	if (csrfInFlight) return csrfInFlight;
	csrfInFlight = (async () => {
		try {
			const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: "include" });
			const payload = await parseBody(response);
			return response.ok ? payload?.data?.csrfToken ?? csrfCookie() : null;
		} catch {
			return null;
		} finally {
			csrfInFlight = null;
		}
	})();
	return csrfInFlight;
}
function isCsrfFailure(payload) {
	const failure = payload;
	return Boolean(failure && typeof failure === "object" && failure.error?.code === "csrf_failed");
}
var refreshInFlight = null;
/**
* Rotates the HttpOnly refresh cookie into a fresh session.
*
* The refresh cookie is scoped to `/auth`, so this is the only call that can
* present it. One attempt runs at a time: ten parallel 401s must not fire ten
* rotations, which the backend would treat as token reuse.
*/
async function refreshSession() {
	if (refreshInFlight) return refreshInFlight;
	if (!hasWindow()) return false;
	refreshInFlight = (async () => {
		try {
			const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				credentials: "include"
			});
			if (!response.ok) return false;
			const data = (await parseBody(response))?.data;
			if (!data?.accessToken || !data.refreshToken) return false;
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
async function send(path, options, allowRefresh, allowCsrfRetry = true) {
	const { method = "GET", body, query, headers = {}, signal, auth = true, formData, timeoutMs = 3e4 } = options;
	const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`;
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);
	const onAbort = () => controller.abort();
	if (signal) signal.addEventListener("abort", onAbort);
	const finalHeaders = {
		accept: "application/json",
		...headers
	};
	if (!formData && body !== void 0) finalHeaders["content-type"] = "application/json";
	if (!SAFE_METHODS.has(method) && !path.startsWith("/auth")) {
		const csrf = await getCsrfToken();
		if (csrf) finalHeaders["x-csrf-token"] = csrf;
	}
	if (!SAFE_METHODS.has(method)) {
		const known = datasetVersions.get(path);
		if (known !== void 0 && !finalHeaders["if-match"]) finalHeaders["if-match"] = String(known);
	}
	try {
		const response = await fetch(url, {
			method,
			headers: finalHeaders,
			...formData ? { body: formData } : body !== void 0 ? { body: JSON.stringify(body) } : {},
			credentials: "include",
			signal: controller.signal
		});
		if (response.status === 401 && auth && allowRefresh) {
			if (await refreshSession()) return send(path, options, false);
			emit({ type: "signed-out" });
		}
		const payload = await parseBody(response);
		if (response.status === 403 && allowCsrfRetry && !SAFE_METHODS.has(method) && !path.startsWith("/auth") && isCsrfFailure(payload)) {
			if (await getCsrfToken(true)) return send(path, options, allowRefresh, false);
		}
		const versionHeader = response.headers.get("x-dataset-version");
		if (versionHeader) {
			const v = Number(versionHeader);
			if (Number.isFinite(v)) datasetVersions.set(path, v);
		}
		if (!response.ok) throw errorFromResponse(response, payload);
		if (payload && typeof payload === "object" && "success" in payload) {
			const envelope = payload;
			if (!envelope.success) throw errorFromResponse(response, payload);
			return envelope.data;
		}
		return payload;
	} catch (error) {
		if (error instanceof ApiError) throw error;
		if (error instanceof DOMException && error.name === "AbortError") throw new ApiError("The request took too long. Check your connection and try again.", 0, "timeout");
		throw new ApiError(error instanceof Error ? error.message : "Network request failed", 0, "network_error");
	} finally {
		clearTimeout(timeout);
		if (signal) signal.removeEventListener("abort", onAbort);
	}
}
var api = {
	get(path, options = {}) {
		return send(path, {
			...options,
			method: "GET"
		}, true);
	},
	post(path, body, options = {}) {
		return send(path, {
			...options,
			method: "POST",
			body
		}, true);
	},
	patch(path, body, options = {}) {
		return send(path, {
			...options,
			method: "PATCH",
			body
		}, true);
	},
	put(path, body, options = {}) {
		return send(path, {
			...options,
			method: "PUT",
			body
		}, true);
	},
	delete(path, options = {}) {
		return send(path, {
			...options,
			method: "DELETE"
		}, true);
	},
	upload(path, formData, options = {}) {
		return send(path, {
			...options,
			method: "POST",
			formData
		}, true);
	},
	/** Fetches a protected file as a Blob for previewing in the CRM. */
	async blob(path, query) {
		const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`;
		const response = await fetch(url, { credentials: "include" });
		if (!response.ok) throw errorFromResponse(response, await parseBody(response));
		return response.blob();
	},
	/**
	* Downloads a file (PDF / XLSX / CSV) as a Blob and triggers the browser's
	* save dialog. Used by invoices, reports and voucher exports.
	*/
	async download(path, filename, query) {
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
	}
};
var authApi = {
	async login(email, password, totp) {
		const data = await api.post("/auth/login", {
			email,
			password,
			...totp ? { totp } : {}
		}, { auth: false });
		if (!data.accessToken || !data.refreshToken) throw new ApiError("The server did not return a session", 500, "invalid_session");
		emit({ type: "refreshed" });
		return data;
	},
	me() {
		return api.get("/auth/me");
	},
	async logout() {
		try {
			await api.post("/auth/logout", {});
		} finally {
			emit({ type: "signed-out" });
		}
	},
	register(payload) {
		return api.post("/auth/register", payload, { auth: false });
	}
};
//#endregion
export { api as a, WS_URL as i, AUTH_EVENT as n, authApi as o, ApiError as r, getDatasetVersion as s, API_BASE_URL as t };
