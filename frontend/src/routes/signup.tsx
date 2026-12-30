import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, Plane } from "lucide-react";
import { toast } from "sonner";

import { authApi } from "@/lib/api/client";
import { errorMessage, isEmailNotVerified, useAuth } from "@/lib/api/auth";
import "@/components/marketing/apple.css";

export const Route = createFileRoute("/signup")({
  head: () => ({
    title: "Create your workspace — travl.js",
    meta: [
      {
        name: "description",
        content: "Create a travl.js workspace for your travel agency. 14 days free, no card.",
      },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    name: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  const passwordChecks = {
    length: form.password.length >= 8,
    lower: /[a-z]/.test(form.password),
    upper: /[A-Z]/.test(form.password),
    digit: /\d/.test(form.password),
  };
  const passwordStrong = Object.values(passwordChecks).every(Boolean);

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let out = "";
    for (let i = 0; i < 14; i++) out += chars[Math.floor(Math.random() * chars.length)];
    // ensure policy
    if (!/[A-Z]/.test(out)) out = "A" + out.slice(1);
    if (!/[a-z]/.test(out)) out = out.slice(0, 1) + "a" + out.slice(2);
    if (!/\d/.test(out)) out = out.slice(0, 2) + "9" + out.slice(3);
    setForm((current) => ({ ...current, password: out }));
    setShowPassword(true);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendDone, setResendDone] = useState(false);

  const set = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const cleanEmail = form.email.trim().toLowerCase();
      const created = await authApi.register({
        organizationName: form.organizationName.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      });
      if (created.verificationRequired) {
        setPendingEmail(cleanEmail);
        setResendDone(false);
        return;
      }
      try {
        await login(cleanEmail, form.password);
      } catch (loginError) {
        if (isEmailNotVerified(loginError)) {
          setPendingEmail(cleanEmail);
          setResendDone(false);
          return;
        }
        throw loginError;
      }
      toast.success("Workspace created. Welcome to travl.js.");
      await navigate({ to: "/onboarding" });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!pendingEmail) return;
    setResendBusy(true);
    try {
      await authApi.resendVerification(pendingEmail);
      setResendDone(true);
      toast.success("A new verification link is on its way.");
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setResendBusy(false);
    }
  }

  return (
    <div className="ap flex min-h-screen flex-col">
      <header className="border-b border-[#d2d2d7]">
        <div className="ap-wrap flex h-14 items-center justify-between">
          <Link to="/landing" className="flex items-center gap-2">
            <Plane size={17} strokeWidth={2.1} className="text-[#0071e3]" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">travl.js</span>
          </Link>
          <Link to="/login" className="ap-link ap-link--sm">
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-14">
        <div className="w-full max-w-[440px]">
          {pendingEmail ? (
            <>
              <h1 className="ap-display text-[40px]">Check your inbox.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                Your workspace is ready, but we need to verify your email before you can sign in.
                We sent a link to{" "}
                <span className="font-medium text-[#1d1d1f]">{pendingEmail}</span>. The link expires
                in 24 hours.
              </p>
              <div className="ap-card mt-8 space-y-3 p-5 text-[13.5px] leading-[1.6] text-[#424245]">
                <p className="font-semibold text-[#1d1d1f]">What happens next</p>
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>Open the verification email from travl.js.</li>
                  <li>Click the link to verify your address.</li>
                  <li>Sign in and finish setting up your workspace.</li>
                </ol>
                <p className="text-[#6e6e73]">
                  Nothing in your inbox? Check spam, or resend the link below. If delivery is not
                  configured yet, ask your workspace administrator.
                </p>
              </div>
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  className="ap-btn w-full"
                  disabled={resendBusy || resendDone}
                  onClick={() => void resendVerification()}
                >
                  {resendBusy && <LoaderCircle size={16} className="animate-spin" />}
                  {resendDone
                    ? "Verification email sent"
                    : resendBusy
                      ? "Sending..."
                      : "Resend verification email"}
                </button>
                <Link
                  to="/login"
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-[#d2d2d7] bg-white text-[13.5px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  Back to sign in
                </Link>
              </div>
            </>
          ) : (
            <>
          <h1 className="ap-display text-[40px]">Create your workspace.</h1>
          <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
            Fourteen days, every feature, no card. You can invite your team later.
          </p>

          <form className="mt-9 space-y-5" onSubmit={submit}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="ap-label">
                  Your name
                </label>
                <input
                  id="name"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={set("name")}
                  placeholder="Priya Sharma"
                  className="ap-field"
                  disabled={busy}
                />
              </div>
              <div>
                <label htmlFor="organizationName" className="ap-label">
                  Agency
                </label>
                <input
                  id="organizationName"
                  autoComplete="organization"
                  required
                  value={form.organizationName}
                  onChange={set("organizationName")}
                  placeholder="Horizon Travels"
                  className="ap-field"
                  disabled={busy}
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="ap-label">
                Work email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={set("email")}
                placeholder="priya@horizontravels.in"
                className="ap-field"
                disabled={busy}
              />
            </div>

            <div>
              <label htmlFor="phone" className="ap-label">
                Phone <span className="font-normal text-[#86868b]">(optional)</span>
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={set("phone")}
                placeholder="+91 98200 00000"
                className="ap-field"
                disabled={busy}
              />
            </div>

            <div>
              <label htmlFor="password" className="ap-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={set("password")}
                  placeholder="At least 8 characters"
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
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                <button type="button" onClick={generatePassword} className="text-[#0071e3] hover:underline">
                  Auto-generate strong password
                </button>
                {form.password.length > 0 && (
                  <span className={passwordStrong ? "text-[#1f7a3d]" : "text-[#c4262e]"}>
                    {passwordStrong ? "✓ Strong" : "Weak: needs " + [
                      !passwordChecks.length && "8+ chars",
                      !passwordChecks.upper && "uppercase",
                      !passwordChecks.lower && "lowercase",
                      !passwordChecks.digit && "digit",
                    ].filter(Boolean).join(", ")}
                  </span>
                )}
              </div>
            </div>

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
              {busy ? "Creating your workspace…" : "Create workspace"}
            </button>

            <p className="ap-small text-center">
              By continuing you agree to your workspace's Terms of Use and Privacy Policy (managed by your administrator).
            </p>
          </form>

          <div className="my-8 border-t border-[#d2d2d7]" />

          <p className="text-[13px] leading-[1.6] text-[#6e6e73]">
            Already have a workspace?{" "}
            <Link to="/login" className="text-[#0071e3] hover:underline">
              Sign in
            </Link>
            .
          </p>
            </>
          )}
        </div>
      </main>

      <footer className="border-t border-[#d2d2d7]">
        <div className="ap-wrap flex flex-col items-center justify-between gap-2 py-6 text-[12px] text-[#86868b] sm:flex-row">
          <p>© 2026 travl.js Technologies Pvt. Ltd.</p>
          <Link to="/landing" className="hover:text-[#1d1d1f]">
            Back to travl.js.com
          </Link>
        </div>
      </footer>
    </div>
  );
}
