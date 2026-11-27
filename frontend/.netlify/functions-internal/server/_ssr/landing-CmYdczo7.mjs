import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { Lt as MapPin, P as Star, dt as Phone, n as X, q as Send, qn as CalendarDays, u as Users, zn as Check } from "../_libs/lucide-react.mjs";
import { n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { s as slugify } from "./forms-BRCDUeFV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/landing-CmYdczo7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Landing-page definitions for the Website Builder.
*
* A page is a plain JSON object stored per organisation (`crmWebsite.pages`),
* exactly like the Form Builder. It references web packages by slug (so the
* package catalogue stays the single source of truth for price/duration) and
* published forms by slug. One page renders at `/w/<orgSlug>/<pageSlug>`.
*/
function newWebsitePage(orgSlug, companyName) {
	const now = (/* @__PURE__ */ new Date()).toISOString();
	return {
		id: `page_${Date.now()}`,
		name: "New landing page",
		slug: "home",
		orgSlug,
		companyName,
		headline: "Holidays planned by people who travel",
		subheadline: "Pick a package, tell us your dates and our travel desk will send a personalised plan with flights, hotels and transfers included.",
		about: "",
		heroImage: "",
		accent: "#0f766e",
		mode: "simple",
		templateId: "blank",
		html: "",
		css: "",
		packageSlugs: [],
		packageFormSlug: null,
		contactFormSlugs: [],
		published: false,
		createdAt: now,
		updatedAt: now
	};
}
function pagePublicPath(page) {
	return `/w/${page.orgSlug}/${page.slug}`;
}
function uniqueSlug(base, taken) {
	const clean = slugify(base || "page");
	if (!taken.has(clean)) return clean;
	let index = 2;
	while (taken.has(`${clean}-${index}`)) index += 1;
	return `${clean}-${index}`;
}
var inrFormatter = new Intl.NumberFormat("en-IN", {
	style: "currency",
	currency: "INR",
	maximumFractionDigits: 0
});
function formatInr(value) {
	if (!Number.isFinite(value) || value <= 0) return "On request";
	return inrFormatter.format(value);
}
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
var ICON = {
	pin: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
	calendar: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
	star: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9Z"/></svg>`
};
function escapeHtml(value) {
	return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		"\"": "&quot;",
		"'": "&#39;"
	})[ch]);
}
var SITE_BASE_CSS = `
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
function cardHtml(pkg, formSlug) {
	const summary = pkg.summary?.trim() || "Hotels, transfers and sightseeing included.";
	const meta = [pkg.duration ? `<span>${ICON.calendar}${escapeHtml(pkg.duration)}</span>` : "", pkg.rating > 0 ? `<span>${ICON.star}${pkg.rating.toFixed(1)}</span>` : ""].join("");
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
      <button type="button" class="tw-btn" data-pkg="${escapeHtml(pkg.slug)}"${formSlug ? ` data-form="${escapeHtml(formSlug)}"` : ""}>View details</button>
    </div>
  </div>
</article>`;
}
function packagesSectionHtml(input) {
	const title = input.title?.trim() || "Our travel packages";
	const subtitle = input.subtitle?.trim() || "Handpicked itineraries with stays, transfers and sightseeing included.";
	const cards = input.packages.length ? input.packages.map((pkg) => cardHtml(pkg, input.formSlug)).join("\n") : `<p class="tw-empty">Packages are being updated — send us an enquiry and we will share the options.</p>`;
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
function formSectionHtml(input) {
	const title = input.title?.trim() || input.form?.title || "Enquire now";
	const body = input.form ? `<iframe class="tw-form-frame" src="${escapeHtml(input.formSrc)}" title="${escapeHtml(input.form.title)}" loading="lazy"></iframe>` : `<p class="tw-empty">Pick an enquiry form for this block inside the builder.</p>`;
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
/** Swaps the dynamic blocks in saved canvas HTML for live CRM content. */
function renderBuilderBody(input) {
	const { page, packages, forms, origin } = input;
	const accent = page.accent || "#0f766e";
	const formBySlug = new Map(forms.map((form) => [form.slug, form]));
	const pkgBySlug = new Map(packages.map((pkg) => [pkg.slug, pkg]));
	const formSrc = (slug) => slug && origin ? `${origin}/f/${page.orgSlug}/${slug}` : "";
	const css = `:root{--tw-accent:${accent}}\n${SITE_BASE_CSS}\n${page.css ?? ""}`;
	if (typeof DOMParser === "undefined") return {
		html: page.html ?? "",
		css
	};
	const root = new DOMParser().parseFromString(`<body>${page.html ?? ""}</body>`, "text/html").body;
	root.querySelectorAll("[data-trevion=\"packages\"]").forEach((node) => {
		const el = node;
		const slugs = String(el.getAttribute("data-slugs") ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);
		const formSlug = el.getAttribute("data-form") || page.packageFormSlug || "";
		el.outerHTML = packagesSectionHtml({
			packages: slugs.map((slug) => pkgBySlug.get(slug)).filter((pkg) => Boolean(pkg)),
			formSlug,
			title: el.getAttribute("data-title") ?? void 0,
			subtitle: el.getAttribute("data-subtitle") ?? void 0,
			sectionId: el.getAttribute("data-section-id") ?? void 0
		});
	});
	root.querySelectorAll("[data-trevion=\"form\"]").forEach((node) => {
		const el = node;
		const slug = el.getAttribute("data-form") || page.contactFormSlugs[0] || "";
		el.outerHTML = formSectionHtml({
			form: formBySlug.get(slug) ?? null,
			formSrc: formSrc(slug),
			title: el.getAttribute("data-title") ?? void 0,
			sectionId: el.getAttribute("data-section-id") ?? void 0
		});
	});
	return {
		html: root.innerHTML,
		css
	};
}
/**
* Wraps a rendered builder page into a standalone HTML document.
*
* The drag & drop preview lives in an `<iframe srcdoc>`, so it needs a whole
* document (head, base CSS, accent colour) rather than a body fragment.
*/
function buildBuilderDocument(input) {
	const { html, css } = renderBuilderBody(input);
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(input.page.name || input.companyName || "Page preview")}</title>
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
function collectCanvasRefs(html) {
	const packageSlugs = [];
	const formSlugs = [];
	let packageFormSlug = null;
	if (typeof DOMParser === "undefined") return {
		packageSlugs,
		formSlugs,
		packageFormSlug
	};
	const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
	doc.body.querySelectorAll("[data-trevion=\"packages\"]").forEach((node) => {
		const el = node;
		String(el.getAttribute("data-slugs") ?? "").split(",").map((entry) => entry.trim()).filter(Boolean).forEach((slug) => {
			if (!packageSlugs.includes(slug)) packageSlugs.push(slug);
		});
		const form = el.getAttribute("data-form");
		if (form && !packageFormSlug) packageFormSlug = form;
	});
	doc.body.querySelectorAll("[data-trevion=\"form\"]").forEach((node) => {
		const form = node.getAttribute("data-form");
		if (form && !formSlugs.includes(form)) formSlugs.push(form);
	});
	return {
		packageSlugs,
		formSlugs,
		packageFormSlug
	};
}
/**
* The public landing page renderer.
*
* The same component powers the published page (`/w/:orgSlug/:pageSlug`) and
* the builder's live preview, so a draft always looks exactly like the page a
* visitor will see.
*/
function LandingPageView({ page, packages, forms, companyName }) {
	const [origin, setOrigin] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setOrigin(window.location.origin);
	}, []);
	const accent = page.accent || "#0f766e";
	const popupForm = forms.find((form) => form.slug === page.packageFormSlug) ?? null;
	const contactForms = page.contactFormSlugs.map((slug) => forms.find((form) => form.slug === slug)).filter((form) => Boolean(form));
	const style = { "--site-accent": accent };
	const formSrc = (slug) => `${origin}/f/${page.orgSlug}/${slug}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-white text-slate-900",
		style,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "grid h-8 w-8 place-items-center rounded-full text-[13px] font-bold text-white",
								style: { backgroundColor: accent },
								children: (companyName || "T").trim().charAt(0).toUpperCase()
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[15px] font-semibold tracking-tight",
								children: companyName
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							className: "hidden items-center gap-5 text-[13px] font-medium text-slate-600 sm:flex",
							children: [
								packages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#packages",
									className: "hover:text-slate-900",
									children: "Packages"
								}),
								page.about.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#about",
									className: "hover:text-slate-900",
									children: "About"
								}),
								contactForms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#contact",
									className: "hover:text-slate-900",
									children: "Contact"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: "#packages",
							className: "rounded-full px-4 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-opacity hover:opacity-90",
							style: { backgroundColor: accent },
							children: "Plan my trip"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative isolate overflow-hidden",
				children: [
					page.heroImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: page.heroImage,
						alt: "",
						className: "absolute inset-0 -z-10 h-full w-full object-cover",
						loading: "eager"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0 -z-10",
						style: { background: `linear-gradient(135deg, ${accent} 0%, #0f172a 100%)` }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 -z-10 bg-slate-950/55" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto max-w-6xl px-5 py-24 text-white sm:py-32",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-semibold uppercase tracking-[0.22em] text-white/75",
								children: companyName
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "mt-3 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl",
								children: page.headline
							}),
							page.subheadline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 max-w-2xl text-[15px] leading-relaxed text-white/85",
								children: page.subheadline
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-7 flex flex-wrap gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#packages",
									className: "rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-slate-900 shadow-sm hover:bg-white/90",
									children: "Browse packages"
								}), contactForms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#contact",
									className: "rounded-full border border-white/40 px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-white/10",
									children: "Talk to us"
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "packages",
				className: "mx-auto max-w-6xl px-5 py-16",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-end justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-semibold tracking-[-0.02em]",
						children: "Our packages"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-[13.5px] text-slate-500",
						children: "Handpicked itineraries with stay, transfers and sightseeing included."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[12.5px] font-medium text-slate-500",
						children: [packages.length, " packages"]
					})]
				}), packages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-[13.5px] text-slate-500",
					children: "Packages are being updated. Send us an enquiry and we will share the options."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
					children: packages.map((pkg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-[0_12px_30px_rgba(15,23,42,0.10)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex h-36 items-end p-4 text-white",
							style: { background: `linear-gradient(135deg, ${accent} 0%, #0f172a 100%)` },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute right-3 top-3 flex gap-1.5",
								children: pkg.featured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "rounded-full bg-white/95 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-900",
									children: "Featured"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-1.5 text-[13px] font-medium text-white/90",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5" }),
									" ",
									pkg.destination
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-1 flex-col p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-[15.5px] font-semibold leading-snug tracking-[-0.01em]",
									children: pkg.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500",
									children: pkg.summary || "Curated itinerary with hotels, transfers and sightseeing."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex flex-wrap items-center gap-3 text-[12px] text-slate-500",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-3.5 w-3.5" }),
											" ",
											pkg.duration || "Custom"
										]
									}), pkg.rating > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 fill-amber-400 text-amber-400" }),
											" ",
											pkg.rating
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-auto flex items-end justify-between gap-3 pt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400",
											children: "Starting from"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[17px] font-semibold tracking-[-0.02em]",
											children: formatInr(pkg.price)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-400",
											children: "per person"
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setSelected(pkg),
										className: "rounded-full px-3.5 py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90",
										style: { backgroundColor: accent },
										children: "View details"
									})]
								})
							]
						})]
					}, pkg.slug))
				})]
			}),
			page.about.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				id: "about",
				className: "border-y border-slate-200 bg-slate-50/70",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto max-w-6xl px-5 py-14",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-semibold tracking-[-0.02em]",
						children: "About us"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 max-w-3xl whitespace-pre-line text-[14px] leading-relaxed text-slate-600",
						children: page.about
					})]
				})
			}),
			contactForms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "contact",
				className: "mx-auto max-w-6xl px-5 py-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
							className: "h-4 w-4",
							style: { color: accent }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-2xl font-semibold tracking-[-0.02em]",
							children: "Talk to our travel desk"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-[13.5px] text-slate-500",
						children: "Share your dates and preferences — a consultant replies within one working day."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 grid gap-6 lg:grid-cols-2",
						children: contactForms.map((form) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "overflow-hidden rounded-2xl border border-slate-200 bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-b border-slate-100 px-4 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[13.5px] font-semibold",
									children: form.title
								}), form.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[12px] text-slate-500",
									children: form.description
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
								src: formSrc(form.slug),
								title: form.title,
								className: "h-[680px] w-full border-0",
								loading: "lazy"
							})]
						}, form.slug))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t border-slate-200 bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-[12px] text-slate-500",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
						"© ",
						(/* @__PURE__ */ new Date()).getFullYear(),
						" ",
						companyName,
						". All rights reserved."
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Packages and prices are indicative; final quote is shared by our travel desk." })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(selected),
				onOpenChange: (open) => !open && setSelected(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-h-[92vh] max-w-4xl overflow-y-auto p-0",
					children: selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
									className: "text-xl font-semibold tracking-[-0.02em]",
									children: selected.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex flex-wrap items-center gap-3 text-[12.5px] text-slate-500",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5" }),
												" ",
												selected.destination
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-3.5 w-3.5" }),
												" ",
												selected.duration || "Custom duration"
											]
										}),
										selected.rating > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 fill-amber-400 text-amber-400" }),
												" ",
												selected.rating
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400",
											children: "Starting price"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-lg font-semibold",
											children: formatInr(selected.price)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11.5px] text-slate-500",
											children: "per person, taxes extra"
										})
									]
								}),
								selected.summary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-[13.5px] leading-relaxed text-slate-600",
									children: selected.summary
								}),
								(selected.highlights ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400",
										children: "Package highlights"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-2 grid gap-1.5 sm:grid-cols-2",
										children: (selected.highlights ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-start gap-2 text-[13px] text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
												className: "mt-0.5 h-3.5 w-3.5 shrink-0",
												style: { color: accent }
											}), item]
										}, item))
									})]
								}),
								(selected.itinerary ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400",
										children: "Day-wise itinerary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
										className: "mt-2 space-y-2.5",
										children: (selected.itinerary ?? []).map((day, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold text-white",
												style: { backgroundColor: accent },
												children: day.day ?? index + 1
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[13px] font-medium",
												children: day.title || day.city || `Day ${index + 1}`
											}), day.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[12.5px] leading-relaxed text-slate-500",
												children: day.description
											})] })]
										}, `${day.day ?? index}-${day.title ?? ""}`))
									})]
								}),
								(selected.inclusions ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400",
										children: "Inclusions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-2 flex flex-wrap gap-1.5",
										children: (selected.inclusions ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] text-slate-600",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3" }),
												" ",
												item
											]
										}, item))
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "border-t border-slate-200 bg-slate-50 p-4 md:border-l md:border-t-0",
							children: popupForm ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mb-2 flex items-center gap-1.5 px-1 text-[12.5px] font-semibold",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, {
											className: "h-3.5 w-3.5",
											style: { color: accent }
										}),
										"Enquire about ",
										selected.name
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
									src: formSrc(popupForm.slug),
									title: popupForm.title,
									className: "h-[620px] w-full rounded-lg border border-slate-200 bg-white",
									loading: "lazy"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 px-1 text-[11px] leading-relaxed text-slate-500",
									children: "Our travel desk replies within one working day."
								})
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-full place-items-center px-4 py-10 text-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
										className: "mx-auto h-7 w-7",
										style: { color: accent }
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-3 text-[13px] font-medium",
										children: "Enquiry form not configured"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-[12px] text-slate-500",
										children: "Scroll to the contact section to send your requirement."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setSelected(null),
										className: "mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-semibold text-white",
										style: { backgroundColor: accent },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" }), " Close"]
									})
								] })
							})
						})]
					})
				})
			})
		]
	});
}
//#endregion
export { formatInr as a, pagePublicPath as c, collectCanvasRefs as i, renderBuilderBody as l, SITE_BASE_CSS as n, newWebsitePage as o, buildBuilderDocument as r, packagesSectionHtml as s, LandingPageView as t, uniqueSlug as u };
