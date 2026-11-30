import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, Plane } from "lucide-react";
import { toast } from "sonner";

import { errorMessage, isTwoFactorRequired, useAuth } from "@/lib/api/auth";
import { authApi } from "@/lib/api/client";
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const apiUrl = (import.meta.env["VITE_API_URL"] as string | undefined)?.trim() || "http://localhost:4000/api/v1";
    let staffCause: unknown = null;
    let staffFailed = false;
    try {
      // 1) Try staff (company / super admin) login first.
      try {
        await login(email.trim(), password, totp.trim() || undefined);
        toast.success("Welcome back.");
        window.localStorage.setItem("travl.ai.autoOpen", "1");
        let target = "/";
        try {
          const me = await authApi.me();
          if (me?.user?.isPlatformAdmin) target = "/superadmin";
        } catch {
          // fall back to CRM home
        }
        await navigate({ to: target });
        return;
      } catch (e) {
        staffCause = e;
        staffFailed = true;
        if (isTwoFactorRequired(e)) {
          setError(errorMessage(e));
          setBusy(false);
          return;
        }
        // Otherwise try customer login.
      }
      if (!staffFailed) return;

      // 2) Customer portal login (email + phone-as-password).
      const res = await fetch(`${apiUrl}/auth/customer/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.error("Customer login failed", res.status, json);
        throw new Error(json?.error?.message || "Invalid email or password");
      }
      const token = json?.data?.token;
      if (!token) throw new Error("No token returned");
      localStorage.setItem("customer_token", token);
      window.localStorage.setItem("travl.ai.autoOpen", "1");
      toast.success("Welcome to your portal.");
      await navigate({ to: "/customer" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed");
    } finally {
      setBusy(false);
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
            Staff: use your workspace account. Customers: use your email and phone number (default password 12345678).
          </p>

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
                  maxLength={12}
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
