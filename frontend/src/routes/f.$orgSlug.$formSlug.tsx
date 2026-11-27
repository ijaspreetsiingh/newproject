import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Plane, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api/client";
import { buildLeadPayload, type LeadForm } from "@/lib/forms";

export const Route = createFileRoute("/f/$orgSlug/$formSlug")({
  head: () => ({
    meta: [
      { title: "Enquire — Travel desk" },
      { name: "description", content: "Tell us where you want to travel and our travel consultant will send a personalised plan." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PublicLeadForm,
});

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
};

const turnstileApi = (): TurnstileApi | undefined =>
  (window as unknown as { turnstile?: TurnstileApi }).turnstile;

function PublicLeadForm() {
  const { orgSlug, formSlug } = Route.useParams();
  const [values, setValues] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const captchaBox = useRef<HTMLDivElement>(null);
  const captchaWidget = useRef<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reference, setReference] = useState("");
  const renderedAt = useRef(0);

  useEffect(() => {
    renderedAt.current = Date.now();
  }, []);

  const formQuery = useQuery({
    queryKey: ["public-form", orgSlug, formSlug],
    queryFn: () => api.get<LeadForm>(`/public/forms/${orgSlug}/${formSlug}`, { auth: false }),
    retry: false,
  });

  /*
   * Abuse protection the API actually verifies. When the workspace has a
   * Turnstile secret, the server refuses a submission without a token, so the
   * hosted form has to render the widget — otherwise every real enquiry would
   * fail with "captcha verification failed".
   */
  const captchaQuery = useQuery({
    queryKey: ["public-form-captcha", orgSlug],
    queryFn: () =>
      api.get<{ captcha: { provider: string; siteKey: string } | null }>(
        `/public/lead-form/${orgSlug}`,
        { auth: false },
      ),
    retry: false,
    staleTime: 10 * 60_000,
  });
  const captcha = captchaQuery.data?.captcha ?? null;

  useEffect(() => {
    const siteKey = captcha?.siteKey;
    const box = captchaBox.current;
    if (!siteKey || !box) return;

    const render = () => {
      const turnstile = turnstileApi();
      if (!turnstile || !box) return;
      box.replaceChildren();
      captchaWidget.current = turnstile.render(box, {
        sitekey: siteKey,
        callback: (token) => setCaptchaToken(token),
        "expired-callback": () => setCaptchaToken(""),
        "error-callback": () => setCaptchaToken(""),
      });
    };

    const existing = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
    if (existing) {
      if (turnstileApi()) render();
      else existing.addEventListener("load", render, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset["turnstile"] = "";
    script.addEventListener("load", render, { once: true });
    document.head.appendChild(script);
  }, [captcha?.siteKey]);

  const form = formQuery.data;

  useEffect(() => {
    if (form?.title) document.title = `${form.title} — ${form.companyName || "Travel desk"}`;
  }, [form]);

  const setValue = (id: string, value: string) => setValues((current) => ({ ...current, [id]: value }));

  const submit = async () => {
    if (!form || submitting) return;
    setError("");

    for (const field of form.fields) {
      if (field.required && !(values[field.id] ?? "").trim()) {
        setError(`Please fill in "${field.label}".`);
        return;
      }
    }

    const payload = buildLeadPayload(form, values);
    if (String(payload["name"] ?? "").trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(payload["email"] ?? ""))) {
      setError("Please enter a valid email address.");
      return;
    }
    if (captcha && !captchaToken) {
      setError("Please complete the verification below before sending.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post<{ ok: boolean; reference: string; message: string }>(
        `/public/lead-form/${orgSlug}`,
        {
          ...payload,
          formId: form.id,
          formSlug: form.slug,
          formName: form.name,
          website: honeypot,
          ...(renderedAt.current ? { renderedAt: renderedAt.current } : {}),
          ...(captchaToken ? { turnstileToken: captchaToken } : {}),
        },
        { auth: false },
      );
      setSuccess(response.message || form.successMessage);
      setReference(response.reference);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Something went wrong. Please try again.");
      // A spent or expired token cannot be reused; ask for a fresh one.
      if (captcha) {
        setCaptchaToken("");
        turnstileApi()?.reset(captchaWidget.current);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (formQuery.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-sm">Loading the enquiry form…</p>
        </div>
      </div>
    );
  }

  if (formQuery.isError || !form) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500">
            <Plane className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-xl font-semibold text-slate-900">This form is not available</h1>
          <p className="mt-2 text-sm text-slate-500">
            The enquiry form may have been unpublished or the link is incomplete. Please contact the travel desk directly.
          </p>
        </div>
      </div>
    );
  }

  const accent = form.accent || "#4f46e5";

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:py-12" style={{ background: "linear-gradient(180deg,#f8fafc 0%,#eef2ff 100%)" }}>
      <div className="mx-auto w-full max-w-[680px]">
        <div className="mb-4 flex items-center gap-2 text-slate-600">
          <span className="grid h-8 w-8 place-items-center rounded-full text-white" style={{ background: accent }}>
            <Plane className="h-4 w-4" />
          </span>
          <span className="text-[12px] font-semibold uppercase tracking-[0.16em]">{form.companyName || "Travel desk"}</span>
        </div>

        <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.4)]">
          <div className="px-6 py-8 text-white sm:px-8" style={{ background: `linear-gradient(135deg, ${accent}, #0f172a)` }}>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]">{form.title}</h1>
            {form.description && <p className="mt-2 max-w-[520px] text-[14px] leading-relaxed text-white/85">{form.description}</p>}
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              Reply within one working day
            </p>
          </div>

          {success ? (
            <div className="px-6 py-12 text-center sm:px-8">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-xl font-semibold text-slate-900">Enquiry received</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">{success}</p>
              {reference && (
                <p className="mt-4 inline-block rounded-full bg-slate-100 px-4 py-1.5 text-xs font-semibold text-slate-700">
                  Reference: {reference}
                </p>
              )}
              <p className="mt-6 text-xs text-slate-400">You can close this page now.</p>
            </div>
          ) : (
            <form
              className="space-y-4 px-6 py-6 sm:px-8"
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              {/* Honeypot: real visitors never see or fill this. */}
              <input
                type="text"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute left-[-9999px] h-0 w-0 opacity-0"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                {form.fields.map((field) => {
                  const full = field.type === "textarea" || field.mapTo === "notes";
                  return (
                    <label key={field.id} className={full ? "block sm:col-span-2" : "block"}>
                      <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">
                        {field.label}
                        {field.required && <span className="ml-0.5 text-rose-500">*</span>}
                      </span>
                      {field.type === "textarea" ? (
                        <textarea
                          rows={3}
                          value={values[field.id] ?? ""}
                          onChange={(event) => setValue(field.id, event.target.value)}
                          placeholder={field.placeholder}
                          required={field.required}
                          className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5"
                        />
                      ) : field.type === "select" ? (
                        <select
                          value={values[field.id] ?? ""}
                          onChange={(event) => setValue(field.id, event.target.value)}
                          required={field.required}
                          className="h-10 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5"
                        >
                          <option value="">{field.placeholder || "Select an option"}</option>
                          {(field.options ?? []).map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type === "tel" ? "tel" : field.type}
                          value={values[field.id] ?? ""}
                          onChange={(event) => setValue(field.id, event.target.value)}
                          placeholder={field.placeholder}
                          required={field.required}
                          min={field.type === "number" ? 0 : undefined}
                          className="h-10 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5"
                        />
                      )}
                    </label>
                  );
                })}
              </div>

              {captcha && <div ref={captchaBox} className="flex justify-center" />}

              {error && (
                <p className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] text-sm font-semibold text-white transition disabled:opacity-70"
                style={{ background: accent }}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? "Sending…" : form.submitLabel || "Send my enquiry"}
              </button>
              <p className="text-center text-[11px] leading-relaxed text-slate-400">
                Your details are used only to plan this trip. We never sell or share them.
              </p>
            </form>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Powered by {form.companyName || "the travel desk"} · Secure enquiry form
        </p>
      </div>
    </div>
  );
}
