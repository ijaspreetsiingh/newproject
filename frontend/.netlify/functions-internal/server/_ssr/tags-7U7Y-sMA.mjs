import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { E as useCreateTag, I as useDeleteTag, bt as useTags, zt as useUpdateTag } from "./hooks-BX3CM8Hn.mjs";
import { A as Tag, T as Trash2, in as Hash, ot as Plus } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tags-7U7Y-sMA.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TAG_TYPES = [
	"Lead",
	"Contact",
	"Company",
	"Package",
	"General"
];
function emptyTag() {
	return {
		id: 0,
		name: "",
		type: "General",
		color: "blue",
		count: 0,
		status: "Active",
		created: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
	};
}
function Tags() {
	const [tab, setTab] = (0, import_react.useState)("Tag List");
	const [search, setSearch] = (0, import_react.useState)("");
	const [typeFilter, setTypeFilter] = (0, import_react.useState)("All types");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const tagsQuery = useTags();
	const createTag = useCreateTag();
	const updateTag = useUpdateTag();
	const deleteTag = useDeleteTag();
	const rows = (tagsQuery.data ?? []).map((t) => ({
		...t,
		id: numericId(t.id),
		backendId: t.id
	}));
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyTag());
	const [editing, setEditing] = (0, import_react.useState)(null);
	const filtered = rows.filter((t) => {
		if (typeFilter !== "All types" && t.type !== typeFilter) return false;
		if (statusFilter !== "All statuses" && t.status !== statusFilter) return false;
		if (search && !`${t.name} ${t.type}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: rows.length,
		active: rows.filter((t) => t.status === "Active").length,
		usage: rows.reduce((s, t) => s + t.count, 0),
		types: new Set(rows.map((t) => t.type)).size
	};
	const saveTag = () => {
		if (!draft.name.trim()) {
			toast.error("Tag name is required");
			return;
		}
		if (editing) {
			if (!editing.backendId) return;
			updateTag.mutate({
				id: editing.backendId,
				input: {
					name: draft.name.trim(),
					type: draft.type,
					color: draft.color,
					status: draft.status
				}
			}, {
				onSuccess: () => {
					toast.success(`Tag "${draft.name}" updated`);
					setCreating(false);
					setEditing(null);
					setDraft(emptyTag());
					setTab("Tag List");
				},
				onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update tag")
			});
		} else createTag.mutate({
			name: draft.name.trim(),
			type: draft.type,
			color: draft.color,
			status: draft.status
		}, {
			onSuccess: () => {
				toast.success(`Tag "${draft.name}" created`);
				setCreating(false);
				setDraft(emptyTag());
				setTab("Tag List");
			},
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create tag")
		});
	};
	const openCreate = () => {
		setEditing(null);
		setDraft(emptyTag());
		setCreating(true);
		setTab("Add Tag");
	};
	const openEdit = (t) => {
		setEditing(t);
		setDraft({ ...t });
		setCreating(true);
		setTab("Add Tag");
	};
	const remove = (t) => {
		if (!t.backendId) return;
		deleteTag.mutate(t.backendId, {
			onSuccess: () => {
				if (selected?.id === t.id) setSelected(null);
				toast.success(`Tag "${t.name}" deleted`);
			},
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete tag")
		});
	};
	const cols = [
		{
			key: "name",
			label: "Tag",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: t.name
				})]
			}),
			sortValue: (t) => t.name
		},
		{
			key: "type",
			label: "Type",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: t.type
			}),
			sortValue: (t) => t.type
		},
		{
			key: "color",
			label: "Color",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: t.color,
				children: t.color
			}),
			sortValue: (t) => t.color
		},
		{
			key: "count",
			label: "Usage",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: t.count
			}),
			sortValue: (t) => t.count,
			align: "right"
		},
		{
			key: "status",
			label: "Status",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: t.status }),
			sortValue: (t) => t.status
		},
		{
			key: "actions",
			label: "Actions",
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => openEdit(t),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-3.5 w-3.5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => remove(t),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
				})]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Tags Management",
				subtitle: `${rows.length} tags · ${stats.active} active · ${stats.usage} total usages · ${stats.types} types`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Tag"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Tags",
					value: stats.total,
					sub: "All tags",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "In use",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Usage",
					value: stats.usage,
					sub: "Across records",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hash, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Tag Types",
					value: stats.types,
					sub: "Categories",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
				tabs: [
					"Tag List",
					"Add Tag",
					"Usage"
				],
				value: tab,
				onChange: (v) => setTab(v)
			}),
			tagsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading tags…"
			}) }),
			tagsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-destructive",
				children: tagsQuery.error instanceof Error ? tagsQuery.error.message : "Could not load tags."
			}) }),
			tab === "Tag List" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: typeFilter,
						onChange: setTypeFilter,
						options: ["All types", ...TAG_TYPES],
						placeholder: "Type"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: statusFilter,
						onChange: setStatusFilter,
						options: [
							"All statuses",
							"Active",
							"Inactive"
						],
						placeholder: "Status"
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search tags…",
					value: search,
					onChange: setSearch
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols,
				rows: filtered,
				getRowId: (t) => t.id,
				onRowClick: (t) => setSelected(t),
				label: "tags",
				total: filtered.length,
				empty: "No tags found."
			})] }),
			tab === "Add Tag" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: editing ? `Edit Tag — ${editing.name}` : "Add New Tag",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Tag Name *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.name,
								onChange: (e) => setDraft({
									...draft,
									name: e.target.value
								}),
								placeholder: "e.g. VIP"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Type",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: draft.type,
								onChange: (v) => setDraft({
									...draft,
									type: v
								}),
								options: TAG_TYPES
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Color",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: draft.color,
								onChange: (v) => setDraft({
									...draft,
									color: v
								}),
								options: [
									"blue",
									"green",
									"orange",
									"red",
									"violet",
									"gray",
									"pink"
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Status",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: draft.status,
								onChange: (v) => setDraft({
									...draft,
									status: v
								}),
								options: ["Active", "Inactive"]
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => {
							setCreating(false);
							setEditing(null);
							setDraft(emptyTag());
							setTab("Tag List");
						},
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: saveTag,
						children: editing ? "Save Changes" : "Create Tag"
					})]
				})]
			}),
			tab === "Usage" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
				children: TAG_TYPES.map((type) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: `${type} Tags`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [rows.filter((t) => t.type === type).map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-lg border p-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-medium",
									children: t.name
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
								tone: "blue",
								children: [t.count, " used"]
							})]
						}, t.id)), rows.filter((t) => t.type === type).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "No tags"
						})]
					})
				}, type))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				open: !!selected,
				onOpenChange: (o) => !o && setSelected(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
					className: "w-full sm:max-w-[420px] overflow-y-auto",
					children: selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: selected.name }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
							items: [
								{
									label: "Type",
									value: selected.type
								},
								{
									label: "Color",
									value: selected.color
								},
								{
									label: "Usage Count",
									value: selected.count
								},
								{
									label: "Status",
									value: selected.status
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
								variant: "outline",
								onClick: () => openEdit(selected),
								children: "Edit"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								onClick: () => remove(selected),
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
export { Tags as component };
