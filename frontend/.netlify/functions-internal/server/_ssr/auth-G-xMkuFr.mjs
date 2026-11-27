import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { n as AUTH_EVENT, o as authApi, r as ApiError } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient } from "../_libs/tanstack__react-query.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth-G-xMkuFr.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Session state for the whole app.
*
* The session is an HttpOnly cookie the API sets at sign-in, so this provider
* holds no token: it asks `/auth/me` who is signed in, and the HTTP client
* silently rotates the session when it expires. Cached identity is not kept in
* browser storage either — a stale name must never be shown as a session.
*/
var AuthContext = (0, import_react.createContext)(null);
function AuthProvider({ children }) {
	const queryClient = useQueryClient();
	const [status, setStatus] = (0, import_react.useState)("loading");
	const [me, setMe] = (0, import_react.useState)(null);
	const booted = (0, import_react.useRef)(false);
	const applyMe = (0, import_react.useCallback)((next) => {
		setMe(next);
		setStatus(next ? "authenticated" : "anonymous");
	}, []);
	const reload = (0, import_react.useCallback)(async () => {
		try {
			const next = await authApi.me();
			applyMe(next);
		} catch {
			applyMe(null);
		}
	}, [applyMe]);
	(0, import_react.useEffect)(() => {
		if (booted.current) return;
		booted.current = true;
		reload();
	}, [reload]);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const onAuth = (event) => {
			const detail = event.detail;
			if (detail?.type === "signed-out") {
				setMe(null);
				setStatus("anonymous");
				queryClient.clear();
			}
			if (detail?.type === "refreshed") reload();
		};
		window.addEventListener(AUTH_EVENT, onAuth);
		return () => window.removeEventListener(AUTH_EVENT, onAuth);
	}, [queryClient, reload]);
	const login = (0, import_react.useCallback)(async (email, password, totp) => {
		await authApi.login(email, password, totp);
		try {
			const next = await authApi.me();
			applyMe(next);
		} catch (error) {
			applyMe(null);
			throw error;
		}
	}, [applyMe]);
	const logout = (0, import_react.useCallback)(async () => {
		await authApi.logout().catch(() => void 0);
		applyMe(null);
		queryClient.clear();
	}, [applyMe, queryClient]);
	const value = (0, import_react.useMemo)(() => ({
		status,
		me,
		user: me?.user ?? null,
		organization: me?.organization ?? null,
		permissions: me?.permissions ?? null,
		roleKey: me?.membership.roleKey ?? null,
		isAuthenticated: status === "authenticated",
		login,
		logout,
		reload,
		canView: (moduleId) => {
			const modules = me?.permissions.modules;
			if (!modules) return false;
			return modules === "*" || modules.includes(moduleId);
		}
	}), [
		status,
		me,
		login,
		logout,
		reload
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthContext.Provider, {
		value,
		children
	});
}
function useAuth() {
	const context = (0, import_react.useContext)(AuthContext);
	if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
	return context;
}
function errorMessage(error) {
	if (error instanceof ApiError) return error.friendly;
	if (error instanceof Error) return error.message;
	return "Something went wrong. Please try again.";
}
//#endregion
export { errorMessage as n, useAuth as r, AuthProvider as t };
