import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, MailCheck, Plane } from "lucide-react";

import { authApi } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import "@/components/marketing/apple.css";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    title: "Forgot password — travl.js",
    meta: [
      {
        name: "description",
        content: "Request a password reset link for your travl.js workspace account.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter the email address you use to sign in.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await authApi.forgotPassword(cleanEmail);
      setSent(true);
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
          {sent ? (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f5ec] text-[#1f7a3d]">
                <MailCheck size={22} />
              </span>
              <h1 className="ap-display mt-5 text-[40px]">Check your email.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                If an account exists for{" "}
                <span className="font-medium text-[#1d1d1f]">{email.trim().toLowerCase()}</span>, we
                sent a link to reset your password. The link expires in 15 minutes.
              </p>
              <div className="ap-card mt-8 space-y-2 p-5 text-[13.5px] leading-[1.6] text-[#424245]">
                <p className="font-semibold text-[#1d1d1f]">Didn&apos;t get the email?</p>
                <p className="text-[#6e6e73]">
                  Check spam or promotions, make sure the address matches your workspace login, and
                  try again. Password reset emails are sent only for active workspace accounts.
                </p>
              </div>
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  className="ap-btn w-full"
                  onClick={() => {
                    setSent(false);
                    setError("");
                  }}
                >
                  Try another email address
                </button>
                <Link
                  to="/login"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d2d2d7] bg-white text-[13.5px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <ArrowLeft size={15} />
                  Back to sign in
                </Link>
              </div>
            </>
          ) : (
            <>
              <h1 className="ap-display text-[40px]">Reset your password.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                Enter the email address for your workspace account and we&apos;ll send you a secure
                link to choose a new password.
              </p>

              <form className="mt-9 space-y-5" onSubmit={submit}>
                <div>
                  <label htmlFor="email" className="ap-label">
                    Work email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@agency.com"
                    className="ap-field"
                    disabled={busy}
                  />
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
                  {busy ? "Sending reset link…" : "Send reset link"}
                </button>
              </form>

              <div className="my-8 border-t border-[#d2d2d7]" />

              <p className="text-[13px] leading-[1.6] text-[#6e6e73]">
                Remembered your password?{" "}
                <Link to="/login" className="text-[#0071e3] hover:underline">
                  Sign in
                </Link>
                .
              </p>
              <p className="mt-2 text-[13px] leading-[1.6] text-[#6e6e73]">
                Travelling with an agency? Open the portal link they shared with you instead — it
                does not need a password.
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
