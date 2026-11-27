import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage, r as useAuth } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Bt as LogOut, Fn as CircleCheck, Mn as CircleX, T as Trash2, U as ShieldCheck, Zn as Building2, c as Wallet, ot as Plus, u as Users } from "../_libs/lucide-react.mjs";
import { S as Pill, n as Card } from "./kit-DUwfeiWe.mjs";
import { S as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/superadmin-aowNP_us.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function AdminPage() {
	const navigate = useNavigate();
	const { user, logout } = useAuth();
	const qc = useQueryClient();
	const [tab, setTab] = (0, import_react.useState)("overview");
	const [busy, setBusy] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (user && !user.isPlatformAdmin) {
			toast.error("Platform admin access required");
			navigate({ to: "/superadmin/login" });
		}
	}, [user, navigate]);
	const orgsQuery = useQuery({
		queryKey: ["platform", "organizations"],
		queryFn: () => api.get("/platform/organizations"),
		enabled: Boolean(user?.isPlatformAdmin)
	});
	const plansQuery = useQuery({
		queryKey: ["platform", "plans"],
		queryFn: () => api.get("/platform/plans"),
		enabled: Boolean(user?.isPlatformAdmin)
	});
	const orgs = orgsQuery.data ?? [];
	const plans = plansQuery.data ?? [];
	const totalMembers = orgs.reduce((s, o) => s + (o.members ?? 0), 0);
	const changePlan = async (orgId, planKey) => {
		setBusy(orgId);
		try {
			await api.patch(`/platform/organizations/${orgId}/plan`, {
				planKey,
				status: "active"
			});
			toast.success("Plan updated");
			await qc.invalidateQueries({ queryKey: ["platform", "organizations"] });
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			setBusy("");
		}
	};
	const deletePlan = async (key) => {
		if (!confirm(`Delete plan "${key}"? This cannot be undone.`)) return;
		setBusy(key);
		try {
			await api.delete(`/platform/plans/${key}`);
			toast.success("Plan deleted");
			await qc.invalidateQueries({ queryKey: ["platform", "plans"] });
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			setBusy("");
		}
	};
	const [newPlan, setNewPlan] = (0, import_react.useState)({
		key: "",
		name: "",
		priceMonthly: "",
		features: ""
	});
	const createPlan = async () => {
		if (!newPlan.key.trim() || !newPlan.name.trim()) {
			toast.error("Key and name are required");
			return;
		}
		setBusy("create-plan");
		try {
			await api.post("/platform/plans", {
				key: newPlan.key.trim(),
				name: newPlan.name.trim(),
				priceMonthly: Number(newPlan.priceMonthly) || 0,
				priceYearly: 0,
				currency: "INR",
				features: newPlan.features.split(",").map((s) => s.trim()).filter(Boolean),
				limits: {},
				popular: false,
				position: plans.length
			});
			toast.success("Plan created");
			setNewPlan({
				key: "",
				name: "",
				priceMonthly: "",
				features: ""
			});
			await qc.invalidateQueries({ queryKey: ["platform", "plans"] });
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			setBusy("");
		}
	};
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: "Loading…"
		})
	});
	if (!user.isPlatformAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen items-center justify-center flex-col gap-3 px-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-10 w-10 text-muted-foreground" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: "Platform admin access required"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Sign in with a super admin account to manage customer workspaces."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				onClick: async () => {
					await logout();
					navigate({ to: "/superadmin/login" });
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "h-3.5 w-3.5" }), "Sign out"]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-[#f8fafc]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "border-b bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-7xl items-center justify-between px-6 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-6 w-6 text-primary" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-lg font-semibold tracking-tight",
							children: "Trevion Platform"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "blue",
							children: "Super admin"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm text-muted-foreground",
						children: user.name ?? user.email
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: async () => {
							await logout();
							navigate({ to: "/superadmin/login" });
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "h-3.5 w-3.5" }), "Sign out"]
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mx-auto flex max-w-7xl gap-1 px-6 pb-3",
				children: [
					"overview",
					"companies",
					"plans"
				].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setTab(t),
					className: `rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`,
					children: t
				}, t))
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-7xl space-y-6 px-6 py-6",
			children: [
				orgsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Loading…"
				}),
				orgsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-destructive",
					children: ["Could not load companies: ", errorMessage(orgsQuery.error)]
				}),
				tab === "overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 sm:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Companies",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-8 w-8 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-2xl font-bold",
									children: orgs.length
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Registered workspaces"
								})] })]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Team members",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-8 w-8 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-2xl font-bold",
									children: totalMembers
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Across all companies"
								})] })]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Plans",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-8 w-8 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-2xl font-bold",
									children: plans.length
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Available plans"
								})] })]
							})
						})
					]
				}),
				tab === "companies" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Customer companies",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b text-left text-xs text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Company"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Slug"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Members"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Plan"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Status"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Created"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-4",
										children: "Change plan"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [orgs.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b last:border-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4 font-medium",
										children: o.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4 text-muted-foreground",
										children: o.slug
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4",
										children: o.members
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4",
										children: o.planKey ?? "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: o.status === "active" || o.status === "Active" ? "green" : "gray",
											children: o.status
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4 text-muted-foreground",
										children: new Date(o.createdAt).toLocaleDateString()
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 pr-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											className: "h-8 rounded-md border bg-background px-2 text-xs",
											value: o.planKey ?? "",
											disabled: busy === o.id,
											onChange: (e) => void changePlan(o.id, e.target.value),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: "—"
											}), plans.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: p.key,
												children: p.name
											}, p.key))]
										})
									})
								]
							}, o.id)), orgs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								colSpan: 7,
								className: "py-6 text-center text-sm text-muted-foreground",
								children: "No customer companies yet."
							}) })] })]
						})
					})
				}),
				tab === "plans" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						title: "Create plan",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 rounded-md border bg-white px-3 text-sm",
									placeholder: "Key (e.g. pro)",
									value: newPlan.key,
									onChange: (e) => setNewPlan((p) => ({
										...p,
										key: e.target.value
									}))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 rounded-md border bg-white px-3 text-sm",
									placeholder: "Name",
									value: newPlan.name,
									onChange: (e) => setNewPlan((p) => ({
										...p,
										name: e.target.value
									}))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 rounded-md border bg-white px-3 text-sm",
									placeholder: "Price monthly",
									value: newPlan.priceMonthly,
									onChange: (e) => setNewPlan((p) => ({
										...p,
										priceMonthly: e.target.value
									}))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 rounded-md border bg-white px-3 text-sm",
									placeholder: "Features (comma separated)",
									value: newPlan.features,
									onChange: (e) => setNewPlan((p) => ({
										...p,
										features: e.target.value
									}))
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								disabled: busy === "create-plan",
								onClick: () => void createPlan(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), " Create plan"]
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Plans",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b text-left text-xs text-muted-foreground",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pr-4",
											children: "Key"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pr-4",
											children: "Name"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pr-4",
											children: "Price/mo"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pr-4",
											children: "Features"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pr-4",
											children: "Popular"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "py-2 pr-4" })
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [plans.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b last:border-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-4 font-mono text-xs",
											children: p.key
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-4 font-medium",
											children: p.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2 pr-4",
											children: [
												p.currency,
												" ",
												p.priceMonthly
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-4 text-muted-foreground text-xs",
											children: (p.features ?? []).join(", ") || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-4",
											children: p.popular ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 text-green-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-4 w-4 text-muted-foreground" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "outline",
												disabled: busy === p.key,
												onClick: () => void deletePlan(p.key),
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
											})
										})
									]
								}, p.key)), plans.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									colSpan: 6,
									className: "py-6 text-center text-sm text-muted-foreground",
									children: "No plans yet."
								}) })] })]
							})
						})
					})]
				})
			]
		})]
	});
}
//#endregion
export { AdminPage as component };
