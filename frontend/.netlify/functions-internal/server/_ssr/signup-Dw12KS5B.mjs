import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { o as authApi } from "./client-DkmsE4TM.mjs";
import { n as errorMessage, r as useAuth } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Ht as LoaderCircle, _n as Eye, lt as Plane, vn as EyeOff } from "../_libs/lucide-react.mjs";
import { S as useNavigate, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/signup-Dw12KS5B.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SignupPage() {
	const navigate = useNavigate();
	const { login } = useAuth();
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		organizationName: "",
		email: "",
		phone: "",
		password: ""
	});
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const set = (key) => (event) => setForm((current) => ({
		...current,
		[key]: event.target.value
	}));
	async function submit(event) {
		event.preventDefault();
		setBusy(true);
		setError("");
		try {
			await authApi.register({
				organizationName: form.organizationName.trim(),
				name: form.name.trim(),
				email: form.email.trim(),
				password: form.password,
				...form.phone.trim() ? { phone: form.phone.trim() } : {}
			});
			await login(form.email.trim(), form.password);
			toast.success("Workspace created. Welcome to Trevion.");
			await navigate({ to: "/" });
		} catch (cause) {
			setError(errorMessage(cause));
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ap flex min-h-screen flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "border-b border-[#d2d2d7]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap flex h-14 items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/landing",
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
							size: 17,
							strokeWidth: 2.1,
							className: "text-[#0071e3]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[15px] font-semibold tracking-[-0.02em]",
							children: "Trevion"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/login",
						className: "ap-link ap-link--sm",
						children: "Sign in"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex flex-1 items-center justify-center px-6 py-14",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-[440px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "ap-display text-[40px]",
							children: "Create your workspace."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-[15px] leading-[1.5] text-[#6e6e73]",
							children: "Fourteen days, every feature, no card. You can invite your team later."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							className: "mt-9 space-y-5",
							onSubmit: submit,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-5 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "name",
										className: "ap-label",
										children: "Your name"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "name",
										autoComplete: "name",
										required: true,
										value: form.name,
										onChange: set("name"),
										placeholder: "Priya Sharma",
										className: "ap-field",
										disabled: busy
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "organizationName",
										className: "ap-label",
										children: "Agency"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "organizationName",
										autoComplete: "organization",
										required: true,
										value: form.organizationName,
										onChange: set("organizationName"),
										placeholder: "Horizon Travels",
										className: "ap-field",
										disabled: busy
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "email",
									className: "ap-label",
									children: "Work email"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "email",
									type: "email",
									autoComplete: "email",
									required: true,
									value: form.email,
									onChange: set("email"),
									placeholder: "priya@horizontravels.in",
									className: "ap-field",
									disabled: busy
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									htmlFor: "phone",
									className: "ap-label",
									children: ["Phone ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-normal text-[#86868b]",
										children: "(optional)"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "phone",
									type: "tel",
									autoComplete: "tel",
									value: form.phone,
									onChange: set("phone"),
									placeholder: "+91 98200 00000",
									className: "ap-field",
									disabled: busy
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "password",
									className: "ap-label",
									children: "Password"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "password",
										type: showPassword ? "text" : "password",
										autoComplete: "new-password",
										required: true,
										minLength: 8,
										value: form.password,
										onChange: set("password"),
										placeholder: "At least 8 characters",
										className: "ap-field pr-12",
										disabled: busy
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowPassword((value) => !value),
										"aria-label": showPassword ? "Hide password" : "Show password",
										className: "absolute top-1/2 right-3 -translate-y-1/2 text-[#6e6e73] transition-colors hover:text-[#1d1d1f]",
										children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { size: 17 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { size: 17 })
									})]
								})] }),
								error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									role: "alert",
									className: "rounded-xl bg-[#fff1f0] px-3.5 py-2.5 text-[13px] leading-[1.45] text-[#c4262e]",
									children: error
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "submit",
									className: "ap-btn w-full",
									disabled: busy,
									children: [busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
										size: 16,
										className: "animate-spin"
									}), busy ? "Creating your workspace…" : "Create workspace"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "ap-small text-center",
									children: "By continuing you agree to the Terms of Use and Privacy Policy."
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-8 border-t border-[#d2d2d7]" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[13px] leading-[1.6] text-[#6e6e73]",
							children: [
								"Already have a workspace?",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/login",
									className: "text-[#0071e3] hover:underline",
									children: "Sign in"
								}),
								"."
							]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t border-[#d2d2d7]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap flex flex-col items-center justify-between gap-2 py-6 text-[12px] text-[#86868b] sm:flex-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "© 2026 Trevion Technologies Pvt. Ltd." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/landing",
						className: "hover:text-[#1d1d1f]",
						children: "Back to Trevion.com"
					})]
				})
			})
		]
	});
}
//#endregion
export { SignupPage as component };
