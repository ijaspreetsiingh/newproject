/**
 * Guided setup for a new workspace.
 *
 * Four steps, each one writing to the same store the rest of the product uses,
 * so nothing here is sample data:
 *   1. Agency profile  → organisation record (name, support email, phone, brand)
 *   2. First package   → `/inventory` · `webPackages`, published
 *   3. First form      → `/forms` · `forms`, published
 *   4. Publish a page  → `/website` · `pages`, built from a template with the
 *                        package and form wired in and published
 *
 * Progress is derived from the live data (a step is done when the workspace
 * actually has a profile / published package / published form / live page), so
 * the wizard stays honest if someone completes a step from another screen.
 */
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  Building2,
  Check,
  ClipboardList,
  Copy,
  ExternalLink,
  Globe,
  Rocket,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Card, PageHeader, Pill } from "@/components/crm/kit";
import { useCurrentOrganization, usePersistentValue, useUpdateOrganization } from "@/lib/api/hooks";
import { newForm, slugify, type LeadForm } from "@/lib/forms";
import {
  newWebsitePage,
  pagePublicPath,
  uniqueSlug,
  type WebPackageRecord,
  type WebsitePage,
} from "@/lib/website";
import { WEB_PACKAGES } from "@/features/packages/data";
import { BLANK_TEMPLATE, WEBSITE_TEMPLATES, pageFromTemplate, templateById } from "@/features/website/templates";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

function Label({ children }: { children: string }) {
  return (
    <label className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
      {children}
    </label>
  );
}

const primaryBtn =
  "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtn =
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted";

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Link copied");
  } catch {
    toast.error(`Copy nahi hua — link: ${value}`);
  }
}

type StepKey = "profile" | "package" | "form" | "page";

const STEP_META: { key: StepKey; title: string; hint: string; icon: typeof Building2 }[] = [
  { key: "profile", title: "Agency profile", hint: "Name, support email and brand colour", icon: Building2 },
  { key: "package", title: "First package", hint: "What you sell, with a price", icon: Boxes },
  { key: "form", title: "First enquiry form", hint: "Where enquiries land as leads", icon: ClipboardList },
  { key: "page", title: "Publish a page", hint: "Package + form on a public link", icon: Globe },
];

export function OnboardingWizard() {
  const orgQuery = useCurrentOrganization();
  const updateOrganization = useUpdateOrganization();

  const [packages, setPackages] = usePersistentValue<WebPackageRecord[]>(
    "/inventory",
    "webPackages",
    WEB_PACKAGES,
  );
  const [forms, setForms] = usePersistentValue<LeadForm[]>("/forms", "forms", []);
  const [pages, setPages] = usePersistentValue<WebsitePage[]>("/website", "pages", []);

  const org = orgQuery.data ?? {};
  const orgSlug = String(org["slug"] ?? "");
  const companyName = String(org["name"] ?? "Your travel company");

  const livePackages = useMemo(() => packages.filter((pkg) => pkg.published), [packages]);
  const liveForms = useMemo(() => forms.filter((form) => form.published), [forms]);
  const livePages = useMemo(() => pages.filter((page) => page.published), [pages]);

  const done: Record<StepKey, boolean> = {
    profile: Boolean(String(org["name"] ?? "").trim() && String(org["supportEmail"] ?? "").trim()),
    package: livePackages.length > 0,
    form: liveForms.length > 0,
    page: livePages.length > 0,
  };

  const firstPending = STEP_META.findIndex((step) => !done[step.key]);
  const [step, setStep] = useState<number | null>(null);
  const active = step ?? (firstPending === -1 ? STEP_META.length - 1 : firstPending);
  const completed = STEP_META.filter((entry) => done[entry.key]).length;
  const allDone = completed === STEP_META.length;

  function goNext() {
    setStep(Math.min(STEP_META.length - 1, active + 1));
  }

  if (orgQuery.isError) {
    return (
      <div>
        <PageHeader title="Setup wizard" subtitle="Guided setup for this workspace." />
        <p role="alert" className="text-sm text-destructive">
          Workspace profile load nahi hua:{" "}
          {orgQuery.error instanceof Error ? orgQuery.error.message : "please try again."}
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Setup wizard"
        subtitle="Char steps me workspace live: agency profile, pehla package, pehla enquiry form aur ek published landing page — sab real data ke saath."
        actions={
          <Link to="/workflows" className={ghostBtn}>
            <Sparkles className="h-3.5 w-3.5" /> Website builder
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card px-4 py-3 text-[12.5px]">
        <Rocket className="h-4 w-4 text-primary" />
        <span className="font-semibold">
          {completed}/{STEP_META.length} steps complete
        </span>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(completed / STEP_META.length) * 100}%` }}
          />
        </div>
        {allDone ? (
          <Pill tone="green">Workspace ready</Pill>
        ) : (
          <span className="text-muted-foreground">Baaki steps neeche se complete karein.</span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="grid gap-1.5 self-start rounded-[20px] border border-border/70 bg-card p-2.5">
          {STEP_META.map((entry, index) => {
            const isDone = done[entry.key];
            const isActive = index === active;
            const Icon = entry.icon;
            return (
              <button
                key={entry.key}
                onClick={() => setStep(index)}
                className={`flex items-start gap-2.5 rounded-[14px] px-2.5 py-2.5 text-left transition-colors ${
                  isActive ? "bg-accent/70" : "hover:bg-muted/60"
                }`}
              >
                <span
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                    isDone
                      ? "bg-success-soft text-success"
                      : isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    {entry.title}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-muted-foreground">
                    {isDone ? "Done" : entry.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </aside>

        <section className="min-w-0">
          {active === 0 && (
            <ProfileStep
              org={org}
              busy={updateOrganization.isPending}
              onSave={async (values) => {
                try {
                  await updateOrganization.mutateAsync(values);
                  toast.success("Agency profile saved");
                  goNext();
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Profile save nahi hua");
                }
              }}
            />
          )}

          {active === 1 && (
            <PackageStep
              liveCount={livePackages.length}
              existing={livePackages}
              onCreate={(record) => {
                setPackages((current) => [record, ...current]);
                setStep(2);
              }}
            />
          )}

          {active === 2 && (
            <FormStep
              liveCount={liveForms.length}
              existing={liveForms}
              orgSlug={orgSlug}
              companyName={companyName}
              forms={forms}
              onCreate={(form) => {
                setForms((current) => [...current, form]);
                setStep(3);
              }}
            />
          )}

          {active === 3 && (
            <PageStep
              orgSlug={orgSlug}
              companyName={companyName}
              packages={livePackages}
              forms={liveForms}
              pages={pages}
              livePages={livePages}
              onCreate={(page) => setPages((current) => [page, ...current])}
            />
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              onClick={() => setStep(Math.max(0, active - 1))}
              disabled={active === 0}
              className={`${ghostBtn} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Back
            </button>
            {active < STEP_META.length - 1 ? (
              <button onClick={goNext} className={ghostBtn}>
                Skip for now <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link to="/leads" className={ghostBtn}>
                Go to Leads <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------ step 1 --------------------------------- */

function ProfileStep({
  org,
  busy,
  onSave,
}: {
  org: Record<string, unknown>;
  busy: boolean;
  onSave: (values: Record<string, string>) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [brandColor, setBrandColor] = useState("#0f766e");
  const [ready, setReady] = useState(false);

  /* Prefill once the workspace profile arrives, never overwrite typing. */
  useEffect(() => {
    if (ready || !org["name"]) return;
    setName(String(org["name"] ?? ""));
    setSupportEmail(String(org["supportEmail"] ?? ""));
    setPhone(String(org["phone"] ?? ""));
    setBrandColor(String(org["brandColor"] ?? "#0f766e"));
    setReady(true);
  }, [org, ready]);

  const submit = async () => {
    if (name.trim().length < 2) {
      toast.error("Agency ka naam likhein");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(supportEmail.trim())) {
      toast.error("Valid support email dijiye");
      return;
    }
    await onSave({
      name: name.trim(),
      supportEmail: supportEmail.trim(),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      brandColor,
    });
  };

  return (
    <Card title="1. Agency profile" actions={<Pill tone="blue">Settings → Company</Pill>}>
      <p className="mb-4 text-[12.5px] leading-relaxed text-muted-foreground">
        Ye details quotes, vouchers, public forms aur landing pages par dikhti hain. Support email
        wahi rakhein jahan client ke replies aate hain.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Agency name</Label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Horizon Travels" />
        </div>
        <div>
          <Label>Support email</Label>
          <input
            className={inputCls}
            value={supportEmail}
            onChange={(e) => setSupportEmail(e.target.value)}
            placeholder="hello@youragency.com"
          />
        </div>
        <div>
          <Label>Phone (optional)</Label>
          <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
        </div>
        <div>
          <Label>Brand colour</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={brandColor}
              onChange={(e) => setBrandColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded-lg border border-border bg-background p-1"
            />
            <input className={inputCls} value={brandColor} onChange={(e) => setBrandColor(e.target.value)} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">
          Workspace slug: <span className="font-medium text-foreground">{String(org["slug"] ?? "—")}</span>
        </p>
        <button onClick={() => void submit()} disabled={busy} className={primaryBtn}>
          {busy ? "Saving…" : "Save profile"} <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------ step 2 --------------------------------- */

function PackageStep({
  liveCount,
  existing,
  onCreate,
}: {
  liveCount: number;
  existing: WebPackageRecord[];
  onCreate: (record: WebPackageRecord) => void;
}) {
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [duration, setDuration] = useState("");
  const [price, setPrice] = useState("");
  const [summary, setSummary] = useState("");

  const submit = () => {
    const amount = Number(price);
    if (name.trim().length < 2) {
      toast.error("Package ka naam likhein");
      return;
    }
    if (!destination.trim()) {
      toast.error("Destination likhein");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Valid price dijiye");
      return;
    }
    const taken = new Set(existing.map((pkg) => pkg.slug));
    onCreate({
      id: existing.reduce((max, pkg) => Math.max(max, pkg.id), 0) + 1,
      name: name.trim(),
      destination: destination.trim(),
      duration: duration.trim() || "4N/5D",
      price: Math.round(amount),
      slug: uniqueSlug(slugify(name), taken),
      summary: summary.trim() || `${destination.trim()} package curated by our travel desk`,
      rating: 0,
      featured: false,
      published: true,
      highlights: [],
      tourPackageId: null,
    });
    toast.success("Package published — ab landing page par dikhega");
  };

  return (
    <Card
      title="2. Pehla package"
      actions={<Pill tone={liveCount > 0 ? "green" : "gray"}>{liveCount} live</Pill>}
    >
      <p className="mb-4 text-[12.5px] leading-relaxed text-muted-foreground">
        Published package hi website builder me drag &amp; drop ke liye milta hai. Price indicative
        rakhein — final quote aapke desk se jaata hai.
      </p>

      {existing.length > 0 && (
        <ul className="mb-4 space-y-1.5">
          {existing.slice(0, 4).map((pkg) => (
            <li
              key={pkg.slug}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/20 px-3 py-2 text-[12.5px]"
            >
              <span className="font-medium">{pkg.name}</span>
              <span className="text-muted-foreground">
                {pkg.destination} · {pkg.duration} · ₹{pkg.price.toLocaleString("en-IN")}
              </span>
              <Pill tone="green">Live</Pill>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Package name</Label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Goa Beach Escape" />
        </div>
        <div>
          <Label>Destination</Label>
          <input
            className={inputCls}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Goa"
          />
        </div>
        <div>
          <Label>Duration</Label>
          <input className={inputCls} value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="4N/5D" />
        </div>
        <div>
          <Label>Price per person (₹)</Label>
          <input
            className={inputCls}
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="24999"
            inputMode="numeric"
          />
        </div>
        <div className="sm:col-span-2">
          <Label>One-line summary (optional)</Label>
          <textarea
            className={`${inputCls} min-h-[70px]`}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Beach resort stay with North & South Goa tours"
          />
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button onClick={submit} className={primaryBtn}>
          Publish package <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------ step 3 --------------------------------- */

function FormStep({
  liveCount,
  existing,
  orgSlug,
  companyName,
  forms,
  onCreate,
}: {
  liveCount: number;
  existing: LeadForm[];
  orgSlug: string;
  companyName: string;
  forms: LeadForm[];
  onCreate: (form: LeadForm) => void;
}) {
  const [name, setName] = useState("Website enquiry form");
  const [title, setTitle] = useState("Plan your next trip with us");
  const [description, setDescription] = useState(
    "Tell us where you want to go and our travel consultant will send a personalised plan within one working day.",
  );

  const submit = () => {
    if (!orgSlug) {
      toast.error("Workspace slug load nahi hua — ek second baad try karein");
      return;
    }
    if (name.trim().length < 2) {
      toast.error("Form ka naam likhein");
      return;
    }
    const form = newForm(orgSlug, companyName);
    const taken = new Set(forms.map((entry) => entry.slug));
    let slug = form.slug;
    let counter = 2;
    while (taken.has(slug)) {
      slug = `${form.slug}-${counter}`;
      counter += 1;
    }
    onCreate({
      ...form,
      name: name.trim(),
      slug,
      title: title.trim() || form.title,
      description: description.trim() || form.description,
      published: true,
    });
    toast.success("Form live hai — submissions seedha Leads me aayengi");
  };

  return (
    <Card title="3. Pehla enquiry form" actions={<Pill tone={liveCount > 0 ? "green" : "gray"}>{liveCount} live</Pill>}>
      <p className="mb-4 text-[12.5px] leading-relaxed text-muted-foreground">
        Form name, email, phone, destination, travellers, budget aur notes poochta hai — har
        submission ek real lead ban jata hai. Baad me Form Builder se questions badal sakte hain.
      </p>

      {existing.length > 0 && (
        <ul className="mb-4 space-y-1.5">
          {existing.slice(0, 4).map((form) => (
            <li
              key={form.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/20 px-3 py-2 text-[12.5px]"
            >
              <span className="font-medium">{form.name}</span>
              <span className="break-all text-muted-foreground">/f/{form.orgSlug}/{form.slug}</span>
              <Pill tone="green">Live</Pill>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-4">
        <div>
          <Label>Form name (internal)</Label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Heading shown to visitors</Label>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <Label>Intro text</Label>
          <textarea
            className={`${inputCls} min-h-[80px]`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button onClick={submit} className={primaryBtn}>
          Publish form <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------ step 4 --------------------------------- */

function PageStep({
  orgSlug,
  companyName,
  packages,
  forms,
  pages,
  livePages,
  onCreate,
}: {
  orgSlug: string;
  companyName: string;
  packages: WebPackageRecord[];
  forms: LeadForm[];
  pages: WebsitePage[];
  livePages: WebsitePage[];
  onCreate: (page: WebsitePage) => void;
}) {
  const [name, setName] = useState("Home");
  const [templateId, setTemplateId] = useState(WEBSITE_TEMPLATES[0]?.id ?? "blank");
  const [packageSlug, setPackageSlug] = useState(packages[0]?.slug ?? "");
  const [formSlug, setFormSlug] = useState(forms[0]?.slug ?? "");
  const [created, setCreated] = useState<WebsitePage | null>(null);

  const blocked = packages.length === 0 || forms.length === 0;
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const submit = () => {
    if (blocked) {
      toast.error("Pehle ek published package aur ek published form chahiye");
      return;
    }
    if (!orgSlug) {
      toast.error("Workspace slug load nahi hua — ek second baad try karein");
      return;
    }
    if (name.trim().length < 2) {
      toast.error("Page ka naam likhein");
      return;
    }
    const template = templateById(templateId) ?? BLANK_TEMPLATE;
    const base = newWebsitePage(orgSlug, companyName);
    const withTemplate = pageFromTemplate(base, template);
    const page: WebsitePage = {
      ...withTemplate,
      name: name.trim(),
      slug: uniqueSlug(slugify(name), new Set(pages.map((entry) => entry.slug))),
      mode: "simple",
      html: "",
      css: "",
      packageSlugs: packageSlug ? [packageSlug] : [],
      packageFormSlug: formSlug || null,
      contactFormSlugs: formSlug ? [formSlug] : [],
      published: true,
      updatedAt: new Date().toISOString(),
    };
    onCreate(page);
    setCreated(page);
    toast.success("Landing page live hai");
  };

  const livePage = created ?? livePages[0] ?? null;
  const liveUrl = livePage ? `${origin}${pagePublicPath(livePage)}` : "";

  return (
    <Card title="4. Landing page publish" actions={<Pill tone={livePage ? "green" : "gray"}>{livePage ? "Live" : "Not published"}</Pill>}>
      {blocked ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-[12.5px] text-muted-foreground">
          Page banane ke liye ek published package ({packages.length}) aur ek published form (
          {forms.length}) chahiye. Upar ke do steps complete karein.
        </div>
      ) : (
        <>
          <p className="mb-4 text-[12.5px] leading-relaxed text-muted-foreground">
            Template chunein — page par aapka package dikhega, package details popup me form khulega,
            aur publish karte hi public link live ho jayega.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Page name</Label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                URL: /w/{orgSlug || "org"}/{slugify(name) || "page"}
              </p>
            </div>
            <div>
              <Label>Package</Label>
              <select className={inputCls} value={packageSlug} onChange={(e) => setPackageSlug(e.target.value)}>
                {packages.map((pkg) => (
                  <option key={pkg.slug} value={pkg.slug}>
                    {pkg.name} — ₹{pkg.price.toLocaleString("en-IN")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Popup form</Label>
              <select className={inputCls} value={formSlug} onChange={(e) => setFormSlug(e.target.value)}>
                <option value="">No form</option>
                {forms.map((form) => (
                  <option key={form.id} value={form.slug}>
                    {form.name} — /{form.slug}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="mb-2 mt-4 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
            Template
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {WEBSITE_TEMPLATES.map((template) => {
              const isActive = templateId === template.id;
              return (
                <button
                  key={template.id}
                  onClick={() => setTemplateId(template.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    isActive ? "border-primary/60 bg-primary/5 ring-2 ring-primary/15" : "border-border hover:border-primary/40"
                  }`}
                >
                  <span
                    className="block h-8 w-full rounded-lg border border-border/60"
                    style={{
                      background: `linear-gradient(135deg, ${template.swatch[0]} 0%, ${template.swatch[1]} 100%)`,
                    }}
                  />
                  <span className="mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold">
                    {template.name}
                    {isActive && <Check className="h-3.5 w-3.5 text-primary" />}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{template.tagline}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <button onClick={submit} className={primaryBtn}>
              <Globe className="h-3.5 w-3.5" /> {created ? "Create another page" : "Publish landing page"}
            </button>
          </div>

          {livePage && (
            <div className="mt-4 rounded-xl border border-success/30 bg-success-soft/40 p-3">
              <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
                <Check className="h-3.5 w-3.5 text-success" /> Page live hai
              </p>
              <p className="mt-1 break-all text-[12px] text-muted-foreground">{liveUrl}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={() => void copyText(liveUrl)} className={ghostBtn}>
                  <Copy className="h-3.5 w-3.5" /> Copy link
                </button>
                <a href={pagePublicPath(livePage)} target="_blank" rel="noreferrer" className={ghostBtn}>
                  <ExternalLink className="h-3.5 w-3.5" /> Open page
                </a>
                <Link to="/workflows" className={ghostBtn}>
                  <Sparkles className="h-3.5 w-3.5" /> Edit in website builder
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
