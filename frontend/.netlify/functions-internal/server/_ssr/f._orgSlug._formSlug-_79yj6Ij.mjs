import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { Fn as CircleCheck, Ht as LoaderCircle, U as ShieldCheck, lt as Plane } from "../_libs/lucide-react.mjs";
import { t as buildLeadPayload } from "./forms-BRCDUeFV.mjs";
import { t as Route } from "./f._orgSlug._formSlug-Bz1VtsUB.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/f._orgSlug._formSlug-_79yj6Ij.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var turnstileApi = () => window.turnstile;
function PublicLeadForm() {
	const { orgSlug, formSlug } = Route.useParams();
	const [values, setValues] = (0, import_react.useState)({});
	const [honeypot, setHoneypot] = (0, import_react.useState)("");
	const [captchaToken, setCaptchaToken] = (0, import_react.useState)("");
	const captchaBox = (0, import_react.useRef)(null);
	const captchaWidget = (0, import_react.useRef)(void 0);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [success, setSuccess] = (0, import_react.useState)("");
	const [reference, setReference] = (0, import_react.useState)("");
	const renderedAt = (0, import_react.useRef)(0);
	(0, import_react.useEffect)(() => {
		renderedAt.current = Date.now();
	}, []);
	const formQuery = useQuery({
		queryKey: [
			"public-form",
			orgSlug,
			formSlug
		],
		queryFn: () => api.get(`/public/forms/${orgSlug}/${formSlug}`, { auth: false }),
		retry: false
	});
	const captcha = useQuery({
		queryKey: ["public-form-captcha", orgSlug],
		queryFn: () => api.get(`/public/lead-form/${orgSlug}`, { auth: false }),
		retry: false,
		staleTime: 6e5
	}).data?.captcha ?? null;
	(0, import_react.useEffect)(() => {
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
				"error-callback": () => setCaptchaToken("")
			});
		};
		const existing = document.querySelector("script[data-turnstile]");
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
	(0, import_react.useEffect)(() => {
		if (form?.title) document.title = `${form.title} — ${form.companyName || "Travel desk"}`;
	}, [form]);
	const setValue = (id, value) => setValues((current) => ({
		...current,
		[id]: value
	}));
	const submit = async () => {
		if (!form || submitting) return;
		setError("");
		for (const field of form.fields) if (field.required && !(values[field.id] ?? "").trim()) {
			setError(`Please fill in "${field.label}".`);
			return;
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
			const response = await api.post(`/public/lead-form/${orgSlug}`, {
				...payload,
				formId: form.id,
				formSlug: form.slug,
				formName: form.name,
				website: honeypot,
				...renderedAt.current ? { renderedAt: renderedAt.current } : {},
				...captchaToken ? { turnstileToken: captchaToken } : {}
			}, { auth: false });
			setSuccess(response.message || form.successMessage);
			setReference(response.reference);
		} catch (submitError) {
			setError(submitError instanceof Error ? submitError.message : "Something went wrong. Please try again.");
			if (captcha) {
				setCaptchaToken("");
				turnstileApi()?.reset(captchaWidget.current);
			}
		} finally {
			setSubmitting(false);
		}
	};
	if (formQuery.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen place-items-center bg-slate-50",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-2 text-slate-500",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-6 w-6 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: "Loading the enquiry form…"
			})]
		})
	});
	if (formQuery.isError || !form) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen place-items-center bg-slate-50 px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-4 text-xl font-semibold text-slate-900",
					children: "This form is not available"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-slate-500",
					children: "The enquiry form may have been unpublished or the link is incomplete. Please contact the travel desk directly."
				})
			]
		})
	});
	const accent = form.accent || "#4f46e5";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-100 px-4 py-8 sm:py-12",
		style: { background: "linear-gradient(180deg,#f8fafc 0%,#eef2ff 100%)" },
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto w-full max-w-[680px]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-4 flex items-center gap-2 text-slate-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid h-8 w-8 place-items-center rounded-full text-white",
						style: { background: accent },
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[12px] font-semibold uppercase tracking-[0.16em]",
						children: form.companyName || "Travel desk"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.4)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-6 py-8 text-white sm:px-8",
						style: { background: `linear-gradient(135deg, ${accent}, #0f172a)` },
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-[28px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]",
								children: form.title
							}),
							form.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 max-w-[520px] text-[14px] leading-relaxed text-white/85",
								children: form.description
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-3.5 w-3.5" }), "Reply within one working day"]
							})
						]
					}), success ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-6 py-12 text-center sm:px-8",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-7 w-7" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-4 text-xl font-semibold text-slate-900",
								children: "Enquiry received"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600",
								children: success
							}),
							reference && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-4 inline-block rounded-full bg-slate-100 px-4 py-1.5 text-xs font-semibold text-slate-700",
								children: ["Reference: ", reference]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-6 text-xs text-slate-400",
								children: "You can close this page now."
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "space-y-4 px-6 py-6 sm:px-8",
						onSubmit: (event) => {
							event.preventDefault();
							submit();
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: honeypot,
								onChange: (event) => setHoneypot(event.target.value),
								tabIndex: -1,
								autoComplete: "off",
								"aria-hidden": "true",
								className: "absolute left-[-9999px] h-0 w-0 opacity-0"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid gap-4 sm:grid-cols-2",
								children: form.fields.map((field) => {
									const full = field.type === "textarea" || field.mapTo === "notes";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: full ? "block sm:col-span-2" : "block",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "mb-1.5 block text-[12.5px] font-medium text-slate-700",
											children: [field.label, field.required && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "ml-0.5 text-rose-500",
												children: "*"
											})]
										}), field.type === "textarea" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											rows: 3,
											value: values[field.id] ?? "",
											onChange: (event) => setValue(field.id, event.target.value),
											placeholder: field.placeholder,
											required: field.required,
											className: "w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5"
										}) : field.type === "select" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: values[field.id] ?? "",
											onChange: (event) => setValue(field.id, event.target.value),
											required: field.required,
											className: "h-10 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: field.placeholder || "Select an option"
											}), (field.options ?? []).map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: option,
												children: option
											}, option))]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: field.type === "tel" ? "tel" : field.type,
											value: values[field.id] ?? "",
											onChange: (event) => setValue(field.id, event.target.value),
											placeholder: field.placeholder,
											required: field.required,
											min: field.type === "number" ? 0 : void 0,
											className: "h-10 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5"
										})]
									}, field.id);
								})
							}),
							captcha && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								ref: captchaBox,
								className: "flex justify-center"
							}),
							error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700",
								children: error
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: submitting,
								className: "inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] text-sm font-semibold text-white transition disabled:opacity-70",
								style: { background: accent },
								children: [submitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : null, submitting ? "Sending…" : form.submitLabel || "Send my enquiry"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-center text-[11px] leading-relaxed text-slate-400",
								children: "Your details are used only to plan this trip. We never sell or share them."
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-center text-[11px] text-slate-400",
					children: [
						"Powered by ",
						form.companyName || "the travel desk",
						" · Secure enquiry form"
					]
				})
			]
		})
	});
}
//#endregion
export { PublicLeadForm as component };
