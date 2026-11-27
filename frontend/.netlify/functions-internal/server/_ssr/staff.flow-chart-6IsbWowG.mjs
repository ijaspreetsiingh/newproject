import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { $ as useMemberHierarchy, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Ft as Maximize2, O as Target, g as UserCog, kt as Minimize2, u as Users, wt as Network, xn as Download } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, M as Stat, N as Stats, O as SheetHeader, S as Pill, k as SheetTitle, n as Card, r as DataTable, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/staff.flow-chart-6IsbWowG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ADMIN = "BD Admin 3";
var TEAMS = [
	{
		id: "t1",
		leader: "Rahul Sharma",
		members: [
			"Priya Verma",
			"Amit Kumar",
			"Neha Singh",
			"Vikas Gupta"
		]
	},
	{
		id: "t2",
		leader: "Pooja Mehta",
		members: [
			"Rohit Yadav",
			"Sneha Kapoor",
			"Arjun Malhotra"
		]
	},
	{
		id: "t3",
		leader: "Kavita Joshi",
		members: [
			"Manish Tiwari",
			"Anjali Rao",
			"Deepak Chauhan"
		]
	}
];
var NODE_STYLE = {
	blue: "border-primary/40 bg-info-soft",
	violet: "border-violet/40 bg-violet-soft",
	green: "border-success/40 bg-success-soft"
};
function NodeCard({ info, tone, reports, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		onClick,
		className: cn("w-44 rounded-xl border-2 p-3 text-left shadow-card transition-transform hover:-translate-y-0.5", NODE_STYLE[tone]),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "truncate text-sm font-semibold text-foreground",
				children: info.name
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] text-muted-foreground",
				children: info.role
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex items-center justify-between text-[10px] font-medium text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [reports, " reports"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [info.leads, " leads"] })]
			})
		]
	});
}
[...TEAMS.map((t, i) => ({
	employee: t.leader,
	reportsTo: ADMIN,
	role: "Team Leader",
	team: `Team ${i + 1}`
})), ...TEAMS.flatMap((t, i) => t.members.map((m) => ({
	employee: m,
	reportsTo: t.leader,
	role: "Sales Executive",
	team: `Team ${i + 1}`
})))];
var REPORT_COLS = [
	{
		key: "employee",
		label: "Employee",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: r.employee
		})
	},
	{
		key: "reportsTo",
		label: "Reports To"
	},
	{
		key: "role",
		label: "Role",
		render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
			tone: r.role === "Company Admin" ? "blue" : r.role === "Team Leader" ? "violet" : "green",
			children: r.role
		})
	},
	{
		key: "team",
		label: "Team"
	}
];
function FlowChart() {
	const hierarchyQuery = useMemberHierarchy();
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const roots = hierarchyQuery.data?.roots ?? [];
	const adminNode = roots.find((member) => member.roleKey === "company_admin") ?? roots[0];
	const adminName = adminNode?.name ?? "No company administrator";
	const teams = (adminNode?.children ?? []).map((leader) => ({
		id: leader.id,
		leader: leader.name,
		members: leader.children.map((member) => member.name)
	}));
	const leadCount = (name) => (leadsQuery.data?.items ?? []).filter((lead) => lead.owner === name && lead.status !== "Lost").length;
	const [expanded, setExpanded] = (0, import_react.useState)({ root: true });
	const [node, setNode] = (0, import_react.useState)(null);
	const expandAll = () => setExpanded(Object.fromEntries([["root", true], ...teams.map((team) => [team.id, true])]));
	const collapseAll = () => setExpanded(Object.fromEntries([["root", false], ...teams.map((team) => [team.id, false])]));
	const leaders = teams.length;
	const executives = teams.reduce((n, t) => n + t.members.length, 0);
	const totalLeads = teams.reduce((n, t) => n + leadCount(t.leader) + t.members.reduce((m, x) => m + leadCount(x), 0), 0);
	const reportRows = [
		...adminNode ? [{
			employee: adminName,
			reportsTo: "—",
			role: adminNode.roleName,
			team: adminNode.branch || "All Teams"
		}] : [],
		...teams.map((t, i) => ({
			employee: t.leader,
			reportsTo: adminName,
			role: (adminNode?.children ?? []).find((member) => member.id === t.id)?.roleName ?? "Team Leader",
			team: (adminNode?.children ?? []).find((member) => member.id === t.id)?.branch ?? `Team ${i + 1}`
		})),
		...teams.flatMap((t, i) => t.members.map((m) => ({
			employee: m,
			reportsTo: t.leader,
			role: (adminNode?.children ?? []).find((leader) => leader.id === t.id)?.children.find((member) => member.name === m)?.roleName ?? "Team Member",
			team: (adminNode?.children ?? []).find((leader) => leader.id === t.id)?.branch ?? `Team ${i + 1}`
		})))
	];
	const adminInfo = {
		name: adminName,
		role: adminNode?.roleName ?? "Company Admin",
		team: "All Teams",
		members: teams.map((t) => t.leader),
		leads: totalLeads
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Flow Chart",
			subtitle: "Organisation hierarchy, direct reports and active leads.",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: expandAll,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "h-4 w-4" }), "Expand All"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: collapseAll,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minimize2, { className: "h-4 w-4" }), "Collapse All"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => downloadCsv("team-reporting-structure.csv", [
						{
							key: "employee",
							label: "Employee"
						},
						{
							key: "reportsTo",
							label: "Reports to"
						},
						{
							key: "role",
							label: "Role"
						},
						{
							key: "team",
							label: "Branch / Team"
						}
					], reportRows),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export Chart"]
				})
			] })
		}),
		hierarchyQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading team reporting lines…"
		}),
		hierarchyQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
			children: "Could not load the real reporting hierarchy."
		}),
		(hierarchyQuery.data?.orphans.length ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mb-3 rounded-md border border-warning/30 bg-warning-soft p-3 text-sm text-warning",
			children: [hierarchyQuery.data?.orphans.length, " staff member(s) have a missing or circular manager link. Fix their reporting lines in the Staff settings."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Members",
				value: hierarchyQuery.data?.total ?? 0,
				sub: "in hierarchy",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
				tone: "blue"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Team Leaders",
				value: leaders,
				sub: "report to admin",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCog, { className: "h-5 w-5" }),
				tone: "violet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Sales Executives",
				value: executives,
				sub: "leaf members",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Network, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Active Leads",
				value: totalLeads,
				sub: "across the team",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "h-5 w-5" }),
				tone: "orange"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: "Organisation Hierarchy",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-3",
				children: [
					["Company Admin", "bg-info-soft border-primary/40"],
					["Team Leader", "bg-violet-soft border-violet/40"],
					["Sales Executive", "bg-success-soft border-success/40"]
				].map(([label, cls]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-1.5 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("h-3 w-3 rounded border-2", cls) }), label]
				}, label))
			}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-[760px] flex-col items-center py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeCard, {
						info: adminInfo,
						tone: "blue",
						reports: leaders,
						onClick: () => setNode(adminInfo)
					}), expanded["root"] && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-6 w-px bg-border" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex w-full justify-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute left-[16.6%] right-[16.6%] top-0 h-px bg-border" }), teams.map((t, i) => {
							const leaderInfo = {
								name: t.leader,
								role: "Team Leader",
								team: `Team ${i + 1}`,
								members: t.members,
								leads: leadCount(t.leader)
							};
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative flex w-1/3 flex-col items-center px-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-6 w-px bg-border" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeCard, {
										info: leaderInfo,
										tone: "violet",
										reports: t.members.length,
										onClick: () => setNode(leaderInfo)
									}),
									expanded[t.id] && t.members.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-px bg-border" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-col items-center gap-2",
										children: t.members.map((m) => {
											const memberInfo = {
												name: m,
												role: "Sales Executive",
												team: `Team ${i + 1}`,
												members: [],
												leads: leadCount(m)
											};
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-col items-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-px bg-border" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NodeCard, {
													info: memberInfo,
													tone: "green",
													reports: 0,
													onClick: () => setNode(memberInfo)
												})]
											}, m);
										})
									})] })
								]
							}, t.id);
						})]
					})] })]
				})
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "mb-3 text-sm font-semibold text-foreground",
				children: "Reporting Structure"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
				cols: REPORT_COLS,
				rows: reportRows,
				total: reportRows.length,
				label: "members",
				perPage: 20
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: !!node,
			onOpenChange: (o) => {
				if (!o) setNode(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: node?.name }) }), node && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium",
								children: node.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: [
									node.role,
									" · ",
									node.team
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: node.role === "Company Admin" ? "blue" : node.role === "Team Leader" ? "violet" : "green",
								children: node.role
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-muted p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Direct Reports"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-lg font-bold",
									children: node.members.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-muted p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Active Leads"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-lg font-bold",
									children: node.leads
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
							children: node.role === "Company Admin" ? "Team Leaders" : node.role === "Team Leader" ? "Team Members" : "Member"
						}), node.members.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "No direct reports."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5",
							children: node.members.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "gray",
								children: m
							}, m))
						})] })
					]
				})]
			})
		})
	] });
}
//#endregion
export { FlowChart as component };
