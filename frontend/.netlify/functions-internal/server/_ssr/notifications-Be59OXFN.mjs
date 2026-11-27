import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { X as useMarkAllNotificationsRead, Z as useMarkNotificationRead, ot as useNotifications } from "./hooks-BX3CM8Hn.mjs";
import { Fn as CircleCheck, T as Trash2, tr as Bell } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, P as StatusPill, S as Pill, b as NativeSelect, h as FilterBar, i as DataTablePro, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as formatDateTime, s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/notifications-Be59OXFN.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function alertToNotification(alert) {
	const module = alert.moduleId ?? "";
	const link = module === "leads" ? "/leads" : module === "bookings" ? "/bookings" : module === "invoices" ? "/invoices" : module === "meetings" ? "/meetings" : module === "quotations" ? "/quotations" : "/notifications";
	const type = module === "leads" ? "Lead" : module === "bookings" ? "Booking" : module === "invoices" ? "Invoice" : module === "inbox" ? "WhatsApp" : module === "meetings" ? "Follow-up" : "System";
	return {
		id: numericId(alert.id),
		backendId: alert.id,
		title: alert.title,
		body: alert.body ?? "",
		type,
		status: alert.read ? "Read" : "Unread",
		date: formatDateTime(alert.createdAt),
		link
	};
}
var TYPES = [
	"Lead",
	"Follow-up",
	"Invoice",
	"Booking",
	"WhatsApp",
	"System"
];
function Notifications() {
	const notificationsQuery = useNotifications();
	const markReadMutation = useMarkNotificationRead();
	const markAllReadMutation = useMarkAllNotificationsRead();
	const [tab, setTab] = (0, import_react.useState)("All");
	const [typeFilter, setTypeFilter] = (0, import_react.useState)("All types");
	const [hiddenIds, setHiddenIds] = (0, import_react.useState)([]);
	const [search, setSearch] = (0, import_react.useState)("");
	const rows = [...notificationsQuery.data?.items ?? [], ...notificationsQuery.data?.derived ?? []].map(alertToNotification).filter((row, index, all) => all.findIndex((candidate) => candidate.backendId === row.backendId) === index && !hiddenIds.includes(row.id));
	const filtered = rows.filter((n) => {
		if (tab === "Unread" && n.status !== "Unread") return false;
		if (tab === "Read" && n.status !== "Read") return false;
		if (typeFilter !== "All types" && n.type !== typeFilter) return false;
		if (search && !`${n.title} ${n.body} ${n.type}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: rows.length,
		unread: rows.filter((n) => n.status === "Unread").length,
		read: rows.filter((n) => n.status === "Read").length
	};
	const markRead = async (n) => {
		if (n.backendId) try {
			await markReadMutation.mutateAsync(n.backendId);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not mark notification read");
			return;
		}
		toast.success("Marked as read");
	};
	const markAllRead = async () => {
		try {
			await markAllReadMutation.mutateAsync();
			toast.success("All notifications marked as read");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update notifications");
		}
	};
	const remove = (n) => {
		setHiddenIds((prev) => [...prev, n.id]);
		toast.success("Notification hidden for this session");
	};
	const cols = [
		{
			key: "title",
			label: "Notification",
			render: (n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: n.title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: n.body
			})] }),
			sortValue: (n) => n.title
		},
		{
			key: "type",
			label: "Type",
			render: (n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: n.type
			}),
			sortValue: (n) => n.type
		},
		{
			key: "status",
			label: "Status",
			render: (n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: n.status }),
			sortValue: (n) => n.status
		},
		{
			key: "date",
			label: "Date",
			render: (n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: n.date
			}),
			sortValue: (n) => n.date
		},
		{
			key: "actions",
			label: "Actions",
			render: (n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [n.status === "Unread" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => markRead(n),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => remove(n),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
				})]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Notifications",
				subtitle: `${rows.length} notifications · ${stats.unread} unread · ${stats.read} read`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: markAllRead,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), "Mark All Read"]
				}) })
			}),
			notificationsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading notifications from the backend…"
			}),
			notificationsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				role: "alert",
				className: "text-sm text-destructive",
				children: [
					"Could not load notifications:",
					" ",
					notificationsQuery.error instanceof Error ? notificationsQuery.error.message : "Please try again."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total",
					value: stats.total,
					sub: "All notifications",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Unread",
					value: stats.unread,
					sub: "Needs attention",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Read",
					value: stats.read,
					sub: "Seen",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5" }),
					tone: "green"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b border-border/60 px-3 py-2.5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						className: "mb-0",
						tabs: [
							"All",
							"Unread",
							"Read"
						],
						value: tab,
						onChange: (v) => setTab(v)
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
					flush: true,
					right: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: typeFilter,
						onChange: setTypeFilter,
						options: ["All types", ...TYPES],
						placeholder: "Type"
					}),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search notifications…",
						value: search,
						onChange: setSearch
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols,
				rows: filtered,
				getRowId: (n) => n.id,
				label: "notifications",
				total: filtered.length,
				empty: "No notifications found."
			})
		]
	});
}
//#endregion
export { Notifications as component };
