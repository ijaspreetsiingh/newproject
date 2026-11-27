/**
 * Website Builder — landing pages that actually publish.
 *
 * Flow:
 *   1. "New landing page" asks for a name and a template.
 *        · template selected → "Install in builder" or "Customer template (simple form)"
 *        · no template       → "Create landing page" (opens the blank canvas)
 *   2. Builder mode  → GrapesJS drag & drop. Drag the "Packages" block and a
 *      popup asks which active packages to show and which form opens inside
 *      the package details popup.
 *      Simple mode   → guided form: content fields, package order, popup form.
 *   3. Publish → `/w/<orgSlug>/<slug>` goes live.
 *
 * Pages live in the `crmWebsite` org dataset, so every teammate sees the same
 * list and the public endpoint can read it without a migration.
 */
import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Boxes,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  GripVertical,
  LayoutTemplate,
  Link2,
  Plus,
  Save,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Card, PageHeader, Pill, SearchBox, Stat, Stats } from "@/components/crm/kit";
import { useCurrentOrganization, usePersistentValue } from "@/lib/api/hooks";
import { slugify, type LeadForm } from "@/lib/forms";
import {
  newWebsitePage,
  pagePublicPath,
  uniqueSlug,
  type PageFormRef,
  type PageMode,
  type PagePackageView,
  type WebPackageRecord,
  type WebsitePage,
} from "@/lib/website";
import { WEB_PACKAGES, TOUR_PACKAGES } from "@/features/packages/data";
import type { TourPackage } from "@/features/packages/types";
import { LandingPageView } from "./landing";
import { BuilderCanvas } from "./canvas";
import { collectCanvasRefs } from "./render";
import {
  BLANK_TEMPLATE,
  WEBSITE_TEMPLATES,
  applyTemplateTokens,
  pageFromTemplate,
  templateById,
} from "./templates";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

function Label({ children }: { children: string }) {
  return (
    <label className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
      {children}
    </label>
  );
}

export function WebsiteBuilderTab() {
  const [pages, setPages] = usePersistentValue<WebsitePage[]>("/website", "pages", []);
  const [webPackages] = usePersistentValue<WebPackageRecord[]>(
    "/inventory",
    "webPackages",
    WEB_PACKAGES,
  );
  const [tourPackages] = usePersistentValue<TourPackage[]>(
    "/inventory",
    "tourPackages",
    TOUR_PACKAGES,
  );
  const [forms] = usePersistentValue<LeadForm[]>("/forms", "forms", []);

  const orgQuery = useCurrentOrganization();
  const orgSlug = String(orgQuery.data?.["slug"] ?? "");
  const companyName = String(orgQuery.data?.["name"] ?? "Your travel company");

  const [draft, setDraft] = useState<WebsitePage | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTemplate, setNewTemplate] = useState<string>("");
  const dragIndex = useRef<number | null>(null);
  // Guarded for SSR: the builder renders on the server before hydration.
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  /* Only published (= active) packages and published forms can go on a page. */
  const activePackages = useMemo(() => webPackages.filter((pkg) => pkg.published), [webPackages]);
  const liveForms = useMemo(() => forms.filter((form) => form.published), [forms]);

  const filteredPages = useMemo(
    () =>
      pages.filter(
        (page) =>
          !search ||
          `${page.name} ${page.slug} ${page.headline}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [pages, search],
  );

  const publishedCount = pages.filter((page) => page.published).length;

  /* ----------------------------- page actions --------------------------- */

  function openNewDialog() {
    if (!orgSlug) {
      toast.error("Workspace load ho raha hai — ek second baad try karein.");
      return;
    }
    setNewName(`Landing page ${pages.length + 1}`);
    setNewTemplate("");
    setNewOpen(true);
  }

  function createPage(templateId: string, mode: PageMode) {
    const template = templateById(templateId) ?? BLANK_TEMPLATE;
    const base = newWebsitePage(orgSlug, companyName);
    const name = newName.trim() || base.name;
    const withTemplate = pageFromTemplate(base, template);
    const page: WebsitePage = {
      ...withTemplate,
      name,
      slug: uniqueSlug(slugify(name), new Set(pages.map((entry) => entry.slug))),
      mode,
      html: mode === "builder" ? (withTemplate.html ?? "") : "",
      css: mode === "builder" ? (withTemplate.css ?? "") : "",
    };
    // A template's form slot starts empty; wire the first published form so the
    // page works immediately (the user can swap it from the canvas toolbar).
    if (mode === "builder" && liveForms[0] && page.html) {
      page.html = page.html.replace(
        '<div data-trevion="form"></div>',
        `<div data-trevion="form" data-form="${liveForms[0].slug}"></div>`,
      );
      page.contactFormSlugs = [liveForms[0].slug];
    }
    setDraft(page);
    setNewOpen(false);
    toast.success(
      mode === "builder"
        ? `${template.name} template canvas me install ho gaya`
        : `${template.name} template ke saath simple editor khul gaya`,
    );
  }

  function startEdit(page: WebsitePage) {
    setDraft({
      ...page,
      packageSlugs: [...page.packageSlugs],
      contactFormSlugs: [...page.contactFormSlugs],
    });
  }

  function patch(update: Partial<WebsitePage>) {
    setDraft((prev) => (prev ? { ...prev, ...update } : prev));
  }

  function commit(extra?: Partial<WebsitePage>, publish?: boolean): WebsitePage | null {
    if (!draft) return null;
    const merged: WebsitePage = { ...draft, ...extra };
    if (!merged.name.trim()) {
      toast.error("Page ka naam likhein.");
      return null;
    }
    const slug = slugify(merged.slug || merged.name);
    const clash = pages.some((page) => page.slug === slug && page.id !== merged.id);
    if (clash) {
      toast.error(`Slug "/w/${orgSlug}/${slug}" already kisi page ka hai.`);
      return null;
    }
    const final: WebsitePage = {
      ...merged,
      slug,
      orgSlug: merged.orgSlug || orgSlug,
      companyName: merged.companyName || companyName,
      published: publish ?? merged.published,
      updatedAt: new Date().toISOString(),
    };
    setPages((prev) =>
      prev.some((page) => page.id === final.id)
        ? prev.map((page) => (page.id === final.id ? final : page))
        : [final, ...prev],
    );
    setDraft(final);
    return final;
  }

  function saveDraft(publish?: boolean) {
    const final = commit(undefined, publish);
    if (!final) return;
    toast.success(final.published ? `"${final.name}" saved & live` : `"${final.name}" saved as draft`);
  }

  /** Keeps the page-level package/form lists in sync with the canvas blocks. */
  function canvasPatch(content: { html: string; css: string }): Partial<WebsitePage> {
    const refs = collectCanvasRefs(content.html);
    return {
      ...content,
      packageSlugs: refs.packageSlugs,
      contactFormSlugs: refs.formSlugs,
      packageFormSlug: refs.packageFormSlug ?? draft?.packageFormSlug ?? null,
    };
  }

  function saveCanvas(content: { html: string; css: string }) {
    const final = commit(canvasPatch(content));
    if (!final) return;
    toast.success(final.published ? `"${final.name}" updated — live` : `"${final.name}" saved as draft`);
  }

  function publishCanvas(content: { html: string; css: string }, published: boolean) {
    const final = commit(canvasPatch(content), published);
    if (!final) return;
    toast.success(
      published
        ? `"${final.name}" live hai — /w/${final.orgSlug}/${final.slug}`
        : `"${final.name}" unpublish ho gaya`,
    );
  }

  function switchToBuilder() {
    if (!draft) return;
    const template = templateById(draft.templateId) ?? BLANK_TEMPLATE;
    patch({
      mode: "builder",
      html: draft.html?.trim()
        ? draft.html
        : applyTemplateTokens(template.builder.html, companyName),
      css: draft.css?.trim()
        ? draft.css
        : `:root{--tw-accent:${draft.accent}}\n${template.builder.css}`,
    });
  }

  function removePage(page: WebsitePage) {
    if (!window.confirm(`"${page.name}" delete karein? Public link band ho jayega.`)) return;
    setPages((prev) => prev.filter((entry) => entry.id !== page.id));
    if (draft?.id === page.id) setDraft(null);
    toast.success(`"${page.name}" deleted`);
  }

  async function copyLink(page: WebsitePage) {
    const url = `${window.location.origin}${pagePublicPath(page)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Public link copied");
    } catch {
      toast.error(`Copy nahi hua — link: ${url}`);
    }
  }

  /* --------------------------- package picker --------------------------- */

  function selectedPackage(slug: string) {
    return activePackages.find((pkg) => pkg.slug === slug);
  }

  function addPackage(slug: string) {
    if (!draft || draft.packageSlugs.includes(slug)) return;
    patch({ packageSlugs: [...draft.packageSlugs, slug] });
  }

  function removePackage(slug: string) {
    if (!draft) return;
    patch({ packageSlugs: draft.packageSlugs.filter((entry) => entry !== slug) });
  }

  function reorderPackage(from: number, to: number) {
    if (!draft || from === to) return;
    const next = [...draft.packageSlugs];
    const [moved] = next.splice(from, 1);
    if (moved === undefined) return;
    next.splice(to, 0, moved);
    patch({ packageSlugs: next });
  }

  function addContactForm(slug: string) {
    if (!draft || !slug || draft.contactFormSlugs.includes(slug)) return;
    patch({ contactFormSlugs: [...draft.contactFormSlugs, slug] });
  }

  function removeContactForm(slug: string) {
    if (!draft) return;
    patch({ contactFormSlugs: draft.contactFormSlugs.filter((entry) => entry !== slug) });
  }

  /* ------------------------------- preview ------------------------------ */

  const previewPackages = useMemo<PagePackageView[]>(() => {
    if (!draft) return [];
    return draft.packageSlugs
      .map((slug) => activePackages.find((pkg) => pkg.slug === slug))
      .filter((pkg): pkg is WebPackageRecord => Boolean(pkg))
      .map((pkg) => {
        const tour = pkg.tourPackageId
          ? tourPackages.find((entry) => entry.id === pkg.tourPackageId)
          : undefined;
        return {
          ...pkg,
          ...(tour
            ? {
                tourName: tour.name,
                itinerary: tour.itinerary ?? [],
                inclusions: tour.inclusions ?? [],
                exclusions: tour.exclusions ?? [],
              }
            : {}),
        };
      });
  }, [draft, activePackages, tourPackages]);

  const previewForms = useMemo<PageFormRef[]>(() => {
    if (!draft) return [];
    const slugs = [
      ...(draft.packageFormSlug ? [draft.packageFormSlug] : []),
      ...draft.contactFormSlugs,
    ];
    return slugs
      .map((slug) => liveForms.find((form) => form.slug === slug))
      .filter((form): form is LeadForm => Boolean(form))
      .map((form) => ({ slug: form.slug, title: form.title, description: form.description }));
  }, [draft, liveForms]);

  /* ------------------------------ builder ------------------------------- */

  if (draft && draft.mode === "builder") {
    return (
      <BuilderCanvas
        page={draft}
        packages={activePackages}
        forms={liveForms}
        companyName={companyName}
        onSave={saveCanvas}
        onPublish={publishCanvas}
        onBack={() => setDraft(null)}
      />
    );
  }

  /* -------------------------------- list -------------------------------- */

  if (!draft) {
    return (
      <div>
        <PageHeader
          title="Website builder"
          subtitle="Templates install karein ya khaali canvas se shuru karein, packages drag & drop karein, popup form jodiye — publish karte hi public link live ho jaata hai."
          actions={
            <button
              onClick={openNewDialog}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> New landing page
            </button>
          }
        />

        <Stats cols={4}>
          <Stat label="Landing pages" value={pages.length} tone="blue" sub="Is workspace me" icon={<Globe className="h-4 w-4" />} />
          <Stat label="Live" value={publishedCount} tone="green" sub="Public links" icon={<Check className="h-4 w-4" />} />
          <Stat label="Active packages" value={activePackages.length} tone="violet" sub="Web Packages me published" icon={<Boxes className="h-4 w-4" />} />
          <Stat label="Live forms" value={liveForms.length} tone="orange" sub="Form Builder se" icon={<Link2 className="h-4 w-4" />} />
        </Stats>

        <div className="mb-5 grid gap-2 rounded-[16px] border border-border/70 bg-card p-4 text-[12.5px] text-muted-foreground sm:grid-cols-3">
          <p><span className="font-semibold text-foreground">1.</span> Packages → Web Packages me package bana kar "Publish" karein.</p>
          <p><span className="font-semibold text-foreground">2.</span> Template install karein, phir canvas par drag &amp; drop se design karein.</p>
          <p><span className="font-semibold text-foreground">3.</span> Packages block drop karte hi popup form chunein aur publish karein.</p>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <SearchBox placeholder="Search pages…" value={search} onChange={setSearch} />
        </div>

        {filteredPages.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-border bg-card p-10 text-center">
            <LayoutTemplate className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">Abhi koi landing page nahi hai</p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              "New landing page" se shuru karein — template install karein ya khaali canvas se banayein.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredPages.map((page) => (
              <div
                key={page.id}
                className="flex flex-wrap items-center gap-3 rounded-[18px] border border-border/70 bg-card p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold">{page.name}</p>
                    {page.published ? <Pill tone="green">Live</Pill> : <Pill tone="gray">Draft</Pill>}
                    <Pill tone="blue">{page.mode === "builder" ? "Drag & drop" : "Simple"}</Pill>
                  </div>
                  <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                    /w/{page.orgSlug}/{page.slug} · {page.packageSlugs.length} packages ·{" "}
                    {page.packageFormSlug ? "popup form set" : "no popup form"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => startEdit(page)}
                    className="rounded-full border border-border px-3 py-1.5 text-[12px] font-medium hover:bg-muted"
                  >
                    {page.mode === "builder" ? "Edit in builder" : "Edit"}
                  </button>
                  <button
                    onClick={() => void copyLink(page)}
                    className="rounded-full border border-border px-3 py-1.5 text-[12px] font-medium hover:bg-muted"
                  >
                    Copy link
                  </button>
                  {page.published && (
                    <a
                      href={pagePublicPath(page)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-border px-3 py-1.5 text-[12px] font-medium hover:bg-muted"
                    >
                      Open
                    </a>
                  )}
                  <button
                    onClick={() => removePage(page)}
                    className="rounded-full border border-border px-3 py-1.5 text-[12px] font-medium text-destructive hover:bg-destructive/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {newOpen && (
          <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/60 p-4">
            <div className="mx-auto my-8 w-full max-w-3xl rounded-2xl border border-border bg-card shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <p className="text-[15px] font-semibold">New landing page</p>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Naam dijiye, template chunein — phir builder me install karein ya simple form se bharein.
                  </p>
                </div>
                <button
                  onClick={() => setNewOpen(false)}
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-5 py-4">
                <Label>Page name</Label>
                <input
                  autoFocus
                  className={inputCls}
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="Goa summer campaign"
                />
                <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                  URL: /w/{orgSlug || "org"}/{slugify(newName) || "page"}
                </p>

                <p className="mb-2 mt-5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                  Template (optional)
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {WEBSITE_TEMPLATES.map((template) => {
                    const active = newTemplate === template.id;
                    return (
                      <button
                        key={template.id}
                        onClick={() => setNewTemplate(active ? "" : template.id)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-primary/60 bg-primary/5 ring-2 ring-primary/15"
                            : "border-border hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-9 w-9 shrink-0 rounded-lg border border-border/60"
                            style={{
                              background: `linear-gradient(135deg, ${template.swatch[0]} 0%, ${template.swatch[1]} 100%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-semibold">{template.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {template.tagline}
                            </p>
                          </div>
                          {active && (
                            <span className="ml-auto grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
                          {template.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-4">
                <button
                  onClick={() => setNewOpen(false)}
                  className="rounded-full border border-border px-4 py-2 text-[12.5px] font-medium hover:bg-muted"
                >
                  Cancel
                </button>
                {newTemplate ? (
                  <>
                    <button
                      onClick={() => createPage(newTemplate, "simple")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-[12.5px] font-medium hover:bg-muted"
                    >
                      <LayoutTemplate className="h-3.5 w-3.5" /> Customer template — simple
                    </button>
                    <button
                      onClick={() => createPage(newTemplate, "builder")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                      <Wand2 className="h-3.5 w-3.5" /> Customer template — in builder
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => createPage("blank", "builder")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create landing page
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* -------------------------------- editor ------------------------------- */

  const takenSlugs = new Set(
    pages.filter((page) => page.id !== draft.id).map((page) => page.slug),
  );
  const availablePackages = activePackages.filter(
    (pkg) => !draft.packageSlugs.includes(pkg.slug),
  );
  const availableForms = liveForms.filter(
    (form) => form.slug !== draft.packageFormSlug && !draft.contactFormSlugs.includes(form.slug),
  );

  return (
    <div>
      <PageHeader
        title={draft.name || "New landing page"}
        subtitle={`Public link: ${orgSlug ? `/w/${orgSlug}/${draft.slug || "your-page"}` : "workspace load ho raha hai"} — publish karne par live hoga.`}
        actions={
          <>
            <button
              onClick={() => setDraft(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" /> Pages
            </button>
            <button
              onClick={switchToBuilder}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted"
            >
              <Wand2 className="h-4 w-4" /> Open in builder
            </button>
            <button
              onClick={() => setPreviewOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted"
            >
              <Eye className="h-4 w-4" /> Preview
            </button>
            <button
              onClick={() => saveDraft()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Save className="h-4 w-4" /> Save
            </button>
          </>
        }
      />

      <div className="grid gap-5">
        <Card title="1. Page basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Page name (internal)</Label>
              <input
                className={inputCls}
                value={draft.name}
                onChange={(event) => patch({ name: event.target.value })}
                placeholder="Goa summer campaign"
              />
            </div>
            <div>
              <Label>URL slug</Label>
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 rounded-lg bg-muted px-2 py-2 text-[11.5px] text-muted-foreground">
                  /w/{orgSlug || "org"}/
                </span>
                <input
                  className={inputCls}
                  value={draft.slug}
                  onChange={(event) => patch({ slug: event.target.value })}
                  placeholder="goa-summer"
                />
              </div>
              {takenSlugs.has(slugify(draft.slug)) && (
                <p className="mt-1 text-[11.5px] text-destructive">
                  Ye slug already use me hai — koi aur naam rakhein.
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <Label>Headline (hero title)</Label>
              <input
                className={inputCls}
                value={draft.headline}
                onChange={(event) => patch({ headline: event.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Sub-headline</Label>
              <textarea
                className={`${inputCls} min-h-[70px]`}
                value={draft.subheadline}
                onChange={(event) => patch({ subheadline: event.target.value })}
              />
            </div>
            <div>
              <Label>Hero image URL (optional)</Label>
              <input
                className={inputCls}
                value={draft.heroImage}
                onChange={(event) => patch({ heroImage: event.target.value })}
                placeholder="https://images.unsplash.com/…"
              />
            </div>
            <div>
              <Label>Brand colour</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draft.accent}
                  onChange={(event) => patch({ accent: event.target.value })}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-border bg-background p-1"
                />
                <input
                  className={inputCls}
                  value={draft.accent}
                  onChange={(event) => patch({ accent: event.target.value })}
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label>About section (optional)</Label>
              <textarea
                className={`${inputCls} min-h-[90px]`}
                value={draft.about}
                onChange={(event) => patch({ about: event.target.value })}
                placeholder="Company intro, years in business, specialities…"
              />
            </div>
          </div>
        </Card>

        <Card
          title={`2. Packages on this page (${draft.packageSlugs.length})`}
          actions={
            <span className="text-[11.5px] text-muted-foreground">
              Drag karke order badlein
            </span>
          }
        >
          {activePackages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-[12.5px] text-muted-foreground">
              Koi active web package nahi hai. Pehle Packages → Web Packages me package banayein
              aur "Publish" karein — phir wo yahan list hoga.
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
              <div>
                {draft.packageSlugs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-[12.5px] text-muted-foreground">
                    Right side se packages add karein — jo order yahan dikhega, wahi website par
                    dikhega.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {draft.packageSlugs.map((slug, index) => {
                      const pkg = selectedPackage(slug);
                      return (
                        <li
                          key={slug}
                          draggable
                          onDragStart={() => {
                            dragIndex.current = index;
                          }}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={() => {
                            if (dragIndex.current !== null) {
                              reorderPackage(dragIndex.current, index);
                              dragIndex.current = null;
                            }
                          }}
                          className="flex cursor-grab items-center gap-3 rounded-xl border border-border/80 bg-background px-3 py-2.5 active:cursor-grabbing"
                        >
                          <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-medium">
                              {pkg?.name ?? `${slug} (deleted)`}
                            </p>
                            <p className="truncate text-[11.5px] text-muted-foreground">
                              {pkg ? `${pkg.destination} · ${pkg.duration} · ₹${pkg.price.toLocaleString("en-IN")}` : "Ye package ab active nahi hai"}
                            </p>
                          </div>
                          <button
                            onClick={() => removePackage(slug)}
                            className="rounded-full p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Remove package"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                  Active packages ({availablePackages.length})
                </p>
                {availablePackages.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">Sab packages add ho chuke hain.</p>
                ) : (
                  <ul className="max-h-[260px] space-y-1.5 overflow-y-auto">
                    {availablePackages.map((pkg) => (
                      <li key={pkg.slug}>
                        <button
                          onClick={() => addPackage(pkg.slug)}
                          className="flex w-full items-center gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-2 text-left text-[12px] hover:border-primary/40"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="min-w-0 flex-1 truncate">{pkg.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </Card>

        <Card title="3. Enquiry forms">
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <Label>Package popup form (sirf ek)</Label>
              <select
                className={inputCls}
                value={draft.packageFormSlug ?? ""}
                onChange={(event) => patch({ packageFormSlug: event.target.value || null })}
              >
                <option value="">No form</option>
                {liveForms.map((form) => (
                  <option key={form.id} value={form.slug}>
                    {form.title} — /{form.slug}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                Har package ke details popup ke andar yahi form dikhega. Ek page par sirf ek form
                set hota hai — taaki enquiry kis package se aayi, wo clear rahe.
              </p>
              {liveForms.length === 0 && (
                <p className="mt-1.5 text-[11.5px] text-warning">
                  Koi live form nahi hai — Form Builder me form publish karein.
                </p>
              )}
            </div>

            <div>
              <Label>{`Contact section forms (${draft.contactFormSlugs.length})`}</Label>
              <div className="flex flex-wrap gap-1.5">
                {draft.contactFormSlugs.map((slug) => {
                  const form = liveForms.find((entry) => entry.slug === slug);
                  return (
                    <span
                      key={slug}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11.5px]"
                    >
                      {form?.title ?? slug}
                      <button
                        onClick={() => removeContactForm(slug)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove form"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
              <select
                className={`${inputCls} mt-2`}
                value=""
                onChange={(event) => addContactForm(event.target.value)}
              >
                <option value="">+ Add form to contact section</option>
                {availableForms.map((form) => (
                  <option key={form.id} value={form.slug}>
                    {form.title}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                Yahan jitne chahe forms laga sakte hain (jaise general enquiry, visa help, corporate
                travel) — page par har form alag block me dikhta hai.
              </p>
            </div>
          </div>
        </Card>

        <Card title="4. Publish">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-medium">
                {draft.published ? "Page live hai" : "Page draft me hai"}
              </p>
              <p className="mt-0.5 break-all text-[11.5px] text-muted-foreground">
                {orgSlug ? `${origin}/w/${orgSlug}/${draft.slug || "your-page"}` : "Public URL workspace load hone par banega"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {draft.published && (
                <button
                  onClick={() => void copyLink(draft)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy link
                </button>
              )}
              {draft.published && (
                <a
                  href={pagePublicPath(draft)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open
                </a>
              )}
              {draft.published ? (
                <button
                  onClick={() => saveDraft(false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[12.5px] font-medium hover:bg-muted"
                >
                  Unpublish
                </button>
              ) : (
                <button
                  onClick={() => saveDraft(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Globe className="h-3.5 w-3.5" /> Save & publish
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {previewOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur">
            <p className="text-[12.5px] font-medium text-slate-600">
              Preview — {draft.name} {draft.published ? "(live)" : "(draft)"}
            </p>
            <button
              onClick={() => setPreviewOpen(false)}
              className="rounded-full border border-slate-300 px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Close preview
            </button>
          </div>
          <LandingPageView
            page={draft}
            packages={previewPackages}
            forms={previewForms}
            companyName={companyName}
          />
        </div>
      )}
    </div>
  );
}
