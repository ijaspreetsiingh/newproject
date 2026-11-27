import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { G as useInviteMember, Mt as useUpdateMember, et as useMembers, pt as useRoles, vt as useStaffResetPassword } from "./hooks-BX3CM8Hn.mjs";
import { Zt as KeyRound, _ as UserCheck, ot as Plus, p as UserX, vt as Pencil } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, R as Toolbar, _ as FormDrawer, b as NativeSelect, k as SheetTitle, m as FieldInput, r as DataTable, v as IconBtn, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { t as Switch } from "./switch-CvziVj_V.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/staff.sales-executive-Coq1xPgu.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var MODULES = [
	"Dashboard",
	"Leads",
	"Follow Ups",
	"Meetings",
	"Cold Data",
	"AutoDialer",
	"Lost Leads",
	"Calendar",
	"Reports",
	"WhatsApp",
	"Email Marketing",
	"Attendance",
	"Track Location",
	"Assets Library",
	"Invoices",
	"Itineraries",
	"Travel Bookings",
	"Live Operations",
	"Master Listings",
	"Travel Quotations",
	"Vouchers",
	"Staff",
	"Integrations",
	"Tools",
	"About Company",
	"Settings",
	"Trevion Academy"
];
var ROLES = [
	"Admin",
	"Sales Executive",
	"Senior Sales Executive",
	"Team Leader"
];
var SEED = [
	{
		id: "EMP-1001",
		name: "Rahul Sharma",
		role: "Senior Sales Executive",
		email: "rahul.sharma@trevion.in",
		phone: "+91 98123 40001",
		createdBy: "BD Admin 3",
		createdDate: "12 Jan 2026",
		status: "Active"
	},
	{
		id: "EMP-1002",
		name: "Priya Verma",
		role: "Sales Executive",
		email: "priya.verma@trevion.in",
		phone: "+91 98123 40002",
		createdBy: "BD Admin 3",
		createdDate: "15 Jan 2026",
		status: "Active"
	},
	{
		id: "EMP-1003",
		name: "Amit Kumar",
		role: "Sales Executive",
		email: "amit.kumar@trevion.in",
		phone: "+91 98123 40003",
		createdBy: "BD Admin 3",
		createdDate: "20 Feb 2026",
		status: "Active"
	},
	{
		id: "EMP-1004",
		name: "Neha Singh",
		role: "Sales Executive",
		email: "neha.singh@trevion.in",
		phone: "+91 98123 40004",
		createdBy: "Rahul Sharma",
		createdDate: "04 Mar 2026",
		status: "Active"
	},
	{
		id: "EMP-1005",
		name: "Vikas Gupta",
		role: "Team Leader",
		email: "vikas.gupta@trevion.in",
		phone: "+91 98123 40005",
		createdBy: "BD Admin 3",
		createdDate: "18 Mar 2026",
		status: "Active"
	},
	{
		id: "EMP-1006",
		name: "Pooja Mehta",
		role: "Sales Executive",
		email: "pooja.mehta@trevion.in",
		phone: "+91 98123 40006",
		createdBy: "Rahul Sharma",
		createdDate: "02 Apr 2026",
		status: "Active"
	},
	{
		id: "EMP-1007",
		name: "Rohit Yadav",
		role: "Sales Executive",
		email: "rohit.yadav@trevion.in",
		phone: "+91 98123 40007",
		createdBy: "BD Admin 3",
		createdDate: "21 May 2026",
		status: "Active"
	},
	{
		id: "EMP-1008",
		name: "Sneha Kapoor",
		role: "Senior Sales Executive",
		email: "sneha.kapoor@trevion.in",
		phone: "+91 98123 40008",
		createdBy: "BD Admin 3",
		createdDate: "09 Jun 2026",
		status: "Active"
	},
	{
		id: "EMP-1009",
		name: "Arjun Malhotra",
		role: "Sales Executive",
		email: "arjun.malhotra@trevion.in",
		phone: "+91 98123 40009",
		createdBy: "Rahul Sharma",
		createdDate: "14 Jul 2026",
		status: "Active"
	},
	{
		id: "EMP-1010",
		name: "Kavita Joshi",
		role: "Sales Executive",
		email: "kavita.joshi@trevion.in",
		phone: "+91 98123 40010",
		createdBy: "BD Admin 3",
		createdDate: "27 Aug 2026",
		status: "Inactive"
	}
];
var DEFAULT_PERMISSIONS = [
	"Dashboard",
	"Leads",
	"Follow Ups",
	"Meetings"
];
function defaultPerms() {
	const out = {};
	SEED.forEach((e) => {
		const map = {};
		MODULES.forEach((m) => {
			map[m] = DEFAULT_PERMISSIONS.includes(m);
		});
		out[e.id] = map;
	});
	return out;
}
defaultPerms();
function SalesExecutive() {
	const membersQuery = useMembers();
	const rolesQuery = useRoles();
	const inviteMember = useInviteMember();
	const updateMember = useUpdateMember();
	const rows = (membersQuery.data ?? []).map((member) => ({
		id: member.id,
		name: member.name,
		roleKey: member.roleKey,
		role: member.roleName === "Branch manager" ? "Team Leader" : member.roleName === "Sales" ? "Sales Executive" : member.roleName || member.roleKey,
		email: member.email,
		phone: member.phone ?? "",
		createdBy: "—",
		createdDate: "—",
		status: member.active ? "Active" : "Inactive"
	}));
	const [q, setQ] = (0, import_react.useState)("");
	const [status, setStatus] = (0, import_react.useState)("Active");
	const [editTarget, setEditTarget] = (0, import_react.useState)(null);
	const [editDraft, setEditDraft] = (0, import_react.useState)(null);
	const [editModules, setEditModules] = (0, import_react.useState)([]);
	const [editActions, setEditActions] = (0, import_react.useState)([]);
	const resetPassword = useStaffResetPassword();
	const openEdit = (row) => {
		setEditTarget(row);
		setEditDraft({ ...row });
		const role = rolesQuery.data?.find((r) => r.key === row.roleKey);
		const mods = role?.permissions.modules;
		const acts = role?.permissions.actions;
		MODULES.map((m) => backendModuleIds[m] ?? m.toLowerCase());
		setEditModules(mods === "*" ? [...MODULES] : MODULES.filter((m) => (mods ?? []).includes(backendModuleIds[m] ?? m.toLowerCase())));
		setEditActions(acts === "*" ? [
			"view",
			"create",
			"edit",
			"approve",
			"export",
			"delete"
		] : (acts ?? []).map((a) => a));
	};
	const addExecutive = async (values) => {
		const name = (values["Staff Name"] ?? "").trim();
		const email = (values["Email Address"] ?? "").trim();
		if (!name || !email) {
			toast.error("Name and email are required");
			return;
		}
		const role = values["Company Role"] || ROLES[0] || "Sales Executive";
		const roleKey = role === "Team Leader" ? "branch_manager" : role === "Admin" ? "company_admin" : "sales";
		try {
			const invitation = await inviteMember.mutateAsync({
				name,
				email,
				roleKey,
				...values["Phone Number"] ? { phone: values["Phone Number"] } : {},
				...values["Password"] ? { password: values["Password"] } : {}
			});
			if (values["Status"] === "Inactive") await updateMember.mutateAsync({
				id: invitation.id,
				input: { active: false }
			});
			toast.success(invitation.newUser && invitation.temporaryPassword ? `${name} invited. One-time temporary password: ${invitation.temporaryPassword}` : `${name} added to the team with their existing account`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not invite this team member");
		}
	};
	const filtered = rows.filter((r) => (r.name + r.email + r.id).toLowerCase().includes(q.toLowerCase()) && (status === "All" || r.status === status));
	const activeCount = rows.filter((r) => r.status === "Active").length;
	const inactiveCount = rows.filter((r) => r.status === "Inactive").length;
	const toggleStatus = async (row) => {
		const next = row.status === "Active" ? "Inactive" : "Active";
		try {
			await updateMember.mutateAsync({
				id: row.id,
				input: { active: next === "Active" }
			});
			toast.success(`${row.name} ${next === "Active" ? "activated" : "deactivated"}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update team access");
		}
	};
	const backendModuleIds = {
		Dashboard: "dashboard",
		Leads: "leads",
		"Follow Ups": "tasks",
		Meetings: "meetings",
		"Cold Data": "cold_data",
		AutoDialer: "autodialer",
		"Lost Leads": "leads",
		Calendar: "calendar",
		Reports: "reports",
		WhatsApp: "inbox",
		"Email Marketing": "campaigns",
		Attendance: "attendance",
		"Track Location": "operations",
		"Assets Library": "assets",
		Invoices: "finance",
		Itineraries: "itineraries",
		"Travel Bookings": "bookings",
		"Live Operations": "operations",
		"Master Listings": "suppliers",
		"Travel Quotations": "quotations",
		Vouchers: "vouchers",
		Staff: "settings",
		Integrations: "integrations",
		Tools: "tools",
		"About Company": "settings",
		Settings: "settings",
		"Trevion Academy": "academy"
	};
	const cols = [
		{
			key: "id",
			label: "Unique ID",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs text-muted-foreground",
				children: r.id
			})
		},
		{
			key: "name",
			label: "Staff Name",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.name
			})
		},
		{
			key: "role",
			label: "Company Role"
		},
		{
			key: "email",
			label: "Email Address",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-primary",
				children: r.email
			})
		},
		{
			key: "phone",
			label: "Phone Number"
		},
		{
			key: "createdBy",
			label: "Created By"
		},
		{
			key: "createdDate",
			label: "Created Date",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.createdDate
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "actions",
			label: "Actions",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
						title: "Edit sales executive",
						onClick: () => openEdit(r),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
						title: r.status === "Active" ? "Deactivate" : "Activate",
						onClick: () => toggleStatus(r),
						children: r.status === "Active" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "h-3.5 w-3.5 text-destructive" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-3.5 w-3.5 text-success" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
						title: "Reset password",
						onClick: () => resetPassword.mutate(r.id, {
							onSuccess: (result) => toast.success(`Password reset for ${r.email}. Temporary password: ${result.temporaryPassword}`),
							onError: () => toast.error(`Could not reset the password for ${r.email}`)
						}),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-3.5 w-3.5" })
					})
				]
			})
		}
	];
	const addSections = [{
		title: "Sales Executive Details",
		fields: [
			{ label: "Staff Name" },
			{
				label: "Company Role",
				type: "select",
				options: ROLES
			},
			{
				label: "Email Address",
				type: "email"
			},
			{ label: "Phone Number" },
			{ label: "Password" },
			{
				label: "Status",
				type: "select",
				options: ["Active", "Inactive"]
			}
		]
	}];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Sales Executive",
			subtitle: "Manage real workspace memberships, invitations and role-based access."
		}),
		membersQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading team members from the workspace…"
		}),
		membersQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
			children: "Could not load team members from the workspace API."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 3,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total",
					value: rows.length,
					sub: "sales executives",
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: activeCount,
					sub: "currently enabled",
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Inactive",
					value: inactiveCount,
					sub: "disabled accounts",
					tone: "red"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search by name, email or ID...",
				value: q,
				onChange: setQ
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
				className: "w-[140px]",
				value: status,
				onChange: setStatus,
				options: [
					"All",
					"Active",
					"Inactive"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
				title: "Add Sales Executive",
				submit: "Create Executive",
				sections: addSections,
				onSubmit: addExecutive,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Sales Executive"]
				})
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			checkbox: true,
			cols,
			rows: filtered,
			total: filtered.length,
			label: "sales executives"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: !!editTarget,
			onOpenChange: (o) => {
				if (!o) {
					setEditTarget(null);
					setEditDraft(null);
				}
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-2xl",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: "Edit Sales Executive" }) }),
					editTarget && editDraft && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 space-y-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "mb-3 text-sm font-semibold text-foreground",
								children: "Profile & Credentials"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 sm:grid-cols-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
										label: "Full Name",
										value: editDraft.name,
										onChange: (value) => setEditDraft((current) => current ? {
											...current,
											name: value
										} : current)
									} }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
										label: "Email Address",
										type: "email",
										value: editDraft.email,
										onChange: (value) => setEditDraft((current) => current ? {
											...current,
											email: value
										} : current)
									} }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
										label: "Phone Number",
										value: editDraft.phone,
										onChange: (value) => setEditDraft((current) => current ? {
											...current,
											phone: value
										} : current)
									} }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
										label: "Company Role",
										type: "select",
										options: ROLES,
										value: editDraft.role,
										onChange: (value) => {
											setEditDraft((current) => current ? {
												...current,
												role: value
											} : current);
											const rk = value === "Team Leader" ? "branch_manager" : value === "Admin" ? "company_admin" : "sales";
											const r = rolesQuery.data?.find((x) => x.key === rk);
											const mods = r?.permissions.modules;
											const acts = r?.permissions.actions;
											if (mods === "*") setEditModules([...MODULES]);
											else if (Array.isArray(mods)) setEditModules(MODULES.filter((m) => mods.includes(backendModuleIds[m] ?? m.toLowerCase())));
											if (acts === "*") setEditActions([
												"view",
												"create",
												"edit",
												"approve",
												"export",
												"delete"
											]);
											else if (Array.isArray(acts)) setEditActions(acts);
										}
									} }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground",
										children: "Reset a password from the Actions column. The reset revokes existing sessions and returns a one-time password."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f: {
										label: "Status",
										type: "select",
										options: ["Active", "Inactive"],
										value: editDraft.status,
										onChange: (value) => setEditDraft((current) => current ? {
											...current,
											status: value === "Inactive" ? "Inactive" : "Active"
										} : current)
									} })
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-3 flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-sm font-semibold text-foreground",
										children: "System Permissions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs text-muted-foreground",
										children: [
											editModules.length,
											"/",
											MODULES.length,
											" modules · ",
											editActions.length,
											"/6 actions"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-3 text-xs text-muted-foreground",
									children: "Tick modules and actions this staff member may use. Saving creates a custom role for them (base role for others unchanged)."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-3 rounded-[12px] border border-border/70 bg-card p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mb-2 text-xs font-semibold text-foreground",
										children: "Actions (applied to all allowed modules)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-3",
										children: [[
											"view",
											"create",
											"edit",
											"approve",
											"export",
											"delete"
										].map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-center gap-1.5 text-xs capitalize",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
												checked: editActions.includes(a),
												onCheckedChange: (c) => setEditActions((prev) => c ? [.../* @__PURE__ */ new Set([...prev, a])] : prev.filter((x) => x !== a))
											}), a]
										}, a)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-center gap-1.5 text-xs font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
												checked: editActions.length === 6,
												onCheckedChange: (c) => setEditActions(c ? [
													"view",
													"create",
													"edit",
													"approve",
													"export",
													"delete"
												] : [])
											}), "All"]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid gap-2 sm:grid-cols-2",
									children: MODULES.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center justify-between gap-3 rounded-[12px] border border-border/70 bg-card px-3 py-2 text-[13px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: m }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
											checked: editModules.includes(m),
											onCheckedChange: (c) => setEditModules((prev) => c ? [.../* @__PURE__ */ new Set([...prev, m])] : prev.filter((x) => x !== m))
										})]
									}, m))
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setEditTarget(null),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: async () => {
								if (!editDraft || !editTarget) return;
								if (editDraft.email !== editTarget.email) {
									toast.error("Email addresses cannot be changed from this screen. Invite the correct account instead.");
									return;
								}
								try {
									const baseRoleKey = editDraft.role === "Team Leader" ? "branch_manager" : editDraft.role === "Admin" ? "company_admin" : "sales";
									const moduleIds = editModules.map((m) => backendModuleIds[m] ?? m.toLowerCase());
									const permissions = {
										modules: moduleIds.length === MODULES.length ? "*" : moduleIds,
										actions: editActions.length === 6 ? "*" : editActions
									};
									const baseRole = rolesQuery.data?.find((r) => r.key === baseRoleKey);
									const baseMods = baseRole?.permissions.modules;
									const baseActs = baseRole?.permissions.actions;
									const baseModArr = baseMods === "*" ? MODULES.map((m) => backendModuleIds[m] ?? m.toLowerCase()) : baseMods ?? [];
									const baseActArr = baseActs === "*" ? [
										"view",
										"create",
										"edit",
										"approve",
										"export",
										"delete"
									] : baseActs ?? [];
									const isCustom = JSON.stringify([...moduleIds].sort()) !== JSON.stringify([...baseModArr].sort()) || JSON.stringify([...editActions].sort()) !== JSON.stringify([...baseActArr].sort());
									let roleKey = baseRoleKey;
									if (isCustom) {
										const customName = `Custom - ${editDraft.name}`;
										const existing = rolesQuery.data?.find((r) => r.name === customName);
										if (existing) {
											await api.patch(`/roles/${existing.id}`, { permissions });
											roleKey = existing.key;
										} else roleKey = (await api.post("/roles", {
											name: customName,
											description: `Custom permissions for ${editDraft.name}`,
											permissions
										})).key;
									}
									await updateMember.mutateAsync({
										id: editDraft.id,
										input: {
											name: editDraft.name,
											phone: editDraft.phone,
											roleKey,
											active: editDraft.status === "Active"
										}
									});
									toast.success(isCustom ? "Team member updated with custom permissions" : "Team member updated");
									setEditTarget(null);
									setEditDraft(null);
									await rolesQuery.refetch();
								} catch (error) {
									toast.error(error instanceof Error ? error.message : "Could not update team member");
								}
							},
							children: "Save Changes"
						})]
					})
				]
			})
		})
	] });
}
//#endregion
export { SalesExecutive as component };
