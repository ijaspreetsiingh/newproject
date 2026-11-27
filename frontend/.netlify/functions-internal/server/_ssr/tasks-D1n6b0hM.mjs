import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Bt as useUpdateTask, D as useCreateTask, L as useDeleteTask, Tt as useToggleTask, rt as useModuleRecords, xt as useTasks } from "./hooks-BX3CM8Hn.mjs";
import { An as ClipboardList, Fn as CircleCheck, T as Trash2, ot as Plus, yn as ExternalLink } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, a as DescriptionList, b as NativeSelect, i as DataTablePro, k as SheetTitle, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tasks-D1n6b0hM.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var NOTE_COLORS = {
	yellow: "bg-yellow-100 border-yellow-300",
	pink: "bg-pink-100 border-pink-300",
	blue: "bg-blue-100 border-blue-300",
	green: "bg-green-100 border-green-300",
	orange: "bg-orange-100 border-orange-300"
};
function emptyTask() {
	return {
		id: 0,
		title: "",
		description: "",
		due: "",
		priority: "Medium",
		status: "Pending",
		assignee: "BD Admin 3",
		category: "Follow-up"
	};
}
function apiTaskToTask(task) {
	const status = task.done ? "Completed" : task.state === "Overdue" ? "Overdue" : task.state === "Due Today" ? "In Progress" : "Pending";
	const priority = task.priority === "High" || task.priority === "Urgent" ? "High" : task.priority === "Low" ? "Low" : "Medium";
	return {
		id: numericId(task.id),
		backendId: task.id,
		title: task.title,
		description: task.notes,
		due: task.date.slice(0, 10),
		priority,
		status,
		assignee: task.owner || "Unassigned",
		category: task.type || "Task",
		...task.relatedModule ? { relatedModule: task.relatedModule } : {},
		...task.relatedRecordId ? { relatedRecordId: task.relatedRecordId } : {},
		...task.contactPhone ? { contactPhone: task.contactPhone } : {}
	};
}
function taskToApiInput(task) {
	const input = {
		title: task.title,
		date: task.due || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
		type: task.category,
		notes: task.description,
		priority: task.priority === "Medium" ? "Normal" : task.priority
	};
	if (task.assignee && task.assignee !== "Unassigned") input.owner = task.assignee;
	if (task.status === "Completed") input.done = true;
	if (task.relatedModule) input.relatedModule = task.relatedModule;
	if (task.relatedRecordId) input.relatedRecordId = task.relatedRecordId;
	if (task.contactPhone) input.contactPhone = task.contactPhone;
	return input;
}
function Tasks() {
	const tasksQuery = useTasks({ pageSize: 500 });
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const leadById = new Map((leadsQuery.data?.items ?? []).map((lead) => [lead.id, lead]));
	const linkedLeadFor = (task) => task.relatedModule === "leads" && task.relatedRecordId ? leadById.get(task.relatedRecordId) : void 0;
	const createTaskMutation = useCreateTask();
	const updateTaskMutation = useUpdateTask();
	const toggleTaskMutation = useToggleTask();
	const deleteTaskMutation = useDeleteTask();
	const [tab, setTab] = (0, import_react.useState)("To-Do");
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [priorityFilter, setPriorityFilter] = (0, import_react.useState)("All priorities");
	const [localTasks, setTasks] = (0, import_react.useState)([]);
	const allApiTasks = (tasksQuery.data?.items ?? []).map(apiTaskToTask);
	const tasks = tasksQuery.isSuccess ? allApiTasks.filter((task) => !["Sticky Note", "Bookmark"].includes(task.category)) : localTasks;
	const parseMeta = (value) => {
		try {
			return JSON.parse(value);
		} catch {
			return {};
		}
	};
	const notes = (tasksQuery.data?.items ?? []).filter((task) => task.type === "Sticky Note").map((task) => {
		const meta = parseMeta(task.notes);
		return {
			id: numericId(task.id),
			backendId: task.id,
			title: task.title,
			content: String(meta["content"] ?? ""),
			color: meta["color"] ?? "yellow",
			author: task.owner || "—",
			pinned: meta["pinned"] === true,
			created: task.createdAt.slice(0, 10)
		};
	});
	const bookmarks = (tasksQuery.data?.items ?? []).filter((task) => task.type === "Bookmark").map((task) => {
		const meta = parseMeta(task.notes);
		return {
			id: numericId(task.id),
			backendId: task.id,
			title: task.title,
			url: String(meta["url"] ?? ""),
			category: String(meta["category"] ?? "General"),
			notes: String(meta["notes"] ?? ""),
			created: task.createdAt.slice(0, 10)
		};
	});
	const [selectedTask, setSelectedTask] = (0, import_react.useState)(null);
	const [creatingTask, setCreatingTask] = (0, import_react.useState)(false);
	const [draftTask, setDraftTask] = (0, import_react.useState)(emptyTask());
	const [editingTask, setEditingTask] = (0, import_react.useState)(null);
	const [creatingNote, setCreatingNote] = (0, import_react.useState)(false);
	const [draftNote, setDraftNote] = (0, import_react.useState)({
		id: 0,
		title: "",
		content: "",
		color: "yellow",
		author: "BD Admin 3",
		pinned: false,
		created: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
	});
	const [creatingBookmark, setCreatingBookmark] = (0, import_react.useState)(false);
	const [draftBookmark, setDraftBookmark] = (0, import_react.useState)({
		id: 0,
		title: "",
		url: "",
		category: "General",
		notes: "",
		created: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
	});
	const filteredTasks = tasks.filter((t) => {
		if (statusFilter !== "All statuses" && t.status !== statusFilter) return false;
		if (priorityFilter !== "All priorities" && t.priority !== priorityFilter) return false;
		if (search && !`${t.title} ${t.description} ${t.assignee} ${t.category}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: tasks.length,
		pending: tasks.filter((t) => t.status === "Pending").length,
		overdue: tasks.filter((t) => t.status === "Overdue").length,
		completed: tasks.filter((t) => t.status === "Completed").length
	};
	const saveTask = async () => {
		if (!draftTask.title.trim()) {
			toast.error("Title is required");
			return;
		}
		try {
			if (editingTask?.backendId) await updateTaskMutation.mutateAsync({
				id: editingTask.backendId,
				input: taskToApiInput(draftTask)
			});
			else await createTaskMutation.mutateAsync(taskToApiInput(draftTask));
			toast.success(`Task "${draftTask.title}" ${editingTask ? "updated" : "created"}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save task");
			return;
		}
		setCreatingTask(false);
		setEditingTask(null);
		setDraftTask(emptyTask());
	};
	const toggleComplete = async (t) => {
		if (t.backendId) try {
			await toggleTaskMutation.mutateAsync(t.backendId);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update task");
			return;
		}
		toast.success(t.status === "Completed" ? "Reopened" : "Marked complete");
	};
	const removeTask = async (t) => {
		if (t.backendId) try {
			await deleteTaskMutation.mutateAsync(t.backendId);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not delete task");
			return;
		}
		setTasks((prev) => prev.filter((r) => r.id !== t.id));
		if (selectedTask?.id === t.id) setSelectedTask(null);
		toast.success(`Task "${t.title}" deleted`);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Tasks & Notes",
				subtitle: `${tasks.length} tasks · ${stats.pending} pending · ${stats.overdue} overdue · ${notes.length} notes · ${bookmarks.length} bookmarks`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					tab === "To-Do" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						onClick: () => {
							setEditingTask(null);
							setDraftTask(emptyTask());
							setCreatingTask(true);
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Task"]
					}),
					tab === "Sticky Notes" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						onClick: () => setCreatingNote(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Note"]
					}),
					tab === "Bookmarks" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						onClick: () => setCreatingBookmark(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Bookmark"]
					})
				] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Tasks",
					value: stats.total,
					sub: "All tasks",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Pending",
					value: stats.pending,
					sub: "To do",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Overdue",
					value: stats.overdue,
					sub: "Past due",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "h-5 w-5" }),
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
			tasksQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading tasks from the backend…"
			}),
			tasksQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				role: "alert",
				className: "text-sm text-destructive",
				children: [
					"Could not load tasks:",
					" ",
					tasksQuery.error instanceof Error ? tasksQuery.error.message : "Please try again."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b border-border/60 px-4 py-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: [
							"To-Do",
							"Sticky Notes",
							"Bookmarks"
						],
						value: tab,
						onChange: (v) => setTab(v),
						className: "mb-0"
					})
				}), tab === "To-Do" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 p-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search tasks…",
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
								"In Progress",
								"Completed",
								"Overdue"
							],
							placeholder: "Status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: priorityFilter,
							onChange: setPriorityFilter,
							options: [
								"All priorities",
								"High",
								"Medium",
								"Low"
							],
							placeholder: "Priority"
						})]
					})]
				})]
			}),
			tab === "To-Do" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols: [
					{
						key: "title",
						label: "Task",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium",
							children: t.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: t.description
						})] }),
						sortValue: (t) => t.title
					},
					{
						key: "priority",
						label: "Priority",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: t.priority }),
						sortValue: (t) => t.priority
					},
					{
						key: "status",
						label: "Status",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: t.status }),
						sortValue: (t) => t.status
					},
					{
						key: "due",
						label: "Due",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted-foreground",
							children: t.due
						}),
						sortValue: (t) => t.due
					},
					{
						key: "assignee",
						label: "Assignee",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs",
							children: t.assignee
						}),
						sortValue: (t) => t.assignee
					},
					{
						key: "linked",
						label: "Linked lead",
						render: (t) => {
							const lead = linkedLeadFor(t);
							if (lead) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: `/leads/${lead.id}`,
								className: "font-medium text-primary hover:underline",
								children: lead.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: lead.phone || t.contactPhone || "—"
							})] });
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: t.contactPhone || "Not linked"
							});
						},
						sortValue: (t) => linkedLeadFor(t)?.name ?? ""
					},
					{
						key: "category",
						label: "Type",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "blue",
							children: t.category
						}),
						sortValue: (t) => t.category
					},
					{
						key: "actions",
						label: "Actions",
						render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									onClick: () => toggleComplete(t),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									onClick: () => {
										setEditingTask(t);
										setDraftTask({ ...t });
										setCreatingTask(true);
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "h-3.5 w-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									onClick: () => removeTask(t),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
								})
							]
						})
					}
				],
				rows: filteredTasks,
				getRowId: (t) => t.id,
				onRowClick: (t) => setSelectedTask(t),
				label: "tasks",
				total: filteredTasks.length,
				empty: "No tasks found."
			}),
			tab === "Sticky Notes" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
				children: notes.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `rounded-[16px] border border-border/70 bg-muted/25 p-4 shadow-card ${NOTE_COLORS[n.color]}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-foreground",
								children: n.title
							}), n.pinned && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "orange",
								children: "Pinned"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-foreground/80",
							children: n.content
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex items-center justify-between text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: n.author }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: n.created })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: () => {
									if (n.backendId) updateTaskMutation.mutate({
										id: n.backendId,
										input: { notes: JSON.stringify({
											content: n.content,
											color: n.color,
											pinned: !n.pinned
										}) }
									}, {
										onSuccess: () => toast.success(n.pinned ? "Unpinned" : "Pinned"),
										onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update note")
									});
								},
								children: "Pin"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: () => {
									if (n.backendId) deleteTaskMutation.mutate(n.backendId, {
										onSuccess: () => toast.success("Note deleted"),
										onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete note")
									});
								},
								children: "Delete"
							})]
						})
					]
				}, n.id))
			}),
			tab === "Bookmarks" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Bookmarks & External Links",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Title"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "URL"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Category"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Notes"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Created"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 font-semibold",
									children: "Actions"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: bookmarks.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t hover:bg-muted/40",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 font-medium",
									children: b.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: b.url,
										target: "_blank",
										rel: "noreferrer",
										className: "text-primary hover:underline",
										children: b.url
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "blue",
										children: b.category
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-muted-foreground",
									children: b.notes
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-muted-foreground",
									children: b.created
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "ghost",
											onClick: () => window.open(b.url, "_blank"),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "ghost",
											onClick: () => {
												if (b.backendId) deleteTaskMutation.mutate(b.backendId, {
													onSuccess: () => toast.success("Bookmark deleted"),
													onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete bookmark")
												});
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
										})]
									})
								})
							]
						}, b.id)) })]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				open: creatingTask,
				onOpenChange: setCreatingTask,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
					className: "w-full sm:max-w-[520px] overflow-y-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: editingTask ? `Edit Task — ${editingTask.title}` : "New Task" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Title *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draftTask.title,
									onChange: (e) => setDraftTask({
										...draftTask,
										title: e.target.value
									}),
									placeholder: "Task title"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Description",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[70px]",
									value: draftTask.description,
									onChange: (e) => setDraftTask({
										...draftTask,
										description: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Due Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draftTask.due,
										onChange: (e) => setDraftTask({
											...draftTask,
											due: e.target.value
										})
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Priority",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draftTask.priority,
										onChange: (v) => setDraftTask({
											...draftTask,
											priority: v
										}),
										options: [
											"High",
											"Medium",
											"Low"
										]
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draftTask.status,
										onChange: (v) => setDraftTask({
											...draftTask,
											status: v
										}),
										options: [
											"Pending",
											"In Progress",
											"Completed",
											"Overdue"
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Assignee",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draftTask.assignee,
										onChange: (v) => setDraftTask({
											...draftTask,
											assignee: v
										}),
										options: [
											"BD Admin 3",
											"Rahul Sharma",
											"Priya Verma",
											"Amit Kumar"
										]
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Task type",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draftTask.category,
										onChange: (v) => setDraftTask({
											...draftTask,
											category: v
										}),
										options: [
											"Follow-up",
											"Call",
											"Quotation",
											"Invoice",
											"Documents",
											"Meeting",
											"Other"
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Linked lead",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										className: inputCls,
										value: draftTask.relatedRecordId ?? "",
										onChange: (event) => {
											const lead = (leadsQuery.data?.items ?? []).find((item) => item.id === event.target.value);
											setDraftTask({
												...draftTask,
												relatedModule: lead ? "leads" : void 0,
												relatedRecordId: lead?.id,
												contactPhone: lead?.phone
											});
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Not linked to a lead"
										}), (leadsQuery.data?.items ?? []).map((lead) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: lead.id,
											children: [
												lead.name,
												" — ",
												lead.phone
											]
										}, lead.id))]
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => {
										setCreatingTask(false);
										setEditingTask(null);
									},
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: saveTask,
									children: editingTask ? "Save Changes" : "Create Task"
								})]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: creatingNote,
				onOpenChange: setCreatingNote,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-[480px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "New Sticky Note" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Title",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draftNote.title,
									onChange: (e) => setDraftNote({
										...draftNote,
										title: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Content",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[100px]",
									value: draftNote.content,
									onChange: (e) => setDraftNote({
										...draftNote,
										content: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Color",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draftNote.color,
									onChange: (v) => setDraftNote({
										...draftNote,
										color: v
									}),
									options: [
										"yellow",
										"pink",
										"blue",
										"green",
										"orange"
									]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => setCreatingNote(false),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: () => {
										if (!draftNote.title.trim()) {
											toast.error("Title required");
											return;
										}
										createTaskMutation.mutate({
											title: draftNote.title.trim(),
											type: "Sticky Note",
											date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
											priority: "Low",
											notes: JSON.stringify({
												content: draftNote.content,
												color: draftNote.color,
												pinned: draftNote.pinned
											})
										}, {
											onSuccess: () => {
												toast.success("Note created");
												setCreatingNote(false);
												setDraftNote({
													id: 0,
													title: "",
													content: "",
													color: "yellow",
													author: "",
													pinned: false,
													created: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
												});
											},
											onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create note")
										});
									},
									children: "Create"
								})]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: creatingBookmark,
				onOpenChange: setCreatingBookmark,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-[480px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "New Bookmark" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Title",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draftBookmark.title,
									onChange: (e) => setDraftBookmark({
										...draftBookmark,
										title: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "URL",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draftBookmark.url,
									onChange: (e) => setDraftBookmark({
										...draftBookmark,
										url: e.target.value
									}),
									placeholder: "https://…"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Category",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draftBookmark.category,
									onChange: (e) => setDraftBookmark({
										...draftBookmark,
										category: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Notes",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[70px]",
									value: draftBookmark.notes,
									onChange: (e) => setDraftBookmark({
										...draftBookmark,
										notes: e.target.value
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => setCreatingBookmark(false),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: () => {
										if (!draftBookmark.title.trim() || !draftBookmark.url.trim()) {
											toast.error("Title and URL required");
											return;
										}
										createTaskMutation.mutate({
											title: draftBookmark.title.trim(),
											type: "Bookmark",
											date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
											priority: "Low",
											notes: JSON.stringify({
												url: draftBookmark.url,
												category: draftBookmark.category,
												notes: draftBookmark.notes
											})
										}, {
											onSuccess: () => {
												toast.success("Bookmark added");
												setCreatingBookmark(false);
												setDraftBookmark({
													id: 0,
													title: "",
													url: "",
													category: "General",
													notes: "",
													created: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
												});
											},
											onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create bookmark")
										});
									},
									children: "Add"
								})]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				open: !!selectedTask,
				onOpenChange: (o) => !o && setSelectedTask(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
					className: "w-full sm:max-w-[480px] overflow-y-auto",
					children: selectedTask && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: selectedTask.title }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[12px] border border-border/70 bg-muted/25 p-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
										children: "What this task is for"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm font-medium",
										children: selectedTask.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-muted-foreground",
										children: [
											selectedTask.category,
											" · ",
											selectedTask.description || "No notes added"
										]
									}),
									(() => {
										const lead = linkedLeadFor(selectedTask);
										if (!lead) return null;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: `/leads/${lead.id}`,
											className: "mt-2 inline-flex text-sm font-medium text-primary hover:underline",
											children: [
												"Open ",
												lead.name,
												"'s lead details"
											]
										});
									})()
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
								items: [
									{
										label: "Linked lead",
										value: linkedLeadFor(selectedTask)?.name ?? "Not linked"
									},
									{
										label: "Contact number",
										value: linkedLeadFor(selectedTask)?.phone || selectedTask.contactPhone || "—"
									},
									{
										label: "Type",
										value: selectedTask.category
									},
									{
										label: "Due",
										value: selectedTask.due
									},
									{
										label: "Priority",
										value: selectedTask.priority
									},
									{
										label: "Status",
										value: selectedTask.status
									},
									{
										label: "Assignee",
										value: selectedTask.assignee
									}
								],
								cols: 1
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									onClick: () => toggleComplete(selectedTask),
									children: selectedTask.status === "Completed" ? "Reopen" : "Mark Complete"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "outline",
									onClick: () => {
										setEditingTask(selectedTask);
										setDraftTask({ ...selectedTask });
										setCreatingTask(true);
										setSelectedTask(null);
									},
									children: "Edit"
								})]
							})
						]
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
export { Tasks as component };
