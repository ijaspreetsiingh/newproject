import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type CSSProperties, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Lock,
  Mail,
  Plane,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { errorMessage, isEmailNotVerified, isTwoFactorRequired, useAuth } from "@/lib/api/auth";
import { ApiError, authApi } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/login")({
  head: () => ({
    title: "Sign in — travl.js",
    meta: [{ name: "description", content: "Sign in to your travl.js travel workspace." }],
  }),
  component: LoginPage,
});

const HIGHLIGHTS = [
  "Leads, follow-ups and conversations in one view",
  "Branded quotations, itineraries and invoices",
  "Packages, suppliers and payments under one roof",
];

/** Sign-in keeps a light look in both app themes, matching the public pages. */
const LIGHT_PAGE_TOKENS = {
  colorScheme: "light",
  "--background": "#ffffff",
  "--foreground": "#1d1d1f",
  "--card": "#ffffff",
  "--muted": "#f5f5f7",
  "--muted-foreground": "#6e6e73",
  "--border": "#e8e8ed",
  "--input": "#d2d2d7",
  "--primary": "#0071e3",
  "--primary-foreground": "#ffffff",
  "--destructive": "#c4262e",
  "--ring": "#0071e3",
  "--color-background": "#ffffff",
  "--color-foreground": "#1d1d1f",
  "--color-card": "#ffffff",
  "--color-muted": "#f5f5f7",
  "--color-muted-foreground": "#6e6e73",
  "--color-border": "#e8e8ed",
  "--color-input": "#d2d2d7",
  "--color-primary": "#0071e3",
  "--color-primary-foreground": "#ffffff",
  "--color-destructive": "#c4262e",
  "--color-ring": "#0071e3",
} as CSSProperties;

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showTotp, setShowTotp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendDone, setResendDone] = useState(false);

  const fieldCls =
    "h-12 rounded-xl border-border bg-white pl-11 pr-3 text-[14.5px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-[3.5px] focus-visible:ring-primary/15";

  /**
   * One sign-in form, three account types.
   *
   * Workspace staff (including company admins) and platform admins share the
   * email + password check. A customer has no password: their portal code is
   * the phone number on their booking. Only a *rejected credential pair* may
   * fall through to the customer check — a locked account, an unverified email,
   * a rate limit or a network error must never masquerade as "wrong password".
   */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNeedsVerification(false);
    setResendDone(false);
    const cleanEmail = email.trim().toLowerCase();

    try {
      let me: Awaited<ReturnType<typeof login>> | null = null;
      try {
        me = await login(cleanEmail, password, totp.trim() || undefined);
      } catch (staffError) {
        if (isTwoFactorRequired(staffError)) {
          setShowTotp(true);
          setError(errorMessage(staffError));
          return;
        }
        if (isEmailNotVerified(staffError)) {
          setNeedsVerification(true);
          setError(errorMessage(staffError));
          return;
        }

        // Anything other than a plain 401 is about the account/session, not
        // the password, so it is shown as-is and the customer portal is not
        // attempted. `account_locked` is a 401 but clearly not a customer.
        const apiError = staffError instanceof ApiError ? staffError : null;
        const isRejectedCredential =
          apiError?.status === 401 &&
          (apiError.code === "unauthorized" || apiError.code === "invalid_credentials");
        if (!isRejectedCredential) {
          setError(errorMessage(staffError));
          return;
        }

        // 2) Customer portal login (email + phone-as-password).
        const customerError = await tryCustomerLogin(cleanEmail, password);
        if (customerError) setError(customerError);
        return;
      }

      toast.success("Welcome back.");
      window.localStorage.setItem("travl.ai.autoOpen", "1");
      const target = me?.user?.isPlatformAdmin ? "/superadmin" : "/dashboard";
      await navigate({ to: target });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your email address first, then request a new verification link.");
      return;
    }
    setResendBusy(true);
    try {
      await authApi.resendVerification(cleanEmail);
      setResendDone(true);
      toast.success("If that address has an unverified account, a new link is on its way.");
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setResendBusy(false);
    }
  }

  /** Returns null on success (it navigates), or a human error sentence. */
  async function tryCustomerLogin(cleanEmail: string, accessCode: string): Promise<string | null> {
    const apiUrl =
      (import.meta.env["VITE_API_URL"] as string | undefined)?.trim() ||
      "http://localhost:4000/api/v1";
    try {
      const res = await fetch(`${apiUrl}/auth/customer/login`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password: accessCode }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: { customer?: { id?: string } };
        error?: { message?: string };
      };
      if (!res.ok) {
        if (res.status === 401) {
          return "Those details did not match. Team members: use your workspace password. Customers: use the email and phone number on your booking, or open your agency's portal link.";
        }
        return json?.error?.message || "Could not sign you in. Please try again.";
      }
      if (!json?.data?.customer) return "The server did not return a customer session. Please try again.";
      window.localStorage.setItem("travl.ai.autoOpen", "1");
      toast.success("Welcome to your portal.");
      await navigate({ to: "/customer" });
      return null;
    } catch {
      return "Could not reach the server. Check your connection and try again.";
    }
  }

  return (
    <div
      className="min-h-screen bg-white text-[#1d1d1f] lg:grid lg:grid-cols-[1.05fr_1fr]"
      style={LIGHT_PAGE_TOKENS}
    >
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-[#081428] text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(900px 520px at 12% 8%, rgba(0,113,227,0.42), transparent 60%), radial-gradient(760px 520px at 92% 92%, rgba(16,185,129,0.26), transparent 62%), linear-gradient(160deg, #071226 0%, #0b1e3d 55%, #0a1830 100%)",
          }}
        />
        <svg
          aria-hidden
          viewBox="0 0 800 900"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        >
          <defs>
            <pattern id="login-dots" width="26" height="26" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.2" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="800" height="900" fill="url(#login-dots)" />
          <circle cx="640" cy="180" r="150" fill="none" stroke="#ffffff" strokeWidth="1.2" />
          <circle cx="640" cy="180" r="240" fill="none" stroke="#ffffff" strokeWidth="1.2" />
          <path
            d="M-30 610 C 170 470, 360 690, 560 520 S 760 400, 860 470"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeDasharray="7 9"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/95 text-[#0b1e3d] shadow-lg shadow-black/20">
            <Plane className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <span className="text-[19px] font-semibold tracking-[-0.03em]">travl.js</span>
          <span className="ml-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/70">
            Travel CRM
          </span>
        </div>

        <div className="relative z-10 max-w-[480px]">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#7db8ff]">
            One calm workspace
          </p>
          <h1 className="mt-4 text-[42px] font-semibold leading-[1.06] tracking-[-0.04em] xl:text-[48px]">
            Run every trip from enquiry to payment.
          </h1>
          <p className="mt-5 text-[15px] leading-[1.65] text-white/65">
            Leads, quotations, day-wise itineraries, bookings and invoices — all in one place for
            your travel desk.
          </p>

          <ul className="mt-9 space-y-3.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-[14px] text-white/85">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-[11px] font-bold text-emerald-300">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex max-w-[480px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10">
            <ShieldCheck className="h-[18px] w-[18px] text-emerald-300" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-white">Secure workspace access</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-white/55">
              Protected sessions, two-factor sign-in and role-based permissions.
            </p>
          </div>
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-10 flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
                <Plane className="h-4 w-4" strokeWidth={2.3} />
              </span>
              <span className="text-[18px] font-semibold tracking-[-0.03em] text-foreground">
                travl.js
              </span>
            </Link>
            <Link
              to="/signup"
              className="text-[13px] font-medium text-primary hover:underline"
            >
              Create workspace
            </Link>
          </div>

          <div className="mb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Workspace sign in
            </span>
            <h2 className="mt-4 text-[32px] font-semibold leading-tight tracking-[-0.035em] text-foreground">
              Welcome back.
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
              Sign in to manage your leads, bookings and conversations.
            </p>
          </div>

          <form className="space-y-4" onSubmit={submit}>
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-[12.5px] font-medium text-foreground/80"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@agency.com"
                  className={fieldCls}
                  disabled={busy}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="password"
                  className="block text-[12.5px] font-medium text-foreground/80"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowTotp((value) => !value)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {showTotp ? "Hide authenticator code" : "Use authenticator code"}
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className={fieldCls + " pr-11"}
                  disabled={busy}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <Link
                  to="/forgot-password"
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            {showTotp && (
              <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/30 p-3.5">
                <label
                  htmlFor="totp"
                  className="flex items-center gap-1.5 text-[12.5px] font-medium text-foreground/80"
                >
                  <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                  Authenticator code
                </label>
                <Input
                  id="totp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={totp}
                  onChange={(event) => setTotp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit code"
                  maxLength={6}
                  className="h-11 rounded-xl bg-white text-center text-[16px] font-semibold tracking-[0.35em] placeholder:text-[13px] placeholder:font-normal placeholder:tracking-normal"
                  disabled={busy}
                />
                <p className="text-[11.5px] text-muted-foreground">
                  Enter the code from your authenticator app if two-factor is enabled.
                </p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/[0.04] px-3.5 py-3 text-[12.5px] leading-relaxed text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p>{error}</p>
                  {needsVerification && (
                    <p>
                      {resendDone ? (
                        <span className="font-medium">
                          Verification email sent. Check your inbox for the new link.
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void resendVerification()}
                          disabled={resendBusy}
                          className="font-semibold underline underline-offset-2 disabled:opacity-60"
                        >
                          {resendBusy ? "Sending..." : "Resend verification email"}
                        </button>
                      )}
                    </p>
                  )}
                </div>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              className="mt-2 h-12 w-full rounded-xl text-[14.5px] font-semibold shadow-lg shadow-primary/20"
              disabled={busy}
            >
              {busy ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} />
                </>
              )}
            </Button>
          </form>

          <div className="mt-7 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
              New here?
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <Link
            to="/signup"
            className="mt-4 flex h-11 w-full items-center justify-center rounded-xl border border-border bg-white text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted/50"
          >
            Create a workspace
          </Link>

          <div className="mt-6 rounded-xl bg-muted/35 px-4 py-3 text-center">
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Travelling with us?{" "}
              <Link to="/customer-login" className="font-medium text-primary hover:underline">
                Open your trip portal
              </Link>
            </p>
          </div>

          <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground/70">
            <Lock className="h-3 w-3" />
            Access is managed by your workspace administrator.
          </p>
        </div>
      </main>
    </div>
  );
}
