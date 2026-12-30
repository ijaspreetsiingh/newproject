import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, Plane } from "lucide-react";

import { authApi } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import "@/components/marketing/apple.css";

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    title: "Verify your email — travl.js",
    meta: [
      {
        name: "description",
        content: "Verify the email address on your travl.js workspace account.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search["token"] === "string" ? { token: search["token"] } : {},
  component: VerifyEmailPage,
});

type VerifyState =
  | { status: "verifying" }
  | { status: "verified"; email: string }
  | { status: "error"; message: string };

function VerifyEmailPage() {
  const { token } = Route.useSearch();
  const [state, setState] = useState<VerifyState>(() =>
    token ? { status: "verifying" } : { status: "error", message: "This verification link is missing its token." },
  );
  const started = useRef(false);
  const [email, setEmail] = useState("");
  const [resendBusy, setResendBusy] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [resendError, setResendError] = useState("");

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    let cancelled = false;
    void authApi
      .verifyEmail(token)
      .then((result) => {
        if (!cancelled) setState({ status: "verified", email: result.email });
      })
      .catch((cause: unknown) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(cause) });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean) {
      setResendError("Enter the email address you signed up with.");
      return;
    }
    setResendBusy(true);
    setResendError("");
    try {
      await authApi.resendVerification(clean);
      setResendSent(true);
    } catch (cause) {
      setResendError(errorMessage(cause));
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
          {state.status === "verifying" && (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f5f7] text-[#6e6e73]">
                <LoaderCircle size={22} className="animate-spin" />
              </span>
              <h1 className="ap-display mt-5 text-[40px]">Verifying your email.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                Hold on a moment while we confirm your verification link.
              </p>
            </>
          )}

          {state.status === "verified" && (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f5ec] text-[#1f7a3d]">
                <CheckCircle2 size={24} />
              </span>
              <h1 className="ap-display mt-5 text-[40px]">Email verified.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">
                <span className="font-medium text-[#1d1d1f]">{state.email}</span> is verified. You
                can now sign in to your workspace.
              </p>
              <Link to="/login" className="ap-btn mt-8 w-full">
                Continue to sign in
              </Link>
            </>
          )}

          {state.status === "error" && (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff1f0] text-[#c4262e]">
                <AlertCircle size={24} />
              </span>
              <h1 className="ap-display mt-5 text-[40px]">Link could not be verified.</h1>
              <p className="mt-3 text-[15px] leading-[1.5] text-[#6e6e73]">{state.message}</p>
              <p className="mt-2 text-[14px] leading-[1.5] text-[#6e6e73]">
                Verification links expire after 24 hours. Enter your email below and we&apos;ll send
                a fresh link.
              </p>

              {resendSent ? (
                <div className="ap-card mt-8 space-y-2 p-5 text-[13.5px] leading-[1.6] text-[#424245]">
                  <p className="font-semibold text-[#1d1d1f]">Check your inbox.</p>
                  <p className="text-[#6e6e73]">
                    If that address has an unverified account, a new verification link is on its
                    way. It expires in 24 hours.
                  </p>
                </div>
              ) : (
                <form className="mt-7 space-y-4" onSubmit={resend}>
                  <div>
                    <label htmlFor="verify-email" className="ap-label">
                      Work email
                    </label>
                    <input
                      id="verify-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@agency.com"
                      className="ap-field"
                      disabled={resendBusy}
                    />
                  </div>
                  {resendError && (
                    <p
                      role="alert"
                      className="rounded-xl bg-[#fff1f0] px-3.5 py-2.5 text-[13px] leading-[1.45] text-[#c4262e]"
                    >
                      {resendError}
                    </p>
                  )}
                  <button type="submit" className="ap-btn w-full" disabled={resendBusy}>
                    {resendBusy && <LoaderCircle size={16} className="animate-spin" />}
                    {resendBusy ? "Sending new link…" : "Resend verification email"}
                  </button>
                </form>
              )}

              <div className="my-8 border-t border-[#d2d2d7]" />

              <p className="text-[13px] leading-[1.6] text-[#6e6e73]">
                Already verified?{" "}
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
