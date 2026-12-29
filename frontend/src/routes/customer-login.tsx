import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MapPin,
  Plane,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { meta } from "@/components/crm/kit";
import "@/styles/customer-portal.css";

export const Route = createFileRoute("/customer-login")({
  head: () => meta("Customer sign in", "Access your trips, quotations, payments and travel documents."),
  component: CustomerLoginPage,
});

function apiBase() {
  return (import.meta.env["VITE_API_URL"] as string | undefined)?.trim() || "http://localhost:4000/api/v1";
}

function CustomerLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgCode, setOrgCode] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("org") || params.get("agency") || params.get("company") || params.get("slug") || "";
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Please enter both your email and access code.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase()}/auth/customer/login`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim(),
          ...(orgCode.trim() ? { organization: orgCode.trim() } : {}),
        }),
      });
      const json = (await res.json()) as {
        data?: { customer?: { id?: string } };
        error?: { message?: string };
      };
      if (!res.ok || !json?.data?.customer) {
        throw new Error(json?.error?.message || "Those details don't match our records. Please try again.");
      }
      toast.success("Welcome back");
      void navigate({ to: "/customer" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign you in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cp-login">
      <section className="cp-login__visual">
        <Link to="/" className="cp-login__brand">
          <span className="cp-logo-mark">
            <Plane className="h-4 w-4" />
          </span>
          <span>
            <span className="cp-logo-word">travl<span>.js</span></span>
            <span className="cp-logo-sub" style={{ display: "block" }}>Customer portal</span>
          </span>
        </Link>

        <div className="cp-login__hero">
          <p className="cp-eyebrow">Your journey, in one place</p>
          <h1>
            Travel freely.<br />
            We'll keep the <em>details.</em>
          </h1>
          <p>
            Trips, quotations, payments and documents — a calm, private space for everything your travel
            team is planning for you.
          </p>

          <div className="cp-login__preview">
            <div className="cp-login__preview-top">
              <div>
                <span>Your next adventure</span>
                <strong>Phuket, Thailand</strong>
                <div className="cp-login__preview-route">
                  <MapPin /> Booking confirmed · 5 nights · 2 travellers
                </div>
              </div>
              <span className="cp-avatar cp-avatar--md">AI</span>
            </div>
            <div className="cp-login__preview-progress">
              <span>Journey readiness</span>
              <div className="cp-login__mini-progress"><i /></div>
              <span>All set</span>
            </div>
          </div>
        </div>

        <div className="cp-login__proof">
          <div><strong>Private</strong>Only you and your travel desk</div>
          <div><strong>Live</strong>Always the latest booking status</div>
          <div><strong>Human</strong>A real expert, one message away</div>
        </div>
      </section>

      <section className="cp-login__form-side">
        <div className="cp-login__form-wrap">
          <Link to="/" className="cp-login__back">
            <ArrowLeft className="h-3 w-3" /> Back to travl.js
          </Link>

          <p className="cp-eyebrow">Welcome back</p>
          <h2>Sign in to your portal.</h2>
          <p>Use the email on your booking and the access code shared by your travel agency.</p>

          <form className="cp-login__form" onSubmit={submit}>
            <div className="cp-login__field">
              <label htmlFor="customer-email">Email address</label>
              <div className="cp-login__input">
                <Mail />
                <input
                  id="customer-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="cp-login__field">
              <label htmlFor="customer-password">Phone number or access code</label>
              <div className="cp-login__input">
                <KeyRound />
                <input
                  id="customer-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your access code"
                  disabled={loading}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide access code" : "Show access code"}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            <div className="cp-login__field">
              <label htmlFor="customer-org">Agency code (optional)</label>
              <div className="cp-login__input">
                <Building2 />
                <input
                  id="customer-org"
                  type="text"
                  autoComplete="organization"
                  value={orgCode}
                  onChange={(e) => setOrgCode(e.target.value)}
                  placeholder="Only needed if your email is used by multiple agencies"
                  disabled={loading}
                />
              </div>
            </div>

            {error && <div className="cp-login__error">{error}</div>}

            <button type="submit" className="cp-login__submit" disabled={loading}>
              {loading ? "Signing you in…" : <>Enter my portal <ArrowRight /></>}
            </button>
          </form>

          <div className="cp-login__hint">
            <ShieldCheck className="mr-1 inline h-3 w-3 text-[#62f0d0]" />
            Use the email on your booking and the phone number on your booking as the access code.
            <br />
            Need help? Contact your travel desk. Agency team member? <Link to="/login">Staff sign in</Link>.
          </div>
        </div>
      </section>
    </div>
  );
}
