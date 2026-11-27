import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { r as useAuth } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { At as useUpdateConversation, _ as useConversation, _t as useSendMessage, rt as useModuleRecords, v as useConversations } from "./hooks-BX3CM8Hn.mjs";
import { A as Tag, At as Mic, Bn as CheckCheck, Ct as PanelRightClose, Kn as CalendarPlus, L as Sparkles, Lt as MapPin, N as StickyNote, Qt as Info, St as PanelRightOpen, ar as Ban, bn as EllipsisVertical, ct as Play, dt as Phone, h as UserPlus, mr as Archive, nr as BellOff, ot as Plus, pn as FileText, q as Send, tn as Image, xn as Download, xt as Paperclip, z as Smile, zn as Check } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, P as StatusPill, S as Pill, a as DescriptionList, c as DropdownMenuContent, d as DropdownMenuSeparator, f as DropdownMenuTrigger, l as DropdownMenuItem, n as Card, o as DropdownMenu, p as Empty, t as Avatar, u as DropdownMenuLabel, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as formatDateTime, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { n as WaCall } from "./leads.index-CNZzpR9i.mjs";
import { i as whatsappDigits, r as sendInCrmWhatsApp } from "./messaging-BDKULwJE.mjs";
import { i as Trigger, n as Portal, r as Root2, t as Content2 } from "../_libs/radix-ui__react-popover.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/whatsapp.chats-BZvkJC8z.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Popover = Root2;
var PopoverTrigger = Trigger;
var PopoverContent = import_react.forwardRef(({ className, align = "center", sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Portal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Content2, {
	ref,
	align,
	sideOffset,
	className: cn("z-50 w-72 rounded-[16px] border border-border/70 bg-popover p-4 text-popover-foreground shadow-[0_22px_60px_-18px_rgba(0,0,0,0.32)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-popover-content-transform-origin)", className),
	...props
}) }));
PopoverContent.displayName = Content2.displayName;
function conversationToConvo(summary) {
	const id = numericId(summary.id);
	const lead = {
		id,
		name: summary.contactName,
		phone: summary.contactPhone,
		email: summary.contactEmail,
		source: summary.channel,
		status: summary.status,
		stage: "Warm",
		assigned: summary.assignedTo || "Unassigned",
		created: formatDateTime(summary.lastMessageAt),
		dest: "—",
		pax: 0,
		budget: 0
	};
	const detailText = summary.preview || "";
	const msgs = detailText ? [messageToUi({
		id: "preview",
		direction: "in",
		channel: summary.channel,
		body: detailText,
		sentBy: "",
		createdAt: summary.lastMessageAt,
		delivery: null
	})] : [];
	return {
		id,
		backendId: summary.id,
		channel: summary.channel,
		lead,
		tags: [],
		group: summary.channel.toLowerCase().includes("group"),
		pinned: false,
		unread: summary.status === "Unread" ? 1 : 0,
		notes: [],
		msgs,
		bookings: [],
		quotations: []
	};
}
function messageToUi(message) {
	const [day = "Today", time = "Now"] = formatDateTime(message.createdAt).split(", ").map((part) => part.trim());
	const attachmentId = typeof message.meta?.["attachmentId"] === "string" ? message.meta["attachmentId"] : void 0;
	const mime = String(message.meta?.["mimeType"] ?? "");
	const kind = attachmentId ? mime.startsWith("image/") ? "image" : mime.startsWith("audio/") ? "voice" : "document" : "text";
	return {
		id: numericId(message.id),
		kind,
		text: message.body,
		out: message.direction === "out",
		time,
		day,
		...attachmentId ? {
			attachmentId,
			meta: String(message.meta?.["filename"] ?? "Attachment")
		} : {},
		...message.direction === "out" ? { status: message.delivery ?? "sent" } : {}
	};
}
var QUICK_REPLIES = [
	{
		label: "Share itinerary",
		text: "Here is your day-wise itinerary. Let me know if you'd like any changes. 🙂"
	},
	{
		label: "Pricing",
		text: "The package is priced at ₹{{amount}} per person, inclusive of stays, transfers and breakfast."
	},
	{
		label: "Payment link",
		text: "You can book with a 25% advance here: trevion.travel/pay. Balance due 15 days before travel."
	},
	{
		label: "Visa docs",
		text: "For the visa we need passport front/back, a photo, and 3-month bank statement. Applying takes 4–6 working days."
	},
	{
		label: "Follow-up",
		text: "Just checking in — did you get a chance to review the quotation? Happy to adjust it for you."
	}
];
var EMOJIS = [
	"😀",
	"😊",
	"🙏",
	"👍",
	"🎉",
	"✈️",
	"🏔️",
	"🏖️",
	"🌴",
	"✅",
	"🔥",
	"💬",
	"📅",
	"💰",
	"❤️",
	"😍",
	"🤝",
	"📍"
];
var avatarTone = (i) => [
	"blue",
	"green",
	"orange",
	"violet",
	"red"
][i % 5] ?? "blue";
var TABS = [
	"All",
	"Unread",
	"Assigned to me",
	"Unassigned",
	"Groups",
	"Archived",
	"Blocked"
];
function WhatsAppChats() {
	const { user } = useAuth();
	const meName = user?.name ?? "";
	const staffOptions = useStaffOptions();
	const conversationsQuery = useConversations({ pageSize: 500 });
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const sendMessageMutation = useSendMessage();
	const updateConversationMutation = useUpdateConversation();
	const queryClient = useQueryClient();
	const summaries = (conversationsQuery.data?.items ?? []).map(conversationToConvo);
	const leadOnlyConvos = (leadsQuery.data?.items ?? []).filter((lead) => lead.phone && !summaries.some((conversation) => whatsappDigits(conversation.lead.phone) === whatsappDigits(lead.phone))).map((lead, index) => ({
		id: -(index + 1),
		channel: "WhatsApp",
		lead: {
			id: numericId(lead.id),
			name: lead.name,
			phone: lead.phone,
			email: lead.email,
			source: lead.source || "Lead",
			status: lead.status || "New",
			stage: "Warm",
			assigned: lead.owner || "Unassigned",
			created: formatDateTime(lead.createdAt),
			dest: lead.destination || "—",
			pax: 0,
			budget: lead.amount || 0
		},
		tags: [],
		group: false,
		pinned: false,
		unread: 0,
		notes: [],
		msgs: [],
		bookings: [],
		quotations: []
	}));
	const allConvos = [...summaries, ...leadOnlyConvos];
	const [tab, setTab] = (0, import_react.useState)("All");
	const [q, setQ] = (0, import_react.useState)("");
	const [activeId, setActiveId] = (0, import_react.useState)(0);
	const [text, setText] = (0, import_react.useState)("");
	const [panel, setPanel] = (0, import_react.useState)("Chat");
	const [showDetails, setShowDetails] = (0, import_react.useState)(true);
	const [noteDraft, setNoteDraft] = (0, import_react.useState)("");
	const [newChatOpen, setNewChatOpen] = (0, import_react.useState)(false);
	const [newChatName, setNewChatName] = (0, import_react.useState)("");
	const [newChatPhone, setNewChatPhone] = (0, import_react.useState)("");
	const [newChatEmail, setNewChatEmail] = (0, import_react.useState)("");
	const selected = summaries.find((c) => c.id === activeId) ?? summaries[0];
	const activeConversationQuery = useConversation(selected?.backendId);
	const notesQuery = useQuery({
		queryKey: [
			"conversations",
			selected?.backendId ?? "",
			"notes"
		],
		queryFn: () => api.get(`/conversations/${selected?.backendId}/notes`),
		enabled: Boolean(selected?.backendId)
	});
	const convos = allConvos.map((convo) => {
		const notes = convo.id === selected?.id ? (notesQuery.data ?? []).map((note) => note.body) : [];
		if (selected?.id === convo.id && activeConversationQuery.data) return {
			...convo,
			notes,
			msgs: activeConversationQuery.data.messages.map(messageToUi)
		};
		return {
			...convo,
			notes
		};
	});
	const counts = (0, import_react.useMemo)(() => ({
		All: convos.length,
		Unread: convos.filter((c) => c.unread > 0).length,
		"Assigned to me": convos.filter((c) => Boolean(meName) && c.lead.assigned === meName).length,
		Unassigned: convos.filter((c) => c.lead.assigned === "Unassigned").length,
		Groups: convos.filter((c) => c.group).length,
		Archived: convos.filter((c) => c.lead.status === "Archived").length,
		Blocked: convos.filter((c) => c.lead.status === "Blocked").length
	}), [convos]);
	const list = (0, import_react.useMemo)(() => convos.filter((c) => {
		if (tab === "Archived" && c.lead.status !== "Archived") return false;
		if (tab === "Blocked" && c.lead.status !== "Blocked") return false;
		if (tab !== "Archived" && tab !== "Blocked" && ["Archived", "Blocked"].includes(c.lead.status)) return false;
		if (tab === "Unread" && c.unread === 0) return false;
		if (tab === "Assigned to me" && (!meName || c.lead.assigned !== meName)) return false;
		if (tab === "Unassigned" && c.lead.assigned !== "Unassigned") return false;
		if (tab === "Groups" && !c.group) return false;
		return (c.lead.name + c.lead.phone + c.lead.dest).toLowerCase().includes(q.toLowerCase());
	}).sort((a, b) => Number(b.pinned) - Number(a.pinned)), [
		convos,
		tab,
		q,
		meName
	]);
	const active = convos.find((c) => c.id === activeId) ?? list[0] ?? convos[0];
	const unreadTotal = convos.reduce((n, c) => n + c.unread, 0);
	const awaiting = convos.filter((c) => c.lead.status === "No Answer" || c.lead.status === "Call Back").length;
	const openConvo = async (id) => {
		setActiveId(id);
		setPanel("Chat");
		const conversation = summaries.find((item) => item.id === id);
		if (conversation?.unread && conversation.backendId) updateConversationMutation.mutate({
			id: conversation.backendId,
			input: { status: "In progress" }
		});
		const leadOnly = leadOnlyConvos.find((item) => item.id === id);
		if (leadOnly) try {
			const created = await api.post("/conversations", {
				channel: "WhatsApp",
				contactName: leadOnly.lead.name,
				contactPhone: leadOnly.lead.phone,
				contactEmail: leadOnly.lead.email,
				status: "In progress"
			});
			await queryClient.invalidateQueries({ queryKey: ["conversations"] });
			setActiveId(numericId(created.id));
			toast.success(`WhatsApp chat opened for ${leadOnly.lead.name}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not open a WhatsApp chat for this lead");
		}
	};
	const openedFromUrl = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		if (openedFromUrl.current || typeof window === "undefined") return;
		const phone = new URLSearchParams(window.location.search).get("phone");
		if (!phone) return;
		openedFromUrl.current = true;
		const match = convos.find((conversation) => whatsappDigits(conversation.lead.phone) === whatsappDigits(phone));
		if (match) {
			setActiveId(match.id);
			if (match.id < 0) openConvo(match.id);
		}
	}, [convos]);
	const createConversation = async () => {
		if (!newChatName.trim() || !newChatPhone.trim()) {
			toast.error("Contact name and phone are required");
			return;
		}
		try {
			const created = await api.post("/conversations", {
				channel: "WhatsApp",
				contactName: newChatName.trim(),
				contactPhone: newChatPhone.trim(),
				contactEmail: newChatEmail.trim()
			});
			await queryClient.invalidateQueries({ queryKey: ["conversations"] });
			setActiveId(numericId(created.id));
			setNewChatOpen(false);
			setNewChatName("");
			setNewChatPhone("");
			setNewChatEmail("");
			toast.success("WhatsApp conversation created. Sending requires WhatsApp provider setup and recipient consent.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create conversation");
		}
	};
	const send = async () => {
		const body = text.trim();
		if (!body) {
			toast("Type a message first");
			return;
		}
		if (!active) return;
		try {
			if (!active.backendId) {
				const result = await sendInCrmWhatsApp({
					name: active.lead.name,
					phone: active.lead.phone,
					email: active.lead.email,
					message: body
				});
				setText("");
				await queryClient.invalidateQueries({ queryKey: ["conversations"] });
				if (result.delivery === "sent") toast.success(`Message sent to ${active.lead.name}`);
				else toast.success("Message saved in the CRM inbox. Provider delivery is queued.");
				return;
			}
			const response = await sendMessageMutation.mutateAsync({
				conversationId: active.backendId,
				body,
				channel: active.channel ?? "WhatsApp"
			});
			setText("");
			if (response.delivery === "sent") toast.success(`Message sent to ${active.lead.name}`);
			else toast.error(`Message saved, but provider status is ${response.delivery ?? "unknown"}; check WhatsApp connection and consent.`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
		}
	};
	const sendAttachment = async (kind, file) => {
		if (!active?.backendId) return;
		try {
			const form = new FormData();
			form.append("file", file);
			form.append("moduleId", "inbox");
			const attachment = await api.upload("/uploads", form);
			const result = await api.post(`/conversations/${active.backendId}/messages`, {
				attachmentId: attachment.id,
				body: "",
				channel: active.channel ?? "WhatsApp"
			});
			await queryClient.invalidateQueries({ queryKey: ["conversations"] });
			if (result.delivery === "sent") toast.success(`${file.name} attached and sent`);
			else toast.error(`${file.name} was uploaded, but delivery status is ${result.delivery ?? "unknown"}${result.meta?.error ? `: ${result.meta.error}` : ""}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : `Could not send ${kind}`);
		}
	};
	const shareLocation = () => {
		if (!active?.backendId || !navigator.geolocation) {
			toast.error("Location sharing is not available in this browser");
			return;
		}
		navigator.geolocation.getCurrentPosition((position) => {
			api.post(`/conversations/${active.backendId}/messages`, {
				body: `Shared location: https://maps.google.com/?q=${position.coords.latitude},${position.coords.longitude}`,
				channel: active.channel ?? "WhatsApp"
			}).then(() => queryClient.invalidateQueries({ queryKey: ["conversations"] })).then(() => toast.success("Location sent")).catch((error) => toast.error(error instanceof Error ? error.message : "Could not send location"));
		}, (error) => toast.error(error.message || "Location permission was denied"));
	};
	const assign = async (who) => {
		if (!active) return;
		if (!active.backendId) return;
		try {
			await updateConversationMutation.mutateAsync({
				id: active.backendId,
				input: { assignedTo: who }
			});
			toast.success(`Assigned to ${who}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not assign conversation");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "WhatsApp Chats",
			subtitle: `${convos.length} conversations · ${unreadTotal} unread · ${awaiting} awaiting reply`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => setNewChatOpen(true),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Chat"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => setShowDetails((v) => !v),
				children: [showDetails ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelRightClose, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelRightOpen, { className: "h-4 w-4" }), showDetails ? "Hide details" : "Show details"]
			})] })
		}),
		conversationsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading conversations from the backend…"
		}),
		conversationsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load conversations: ", conversationsQuery.error instanceof Error ? conversationsQuery.error.message : "Please try again."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: newChatOpen,
			onOpenChange: setNewChatOpen,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "New WhatsApp Conversation" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-medium",
						children: ["Contact name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: newChatName,
							onChange: (e) => setNewChatName(e.target.value),
							className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-medium",
						children: ["WhatsApp number", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: newChatPhone,
							onChange: (e) => setNewChatPhone(e.target.value),
							placeholder: "+91…",
							className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-medium",
						children: ["Email (optional)", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: newChatEmail,
							onChange: (e) => setNewChatEmail(e.target.value),
							className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => void createConversation(),
							children: "Create Conversation"
						})
					})
				]
			})] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active conversations",
					value: convos.length,
					sub: "Across all agents"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Unread",
					value: unreadTotal,
					tone: "green",
					sub: "Waiting on you"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Awaiting reply",
					value: awaiting,
					tone: "orange",
					sub: "No answer / call back"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg first response",
					value: "—",
					tone: "violet",
					sub: "Not provided by backend"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `grid gap-4 ${showDetails ? "xl:grid-cols-[300px_1fr_320px]" : "xl:grid-cols-[300px_1fr]"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-[640px] flex-col overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-b p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
							placeholder: "Search name, number, destination...",
							value: q,
							onChange: setQ
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 flex flex-wrap gap-1",
							children: TABS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setTab(t),
								className: `inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${tab === t ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
								children: [t, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `rounded-full px-1 text-[10px] ${tab === t ? "bg-primary-foreground/20" : "bg-muted"}`,
									children: counts[t]
								})]
							}, t))
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 overflow-y-auto",
						children: [list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No conversations match this filter" }), list.map((c) => {
							const last = c.msgs[c.msgs.length - 1];
							const isActive = c.id === active?.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => void openConvo(c.id),
								className: `flex w-full items-start gap-3 border-b px-3 py-3 text-left transition-colors last:border-0 ${isActive ? "bg-accent/60" : "hover:bg-muted/50"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
											name: c.group ? c.lead.dest + " Group" : c.lead.name,
											tone: avatarTone(c.id),
											size: 40
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${c.unread > 0 ? "bg-warning" : "bg-success"}` })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "truncate text-sm font-semibold",
													children: c.group ? `${c.lead.dest} Group Trip` : c.lead.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "shrink-0 text-[10px] text-muted-foreground",
													children: last?.time ?? ""
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "truncate text-xs text-muted-foreground",
												children: [last?.out && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "mr-1 font-medium text-success",
													children: "You:"
												}), last?.kind === "image" ? "📷 Photo" : last?.kind === "document" ? "📎 Document" : last?.kind === "voice" ? "🎤 Voice message" : last?.text || "No messages yet — click to start the chat"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-1 flex items-center gap-1",
												children: [
													c.group && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
														tone: "violet",
														children: "Group"
													}),
													c.id < 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
														tone: "blue",
														children: "Lead"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: c.lead.status })
												]
											})
										]
									}),
									c.unread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-success px-1 text-[10px] font-bold text-white",
										children: c.unread
									})
								]
							}, c.id);
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-[640px] flex-col overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-card",
					children: [!active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "Select a conversation to start chatting" }), active && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 border-b p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
									name: active.group ? active.lead.dest + " Group" : active.lead.name,
									tone: avatarTone(active.id),
									size: 40
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-sm font-semibold",
											children: active.group ? `${active.lead.dest} Group Trip` : active.lead.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: active.lead.status })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "flex items-center gap-1 text-xs text-muted-foreground",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3 w-3" }),
											active.lead.phone,
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: active.group ? "6 participants" : active.lead.source })
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "hidden flex-wrap items-center gap-1 md:flex",
									children: active.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
										tone: "blue",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "mr-1 inline h-3 w-3" }), t]
									}, t))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
									asChild: true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-4 w-4" }), "Assign"]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
									align: "end",
									className: "max-h-72 overflow-y-auto",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "Assign conversation" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
										staffOptions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: () => assign(s),
											children: [active.lead.assigned === s && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }), s]
										}, s))
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: async () => {
										if (!active.backendId) return;
										try {
											await api.post("/workspace/bookings/records", {
												name: `${active.lead.name} — booking draft`,
												phone: active.lead.phone,
												email: active.lead.email,
												status: "Draft",
												source: "WhatsApp Inbox",
												extra: { conversationId: active.backendId }
											});
											await queryClient.invalidateQueries({ queryKey: ["workspace", "bookings"] });
											toast.success("Booking draft created from this conversation");
										} catch (error) {
											toast.error(error instanceof Error ? error.message : "Could not create booking draft");
										}
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden lg:inline",
										children: "Add to Booking"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
									asChild: true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "outline",
										size: "icon",
										className: "h-8 w-8",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "h-4 w-4" })
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
									align: "end",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: () => active.backendId && updateConversationMutation.mutate({
												id: active.backendId,
												input: { status: "Unread" }
											}, {
												onSuccess: () => toast.success("Conversation marked unread"),
												onError: (e) => toast.error(e instanceof Error ? e.message : "Could not mark unread")
											}),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellOff, { className: "h-4 w-4" }), "Mark as unread"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: () => {
												const content = active.msgs.map((message) => `${message.day} ${message.time} ${message.out ? "Agent" : active.lead.name}: ${message.text || message.meta || "Attachment"}`).join("\n");
												const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
												const url = URL.createObjectURL(blob);
												const a = document.createElement("a");
												a.href = url;
												a.download = `${active.lead.name.replace(/[^a-z0-9-_]/gi, "_")}-chat.txt`;
												a.click();
												URL.revokeObjectURL(url);
												toast.success("Conversation exported");
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export chat"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: () => active.backendId && updateConversationMutation.mutate({
												id: active.backendId,
												input: { status: "Archived" }
											}, {
												onSuccess: () => toast.success("Conversation archived"),
												onError: (e) => toast.error(e instanceof Error ? e.message : "Could not archive conversation")
											}),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-4 w-4" }), "Archive"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											className: "text-destructive",
											onClick: () => active.backendId && updateConversationMutation.mutate({
												id: active.backendId,
												input: { status: "Blocked" }
											}, {
												onSuccess: () => toast.success("Conversation blocked"),
												onError: (e) => toast.error(e instanceof Error ? e.message : "Could not block conversation")
											}),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-4 w-4" }), "Block contact"]
										})
									]
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-1 border-b border-border/70 bg-muted/30 px-3 py-1.5",
							children: [
								"Chat",
								"Notes",
								"Lead info"
							].map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setPanel(p),
								className: `inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${panel === p ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-muted-foreground hover:text-foreground"}`,
								children: [p === "Chat" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3 w-3" }) : p === "Notes" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickyNote, { className: "h-3 w-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-3 w-3" }), p]
							}, p))
						}),
						panel === "Chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThreadPanel, {
							convo: active,
							text,
							setText,
							send,
							sendAttachment,
							shareLocation,
							downloadAttachment: (id, filename) => {
								api.download(`/uploads/${id}`, filename).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download attachment"));
							}
						}),
						panel === "Notes" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 space-y-3 overflow-y-auto p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									value: noteDraft,
									onChange: (e) => setNoteDraft(e.target.value),
									rows: 2,
									placeholder: "Add an internal note visible only to your team...",
									className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-2 flex justify-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										size: "sm",
										onClick: () => {
											const v = noteDraft.trim();
											if (!v) {
												toast("Note is empty");
												return;
											}
											if (!active.backendId) return;
											api.post(`/conversations/${active.backendId}/notes`, { body: v }).then(async () => {
												await notesQuery.refetch();
												setNoteDraft("");
												toast.success("Internal note saved to this conversation");
											}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not save internal note"));
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Note"]
									})
								})]
							}), active.notes.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border bg-warning-soft/40 p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-foreground",
									children: n
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-[11px] text-muted-foreground",
									children: "Saved to conversation history"
								})]
							}, `${n}-${i}`))]
						}),
						panel === "Lead info" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex-1 overflow-y-auto p-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
								{
									label: "Name",
									value: active.lead.name
								},
								{
									label: "Phone",
									value: active.lead.phone
								},
								{
									label: "Email",
									value: active.lead.email
								},
								{
									label: "Source",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "blue",
										children: active.lead.source
									})
								},
								{
									label: "Destination",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "violet",
										children: active.lead.dest
									})
								},
								{
									label: "Travellers",
									value: `${active.lead.pax} pax`
								},
								{
									label: "Budget",
									value: `₹${active.lead.budget.toLocaleString("en-IN")}`
								},
								{
									label: "Assigned",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: active.lead.assigned === "Unassigned" ? "gray" : "violet",
										children: active.lead.assigned
									})
								},
								{
									label: "Status",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: active.lead.status })
								},
								{
									label: "Lead stage",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: active.lead.stage })
								}
							] })
						})
					] })]
				}),
				showDetails && active && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-[640px] flex-col gap-3 overflow-y-auto",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
									name: active.lead.name,
									tone: avatarTone(active.id),
									size: 44
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-semibold",
										children: active.lead.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: active.lead.phone
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 flex flex-wrap gap-1",
								children: active.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: t
								}, t))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 grid grid-cols-3 gap-2 text-center",
								children: [
									["Bookings", active.bookings.length],
									["Quotes", active.quotations.length],
									["Pax", active.lead.pax]
								].map(([l, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-muted p-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] uppercase text-muted-foreground",
										children: l
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-bold",
										children: v
									})]
								}, String(l)))
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Lead details",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
								cols: 1,
								items: [
									{
										label: "Contact",
										value: `${active.lead.phone} · ${active.lead.email}`
									},
									{
										label: "Source",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: "blue",
											children: active.lead.source
										})
									},
									{
										label: "Status",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: active.lead.status })
									},
									{
										label: "Stage",
										value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: active.lead.stage })
									},
									{
										label: "Destination",
										value: active.lead.dest
									},
									{
										label: "Assigned to",
										value: active.lead.assigned
									},
									{
										label: "Created",
										value: active.lead.created
									}
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Previous bookings",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: active.bookings.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 rounded-lg border p-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4 text-primary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate text-xs font-medium",
												children: b.title
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-muted-foreground",
												children: [
													b.id,
													" · ",
													b.date
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-right",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-semibold",
												children: ["₹", b.amount.toLocaleString("en-IN")]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: "green",
												children: b.status
											})]
										})
									]
								}, b.id))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quotations",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: active.quotations.map((qq) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 rounded-lg border p-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4 text-violet" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "truncate text-xs font-medium",
												children: [
													qq.dest,
													" package · ",
													qq.id
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-muted-foreground",
												children: ["₹", qq.amount.toLocaleString("en-IN")]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: qq.status })
									]
								}, qq.id))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Notes",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: active.notes.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-lg border p-2 text-xs text-muted-foreground",
									children: n
								}, `${n}-${i}`))
							})
						})
					]
				})
			]
		})
	] });
}
function ThreadPanel({ convo, text, setText, send, sendAttachment, shareLocation, downloadAttachment }) {
	const [emojiOpen, setEmojiOpen] = (0, import_react.useState)(false);
	const [pendingKind, setPendingKind] = (0, import_react.useState)("document");
	const fileInput = (0, import_react.useRef)(null);
	const chooseFile = (kind) => {
		setPendingKind(kind);
		fileInput.current?.click();
	};
	let lastDay = "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4",
		children: convo.msgs.map((m) => {
			const showDay = m.day !== lastDay;
			lastDay = m.day;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [showDay && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "my-2 flex justify-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "rounded-full bg-card px-3 py-0.5 text-[10px] font-medium text-muted-foreground shadow-sm",
					children: m.day
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `flex ${m.out ? "justify-end" : "justify-start"}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${m.out ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-card text-foreground"}`,
					children: [
						m.kind === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "whitespace-pre-wrap",
							children: m.text
						}),
						m.kind === "image" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-56",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => m.attachmentId && m.meta && downloadAttachment(m.attachmentId, m.meta),
								className: "grid h-32 w-full place-items-center rounded-lg bg-muted text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, { className: "h-8 w-8" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs",
									children: [m.meta ?? "Photo", " · download"]
								})]
							}), m.caption && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `mt-1.5 text-xs ${m.out ? "text-primary-foreground/90" : "text-muted-foreground"}`,
								children: m.caption
							})]
						}),
						m.kind === "document" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => m.attachmentId && m.meta && downloadAttachment(m.attachmentId, m.meta),
							className: `flex w-56 items-center gap-2 rounded-lg p-2 text-left ${m.out ? "bg-primary-foreground/15" : "bg-muted"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-6 w-6 shrink-0" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-xs font-medium",
										children: m.meta
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] opacity-80",
										children: m.caption
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "ml-auto h-4 w-4 shrink-0" })
							]
						}),
						m.kind === "voice" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex w-56 items-center gap-2 rounded-lg p-2 ${m.out ? "bg-primary-foreground/15" : "bg-muted"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3.5 w-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex h-6 flex-1 items-center gap-0.5",
									children: [
										3,
										6,
										9,
										6,
										3,
										8,
										5,
										9,
										4,
										7,
										3,
										6
									].map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-0.5 rounded-full bg-current opacity-70",
										style: { height: `${h * 2}px` }
									}, i))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => m.attachmentId && m.meta && downloadAttachment(m.attachmentId, m.meta),
									className: "text-[10px] font-medium underline",
									children: m.meta ?? "Voice note"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: `mt-1 flex items-center justify-end gap-1 text-[10px] ${m.out ? "text-primary-foreground/70" : "text-muted-foreground"}`,
							children: [m.time, m.out && (m.status === "sent" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: `h-3 w-3 ${m.status === "read" ? "text-primary-foreground" : "opacity-70"}` }))]
						})
					]
				})
			})] }, m.id);
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "border-t p-2.5",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: "Templates"
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
					align: "start",
					className: "max-w-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "Quick replies" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
						QUICK_REPLIES.map((qr) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
							onClick: () => setText(qr.text),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex flex-col",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold",
									children: qr.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "line-clamp-2 text-[11px] text-muted-foreground",
									children: qr.text
								})]
							})
						}, qr.label))
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "icon",
						className: "h-8 w-8",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Paperclip, { className: "h-4 w-4" })
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
					align: "start",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: () => chooseFile("image"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, { className: "h-4 w-4" }), "Photo"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: () => chooseFile("document"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), "Document"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: () => chooseFile("voice"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "h-4 w-4" }), "Audio / voice note"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: shareLocation,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4" }), "Location"]
						})
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: fileInput,
					className: "sr-only",
					type: "file",
					accept: pendingKind === "image" ? "image/*" : pendingKind === "voice" ? "audio/*" : ".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv",
					onChange: (event) => {
						const file = event.target.files?.[0];
						if (file) sendAttachment(pendingKind, file);
						event.target.value = "";
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Popover, {
					open: emojiOpen,
					onOpenChange: setEmojiOpen,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverTrigger, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "icon",
							className: "h-8 w-8",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smile, { className: "h-4 w-4" })
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverContent, {
						className: "w-64",
						align: "start",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-9 gap-1",
							children: EMOJIS.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setText(text + e),
								className: "grid h-7 w-7 place-items-center rounded hover:bg-accent",
								children: e
							}, e))
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: text,
					onChange: (e) => setText(e.target.value),
					onKeyDown: (e) => {
						if (e.key === "Enter" && !e.shiftKey) {
							e.preventDefault();
							send();
						}
					},
					placeholder: "Type a message... (Enter to send)",
					className: "h-9 flex-1 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: send,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "hidden sm:inline",
						children: "Send"
					})]
				})
			]
		})
	})] });
}
//#endregion
export { WhatsAppChats as component };
