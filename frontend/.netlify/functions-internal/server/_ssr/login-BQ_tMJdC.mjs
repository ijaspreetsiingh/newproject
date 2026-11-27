import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { o as authApi } from "./client-DkmsE4TM.mjs";
import { n as errorMessage, r as useAuth } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Ht as LoaderCircle, _n as Eye, lt as Plane, vn as EyeOff } from "../_libs/lucide-react.mjs";
import { S as useNavigate, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/login-BQ_tMJdC.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LoginPage() {
	const navigate = useNavigate();
	const { login } = useAuth();
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [totp, setTotp] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [showTotp, setShowTotp] = (0, import_react.useState)(false);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	async function submit(event) {
		event.preventDefault();
		setBusy(true);
		setError("");
		try {
			await login(email.trim(), password, totp.trim() || void 0);
			toast.success("Welcome back.");
			let target = "/";
			try {
				if ((await authApi.me())?.user?.isPlatformAdmin) target = "/superadmin";
			} catch {}
			await navigate({ to: target });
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
				className: "ap-hair border-t-0 border-b border-[#d2d2d7]",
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
						to: "/signup",
						className: "ap-link ap-link--sm",
						children: "Create a workspace"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex flex-1 items-center justify-center px-6 py-16",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-[380px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "ap-display text-[40px]",
							children: "Sign in."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-[15px] leading-[1.5] text-[#6e6e73]",
							children: "Use the account your workspace administrator set up for you."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							className: "mt-9 space-y-5",
							onSubmit: submit,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "email",
									className: "ap-label",
									children: "Email"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "email",
									type: "email",
									autoComplete: "username",
									required: true,
									value: email,
									onChange: (event) => setEmail(event.target.value),
									placeholder: "you@agency.com",
									className: "ap-field",
									disabled: busy
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-baseline justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "password",
										className: "ap-label",
										children: "Password"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: "/forgot-password",
										className: "ap-link ap-link--sm mb-1.5",
										children: "Forgot?"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "password",
										type: showPassword ? "text" : "password",
										autoComplete: "current-password",
										required: true,
										value: password,
										onChange: (event) => setPassword(event.target.value),
										placeholder: "Your password",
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
								showTotp ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "totp",
									className: "ap-label",
									children: "Authenticator code"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "totp",
									inputMode: "numeric",
									autoComplete: "one-time-code",
									value: totp,
									onChange: (event) => setTotp(event.target.value),
									placeholder: "6 digits",
									maxLength: 12,
									className: "ap-field tracking-[0.3em]",
									disabled: busy
								})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setShowTotp(true),
									className: "ap-link ap-link--sm",
									children: "Use an authenticator code"
								}),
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
									}), busy ? "Signing in…" : "Sign in"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ap-hair my-8" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[13px] leading-[1.6] text-[#6e6e73]",
							children: [
								"New to Trevion?",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/signup",
									className: "text-[#0071e3] hover:underline",
									children: "Create a workspace"
								}),
								"."
							]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "ap-hair",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap flex flex-col items-center justify-between gap-2 py-6 text-[12px] text-[#86868b] sm:flex-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Access is managed by your workspace administrator." }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "#",
								className: "hover:text-[#1d1d1f]",
								children: "Privacy"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "#",
								className: "hover:text-[#1d1d1f]",
								children: "Terms"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/landing",
								className: "hover:text-[#1d1d1f]",
								children: "Trevion.com"
							})
						]
					})]
				})
			})
		]
	});
}
//#endregion
export { LoginPage as component };
