/**
 * Session state for the whole app.
 *
 * The session is an HttpOnly cookie the API sets at sign-in, so this provider
 * holds no token: it asks `/auth/me` who is signed in, and the HTTP client
 * silently rotates the session when it expires. Cached identity is not kept in
 * browser storage either — a stale name must never be shown as a session.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, AUTH_EVENT, authApi, type AuthEventDetail } from "./client";
import type { MeResponse } from "./types";

type AuthStatus = "loading" | "authenticated" | "anonymous";

type AuthContextValue = {
  status: AuthStatus;
  me: MeResponse | null;
  user: MeResponse["user"] | null;
  organization: MeResponse["organization"] | null;
  permissions: MeResponse["permissions"] | null;
  roleKey: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, totp?: string) => Promise<MeResponse>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  /** True when this role may view a module (all modules for `*`). */
  canView: (moduleId: string) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [me, setMe] = useState<MeResponse | null>(null);
  const booted = useRef(false);

  const applyMe = useCallback((next: MeResponse | null) => {
    setMe(next);
    setStatus(next ? "authenticated" : "anonymous");
  }, []);

  const reload = useCallback(async () => {
    try {
      const next = await authApi.me();
      applyMe(next);
    } catch (error) {
      // Only an explicit auth rejection (401/403) is a signed-out state. A
      // transient 5xx / network failure keeps the current session instead of
      // flipping a signed-in person to the anonymous route.
      const status = error instanceof ApiError ? error.status : 0;
      if (status === 401 || status === 403) {
        applyMe(null);
      }
    }
  }, [applyMe]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    // The super admin login page has no session to restore on a cold open —
    // the user hasn't signed in yet.  Skipping the /auth/me probe avoids a
    // guaranteed 401 in the browser console that makes the page look broken
    // when it is working correctly.  We immediately mark the session anonymous
    // so the rest of the app does not hang on "loading".
    //
    // Every other page (including /login and /signup) still probes first so
    // an already-authenticated user gets redirected away automatically.
    const isSuperAdminLogin =
      typeof window !== "undefined" &&
      window.location.pathname === "/superadmin/login";
    if (isSuperAdminLogin) {
      applyMe(null);
    } else {
      void reload();
    }
  }, [reload, applyMe]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onAuth = (event: Event) => {
      const detail = (event as CustomEvent<AuthEventDetail>).detail;
      if (detail?.type === "signed-out") {
        setMe(null);
        setStatus("anonymous");
        queryClient.clear();
      }
      if (detail?.type === "refreshed") void reload();
    };
    window.addEventListener(AUTH_EVENT, onAuth);
    return () => window.removeEventListener(AUTH_EVENT, onAuth);
  }, [queryClient, reload]);

  const login = useCallback(
    async (email: string, password: string, totp?: string): Promise<MeResponse> => {
      /*
       * Signing in and loading the profile are two steps, and they used to be
       * treated as one. When /auth/login succeeded but the immediate /auth/me
       * hit a transient 401/500, the error bubbled up as if the password was
       * wrong — the sign-in page then tried the customer portal and showed
       * "Invalid password", while the browser already held a valid session.
       * The credential check is the login call; /auth/me is only a profile
       * refresh, so it gets a few retries and a usable fallback instead of
       * turning a successful sign-in into a failure.
       */
      const data = await authApi.login(email, password, totp);

      let lastError: unknown = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const next = await authApi.me();
          applyMe(next);
          return next;
        } catch (error) {
          lastError = error;
          if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        }
      }

      // The session cookie is set and the API returned the user, so the person
      // is signed in even if the profile read failed. Render from the login
      // payload and retry the profile in the background.
      if (data.user && data.organization && data.membership) {
        const fallback: MeResponse = {
          user: data.user,
          organization: data.organization,
          membership: {
            roleKey: data.membership.roleKey,
            branchId: data.membership.branchId ?? null,
            branchScoped: data.membership.branchScoped ?? false,
          },
          permissions: data.permissions ?? { modules: [], actions: [] },
        };
        applyMe(fallback);
        void reload();
        return fallback;
      }

      applyMe(null);
      if (lastError instanceof Error) throw lastError;
      throw new Error(
        "You are signed in, but your workspace could not be loaded. Reload the page to continue.",
      );
    },
    [applyMe, reload],
  );

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    applyMe(null);
    queryClient.clear();
  }, [applyMe, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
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
      canView: (moduleId: string) => {
        const modules = me?.permissions.modules;
        if (!modules) return false;
        return modules === "*" || modules.includes(moduleId);
      },
    }),
    [status, me, login, logout, reload],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

/** Turns an API field name into the word a person reads: `roleKey` → `Role key`. */
function fieldLabel(path: string): string {
  const leaf = path.split(".").pop() ?? "";
  if (!leaf) return "";
  const spaced = leaf.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

/**
 * A sentence for an error toast.
 *
 * The API reports validation failures as a list of Zod issues
 * (`[{ path, message }]`), and the bare message for those is just
 * "Validation failed" — which tells the person nothing about which field to
 * fix. Every issue is named here instead, deduplicated because a password can
 * trip several rules at once.
 */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const details = error.details as
      | { fieldErrors?: Record<string, string[]>; formErrors?: string[] }
      | Array<{ path?: string; message?: string }>
      | undefined;

    if (Array.isArray(details)) {
      const messages = details
        .filter(
          (issue): issue is { path?: string; message: string } =>
            typeof issue?.message === "string",
        )
        .map((issue) => {
          const label = fieldLabel(issue.path ?? "");
          const alreadyNamesField =
            label && issue.message.toLowerCase().startsWith(label.toLowerCase());
          return label && !alreadyNamesField ? `${label}: ${issue.message}` : issue.message;
        });
      const unique = [...new Set(messages)];
      if (unique.length > 0) return unique.join(" ");
    } else if (details && typeof details === "object") {
      const msgs: string[] = [];
      if (details.fieldErrors) {
        for (const errs of Object.values(details.fieldErrors)) {
          if (Array.isArray(errs)) msgs.push(...errs);
        }
      }
      if (details.formErrors) msgs.push(...details.formErrors);
      if (msgs.length > 0) return msgs.join(" ");
    }
    return error.friendly;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export function isTwoFactorRequired(error: unknown): boolean {
  return error instanceof ApiError && error.code === "two_factor_required";
}

/** True when the sign-in was refused because the email address is not verified yet. */
export function isEmailNotVerified(error: unknown): boolean {
  return error instanceof ApiError && error.code === "email_not_verified";
}
