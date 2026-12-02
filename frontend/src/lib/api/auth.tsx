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
  login: (email: string, password: string, totp?: string) => Promise<void>;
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
    } catch {
      // `me` already attempted one silent refresh; a failure here is a real
      // signed-out state, not a transient one worth a scary toast.
      applyMe(null);
    }
  }, [applyMe]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    void reload();
  }, [reload]);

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
    async (email: string, password: string, totp?: string) => {
      await authApi.login(email, password, totp);
      try {
        const next = await authApi.me();
        applyMe(next);
      } catch (error) {
        // A session without a readable profile is not a usable session.
        applyMe(null);
        throw error;
      }
    },
    [applyMe],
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
