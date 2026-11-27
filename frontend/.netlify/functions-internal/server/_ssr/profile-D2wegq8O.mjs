import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Ft as useUpdateMyProfile, Q as useMe, g as useChangeMyPassword } from "./hooks-BX3CM8Hn.mjs";
import { H as Shield, Lt as MapPin, Rt as Mail, U as ShieldCheck, Un as Camera, Y as Save, Zt as KeyRound, dt as Phone, f as User } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, S as Pill, a as DescriptionList, b as NativeSelect, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/profile-D2wegq8O.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var INITIAL = {
	name: "BD Admin 3",
	email: "admin@treviontravels.com",
	phone: "+91 98765 00000",
	role: "Company Admin",
	department: "Administration",
	location: "New Delhi, India",
	bio: "Company administrator managing sales, operations and finance.",
	avatar: "BD",
	language: "English",
	timezone: "Asia/Kolkata (IST)",
	theme: "System",
	twoFactor: true
};
function Profile() {
	const [tab, setTab] = (0, import_react.useState)("Overview");
	const me = useMe();
	const updateMyProfile = useUpdateMyProfile();
	const changeMyPassword = useChangeMyPassword();
	const [profile, setProfile] = (0, import_react.useState)({
		...INITIAL,
		name: "",
		email: "",
		phone: "",
		role: "",
		twoFactor: false
	});
	const [draft, setDraft] = (0, import_react.useState)({
		...INITIAL,
		name: "",
		email: "",
		phone: "",
		role: "",
		twoFactor: false
	});
	const [passwords, setPasswords] = (0, import_react.useState)({
		current: "",
		next: "",
		confirm: ""
	});
	const [twoFaStatus, setTwoFaStatus] = (0, import_react.useState)(null);
	const [twoFaCode, setTwoFaCode] = (0, import_react.useState)("");
	const [twoFaSecret, setTwoFaSecret] = (0, import_react.useState)("");
	const [disablePassword, setDisablePassword] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!me.data) return;
		const user = me.data.user;
		const value = {
			...INITIAL,
			name: user.name,
			email: user.email,
			phone: user.phone ?? "",
			role: me.data.membership.roleKey.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
			avatar: user.name.split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
			twoFactor: Boolean(user.twoFactorEnabled)
		};
		setProfile(value);
		setDraft((current) => ({
			...current,
			...value
		}));
	}, [me.data]);
	(0, import_react.useEffect)(() => {
		api.get("/auth/2fa/status").then(setTwoFaStatus).catch(() => setTwoFaStatus(null));
	}, []);
	const saveProfile = async () => {
		try {
			const user = await updateMyProfile.mutateAsync({
				name: draft.name.trim(),
				phone: draft.phone.trim()
			});
			const saved = {
				...profile,
				name: user.name,
				phone: user.phone ?? "",
				avatar: user.name.split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase()
			};
			setProfile(saved);
			setDraft(saved);
			toast.success("Profile updated on your account");
			setTab("Overview");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update profile");
		}
	};
	const changePassword = async () => {
		if (!passwords.current || !passwords.next) {
			toast.error("All fields required");
			return;
		}
		if (passwords.next !== passwords.confirm) {
			toast.error("Passwords do not match");
			return;
		}
		if (passwords.next.length < 8) {
			toast.error("Password must be at least 8 characters");
			return;
		}
		try {
			await changeMyPassword.mutateAsync({
				currentPassword: passwords.current,
				newPassword: passwords.next
			});
			toast.success("Password changed successfully");
			setPasswords({
				current: "",
				next: "",
				confirm: ""
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not change password");
		}
	};
	const toggleTwoFactor = async () => {
		try {
			if (twoFaStatus?.enabled) {
				if (!disablePassword) {
					toast.error("Enter your password to turn off two-factor authentication");
					return;
				}
				await api.post("/auth/2fa/disable", { password: disablePassword });
				setDisablePassword("");
				setTwoFaStatus({
					enabled: false,
					required: twoFaStatus.required
				});
				setProfile((current) => ({
					...current,
					twoFactor: false
				}));
				toast.success("Two-factor authentication turned off");
			} else if (!twoFaSecret) {
				const setup = await api.post("/auth/2fa/setup", {});
				setTwoFaSecret(setup.secret);
				toast("Scan the authenticator setup secret, then enter its current code below.");
			} else {
				if (!twoFaCode.trim()) {
					toast.error("Enter the authenticator code");
					return;
				}
				await api.post("/auth/2fa/enable", { code: twoFaCode.trim() });
				setTwoFaSecret("");
				setTwoFaCode("");
				setTwoFaStatus({
					enabled: true,
					required: twoFaStatus?.required ?? false
				});
				setProfile((current) => ({
					...current,
					twoFactor: true
				}));
				toast.success("Two-factor authentication enabled");
			}
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update two-factor authentication");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "My Profile",
			subtitle: `${profile.name} · ${profile.role} · ${profile.department}`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => {
					setDraft({ ...profile });
					setTab("Edit Profile");
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "h-4 w-4" }), "Edit Profile"]
			})
		}),
		me.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-4 text-sm text-muted-foreground",
			children: "Loading your signed-in account…"
		}),
		me.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-4 rounded-[14px] border border-destructive/25 bg-danger-soft px-4 py-3 text-sm text-destructive",
			children: ["Could not load your account profile: ", me.error instanceof Error ? me.error.message : "Please try again."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Role",
				value: profile.role,
				sub: profile.department,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "h-5 w-5" }),
				tone: "blue"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Email",
				value: profile.email,
				sub: "Primary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Phone",
				value: profile.phone || "—",
				sub: "Mobile",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-5 w-5" }),
				tone: "violet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "2FA",
				value: profile.twoFactor ? "Enabled" : "Disabled",
				sub: "Security",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-5 w-5" }),
				tone: profile.twoFactor ? "green" : "red"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: [
				"Overview",
				"Edit Profile",
				"Security",
				"Preferences"
			],
			value: tab,
			onChange: (v) => setTab(v)
		}),
		tab === "Overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-5 lg:grid-cols-[320px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "overflow-hidden [&>div]:p-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-gradient-to-b from-primary/[0.10] to-transparent px-5 pb-5 pt-7",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-full bg-card p-1 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-border/60",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-24 w-24 place-items-center rounded-full bg-primary text-[26px] font-semibold tracking-[-0.02em] text-primary-foreground",
								children: profile.avatar
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[17px] font-semibold tracking-[-0.02em]",
									children: profile.name || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[13px] text-muted-foreground",
									children: profile.role
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-2 flex justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "green",
										children: "Active"
									})
								})
							]
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-border/70 px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: [
							{
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }),
								label: "Email",
								value: profile.email || "—"
							},
							{
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4" }),
								label: "Phone",
								value: profile.phone || "—"
							},
							{
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4" }),
								label: "Location",
								value: profile.location
							}
						].map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 text-muted-foreground",
								children: row.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground",
									children: row.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-[13px] text-foreground",
									children: row.value
								})]
							})]
						}, row.label))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						className: "mt-4 w-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-4 w-4" }), "Change Photo"]
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Profile Details",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
					items: [
						{
							label: "Full Name",
							value: profile.name
						},
						{
							label: "Email",
							value: profile.email
						},
						{
							label: "Phone",
							value: profile.phone || "—"
						},
						{
							label: "Role",
							value: profile.role
						},
						{
							label: "Department",
							value: profile.department
						},
						{
							label: "Location",
							value: profile.location
						},
						{
							label: "Language",
							value: profile.language
						},
						{
							label: "Timezone",
							value: profile.timezone
						},
						{
							label: "Theme",
							value: profile.theme
						},
						{
							label: "Two-Factor",
							value: profile.twoFactor ? "Enabled" : "Disabled"
						}
					],
					cols: 2
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 rounded-[14px] border border-border/70 bg-muted/25 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground",
						children: "Bio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-[13px] leading-relaxed text-foreground",
						children: profile.bio
					})]
				})]
			})]
		}),
		tab === "Edit Profile" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "[&>div]:p-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-b border-border/70 px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[15px] font-semibold tracking-[-0.02em]",
						children: "Edit Profile"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-[12.5px] text-muted-foreground",
						children: "Name and phone update your workspace account. Email is managed by your administrator."
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-5 p-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Group, {
						title: "Personal Information",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Full Name",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Email",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.email,
									onChange: (e) => setDraft({
										...draft,
										email: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Phone",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.phone,
									onChange: (e) => setDraft({
										...draft,
										phone: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Location",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.location,
									onChange: (e) => setDraft({
										...draft,
										location: e.target.value
									})
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Group, {
						title: "Role & Department",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Department",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.department,
									onChange: (e) => setDraft({
										...draft,
										department: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Role",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.role,
									onChange: (e) => setDraft({
										...draft,
										role: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Bio",
								full: true,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[88px] py-2",
									value: draft.bio,
									onChange: (e) => setDraft({
										...draft,
										bio: e.target.value
									})
								})
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 border-t border-border/70 px-5 py-3.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setTab("Overview"),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: saveProfile,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save Changes"]
					})]
				})
			]
		}),
		tab === "Security" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "[&>div]:p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-b border-border/70 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-[15px] font-semibold tracking-[-0.02em]",
					children: "Security Settings"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-[12.5px] text-muted-foreground",
					children: "Keep your account protected with a strong password and two-factor authentication."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5 p-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Group, {
					title: "Password",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Current Password",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								autoComplete: "current-password",
								className: inputCls,
								value: passwords.current,
								onChange: (e) => setPasswords({
									...passwords,
									current: e.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "New Password",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								autoComplete: "new-password",
								className: inputCls,
								value: passwords.next,
								onChange: (e) => setPasswords({
									...passwords,
									next: e.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Confirm New Password",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								autoComplete: "new-password",
								className: inputCls,
								value: passwords.confirm,
								onChange: (e) => setPasswords({
									...passwords,
									confirm: e.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								onClick: changePassword,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-4 w-4" }), "Change Password"]
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[16px] border border-border/70 bg-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3 px-4 py-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-success-soft text-success",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-5 w-5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[13.5px] font-semibold",
										children: "Two-Factor Authentication"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12.5px] text-muted-foreground",
										children: profile.twoFactor ? "Enabled — a verification code is required at sign-in." : "Disabled — add an authenticator app for extra protection."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									size: "sm",
									disabled: Boolean(twoFaStatus?.required && twoFaStatus.enabled),
									onClick: () => void toggleTwoFactor(),
									children: twoFaStatus?.enabled ? "Disable" : twoFaSecret ? "Verify & Enable" : "Set up"
								})
							]
						}),
						twoFaSecret && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 border-t border-border/70 bg-muted/25 px-4 py-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Add this secret to your authenticator app, then verify the current code."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
									className: "block break-all rounded-[10px] border border-border/70 bg-card px-3 py-2 font-mono text-sm",
									children: twoFaSecret
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									inputMode: "numeric",
									autoComplete: "one-time-code",
									value: twoFaCode,
									onChange: (event) => setTwoFaCode(event.target.value),
									placeholder: "6-digit authenticator code"
								})
							]
						}),
						twoFaStatus?.enabled && !twoFaStatus.required && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "border-t border-border/70 bg-muted/25 px-4 py-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Password confirmation to disable",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									className: inputCls,
									value: disablePassword,
									onChange: (event) => setDisablePassword(event.target.value)
								})
							})
						}),
						twoFaStatus?.required && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "border-t border-border/70 px-4 py-3 text-xs text-muted-foreground",
							children: "Your role requires two-factor authentication. Ask an administrator to change your role before disabling it."
						})
					]
				})]
			})]
		}),
		tab === "Preferences" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "[&>div]:p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-b border-border/70 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-[15px] font-semibold tracking-[-0.02em]",
					children: "Preferences"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-[12.5px] text-muted-foreground",
					children: "Choose how your workspace looks and reads."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "divide-y divide-border/70",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrefRow, {
						label: "Language",
						hint: "Interface and notification language",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							className: "h-9 w-[190px]",
							value: profile.language,
							onChange: (v) => {
								const language = v.toLowerCase();
								api.put(`/preferences/language`, { value: language === "english" ? "en" : language }).then(() => {
									setProfile({
										...profile,
										language: v
									});
									toast.success("Language preference saved");
								}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not save language preference"));
							},
							options: [
								"English",
								"Hindi",
								"Marathi",
								"Tamil"
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrefRow, {
						label: "Timezone",
						hint: "Managed in Company Settings by an administrator",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							className: "h-9 w-[190px]",
							value: profile.timezone,
							onChange: () => toast.error("Timezone is managed in Company Settings by an administrator."),
							options: [
								"Asia/Kolkata (IST)",
								"Asia/Dubai (GST)",
								"Asia/Singapore (SGT)",
								"UTC"
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrefRow, {
						label: "Theme",
						hint: "Appearance of the CRM on this device",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							className: "h-9 w-[190px]",
							value: profile.theme,
							onChange: (v) => {
								const theme = v.toLowerCase();
								api.put(`/preferences/theme`, { value: theme }).then(() => {
									setProfile({
										...profile,
										theme: v
									});
									toast.success("Theme preference saved");
								}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not save theme preference"));
							},
							options: [
								"Light",
								"Dark",
								"System"
							]
						})
					})
				]
			})]
		})
	] });
}
var inputCls = "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Group({ title, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-[16px] border border-border/70 bg-muted/25 p-4 dark:bg-white/[0.03]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
			className: "mb-3 text-[13px] font-semibold tracking-[-0.01em] text-foreground",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3 sm:grid-cols-2",
			children
		})]
	});
}
function PrefRow({ label, hint, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap items-center justify-between gap-3 px-5 py-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-[13.5px] font-medium",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-[12.5px] text-muted-foreground",
			children: hint
		})] }), children]
	});
}
function Field({ label, full, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block" + (full ? " sm:col-span-2" : ""),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
//#endregion
export { Profile as component };
