import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { C as useCreateLeave, K as useLeaveDecision, et as useMembers, q as useLeaves } from "./hooks-BX3CM8Hn.mjs";
import { _n as Eye, n as X, ot as Plus, zn as Check } from "../_libs/lucide-react.mjs";
import { A as SheetTrigger, D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, R as Toolbar, S as Pill, k as SheetTitle, r as DataTable, v as IconBtn, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as formatDateTime, i as formatDate, s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/attendance.leaves-O_BnUXKn.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var LEAVE_TYPES = [
	"Casual",
	"Sick",
	"Earned",
	"Unpaid"
];
function leaveToRow(leave) {
	const type = LEAVE_TYPES.includes(leave.type) ? leave.type : "Casual";
	const status = [
		"Pending",
		"Approved",
		"Rejected",
		"Cancelled"
	].includes(leave.status ?? "") ? leave.status : "Pending";
	return {
		id: numericId(leave.id),
		backendId: leave.id,
		employee: leave.userName || "Team member",
		type,
		from: formatDate(leave.fromDate),
		to: formatDate(leave.toDate),
		days: Number(leave.days ?? 0),
		reason: leave.reason || "—",
		applied: formatDateTime(typeof leave["applied"] === "string" ? leave["applied"] : void 0),
		status
	};
}
var TABS = [
	"ALL",
	"PENDING",
	"APPROVED",
	"REJECTED",
	"CANCELLED"
];
var TAB_STATUS = {
	ALL: null,
	PENDING: "Pending",
	APPROVED: "Approved",
	REJECTED: "Rejected",
	CANCELLED: "Cancelled"
};
var TYPE_TONE = {
	Casual: "blue",
	Sick: "red",
	Earned: "green",
	Unpaid: "gray"
};
function LeaveManagement() {
	const leavesQuery = useLeaves({
		scope: "team",
		pageSize: 500
	});
	const membersQuery = useMembers({ pageSize: 500 });
	const createLeave = useCreateLeave();
	const decideLeave = useLeaveDecision();
	const rows = (leavesQuery.data?.items ?? []).map(leaveToRow);
	const [tab, setTab] = (0, import_react.useState)("ALL");
	const [approveTarget, setApproveTarget] = (0, import_react.useState)(null);
	const [rejectTarget, setRejectTarget] = (0, import_react.useState)(null);
	const [viewTarget, setViewTarget] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const filterStatus = TAB_STATUS[tab] ?? null;
	const filtered = filterStatus ? rows.filter((r) => r.status === filterStatus) : rows;
	const pending = rows.filter((r) => r.status === "Pending").length;
	const approved = rows.filter((r) => r.status === "Approved").length;
	const rejected = rows.filter((r) => r.status === "Rejected").length;
	const confirmApprove = async () => {
		if (!approveTarget) return;
		if (!approveTarget.backendId) return;
		try {
			await decideLeave.mutateAsync({
				id: approveTarget.backendId,
				status: "Approved"
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not approve leave");
			return;
		}
		toast.success(`Leave approved for ${approveTarget.employee}`);
		setApproveTarget(null);
	};
	const confirmReject = async () => {
		if (!rejectTarget) return;
		if (!rejectTarget.backendId) return;
		try {
			await decideLeave.mutateAsync({
				id: rejectTarget.backendId,
				status: "Rejected",
				note: rejectReason
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not reject leave");
			return;
		}
		toast.success(`Leave rejected for ${rejectTarget.employee}`);
		setRejectTarget(null);
		setRejectReason("");
	};
	const cols = [
		{
			key: "sr",
			label: "Sr No",
			render: (_r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: i + 1
			})
		},
		{
			key: "employee",
			label: "Employee",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.employee
			})
		},
		{
			key: "type",
			label: "Leave Type",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: TYPE_TONE[r.type],
				children: r.type
			})
		},
		{
			key: "from",
			label: "From Date"
		},
		{
			key: "to",
			label: "To Date"
		},
		{
			key: "days",
			label: "Days",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: r.days
			})
		},
		{
			key: "reason",
			label: "Reason",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: r.reason
			})
		},
		{
			key: "applied",
			label: "Applied On",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.applied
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
				children: [r.status === "Pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
					title: "Approve leave",
					onClick: () => setApproveTarget(r),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 text-success" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
					title: "Reject leave",
					onClick: () => {
						setRejectReason("");
						setRejectTarget(r);
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5 text-destructive" })
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
					title: "View leave",
					onClick: () => setViewTarget(r),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" })
				})]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Leave Management",
			subtitle: "Approve, reject and track every employee leave request."
		}),
		leavesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading leave requests from the backend…"
		}),
		leavesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load leave requests: ", leavesQuery.error instanceof Error ? leavesQuery.error.message : "Please try again."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Pending",
				value: pending,
				sub: "awaiting action",
				tone: "orange"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Approved This Month",
				value: approved,
				sub: (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", {
					month: "long",
					year: "numeric"
				}),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Rejected",
				value: rejected,
				sub: "this month",
				tone: "red"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Requests",
				value: rows.length,
				sub: "all time",
				tone: "blue"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toolbar, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApplyLeaveDrawer, {
			members: membersQuery.data ?? [],
			onApply: async (leave) => {
				const member = (membersQuery.data ?? []).find((item) => item.name === leave.employee);
				try {
					await createLeave.mutateAsync({
						type: leave.type,
						fromDate: leave.from,
						toDate: leave.to,
						reason: leave.reason,
						...member ? { membershipId: member.id } : {}
					});
					toast.success(`Leave request submitted for ${leave.employee}`);
				} catch (error) {
					toast.error(error instanceof Error ? error.message : "Could not submit leave request");
					throw error;
				}
			}
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: [...TABS],
			value: tab,
			onChange: setTab
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			checkbox: true,
			cols,
			rows: filtered,
			total: filtered.length,
			label: "leave requests"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: !!approveTarget,
			onOpenChange: (o) => {
				if (!o) setApproveTarget(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Approve Leave" }) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted-foreground",
						children: [
							"Approve the ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: approveTarget?.type }),
							" leave request from",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: approveTarget?.employee }),
							" (",
							approveTarget?.from,
							" – ",
							approveTarget?.to,
							",",
							" ",
							approveTarget?.days,
							" day(s))?"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setApproveTarget(null),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: confirmApprove,
							children: "Approve"
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: !!rejectTarget,
			onOpenChange: (o) => {
				if (!o) {
					setRejectTarget(null);
					setRejectReason("");
				}
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "sm:max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Reject Leave — ", rejectTarget?.employee] }) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1 block text-xs font-medium text-muted-foreground",
							children: "Reason for rejection"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							value: rejectReason,
							onChange: (e) => setRejectReason(e.target.value),
							rows: 3,
							placeholder: "Add a note explaining the rejection...",
							className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => {
								setRejectTarget(null);
								setRejectReason("");
							},
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "destructive",
							onClick: confirmReject,
							children: "Reject"
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: !!viewTarget,
			onOpenChange: (o) => {
				if (!o) setViewTarget(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
				className: "w-full overflow-y-auto sm:max-w-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, { children: ["Leave Request — ", viewTarget?.employee] }) }), viewTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium",
							children: viewTarget.employee
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: ["Applied on ", viewTarget.applied]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: viewTarget.status })]
					}), [
						["Leave Type", viewTarget.type],
						["From Date", viewTarget.from],
						["To Date", viewTarget.to],
						["Total Days", String(viewTarget.days)],
						["Reason", viewTarget.reason]
					].map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between gap-4 border-b py-2 text-sm last:border-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: k
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-right font-medium",
							children: v
						})]
					}, k))]
				})]
			})
		})
	] });
}
function ApplyLeaveDrawer({ onApply, members }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [employee, setEmployee] = (0, import_react.useState)("");
	const [type, setType] = (0, import_react.useState)("Casual");
	const [from, setFrom] = (0, import_react.useState)((/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
	const [to, setTo] = (0, import_react.useState)(new Date(Date.now() + 864e5).toISOString().slice(0, 10));
	const [days, setDays] = (0, import_react.useState)("2");
	const [reason, setReason] = (0, import_react.useState)("");
	const submit = async () => {
		const employeeName = employee || members[0]?.name || "";
		if (!employeeName) {
			toast.error("Team members are still loading or unavailable");
			return;
		}
		if (!from || !to || to < from) {
			toast.error("Choose a valid leave date range");
			return;
		}
		try {
			await onApply({
				id: Date.now(),
				employee: employeeName,
				type,
				from,
				to,
				days: Math.max(1, Math.floor(((/* @__PURE__ */ new Date(`${to}T00:00:00`)).getTime() - (/* @__PURE__ */ new Date(`${from}T00:00:00`)).getTime()) / 864e5) + 1),
				reason: reason.trim() || "—",
				applied: "23 Nov 2026",
				status: "Pending"
			});
		} catch {
			return;
		}
		setOpen(false);
		setReason("");
	};
	const inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Apply Leave"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: "Apply Leave" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Employee"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: employee || members[0]?.name || "",
								onChange: (e) => setEmployee(e.target.value),
								className: inputCls,
								children: members.filter((member) => member.active).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: member.name,
									children: member.name
								}, member.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Leave Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: type,
								onChange: (e) => setType(e.target.value),
								className: inputCls,
								children: LEAVE_TYPES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "From Date"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: from,
									onChange: (e) => setFrom(e.target.value),
									className: inputCls
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "To Date"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: to,
									onChange: (e) => setTo(e.target.value),
									className: inputCls
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Total Days"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: "1",
								value: days,
								onChange: (e) => setDays(e.target.value),
								className: inputCls
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Reason"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								value: reason,
								onChange: (e) => setReason(e.target.value),
								rows: 3,
								placeholder: "Reason for leave...",
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: submit,
						children: "Submit Request"
					})]
				})
			]
		})]
	});
}
//#endregion
export { LeaveManagement as component };
