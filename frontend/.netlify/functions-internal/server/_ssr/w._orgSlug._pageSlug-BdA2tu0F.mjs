import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { Ht as LoaderCircle, Lt as MapPin, P as Star, q as Send, qn as CalendarDays, u as Users, zn as Check } from "../_libs/lucide-react.mjs";
import { n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Route } from "./w._orgSlug._pageSlug-B1Fxh0S5.mjs";
import { a as formatInr, l as renderBuilderBody, t as LandingPageView } from "./landing-CmYdczo7.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/w._orgSlug._pageSlug-BdA2tu0F.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Public renderer for drag & drop pages.
*
* The saved canvas HTML is rendered as-is, with the package / form blocks
* swapped for live CRM content. Package details open in a real dialog so the
* hosted enquiry form can load beside the itinerary.
*/
function BuilderPageView({ page, packages, forms, companyName }) {
	const [origin, setOrigin] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setOrigin(window.location.origin);
	}, []);
	const { html, css } = (0, import_react.useMemo)(() => renderBuilderBody({
		page,
		packages,
		forms,
		origin
	}), [
		page,
		packages,
		forms,
		origin
	]);
	const accent = page.accent || "#0f766e";
	const formSlug = selected ? selected.formSlug || page.packageFormSlug || "" : "";
	const popupForm = selected ? forms.find((form) => form.slug === formSlug) ?? null : null;
	const pkg = selected?.pkg ?? null;
	function onPageClick(event) {
		const button = event.target?.closest?.("[data-pkg]");
		if (!button) return;
		const found = packages.find((entry) => entry.slug === button.getAttribute("data-pkg"));
		if (!found) return;
		setSelected({
			pkg: found,
			formSlug: button.getAttribute("data-form") ?? ""
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-white",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { dangerouslySetInnerHTML: { __html: css } }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "tw-page",
				onClick: onPageClick,
				dangerouslySetInnerHTML: { __html: html }
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(pkg),
				onOpenChange: (open) => !open && setSelected(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-h-[92vh] max-w-4xl overflow-y-auto p-0",
					children: pkg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
									className: "text-xl font-semibold tracking-[-0.02em]",
									children: pkg.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex flex-wrap items-center gap-3 text-[12.5px] text-slate-500",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5" }),
												" ",
												pkg.destination
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-3.5 w-3.5" }),
												" ",
												pkg.duration || "Custom duration"
											]
										}),
										pkg.rating > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 fill-amber-400 text-amber-400" }),
												" ",
												pkg.rating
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
											children: formatInr(pkg.price)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11.5px] text-slate-500",
											children: "per person, taxes extra"
										})
									]
								}),
								pkg.summary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-[13.5px] leading-relaxed text-slate-600",
									children: pkg.summary
								}),
								(pkg.highlights ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400",
										children: "Package highlights"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-2 grid gap-1.5 sm:grid-cols-2",
										children: (pkg.highlights ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-start gap-2 text-[13px] text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
												className: "mt-0.5 h-3.5 w-3.5 shrink-0",
												style: { color: accent }
											}), item]
										}, item))
									})]
								}),
								(pkg.itinerary ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400",
										children: "Day-wise itinerary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
										className: "mt-2 space-y-2.5",
										children: (pkg.itinerary ?? []).map((day, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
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
								(pkg.inclusions ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400",
										children: "Inclusions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-2 flex flex-wrap gap-1.5",
										children: (pkg.inclusions ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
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
										pkg.name
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
									src: `${origin}/f/${page.orgSlug}/${popupForm.slug}`,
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
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-[12px] text-slate-500",
										children: [companyName, " can attach a form to these packages from the Website builder."]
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
function PublicLandingPage() {
	const { orgSlug, pageSlug } = Route.useParams();
	const query = useQuery({
		queryKey: [
			"public-page",
			orgSlug,
			pageSlug
		],
		queryFn: () => api.get(`/public/pages/${orgSlug}/${pageSlug}`, { auth: false }),
		retry: false
	});
	(0, import_react.useEffect)(() => {
		if (!query.data) return;
		const { page, organization } = query.data;
		document.title = `${page.headline || page.name} · ${organization.name}`;
	}, [query.data]);
	if (query.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen place-items-center bg-white",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-6 w-6 animate-spin text-slate-400" })
	});
	if (query.isError || !query.data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen place-items-center bg-white px-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-sm text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 text-2xl font-semibold tracking-[-0.02em] text-slate-900",
					children: "This page is not live"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-[13.5px] leading-relaxed text-slate-500",
					children: "The link may be unpublished or mistyped. Please contact the travel desk for the current packages."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "mt-5 inline-flex rounded-full bg-slate-900 px-4 py-2 text-[12.5px] font-semibold text-white",
					children: "Go to workspace"
				})
			]
		})
	});
	const page = query.data.page;
	if (page.mode === "builder" && page.html?.trim()) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BuilderPageView, {
		page,
		packages: query.data.packages,
		forms: query.data.forms,
		companyName: query.data.organization.name
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPageView, {
		page,
		packages: query.data.packages,
		forms: query.data.forms,
		companyName: query.data.organization.name
	});
}
//#endregion
export { PublicLandingPage as component };
