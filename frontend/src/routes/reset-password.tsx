import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff, LoaderCircle, Plane } from "lucide-react";

import { authApi } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import "@/components/marketing/apple.css";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    title: "Choose a new password — travl.js",
    meta: [
      {
        name: "description",
        content: "Complete resetting your travl.js workspace password with a secure reset link.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search["token"] === "string" ? { token: search["token"] } : {},
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const passwordChecks = {
    length: password.length >= 8,
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    digit: /\d/.test(password),
  };
  const passwordStrong = Object.values(passwordChecks).every(Boolean);
  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (!passwordStrong) {
      setError("Password needs 8+ characters with uppercase, lowercase and a digit.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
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
          {done ? (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f5ec] text-[#1f7a3d]">
                <CheckCircle2 size={24} />
              </span>
              <h1 className="ap-display mt-5 text-[40px]">Password updated.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                Your password has been changed and any other active sessions were signed out. Sign
                in with your new password.
              </p>
              <Link to="/login" className="ap-btn mt-8 w-full">
                Continue to sign in
              </Link>
            </>
          ) : !token ? (
            <>
              <h1 className="ap-display text-[40px]">This link is incomplete.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                The password reset link is missing its secure token. Open the full link from your
                email, or request a fresh one.
              </p>
              <Link to="/forgot-password" className="ap-btn mt-8 w-full">
                Request a new reset link
              </Link>
              <Link to="/login" className="ap-btn ap-btn--ghost mt-3 w-full">
                Back to sign in
              </Link>
            </>
          ) : (
            <>
              <h1 className="ap-display text-[40px]">Choose a new password.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                Use at least 8 characters with uppercase, lowercase and a digit. The reset link
                expires 15 minutes after it was requested.
              </p>

              <form className="mt-9 space-y-5" onSubmit={submit}>
                <div>
                  <label htmlFor="password" className="ap-label">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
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
                  {password.length > 0 && (
                    <p
                      className={`mt-2 text-[12px] ${passwordStrong ? "text-[#1f7a3d]" : "text-[#c4262e]"}`}
                    >
                      {passwordStrong
                        ? "Strong password"
                        : "Needs " +
                          [
                            !passwordChecks.length && "8+ chars",
                            !passwordChecks.upper && "uppercase",
                            !passwordChecks.lower && "lowercase",
                            !passwordChecks.digit && "digit",
                          ]
                            .filter(Boolean)
                            .join(", ")}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirm" className="ap-label">
                    Confirm new password
                  </label>
                  <input
                    id="confirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    placeholder="Type it again"
                    className="ap-field"
                    disabled={busy}
                    aria-invalid={mismatch}
                  />
                  {mismatch && (
                    <p className="mt-2 text-[12px] text-[#c4262e]">Passwords do not match yet.</p>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="space-y-1.5 rounded-xl bg-[#fff1f0] px-3.5 py-2.5 text-[13px] leading-[1.45] text-[#c4262e]"
                  >
                    <p>{error}</p>
                    <Link to="/forgot-password" className="font-semibold underline">
                      Request a new reset link
                    </Link>
                  </div>
                )}

                <button type="submit" className="ap-btn w-full" disabled={busy}>
                  {busy && <LoaderCircle size={16} className="animate-spin" />}
                  {busy ? "Updating password…" : "Update password"}
                </button>
              </form>

              <div className="my-8 border-t border-[#d2d2d7]" />

              <p className="text-[13px] leading-[1.6] text-[#6e6e73]">
                Changed your mind?{" "}
                <Link to="/login" className="text-[#0071e3] hover:underline">
                  Back to sign in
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
