import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Q as useMe, Y as useMailboxSend, v as useConversations } from "./hooks-BX3CM8Hn.mjs";
import { $ as Reply, P as Star, Rt as Mail, T as Trash2, en as Inbox, mr as Archive, ot as Plus, q as Send, xn as Download, zt as MailOpen } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as formatDateTime, s as numericId } from "./adapters-DrmNjlR3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/mailbox-DdZTjb7x.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var emptyEmail = () => ({
	id: 0,
	folder: "Drafts",
	from: "BD Admin",
	fromEmail: "",
	to: "",
	toEmail: "",
	subject: "",
	preview: "",
	body: "",
	date: "",
	status: "Unread",
	starred: false,
	attachments: []
});
function Mailbox() {
	const conversationsQuery = useConversations({
		channel: "Email",
		pageSize: 200
	});
	const sendMutation = useMailboxSend();
	const meQuery = useMe();
	const [rows, setRows] = (0, import_react.useState)([]);
	const [tab, setTab] = (0, import_react.useState)("Inbox");
	const [folderFilter, setFolderFilter] = (0, import_react.useState)("All folders");
	const [search, setSearch] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [composing, setComposing] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyEmail());
	const [replyTo, setReplyTo] = (0, import_react.useState)(null);
	const [starredIds, setStarredIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [archivedIds, setArchivedIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [drafts, setDrafts] = (0, import_react.useState)([]);
	const [sent, setSent] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		const mapped = (conversationsQuery.data?.items ?? []).filter((c) => !archivedIds.has(c.id)).map((c) => ({
			id: numericId(c.id),
			backendId: c.id,
			folder: starredIds.has(c.id) ? "Starred" : "Inbox",
			from: c.contactName || "Unknown sender",
			fromEmail: c.contactEmail,
			to: "Me",
			toEmail: meQuery.data?.user?.email ?? "",
			subject: c.subject || "(no subject)",
			preview: c.preview,
			body: c.preview,
			date: formatDateTime(c.lastMessageAt),
			status: c.status === "Closed" || c.status === "Resolved" ? "Read" : "Unread",
			starred: starredIds.has(c.id),
			attachments: []
		}));
		setRows(mapped);
	}, [
		conversationsQuery.data,
		starredIds,
		archivedIds,
		meQuery.data
	]);
	const sendEmail = () => {
		if (!draft.to.trim() || !draft.subject.trim()) {
			toast.error("To and subject are required");
			return;
		}
		const next = {
			...draft,
			id: Date.now(),
			folder: "Sent",
			from: meQuery.data?.user?.name ?? "Me",
			fromEmail: meQuery.data?.user?.email ?? "",
			preview: draft.body.slice(0, 80),
			status: "Read",
			date: (/* @__PURE__ */ new Date()).toLocaleString()
		};
		setSent((prev) => [next, ...prev]);
		sendMutation.mutate({
			to: draft.toEmail || draft.to,
			subject: draft.subject,
			body: draft.body
		}, {
			onSuccess: (result) => toast.success(result.status === "queued" ? `Email queued for ${draft.to} (SMTP not configured)` : `Email sent to ${draft.to}`),
			onError: () => toast.error(`Saved to Sent, but delivery failed for ${draft.to}`)
		});
		setComposing(false);
		setDraft(emptyEmail());
		setReplyTo(null);
	};
	const saveDraft = () => {
		const next = {
			...draft,
			id: Date.now(),
			folder: "Drafts",
			preview: draft.body.slice(0, 80),
			status: "Unread",
			date: (/* @__PURE__ */ new Date()).toLocaleString()
		};
		setDrafts((prev) => [next, ...prev]);
		toast.success("Draft saved locally");
		setComposing(false);
		setDraft(emptyEmail());
	};
	const markRead = (e) => {
		if (e.backendId) api.patch(`/conversations/${e.backendId}`, { status: "Closed" }).catch(() => void 0);
		setRows((prev) => prev.map((r) => r.id === e.id ? {
			...r,
			status: "Read"
		} : r));
	};
	const toggleStar = (e) => {
		setStarredIds((prev) => {
			const next = new Set(prev);
			if (next.has(e.backendId ?? String(e.id))) next.delete(e.backendId ?? String(e.id));
			else next.add(e.backendId ?? String(e.id));
			return next;
		});
		toast.success(e.starred ? "Unstarred" : "Starred");
	};
	const remove = (e) => {
		if (e.backendId) api.delete(`/conversations/${e.backendId}`).catch(() => void 0);
		setRows((prev) => prev.filter((r) => r.id !== e.id));
		setSent((prev) => prev.filter((r) => r.id !== e.id));
		setDrafts((prev) => prev.filter((r) => r.id !== e.id));
		if (selected?.id === e.id) setSelected(null);
		toast.success(`Email "${e.subject}" removed`);
	};
	const openCompose = (reply) => {
		if (reply) {
			setReplyTo(reply);
			setDraft({
				...emptyEmail(),
				to: reply.from,
				toEmail: reply.fromEmail,
				subject: `Re: ${reply.subject}`
			});
		} else {
			setReplyTo(null);
			setDraft(emptyEmail());
		}
		setComposing(true);
	};
	const allRows = [
		...rows,
		...sent,
		...drafts
	].map((e) => {
		if (archivedIds.has(e.backendId ?? String(e.id))) return {
			...e,
			folder: "Archive"
		};
		if (starredIds.has(e.backendId ?? String(e.id))) return {
			...e,
			folder: "Starred",
			starred: true
		};
		return e;
	});
	const filtered = allRows.filter((e) => {
		if (tab === "Starred" && !e.starred) return false;
		if (tab === "Read Mail" && e.status !== "Read") return false;
		if ([
			"Inbox",
			"Sent",
			"Drafts",
			"Archive"
		].includes(tab) && e.folder !== tab) return false;
		if (folderFilter !== "All folders" && e.folder !== folderFilter) return false;
		if (search && !`${e.subject} ${e.from} ${e.to} ${e.preview} ${e.body}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		inbox: allRows.filter((e) => e.folder === "Inbox").length,
		unread: allRows.filter((e) => e.folder === "Inbox" && e.status === "Unread").length,
		starred: allRows.filter((e) => e.starred).length,
		drafts: allRows.filter((e) => e.folder === "Drafts").length
	};
	const cols = [
		{
			key: "from",
			label: "From / To",
			render: (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate font-semibold",
					children: tab === "Sent" || tab === "Drafts" ? e.to : e.from
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs text-muted-foreground",
					children: tab === "Sent" || tab === "Drafts" ? e.toEmail : e.fromEmail
				})]
			}),
			sortValue: (e) => e.from
		},
		{
			key: "subject",
			label: "Subject",
			render: (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate font-medium",
					children: e.subject
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs text-muted-foreground",
					children: e.preview
				})]
			}),
			sortValue: (e) => e.subject
		},
		{
			key: "date",
			label: "Date",
			render: (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: e.date
			}),
			sortValue: (e) => e.date
		},
		{
			key: "status",
			label: "Status",
			render: (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: e.status }),
			sortValue: (e) => e.status
		},
		{
			key: "star",
			label: "",
			render: (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: (ev) => {
					ev.stopPropagation();
					toggleStar(e);
				},
				className: "text-muted-foreground hover:text-warning",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: `h-4 w-4 ${e.starred ? "fill-warning text-warning" : ""}` })
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Email Mailbox",
				subtitle: `${stats.inbox} inbox · ${stats.unread} unread · ${stats.starred} starred · ${stats.drafts} drafts`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => {
						conversationsQuery.refetch();
						toast.success("Mail synced");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Sync"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: () => openCompose(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Compose"]
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Inbox",
					value: stats.inbox,
					sub: "Total emails",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inbox, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Unread",
					value: stats.unread,
					sub: "Needs attention",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Starred",
					value: stats.starred,
					sub: "Important",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Drafts",
					value: stats.drafts,
					sub: "Unsent",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailOpen, { className: "h-5 w-5" }),
					tone: "green"
				})
			] }),
			conversationsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading emails from the CRM…"
			}),
			conversationsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				role: "alert",
				className: "text-sm text-destructive",
				children: ["Could not load inbox: ", errorMessage(conversationsQuery.error)]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
				tabs: [...[
					"Inbox",
					"Sent",
					"Drafts",
					"Starred",
					"Archive",
					"Read Mail",
					"Config"
				]],
				value: tab,
				onChange: (v) => setTab(v)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FilterBar, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
				options: [
					"All folders",
					"Inbox",
					"Sent",
					"Drafts",
					"Starred",
					"Archive"
				],
				value: folderFilter,
				onChange: setFolderFilter
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search emails...",
				value: search,
				onChange: setSearch
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "overflow-hidden p-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					rows: filtered,
					cols,
					onRowClick: (e) => {
						markRead(e);
						setSelected(e);
					},
					getRowId: (e) => e.id,
					empty: "No emails match your filters."
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				open: Boolean(selected),
				onOpenChange: (o) => {
					if (!o) setSelected(null);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
					className: "w-full sm:max-w-2xl overflow-y-auto",
					children: selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: selected.subject }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 space-y-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
								cols: 1,
								items: [
									{
										label: "From",
										value: `${selected.from} <${selected.fromEmail}>`
									},
									{
										label: "To",
										value: `${selected.to} <${selected.toEmail}>`
									},
									{
										label: "Date",
										value: selected.date
									}
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-[12px] border border-border/70 bg-muted/25 p-4 whitespace-pre-wrap",
								children: selected.body || selected.preview
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => openCompose(selected),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reply, { className: "h-3.5 w-3.5" }), " Reply"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											toggleStar(selected);
										},
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5" }),
											" ",
											selected.starred ? "Unstar" : "Star"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											setArchivedIds((p) => new Set(p).add(selected.backendId ?? String(selected.id)));
											toast.success("Archived");
											setSelected(null);
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-3.5 w-3.5" }), " Archive"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => remove(selected),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), " Delete"]
									})
								]
							})
						]
					})] })
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: composing,
				onOpenChange: setComposing,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: replyTo ? `Reply: ${replyTo.subject}` : "Compose Email" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "h-9 w-full rounded-md border bg-background px-3 text-sm",
								placeholder: "To (email)",
								value: draft.toEmail || draft.to,
								onChange: (e) => setDraft((d) => ({
									...d,
									to: e.target.value,
									toEmail: e.target.value
								}))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "h-9 w-full rounded-md border bg-background px-3 text-sm",
								placeholder: "Subject",
								value: draft.subject,
								onChange: (e) => setDraft((d) => ({
									...d,
									subject: e.target.value
								}))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 8,
								className: "w-full rounded-md border bg-background px-3 py-2 text-sm",
								placeholder: "Message",
								value: draft.body,
								onChange: (e) => setDraft((d) => ({
									...d,
									body: e.target.value,
									preview: e.target.value.slice(0, 80)
								}))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => {
										saveDraft();
									},
									children: "Save Draft"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									onClick: sendEmail,
									disabled: sendMutation.isPending,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }),
										" ",
										sendMutation.isPending ? "Sending…" : "Send"
									]
								})]
							})
						]
					})]
				})
			}),
			tab === "Config" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "SMTP configuration",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted-foreground",
					children: [
						"Configure SMTP in ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "text-primary underline",
							href: "/tools",
							children: "Tools → Custom Email (SMTP)"
						}),
						". Gmail users: use an App Password (Google Account → Security → 2-Step Verification → App passwords)."
					]
				})
			})
		]
	});
}
//#endregion
export { Mailbox as component };
