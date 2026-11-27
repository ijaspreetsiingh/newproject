import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { F as useDeleteRecord, Lt as useUpdateRecord, T as useCreateRecord, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Fn as CircleCheck, Jn as CalendarClock, S as TriangleAlert, T as Trash2, ot as Plus, xn as Download } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, a as DescriptionList, b as NativeSelect, i as DataTablePro, k as SheetTitle, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { r as extraString } from "./adapters-DrmNjlR3.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/deadlines-BUsgR64e.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function recordToDeadline(record) {
	const rawStatus = record.status;
	const status = rawStatus === "Completed" || rawStatus === "Cancelled" ? rawStatus : computeStatus(extraString(record, "due", record.date?.slice(0, 16) ?? ""), rawStatus);
	return {
		id: parseInt(record.id.replace(/\D/g, "").slice(-8) || "0", 10) || Date.now(),
		recordId: record.id,
		lead: record.name,
		title: record.detail || record.name,
		due: extraString(record, "due", record.date?.slice(0, 16) ?? "—"),
		reason: record.source || extraString(record, "reason", "—"),
		status,
		assigned: record.owner || "Unassigned",
		notes: record.notes,
		created: record.createdAt?.slice(0, 10) ?? "—"
	};
}
function computeStatus(due, current) {
	if (current === "Completed" || current === "Cancelled") return current;
	if (!due || due === "—") return "Pending";
	const dueDate = new Date(due.replace(" ", "T"));
	if (!Number.isFinite(dueDate.getTime())) return "Pending";
	return dueDate.getTime() < Date.now() ? "Overdue" : "Pending";
}
var DEFAULT_REASONS = [
	"Client requested",
	"No response",
	"Documents pending",
	"Appointment scheduled",
	"Invoice overdue",
	"Price change",
	"Cancelled by client"
];
function emptyDraft() {
	return {
		lead: "",
		title: "",
		due: "",
		reason: DEFAULT_REASONS[0] ?? "Client requested",
		assigned: "Unassigned",
		notes: ""
	};
}
function Deadlines() {
	const staffOptions = useStaffOptions();
	const deadlinesQuery = useModuleRecords("deadlines", { pageSize: 500 });
	const createDeadline = useCreateRecord("deadlines");
	const updateDeadline = useUpdateRecord("deadlines");
	const deleteDeadline = useDeleteRecord("deadlines");
	const rows = (0, import_react.useMemo)(() => (deadlinesQuery.data?.items ?? []).map(recordToDeadline), [deadlinesQuery.data]);
	const [tab, setTab] = (0, import_react.useState)("Deadlines");
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [reasonFilter, setReasonFilter] = (0, import_react.useState)("All reasons");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [draft, setDraft] = (0, import_react.useState)(emptyDraft());
	const [reasons, setReasons] = (0, import_react.useState)(DEFAULT_REASONS);
	const [creatingReason, setCreatingReason] = (0, import_react.useState)(false);
	const [newReason, setNewReason] = (0, import_react.useState)("");
	const liveRows = (0, import_react.useMemo)(() => rows.map((d) => ({
		...d,
		status: d.status === "Completed" || d.status === "Cancelled" ? d.status : computeStatus(d.due, d.status)
	})), [rows]);
	const filtered = (0, import_react.useMemo)(() => liveRows.filter((d) => {
		if (statusFilter !== "All statuses" && d.status !== statusFilter) return false;
		if (reasonFilter !== "All reasons" && d.reason !== reasonFilter) return false;
		if (search && !`${d.title} ${d.lead} ${d.reason} ${d.assigned}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	}), [
		liveRows,
		statusFilter,
		reasonFilter,
		search
	]);
	const stats = (0, import_react.useMemo)(() => ({
		total: liveRows.length,
		pending: liveRows.filter((d) => d.status === "Pending").length,
		overdue: liveRows.filter((d) => d.status === "Overdue").length,
		completed: liveRows.filter((d) => d.status === "Completed").length
	}), [liveRows]);
	const saveDeadline = async () => {
		if (!draft.title.trim() || !draft.lead.trim() || !draft.due.trim()) {
			toast.error("Lead name, title and due date are required");
			return;
		}
		try {
			await createDeadline.mutateAsync({
				name: draft.lead.trim(),
				detail: draft.title.trim(),
				source: draft.reason,
				owner: draft.assigned,
				date: new Date(draft.due).toISOString(),
				status: "Pending",
				notes: draft.notes.trim(),
				extra: {
					due: draft.due,
					reason: draft.reason
				}
			});
			toast.success(`Deadline "${draft.title}" created`);
			setDraft(emptyDraft());
			setTab("Deadlines");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const markComplete = async (d) => {
		if (!d.recordId) {
			toast.error("This deadline is not linked to a backend record");
			return;
		}
		try {
			await updateDeadline.mutateAsync({
				id: d.recordId,
				input: { status: "Completed" }
			});
			toast.success("Deadline marked complete");
			if (selected?.recordId === d.recordId) setSelected({
				...d,
				status: "Completed"
			});
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const remove = async (d) => {
		if (!d.recordId) {
			toast.error("This deadline is not linked to a backend record");
			return;
		}
		try {
			await deleteDeadline.mutateAsync(d.recordId);
			toast.success(`Deadline "${d.title}" deleted`);
			if (selected?.recordId === d.recordId) setSelected(null);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const cols = [
		{
			key: "title",
			label: "Deadline",
			render: (d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: d.title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: d.lead
			})] }),
			sortValue: (d) => d.title
		},
		{
			key: "due",
			label: "Due",
			render: (d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: d.due
			}),
			sortValue: (d) => d.due
		},
		{
			key: "reason",
			label: "Reason",
			render: (d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: d.reason
			}),
			sortValue: (d) => d.reason
		},
		{
			key: "status",
			label: "Status",
			render: (d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: d.status }),
			sortValue: (d) => d.status
		},
		{
			key: "assigned",
			label: "Assigned",
			render: (d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs",
				children: d.assigned
			}),
			sortValue: (d) => d.assigned
		},
		{
			key: "actions",
			label: "Actions",
			render: (d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					disabled: d.status === "Completed" || updateDeadline.isPending,
					onClick: (e) => {
						e.stopPropagation();
						markComplete(d);
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					disabled: deleteDeadline.isPending,
					onClick: (e) => {
						e.stopPropagation();
						remove(d);
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
				})]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Deadline Management",
				subtitle: `${stats.total} deadlines · ${stats.pending} pending · ${stats.overdue} overdue · ${stats.completed} completed`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => downloadCsv("deadlines.csv", [
						{
							key: "title",
							label: "Deadline"
						},
						{
							key: "lead",
							label: "Lead"
						},
						{
							key: "due",
							label: "Due"
						},
						{
							key: "reason",
							label: "Reason"
						},
						{
							key: "status",
							label: "Status"
						},
						{
							key: "assigned",
							label: "Assigned To"
						},
						{
							key: "notes",
							label: "Notes"
						}
					], filtered),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: () => setTab("Add Deadline"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Deadline"]
				})] })
			}),
			deadlinesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading deadlines from the backend…"
			}),
			deadlinesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				role: "alert",
				className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
				children: [
					"Could not load deadlines:",
					" ",
					deadlinesQuery.error instanceof Error ? deadlinesQuery.error.message : "Please try again."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Deadlines",
					value: stats.total,
					sub: "All",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Pending",
					value: stats.pending,
					sub: "To do",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Overdue",
					value: stats.overdue,
					sub: "Past due",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5" }),
					tone: "red"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Completed",
					value: stats.completed,
					sub: "Done",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5" }),
					tone: "green"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b border-border/60 px-4 py-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: [
							"Deadlines",
							"Reasons",
							"Add Deadline"
						],
						value: tab,
						onChange: (v) => setTab(v),
						className: "mb-0"
					})
				}), tab === "Deadlines" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 p-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search deadline, lead, reason…",
						value: search,
						onChange: setSearch
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ml-auto flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: statusFilter,
							onChange: setStatusFilter,
							options: [
								"All statuses",
								"Pending",
								"Completed",
								"Overdue",
								"Cancelled"
							],
							placeholder: "Status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: reasonFilter,
							onChange: setReasonFilter,
							options: ["All reasons", ...reasons],
							placeholder: "Reason"
						})]
					})]
				})]
			}),
			tab === "Deadlines" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols,
				rows: filtered,
				getRowId: (d) => d.id,
				onRowClick: (d) => setSelected(d),
				label: "deadlines",
				total: filtered.length,
				empty: "No deadlines found. Click 'Add Deadline' to create one."
			}),
			tab === "Reasons" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Deadline Reasons",
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: () => setCreatingReason(true),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Reason"]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Reason"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "In Use"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Actions"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: reasons.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t hover:bg-muted/40",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 font-medium",
									children: r
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-4 py-3",
									children: [liveRows.filter((d) => d.reason === r).length, " deadline(s)"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										disabled: liveRows.some((d) => d.reason === r),
										onClick: () => {
											setReasons((prev) => prev.filter((x) => x !== r));
											toast.success("Reason removed");
										},
										children: "Remove"
									})
								})
							]
						}, r)) })]
					})
				})
			}),
			tab === "Add Deadline" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Add New Deadline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Lead / Client *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.lead,
								onChange: (e) => setDraft({
									...draft,
									lead: e.target.value
								}),
								placeholder: "Client name"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Title *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.title,
								onChange: (e) => setDraft({
									...draft,
									title: e.target.value
								}),
								placeholder: "e.g. Share Manali itinerary"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Due Date & Time *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "datetime-local",
								className: inputCls,
								value: draft.due,
								onChange: (e) => setDraft({
									...draft,
									due: e.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Reason",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: draft.reason,
								onChange: (v) => setDraft({
									...draft,
									reason: v
								}),
								options: reasons
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Assigned To",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: draft.assigned,
								onChange: (v) => setDraft({
									...draft,
									assigned: v
								}),
								options: staffOptions
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Notes",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								className: inputCls + " min-h-[70px]",
								value: draft.notes,
								onChange: (e) => setDraft({
									...draft,
									notes: e.target.value
								})
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => {
							setTab("Deadlines");
							setDraft(emptyDraft());
						},
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: createDeadline.isPending,
						onClick: () => void saveDeadline(),
						children: createDeadline.isPending ? "Saving…" : "Create Deadline"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: creatingReason,
				onOpenChange: setCreatingReason,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-[420px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Add Reason" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Reason Name",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: newReason,
								onChange: (e) => setNewReason(e.target.value),
								placeholder: "e.g. Documents pending"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => {
									setCreatingReason(false);
									setNewReason("");
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								onClick: () => {
									const trimmed = newReason.trim();
									if (!trimmed) {
										toast.error("Reason name required");
										return;
									}
									if (reasons.includes(trimmed)) {
										toast.error("This reason already exists");
										return;
									}
									setReasons((prev) => [...prev, trimmed]);
									toast.success("Reason added");
									setCreatingReason(false);
									setNewReason("");
								},
								children: "Add"
							})]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				open: !!selected,
				onOpenChange: (o) => !o && setSelected(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
					className: "w-full sm:max-w-[480px] overflow-y-auto",
					children: selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: selected.title }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
							items: [
								{
									label: "Lead",
									value: selected.lead
								},
								{
									label: "Due",
									value: selected.due
								},
								{
									label: "Reason",
									value: selected.reason
								},
								{
									label: "Status",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: selected.status })
								},
								{
									label: "Assigned",
									value: selected.assigned
								},
								{
									label: "Notes",
									value: selected.notes || "—"
								},
								{
									label: "Created",
									value: selected.created
								}
							],
							cols: 1
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								disabled: selected.status === "Completed" || updateDeadline.isPending,
								onClick: () => void markComplete(selected),
								children: "Mark Complete"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								disabled: deleteDeadline.isPending,
								onClick: () => void remove(selected),
								children: "Delete"
							})]
						})]
					})] })
				})
			})
		]
	});
}
var inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
//#endregion
export { Deadlines as component };
