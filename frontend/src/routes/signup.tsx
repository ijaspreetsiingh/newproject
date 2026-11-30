import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, Plane } from "lucide-react";
import { toast } from "sonner";

import { authApi } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";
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

  const set = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authApi.register({
        organizationName: form.organizationName.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      });
      await login(form.email.trim(), form.password);
      toast.success("Workspace created. Welcome to travl.js.");
      await navigate({ to: "/onboarding" });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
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
