/**
 * Renders a drag & drop (GrapesJS) landing page into HTML + CSS.
 *
 * The canvas stores normal HTML/CSS plus two placeholder elements:
 *   <div data-trevion="packages" data-slugs="a,b" data-form="enquiry"></div>
 *   <div data-trevion="form" data-form="enquiry"></div>
 *
 * Placeholders are replaced here with live package cards / the hosted enquiry
 * form, so prices, itinerary and forms stay in sync with the CRM instead of
 * being frozen as text when the page was designed.
 */
import {
  formatInr,
  type PageFormRef,
  type PagePackageView,
  type WebsitePage,
} from "@/lib/website";

const ICON = {
  pin: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  star: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9Z"/></svg>`,
};

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string,
  );
}

export const SITE_BASE_CSS = `
:root{--tw-accent:#0f766e;--tw-ink:#0f172a;--tw-muted:#5c6b7a;--tw-line:#e6eaf0;--tw-soft:#f6f8fb;--tw-radius:18px}
*,*::before,*::after{box-sizing:border-box}
.tw-page{margin:0;background:#fff;color:var(--tw-ink);font-family:Inter,"Segoe UI",Roboto,system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.6}
.tw-page h1,.tw-page h2,.tw-page h3,.tw-page h4,.tw-page p{margin:0}
.tw-page img{display:block;max-width:100%}
.tw-page a{color:inherit;text-decoration:none}
.tw-page ul,.tw-page ol{margin:0;padding:0;list-style:none}
.tw-wrap{max-width:1160px;margin:0 auto;padding:0 24px}
.tw-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 20px;border:0;border-radius:999px;background:var(--tw-accent);color:#fff;font:inherit;font-size:14px;font-weight:600;line-height:1.2;cursor:pointer;text-decoration:none;transition:transform .18s ease,opacity .18s ease,box-shadow .18s ease}
.tw-btn:hover{opacity:.92;transform:translateY(-1px)}
.tw-btn-ghost{background:#fff;color:var(--tw-ink);border:1px solid var(--tw-line)}
.tw-eyebrow{font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--tw-accent)}
.tw-sec-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px;margin-bottom:34px}
.tw-sec-head h2{font-size:32px;line-height:1.15;letter-spacing:-.02em;font-weight:700;margin-top:8px}
.tw-sec-sub{max-width:460px;font-size:14.5px;color:var(--tw-muted)}
.tw-packages{padding:84px 0}
.tw-grid{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(272px,1fr))}
.tw-card{display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--tw-line);border-radius:var(--tw-radius);background:#fff;box-shadow:0 1px 2px rgba(15,23,42,.06);transition:transform .2s ease,box-shadow .2s ease}
.tw-card:hover{transform:translateY(-3px);box-shadow:0 18px 38px rgba(15,23,42,.12)}
.tw-card-top{position:relative;display:flex;align-items:flex-end;min-height:132px;padding:16px;background:linear-gradient(135deg,var(--tw-accent) 0%,#0f172a 100%)}
.tw-card-dest{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:500;color:rgba(255,255,255,.92)}
.tw-tag{position:absolute;right:14px;top:14px;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.94);color:#0f172a;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.tw-card-body{display:flex;flex:1;flex-direction:column;padding:18px}
.tw-card-title{font-size:17px;font-weight:650;letter-spacing:-.01em;line-height:1.35}
.tw-card-summary{margin-top:8px;font-size:13px;color:var(--tw-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tw-card-meta{display:flex;flex-wrap:wrap;gap:14px;margin-top:12px;font-size:12.5px;color:var(--tw-muted)}
.tw-card-meta span{display:inline-flex;align-items:center;gap:5px}
.tw-card-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:auto;padding-top:18px}
.tw-price-box{display:flex;flex-direction:column;line-height:1.15}
.tw-price-label{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#94a3b8}
.tw-price{font-size:18px;font-weight:700;letter-spacing:-.01em}
.tw-price-per{font-size:11px;color:#94a3b8}
.tw-empty{padding:26px;border:1px dashed var(--tw-line);border-radius:16px;background:var(--tw-soft);color:var(--tw-muted);font-size:14px;text-align:center}
.tw-form-section{padding:84px 0;background:var(--tw-soft);border-top:1px solid var(--tw-line)}
.tw-form-wrap{display:grid;gap:28px;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);align-items:start}
.tw-form-copy h2{font-size:30px;line-height:1.15;letter-spacing:-.02em;font-weight:700;margin-top:8px}
.tw-form-copy p{margin-top:12px;font-size:14.5px;color:var(--tw-muted);max-width:380px}
.tw-form-frame{width:100%;height:660px;border:1px solid var(--tw-line);border-radius:16px;background:#fff}
@media(max-width:860px){.tw-form-wrap{grid-template-columns:1fr}.tw-form-frame{height:700px}}
`;

function cardHtml(pkg: PagePackageView, formSlug: string): string {
  const summary = pkg.summary?.trim() || "Hotels, transfers and sightseeing included.";
  const meta = [
    pkg.duration ? `<span>${ICON.calendar}${escapeHtml(pkg.duration)}</span>` : "",
    pkg.rating > 0 ? `<span>${ICON.star}${pkg.rating.toFixed(1)}</span>` : "",
  ].join("");
  return `<article class="tw-card">
  <div class="tw-card-top">
    <span class="tw-card-dest">${ICON.pin}${escapeHtml(pkg.destination || "Flexible")}</span>
    ${pkg.featured ? `<span class="tw-tag">Featured</span>` : ""}
  </div>
  <div class="tw-card-body">
    <h3 class="tw-card-title">${escapeHtml(pkg.name)}</h3>
    <p class="tw-card-summary">${escapeHtml(summary)}</p>
    <div class="tw-card-meta">${meta}</div>
    <div class="tw-card-foot">
      <div class="tw-price-box">
        <span class="tw-price-label">Starting from</span>
        <span class="tw-price">${formatInr(pkg.price)}</span>
        <span class="tw-price-per">per person</span>
      </div>
      <button type="button" class="tw-btn" data-pkg="${escapeHtml(pkg.slug)}"${
        formSlug ? ` data-form="${escapeHtml(formSlug)}"` : ""
      }>View details</button>
    </div>
  </div>
</article>`;
}

export type PackagesSectionInput = {
  packages: PagePackageView[];
  formSlug: string;
  title?: string | undefined;
  subtitle?: string | undefined;
  sectionId?: string | undefined;
};

export function packagesSectionHtml(input: PackagesSectionInput): string {
  const title = input.title?.trim() || "Our travel packages";
  const subtitle =
    input.subtitle?.trim() ||
    "Handpicked itineraries with stays, transfers and sightseeing included.";
  const cards = input.packages.length
    ? input.packages.map((pkg) => cardHtml(pkg, input.formSlug)).join("\n")
    : `<p class="tw-empty">Packages are being updated — send us an enquiry and we will share the options.</p>`;
  return `<section class="tw-packages" id="${escapeHtml(input.sectionId || "packages")}">
  <div class="tw-wrap">
    <div class="tw-sec-head">
      <div>
        <p class="tw-eyebrow">Curated for you</p>
        <h2>${escapeHtml(title)}</h2>
      </div>
      <p class="tw-sec-sub">${escapeHtml(subtitle)}</p>
    </div>
    <div class="tw-grid">${cards}</div>
  </div>
</section>`;
}

export type FormSectionInput = {
  form: PageFormRef | null;
  formSrc: string;
  /** Preview inside the builder keeps the layout but skips the hosted form app. */
  embed?: boolean | undefined;
  title?: string | undefined;
  sectionId?: string | undefined;
};

export function formSectionHtml(input: FormSectionInput): string {
  const title = input.title?.trim() || input.form?.title || "Enquire now";
  const body =
    input.embed === false
      ? `<p class="tw-empty">${
          input.form
            ? `Enquiry form: ${escapeHtml(input.form.title)} — visitors see the live form here.`
            : "Pick an enquiry form for this block inside the builder."
        }</p>`
      : input.form
        ? `<iframe class="tw-form-frame" src="${escapeHtml(input.formSrc)}" title="${escapeHtml(
            input.form.title,
          )}" loading="lazy"></iframe>`
        : `<p class="tw-empty">Pick an enquiry form for this block inside the builder.</p>`;
  return `<section class="tw-form-section" id="${escapeHtml(input.sectionId || "contact")}">
  <div class="tw-wrap tw-form-wrap">
    <div class="tw-form-copy">
      <p class="tw-eyebrow">Talk to us</p>
      <h2>${escapeHtml(title)}</h2>
      <p>Share your dates and preferences — a travel consultant replies within one working day.</p>
    </div>
    <div>${body}</div>
  </div>
</section>`;
}

export type RenderInput = {
  page: WebsitePage;
  packages: PagePackageView[];
  forms: PageFormRef[];
  origin: string;
  /** Public pages embed the hosted form; the builder preview only shows a box. */
  embedForms?: boolean | undefined;
};

/** Swaps the dynamic blocks in saved canvas HTML for live CRM content. */
export function renderBuilderBody(input: RenderInput): { html: string; css: string } {
  const { page, packages, forms, origin } = input;
  const accent = page.accent || "#0f766e";
  const formBySlug = new Map(forms.map((form) => [form.slug, form]));
  const pkgBySlug = new Map(packages.map((pkg) => [pkg.slug, pkg]));
  const formSrc = (slug: string) => (slug && origin ? `${origin}/f/${page.orgSlug}/${slug}` : "");
  const css = `:root{--tw-accent:${accent}}\n${SITE_BASE_CSS}\n${page.css ?? ""}`;

  if (typeof DOMParser === "undefined") return { html: page.html ?? "", css };

  const parsed = new DOMParser().parseFromString(`<body>${page.html ?? ""}</body>`, "text/html");
  const root = parsed.body;

  root.querySelectorAll('[data-trevion="packages"]').forEach((node) => {
    const el = node as HTMLElement;
    const slugs = String(el.getAttribute("data-slugs") ?? "")
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
    const formSlug = el.getAttribute("data-form") || page.packageFormSlug || "";
    const selected = slugs
      .map((slug) => pkgBySlug.get(slug))
      .filter((pkg): pkg is PagePackageView => Boolean(pkg));
    el.outerHTML = packagesSectionHtml({
      packages: selected,
      formSlug,
      title: el.getAttribute("data-title") ?? undefined,
      subtitle: el.getAttribute("data-subtitle") ?? undefined,
      sectionId: el.getAttribute("data-section-id") ?? undefined,
    });
  });

  root.querySelectorAll('[data-trevion="form"]').forEach((node) => {
    const el = node as HTMLElement;
    // Templates ship an empty form block; fall back to the page's enquiry form
    // so a freshly created page already shows a working form.
    const slug =
      el.getAttribute("data-form") ||
      page.contactFormSlugs[0] ||
      page.packageFormSlug ||
      "";
    el.outerHTML = formSectionHtml({
      form: formBySlug.get(slug) ?? null,
      formSrc: formSrc(slug),
      embed: input.embedForms,
      title: el.getAttribute("data-title") ?? undefined,
      sectionId: el.getAttribute("data-section-id") ?? undefined,
    });
  });

  return { html: root.innerHTML, css };
}

/**
 * Wraps a rendered builder page into a standalone HTML document.
 *
 * The builder preview lives in an `<iframe srcdoc>` so the page's own CSS and
 * markup can never leak into (or clash with) the CRM editor around it.
 */
export function buildBuilderDocument(
  input: RenderInput & { companyName?: string },
): string {
  const { html, css } = renderBuilderBody(input);
  const title = escapeHtml(input.page.name || input.companyName || "Page preview");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>${css}</style>
</head>
<body>
<div class="tw-page">${html}</div>
</body>
</html>`;
}

/**
 * Reads the package/form references out of saved canvas HTML.
 *
 * The public API only exposes packages listed on the page and forms attached to
 * it, so those lists must be kept in sync with the blocks the user dropped.
 */
export function collectCanvasRefs(html: string): {
  packageSlugs: string[];
  formSlugs: string[];
  packageFormSlug: string | null;
} {
  const packageSlugs: string[] = [];
  const formSlugs: string[] = [];
  let packageFormSlug: string | null = null;

  if (typeof DOMParser === "undefined") return { packageSlugs, formSlugs, packageFormSlug };

  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  doc.body.querySelectorAll('[data-trevion="packages"]').forEach((node) => {
    const el = node as HTMLElement;
    String(el.getAttribute("data-slugs") ?? "")
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .forEach((slug) => {
        if (!packageSlugs.includes(slug)) packageSlugs.push(slug);
      });
    const form = el.getAttribute("data-form");
    if (form && !packageFormSlug) packageFormSlug = form;
  });
  doc.body.querySelectorAll('[data-trevion="form"]').forEach((node) => {
    const form = (node as HTMLElement).getAttribute("data-form");
    if (form && !formSlugs.includes(form)) formSlugs.push(form);
  });

  return { packageSlugs, formSlugs, packageFormSlug };
}
