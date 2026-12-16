import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, Plane } from "lucide-react";
import { toast } from "sonner";

import { errorMessage, isTwoFactorRequired, useAuth } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import "@/components/marketing/apple.css";

export const Route = createFileRoute("/login")({
  head: () => ({
    title: "Sign in — travl.js",
    meta: [{ name: "description", content: "Sign in to your travl.js travel workspace." }],
  }),
  component: LoginPage,
});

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

  /** Returns null on success (it navigates), or a human error sentence. */
  async function tryCustomerLogin(cleanEmail: string, accessCode: string): Promise<string | null> {
    const apiUrl =
      (import.meta.env["VITE_API_URL"] as string | undefined)?.trim() ||
      "http://localhost:4000/api/v1";
    try {
      const res = await fetch(`${apiUrl}/auth/customer/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password: accessCode }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: { token?: string };
        error?: { message?: string };
      };
      if (!res.ok) {
        if (res.status === 404) {
          return "No account found with this email. Team members: check your email and password. Customers: ask your travel agent to add this email to your booking.";
        }
        if (res.status === 401) {
          return "That password did not match. Team members: use your workspace password. Customers: use the phone number on your booking (digits only) or 12345678.";
        }
        return json?.error?.message || "Could not sign you in. Please try again.";
      }
      const token = json?.data?.token;
      if (!token) return "The server did not return a customer session. Please try again.";
      localStorage.setItem("customer_token", token);
      window.localStorage.setItem("travl.ai.autoOpen", "1");
      toast.success("Welcome to your portal.");
      await navigate({ to: "/customer" });
      return null;
    } catch {
      return "Could not reach the server. Check your connection and try again.";
    }
  }

  return (
    <div className="ap flex min-h-screen flex-col">
      <header className="ap-hair border-t-0 border-b border-[#d2d2d7]">
        <div className="ap-wrap flex h-14 items-center justify-between">
          <Link to="/landing" className="flex items-center gap-2">
            <Plane size={17} strokeWidth={2.1} className="text-[#0071e3]" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">travl.js</span>
          </Link>
          <Link to="/signup" className="ap-link ap-link--sm">
            Create a workspace
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-[380px]">
          <h1 className="ap-display text-[40px]">Sign in.</h1>
          <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
            One sign-in for everyone. Team members and admins use their workspace password;
            customers use the phone number on their booking as the access code.
          </p>
          <div className="mt-4 grid gap-1.5 text-[12px] leading-[1.5] text-[#86868b]">
            <p><span className="font-medium text-[#1d1d1f]">Team &amp; company admin</span> — email + workspace password</p>
            <p><span className="font-medium text-[#1d1d1f]">Platform admin</span> — email + password, opens the platform console</p>
            <p><span className="font-medium text-[#1d1d1f]">Customer</span> — email + phone number (digits only) or 12345678</p>
          </div>

          <form className="mt-9 space-y-5" onSubmit={submit}>
            <div>
              <label htmlFor="email" className="ap-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@agency.com"
                className="ap-field"
                disabled={busy}
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="password" className="ap-label">
                  Password
                </label>
                <span className="ap-link ap-link--sm mb-1.5 cursor-default text-muted-foreground" title="Ask your workspace administrator to reset your password.">
                  Forgot password?
                </span>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  className="ap-field pr-12"
                  disabled={busy}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6e6e73] transition-colors hover:text-[#1d1d1f]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {showTotp ? (
              <div>
                <label htmlFor="totp" className="ap-label">
                  Authenticator code
                </label>
                <input
                  id="totp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={totp}
                  onChange={(event) => setTotp(event.target.value)}
                  placeholder="6 digits"
                  maxLength={6}
                  className="ap-field tracking-[0.3em]"
                  disabled={busy}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowTotp(true)}
                className="ap-link ap-link--sm"
              >
                Use an authenticator code
              </button>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#fff1f0] px-3.5 py-2.5 text-[13px] leading-[1.45] text-[#c4262e]"
              >
                {error}
              </p>
            )}

            <button type="submit" className="ap-btn w-full" disabled={busy}>
              {busy && <LoaderCircle size={16} className="animate-spin" />}
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="ap-hair my-8" />

          <p className="text-[13px] leading-[1.6] text-[#6e6e73]">
            New to travl.js?{" "}
            <Link to="/signup" className="text-[#0071e3] hover:underline">
              Create a workspace
            </Link>
            .
          </p>
        </div>
      </main>

      <footer className="ap-hair">
        <div className="ap-wrap flex flex-col items-center justify-between gap-2 py-6 text-[12px] text-[#86868b] sm:flex-row">
          <p>Access is managed by your workspace administrator.</p>
          <div className="flex items-center gap-5">
            <span className="text-[#86868b]">Privacy &amp; Terms are managed by your workspace administrator.</span>
            <Link to="/landing" className="hover:text-[#1d1d1f]">
              travl.js.com
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
