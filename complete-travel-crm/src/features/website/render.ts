/**
 * Renders a drag & drop (GrapesJS) landing page into a standalone document.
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
body{margin:0;background:#fff;color:var(--tw-ink);font-family:Inter,"Segoe UI",Roboto,system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased}
h1,h2,h3,h4,p{margin:0}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
ul,ol{margin:0;padding:0;list-style:none}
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
.tw-modal{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:28px 18px;overflow-y:auto;background:rgba(15,23,42,.55)}
.tw-modal[hidden]{display:none}
.tw-modal-card{position:relative;width:100%;max-width:980px;border-radius:20px;background:#fff;box-shadow:0 30px 70px rgba(15,23,42,.35);overflow:hidden}
.tw-modal-x{position:absolute;right:14px;top:12px;z-index:2;width:32px;height:32px;border:0;border-radius:999px;background:rgba(15,23,42,.06);color:#0f172a;font-size:18px;line-height:1;cursor:pointer}
.tw-modal-x:hover{background:rgba(15,23,42,.12)}
.tw-modal-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)}
.tw-modal-info{padding:30px}
.tw-modal-title{font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2;margin-top:6px}
.tw-modal-meta{display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;font-size:13px;color:var(--tw-muted)}
.tw-modal-meta span{display:inline-flex;align-items:center;gap:5px}
.tw-modal-price{margin-top:18px;padding:14px 16px;border:1px solid var(--tw-line);border-radius:14px;background:var(--tw-soft)}
.tw-modal-price strong{display:block;font-size:20px;letter-spacing:-.01em}
.tw-modal-price small{font-size:11.5px;color:var(--tw-muted)}
.tw-modal-summary{margin-top:16px;font-size:14px;color:#475569}
.tw-modal-block{margin-top:22px}
.tw-modal-block h4{font-size:11.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#94a3b8}
.tw-hl{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-top:10px}
.tw-hl li{display:flex;gap:8px;font-size:13.5px;color:#475569}
.tw-hl li::before{content:"";flex:0 0 7px;width:7px;height:7px;margin-top:7px;border-radius:999px;background:var(--tw-accent)}
.tw-days{display:grid;gap:12px;margin-top:12px}
.tw-days li{display:flex;gap:10px}
.tw-day-no{flex:0 0 22px;width:22px;height:22px;display:grid;place-items:center;border-radius:999px;background:var(--tw-accent);color:#fff;font-size:11px;font-weight:700;margin-top:2px}
.tw-days strong{display:block;font-size:13.5px;font-weight:600}
.tw-days p{font-size:12.5px;color:var(--tw-muted)}
.tw-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.tw-chips li{padding:5px 10px;border-radius:999px;background:var(--tw-soft);border:1px solid var(--tw-line);font-size:12px;color:#475569}
.tw-modal-form{display:flex;flex-direction:column;border-left:1px solid var(--tw-line);background:var(--tw-soft);padding:18px}
.tw-modal-form iframe{width:100%;height:600px;border:1px solid var(--tw-line);border-radius:14px;background:#fff}
.tw-modal-form-note{padding:0 4px 10px;font-size:12px;font-weight:600;color:#334155}
.tw-modal-form .tw-empty{padding:40px 20px}
@media(max-width:820px){.tw-modal-grid{grid-template-columns:1fr}.tw-modal-form{border-left:0;border-top:1px solid var(--tw-line)}.tw-modal-info{padding:22px}}
`;

function cardHtml(pkg: PagePackageView, formSrc: string): string {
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
        formSrc ? ` data-form-src="${escapeHtml(formSrc)}"` : ""
      }>View details</button>
    </div>
  </div>
</article>`;
}

export type PackagesSectionInput = {
  packages: PagePackageView[];
  formSrc: string;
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
    ? input.packages.map((pkg) => cardHtml(pkg, input.formSrc)).join("\n")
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
  title?: string | undefined;
  sectionId?: string | undefined;
};

export function formSectionHtml(input: FormSectionInput): string {
  const title = input.title?.trim() || input.form?.title || "Enquire now";
  const body = input.form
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

const RUNTIME_JS = `
(function(){
  var node = document.getElementById("tw-packages");
  var data = {};
  try { data = JSON.parse((node && node.textContent) || "{}") || {}; } catch (err) { data = {}; }
  var modal = document.getElementById("tw-modal");
  var info = document.getElementById("tw-modal-info");
  var formBox = document.getElementById("tw-modal-form");
  var C = { pin: ${JSON.stringify(ICON.pin)}, cal: ${JSON.stringify(ICON.calendar)}, star: ${JSON.stringify(ICON.star)} };
  function esc(value){
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function list(items, cls){
    return (items || []).map(function (item, i) {
      if (cls === "days") {
        var day = item.day || (i + 1);
        return '<li><span class="tw-day-no">' + esc(day) + "</span><div><strong>" +
          esc(item.title || item.city || ("Day " + day)) + "</strong>" +
          (item.description ? "<p>" + esc(item.description) + "</p>" : "") + "</div></li>";
      }
      return "<li>" + esc(typeof item === "string" ? item : (item.name || "")) + "</li>";
    }).join("");
  }
  function open(slug, formSrc){
    var p = data[slug];
    if (!p || !modal) return;
    var html = '<p class="tw-eyebrow">' + esc(p.destination || "Travel package") + "</p>";
    html += '<h2 class="tw-modal-title">' + esc(p.name) + "</h2>";
    html += '<div class="tw-modal-meta">' +
      (p.duration ? "<span>" + C.cal + esc(p.duration) + "</span>" : "") +
      (p.rating ? "<span>" + C.star + esc(p.rating) + "</span>" : "") +
      (p.tourName ? "<span>" + esc(p.tourName) + "</span>" : "") + "</div>";
    html += '<div class="tw-modal-price"><strong>' + esc(p.priceLabel) + "</strong><small>per person · taxes extra</small></div>";
    if (p.summary) html += '<p class="tw-modal-summary">' + esc(p.summary) + "</p>";
    if (p.highlights && p.highlights.length) {
      html += '<div class="tw-modal-block"><h4>Package highlights</h4><ul class="tw-hl">' + list(p.highlights) + "</ul></div>";
    }
    if (p.itinerary && p.itinerary.length) {
      html += '<div class="tw-modal-block"><h4>Day-wise itinerary</h4><ul class="tw-days">' + list(p.itinerary, "days") + "</ul></div>";
    }
    if (p.inclusions && p.inclusions.length) {
      html += '<div class="tw-modal-block"><h4>Inclusions</h4><ul class="tw-chips">' + list(p.inclusions) + "</ul></div>";
    }
    info.innerHTML = html;
    formBox.innerHTML = formSrc
      ? '<p class="tw-modal-form-note">Enquire about this package</p><iframe src="' + esc(formSrc) + '" title="Enquiry form" loading="lazy"></iframe>'
      : '<p class="tw-empty">Enquiry form is not attached to these packages yet.</p>';
    modal.removeAttribute("hidden");
    document.documentElement.style.overflow = "hidden";
    if (modal.scrollTo) modal.scrollTo(0, 0);
  }
  function close(){
    if (!modal) return;
    modal.setAttribute("hidden", "hidden");
    document.documentElement.style.overflow = "";
  }
  document.addEventListener("click", function (event) {
    var target = event.target;
    var button = target && target.closest ? target.closest("[data-pkg]") : null;
    if (button) {
      event.preventDefault();
      open(button.getAttribute("data-pkg"), button.getAttribute("data-form-src") || "");
      return;
    }
    if (target && target.closest && target.closest("[data-tw-close]")) close();
    else if (event.target === modal) close();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") close();
  });
  function postHeight(){
    var height = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.offsetHeight
    );
    try { parent.postMessage({ type: "tw-height", height: height }, "*"); } catch (err) {}
  }
  window.addEventListener("load", postHeight);
  window.addEventListener("resize", postHeight);
  if (window.ResizeObserver) { new ResizeObserver(postHeight).observe(document.body); }
  [200, 600, 1400].forEach(function (delay) { setTimeout(postHeight, delay); });
})();
`;

export type BuilderDocumentInput = {
  page: WebsitePage;
  packages: PagePackageView[];
  forms: PageFormRef[];
  companyName: string;
  origin: string;
};

/** Turns the saved canvas HTML into the standalone page the visitor sees. */
export function buildBuilderDocument(input: BuilderDocumentInput): string {
  const { page, packages, forms, companyName, origin } = input;
  const accent = page.accent || "#0f766e";
  const formBySlug = new Map(forms.map((form) => [form.slug, form]));
  const pkgBySlug = new Map(packages.map((pkg) => [pkg.slug, pkg]));
  const formSrc = (slug: string) =>
    slug && origin ? `${origin}/f/${page.orgSlug}/${slug}` : "";

  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<body>${page.html ?? ""}</body>`, "text/html");
  const root = parsed.body;
  const usedPackages: Record<string, unknown> = {};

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
    selected.forEach((pkg) => {
      usedPackages[pkg.slug] = {
        name: pkg.name,
        destination: pkg.destination,
        duration: pkg.duration,
        rating: pkg.rating,
        tourName: pkg.tourName ?? "",
        priceLabel: formatInr(pkg.price),
        summary: pkg.summary,
        highlights: pkg.highlights ?? [],
        itinerary: (pkg.itinerary ?? []).map((day, index) => ({
          day: day.day ?? index + 1,
          title: day.title ?? day.city ?? "",
          description: day.description ?? "",
        })),
        inclusions: pkg.inclusions ?? [],
      };
    });
    el.outerHTML = packagesSectionHtml({
      packages: selected,
      formSrc: formSrc(formSlug),
      title: el.getAttribute("data-title") ?? undefined,
      subtitle: el.getAttribute("data-subtitle") ?? undefined,
      sectionId: el.getAttribute("data-section-id") ?? undefined,
    });
  });

  root.querySelectorAll('[data-trevion="form"]').forEach((node) => {
    const el = node as HTMLElement;
    const slug = el.getAttribute("data-form") || page.contactFormSlugs[0] || "";
    el.outerHTML = formSectionHtml({
      form: formBySlug.get(slug) ?? null,
      formSrc: formSrc(slug),
      title: el.getAttribute("data-title") ?? undefined,
      sectionId: el.getAttribute("data-section-id") ?? undefined,
    });
  });

  const json = JSON.stringify(usedPackages).replace(/</g, "\\u003c");
  const title = `${page.headline || page.name} · ${companyName}`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(page.subheadline || page.headline)}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<style>:root{--tw-accent:${escapeHtml(accent)}}${SITE_BASE_CSS}${page.css ?? ""}</style>
</head>
<body>
${root.innerHTML}
<div id="tw-modal" class="tw-modal" hidden>
  <div class="tw-modal-card">
    <button type="button" class="tw-modal-x" data-tw-close aria-label="Close">&times;</button>
    <div class="tw-modal-grid">
      <div class="tw-modal-info" id="tw-modal-info"></div>
      <div class="tw-modal-form" id="tw-modal-form"></div>
    </div>
  </div>
</div>
<script type="application/json" id="tw-packages">${json}</script>
<script>${RUNTIME_JS}</${"script"}>
</body>
</html>`;
}
