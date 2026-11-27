import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api, i as WS_URL } from "./client-DkmsE4TM.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
import { i as useQueryClient, r as QueryClientProvider } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage, r as useAuth, t as AuthProvider } from "./auth-G-xMkuFr.mjs";
import { n as toast, t as Toaster } from "../_libs/sonner.mjs";
import { F as useDeleteRecord, Lt as useUpdateRecord, T as useCreateRecord, X as useMarkAllNotificationsRead, Z as useMarkNotificationRead, ht as useSearch, ot as useNotifications, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { $n as Box, $t as IndianRupee, A as Tag, An as ClipboardList, Cn as Copy, D as Ticket, Dt as Moon, Fn as CircleCheck, G as Settings, It as Map, J as Search, Jn as CalendarClock, Jt as LayoutDashboard, L as Sparkles, Lt as MapPin, M as Sun, Mt as MessageCircle, Nt as Menu, On as Clock, P as Star, Q as RotateCcw, Qt as Info, R as Snowflake, Rn as ChevronDown, Rt as Mail, S as TriangleAlert, Sn as CreditCard, T as Trash2, Ut as ListChecks, Vn as ChartColumn, W as Share2, Wn as Calendar, Xn as Bus, Y as Save, Zn as Building2, _n as Eye, d as UsersRound, dn as FolderOpen, er as Bot, fn as FingerprintPattern, ft as PhoneOutgoing, g as UserCog, gt as PhoneCall, hn as FilePlusCorner, ht as PhoneForwarded, i as Workflow, lt as Plane, n as X, nt as Receipt, ot as Plus, p as UserX, pn as FileText, q as Send, qn as CalendarDays, r as Wrench, rr as BedDouble, rt as Radio, sn as GraduationCap, st as Plug, tr as Bell, u as Users, ur as ArrowRight, vt as Pencil, xn as Download } from "../_libs/lucide-react.mjs";
import { A as SheetTrigger, C as Progress, D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, T as SegmentedControl, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, t as Avatar, w as SearchBox, x as PageHeader, z as meta } from "./kit-DUwfeiWe.mjs";
import { C as useRouter, S as useNavigate, _ as lazyRouteComponent, b as Link, d as Scripts, f as HeadContent, g as Outlet, h as createRouter, p as useRouterState, v as createFileRoute, x as Navigate, y as createRootRouteWithContext } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as formatDateTime, n as extraNumber, r as extraString, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF, c as inr, n as INVOICES, r as LEADS, s as demoOnly, t as DESTS$1 } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { t as Route$1$1 } from "./leads.index-CNZzpR9i.mjs";
import { t as Route } from "./f._orgSlug._formSlug-Bz1VtsUB.mjs";
import { n as Route$54 } from "./follow-ups-Bha5fgoX.mjs";
import { t as SendChoice } from "./send-choice-B_zOxoZM.mjs";
import { t as Route$1$55 } from "./leads._id-V2UckMtR.mjs";
import { t as Route$56 } from "./reports._category-D3FIEx8T.mjs";
import { n as Route$1$57 } from "./landing-CZHWMhb0.mjs";
import { t as Route$55 } from "./w._orgSlug._pageSlug-B1Fxh0S5.mjs";
import { t as lookup } from "../_libs/socket.io-client+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-C04IatyG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SUGGESTIONS = [
	"How many leads are pending follow-up?",
	"Show today's meetings",
	"Create a quotation for Manali",
	"Which invoices are overdue?",
	"Summarize team performance"
];
function now() {
	return (/* @__PURE__ */ new Date()).toLocaleTimeString("en-IN", {
		hour: "2-digit",
		minute: "2-digit"
	});
}
function aiReply(input) {
	const q = input.toLowerCase();
	if (q.includes("lead") && (q.includes("follow") || q.includes("pending"))) return "You have 4 overdue follow-ups and 6 leads in 'Call Back' status. Top priority: Tushar Mohan (Manali) and Rahul Sharma (Acme Corp). Want me to draft follow-up messages?";
	if (q.includes("meeting")) return "Today you have 3 meetings: 10:30 AM Manali package discussion (Office), 2:00 PM Goa itinerary review (Video), 4:30 PM payment collection (Client place). Shall I send reminders?";
	if (q.includes("quotation") || q.includes("quote")) return "I can pre-fill a quotation from the Manali Snow Escape 5N/6D package (₹32,000/pax, 25% margin). Open Quotations → New Quotation and select package PKG-1001. Need GST invoice too?";
	if (q.includes("invoice") && q.includes("overdue")) return "3 invoices are overdue: INV-0010 (₹1,85,000, Kashmir), INV-0012 (₹1,48,500, Manali) and 1 more. Total outstanding ₹4,40,000. Want me to send payment reminders on WhatsApp?";
	if (q.includes("team") || q.includes("performance")) return "Top performer this month: Pooja Mehta (7 leads, 6 bookings, ₹8.9L revenue). Team conversion rate is 34%. 2 reps need attention: Arjun Malhotra (inactive) and Rohit Yadav (prospect).";
	if (q.includes("booking") || q.includes("trip")) return "5 active bookings this week: 2 departures in next 7 days (Manali, Goa). Live Operations shows 1 on-trip tour. Need the manifest or voucher list?";
	if (q.includes("contact") || q.includes("customer")) return "You have 12 contacts across 9 companies. 2 birthdays this week (Pooja Mehta, Priya Verma). 2 contacts have no company linked. Want a birthday wish campaign?";
	if (q.includes("package")) return "5 tour packages active: Manali Snow Escape, Goa Honeymoon, Kashmir Group, Dubai Luxury (draft), Kerala Backwaters. Avg margin 25%. Publish Dubai Luxury to web?";
	if (q.includes("hello") || q.includes("hi") || q.includes("hey")) return "Namaste! 👋 I'm your Trevion AI assistant. Ask me about leads, bookings, invoices, quotations, contacts, packages or team performance.";
	if (q.includes("help")) return "I can help with: lead follow-ups, meeting reminders, quotation drafting, invoice reminders, contact birthdays, package suggestions, and team analytics. Just ask!";
	return "I understand you're asking about \"" + input.slice(0, 60) + "\". I'm still learning — try asking about leads, bookings, invoices, quotations, contacts, packages or team performance, or open the relevant page from the sidebar.";
}
function Chatbot() {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [messages, setMessages] = (0, import_react.useState)([{
		id: 1,
		role: "assistant",
		content: "Namaste! 👋 I'm your Trevion AI assistant. How can I help you today?",
		time: now()
	}]);
	const [input, setInput] = (0, import_react.useState)("");
	const [typing, setTyping] = (0, import_react.useState)(false);
	const scrollRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		scrollRef.current?.scrollTo({
			top: scrollRef.current.scrollHeight,
			behavior: "smooth"
		});
	}, [
		messages,
		typing,
		open
	]);
	const send = (text) => {
		const msg = (text ?? input).trim();
		if (!msg) return;
		const userMsg = {
			id: Date.now(),
			role: "user",
			content: msg,
			time: now()
		};
		setMessages((prev) => [...prev, userMsg]);
		setInput("");
		setTyping(true);
		setTimeout(() => {
			const reply = {
				id: Date.now() + 1,
				role: "assistant",
				content: aiReply(msg),
				time: now()
			};
			setMessages((prev) => [...prev, reply]);
			setTyping(false);
		}, 900);
	};
	const clear = () => {
		setMessages([{
			id: Date.now(),
			role: "assistant",
			content: "Chat cleared. How can I help you?",
			time: now()
		}]);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick: () => setOpen((o) => !o),
		className: cn("fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105", open && "rotate-90"),
		"aria-label": "Open AI chat",
		children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-6 w-6" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-6 w-6" })
	}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed bottom-24 right-5 z-50 flex w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b bg-primary px-4 py-3 text-primary-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-8 w-8 place-items-center rounded-full bg-primary-foreground/20",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold",
						children: "Trevion AI Assistant"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] opacity-80",
						children: "Always here to help"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: clear,
						className: "rounded p-1 hover:bg-primary-foreground/20",
						"aria-label": "Clear chat",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setOpen(false),
						className: "rounded p-1 hover:bg-primary-foreground/20",
						"aria-label": "Close",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: scrollRef,
				className: "h-80 space-y-3 overflow-y-auto bg-muted/30 p-4",
				children: [messages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start"),
					children: [m.role === "assistant" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: cn("max-w-[78%] rounded-2xl px-3 py-2 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card text-foreground border"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "whitespace-pre-wrap",
							children: m.content
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: cn("mt-1 text-[10px] opacity-60", m.role === "user" ? "text-right" : "text-left"),
							children: m.time
						})]
					})]
				}, m.id)), typing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border bg-card px-3 py-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" })
							]
						})
					})]
				})]
			}),
			messages.length <= 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-1.5 border-t bg-card p-2",
				children: SUGGESTIONS.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => send(s),
					className: "rounded-full border bg-muted/40 px-2.5 py-1 text-xs hover:bg-accent",
					children: s
				}, s))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 border-t bg-card p-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: input,
					onChange: (e) => setInput(e.target.value),
					onKeyDown: (e) => {
						if (e.key === "Enter" && !e.shiftKey) {
							e.preventDefault();
							send();
						}
					},
					placeholder: "Ask anything…",
					className: "h-9 flex-1 rounded-lg border bg-muted/40 px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					onClick: () => send(),
					disabled: !input.trim() || typing,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" })
				})]
			})
		]
	})] });
}
var NAV = [
	{
		section: "General",
		items: [
			{
				label: "Dashboard",
				to: "/",
				icon: LayoutDashboard
			},
			{
				label: "Leads",
				to: "/leads",
				icon: Users
			},
			{
				label: "Contacts",
				to: "/contacts",
				icon: Users
			},
			{
				label: "Companies",
				to: "/companies",
				icon: Building2
			},
			{
				label: "Follow Ups",
				to: "/follow-ups",
				icon: PhoneForwarded
			},
			{
				label: "Deadlines",
				to: "/deadlines",
				icon: CalendarClock
			},
			{
				label: "Meetings",
				to: "/meetings",
				icon: CalendarClock
			},
			{
				label: "Cold Data",
				to: "/cold-data",
				icon: Snowflake
			},
			{
				label: "AutoDialer",
				to: "/autodialer",
				icon: PhoneCall
			},
			{
				label: "Lost Leads",
				to: "/lost-leads",
				icon: UserX
			},
			{
				label: "Calendar",
				to: "/calendar",
				icon: CalendarDays
			},
			{
				label: "Tasks & Notes",
				to: "/tasks",
				icon: ListChecks
			},
			{
				label: "Reports",
				icon: ChartColumn,
				children: [
					{
						label: "Overview",
						to: "/reports"
					},
					{
						label: "Lead Reports",
						to: "/reports/lead"
					},
					{
						label: "Sales Reports",
						to: "/reports/sales"
					},
					{
						label: "Call Reports",
						to: "/reports/call"
					},
					{
						label: "Booking Reports",
						to: "/reports/booking"
					},
					{
						label: "Voucher Reports",
						to: "/reports/voucher"
					},
					{
						label: "Invoice & GST",
						to: "/reports/invoice"
					},
					{
						label: "Customer Reports",
						to: "/reports/customer"
					},
					{
						label: "Supplier Reports",
						to: "/reports/supplier"
					},
					{
						label: "Operations Reports",
						to: "/reports/operations"
					},
					{
						label: "Marketing Reports",
						to: "/reports/marketing"
					},
					{
						label: "Staff Reports",
						to: "/reports/staff"
					},
					{
						label: "Charts & Analytics",
						to: "/reports/charts"
					}
				]
			}
		]
	},
	{
		section: "Communication",
		items: [
			{
				label: "WhatsApp",
				icon: MessageCircle,
				children: [
					{
						label: "Chats",
						to: "/whatsapp/chats"
					},
					{
						label: "Templates",
						to: "/whatsapp/templates"
					},
					{
						label: "Automation",
						to: "/whatsapp/automation"
					},
					{
						label: "Marketing",
						to: "/whatsapp/marketing"
					},
					{
						label: "Automated Chats",
						to: "/whatsapp/automated-chats"
					}
				]
			},
			{
				label: "Mailbox",
				to: "/mailbox",
				icon: Mail
			},
			{
				label: "Email Templates",
				to: "/email-templates",
				icon: Mail
			}
		]
	},
	{
		section: "Marketing",
		items: [{
			label: "Email Marketing",
			to: "/email-marketing",
			icon: Mail
		}, {
			label: "Facebook Ads",
			to: "/facebook-ads",
			icon: ChartColumn
		}]
	},
	{
		section: "Automation",
		items: [{
			label: "Workflows",
			to: "/workflows",
			icon: Workflow
		}, {
			label: "Form Builder",
			to: "/builder",
			icon: ClipboardList
		}]
	},
	{
		section: "Business",
		items: [
			{
				label: "Attendance",
				icon: FingerprintPattern,
				children: [
					{
						label: "Attendance Calendar",
						to: "/attendance/calendar"
					},
					{
						label: "Leave Management",
						to: "/attendance/leaves"
					},
					{
						label: "Attendance Records",
						to: "/attendance/records"
					}
				]
			},
			{
				label: "Track Location",
				to: "/track-location",
				icon: MapPin
			},
			{
				label: "Assets Library",
				to: "/assets",
				icon: FolderOpen
			},
			{
				label: "Invoices",
				to: "/invoices",
				icon: Receipt
			},
			{
				label: "Itineraries",
				to: "/itineraries",
				icon: Map
			},
			{
				label: "Travel Bookings",
				to: "/bookings",
				icon: Plane
			},
			{
				label: "Live Operations",
				to: "/live-operations",
				icon: Radio
			},
			{
				label: "Master Listings",
				to: "/master-listings",
				icon: ListChecks
			},
			{
				label: "Packages",
				to: "/packages",
				icon: Box
			},
			{
				label: "Travel Quotations",
				to: "/quotations",
				icon: FileText
			},
			{
				label: "Vouchers",
				to: "/vouchers",
				icon: Ticket
			},
			{
				label: "Staff",
				icon: UserCog,
				children: [{
					label: "Sales Executive",
					to: "/staff/sales-executive"
				}]
			}
		]
	},
	{
		section: "Setup",
		items: [
			{
				label: "Integrations",
				to: "/integrations",
				icon: Plug
			},
			{
				label: "Tools",
				to: "/tools",
				icon: Wrench
			},
			{
				label: "About Company",
				to: "/about-company",
				icon: Building2
			},
			{
				label: "Profile",
				to: "/profile",
				icon: Users
			},
			{
				label: "Settings",
				to: "/settings",
				icon: Settings
			},
			{
				label: "Billing",
				to: "/billing",
				icon: CreditCard
			},
			{
				label: "Tags",
				to: "/tags",
				icon: Tag
			},
			{
				label: "Trevion Academy",
				to: "/academy",
				icon: GraduationCap
			}
		]
	}
];
var ALL_ROUTES = NAV.flatMap((s) => s.items.flatMap((item) => item.to ? [{
	label: item.label,
	to: item.to,
	section: s.section
}] : (item.children ?? []).map((c) => ({
	label: `${item.label} › ${c.label}`,
	to: c.to,
	section: s.section
}))));
/**
* Nav route → the backend module that owns its data.
*
* RBAC hides a menu entry only when a route maps to a module the signed-in
* member cannot view; anything not listed here stays visible, so a new screen
* is never silently lost because someone forgot to map it.
*/
var ROUTE_MODULE = {
	"/leads": "leads",
	"/lost-leads": "leads",
	"/contacts": "customers",
	"/companies": "companies",
	"/meetings": "meetings",
	"/cold-data": "cold-data",
	"/whatsapp/chats": "inbox",
	"/whatsapp/marketing": "campaigns",
	"/whatsapp/automation": "automation",
	"/whatsapp/automated-chats": "automation",
	"/workflows": "automation",
	"/builder": "automation",
	"/email-marketing": "campaigns",
	"/mailbox": "inbox",
	"/attendance/calendar": "attendance",
	"/attendance/leaves": "attendance",
	"/attendance/records": "attendance",
	"/invoices": "finance",
	"/vouchers": "finance",
	"/bookings": "bookings",
	"/live-operations": "operations",
	"/master-listings": "hotels",
	"/packages": "packages",
	"/quotations": "quotations",
	"/integrations": "integrations",
	"/settings": "settings",
	"/billing": "settings",
	"/tasks": "leads",
	"/follow-ups": "leads",
	"/deadlines": "operations",
	"/calendar": "reports",
	"/autodialer": "leads",
	"/assets": "distribution",
	"/notifications": "reports",
	"/email-templates": "campaigns",
	"/tags": "settings",
	"/tools": "integrations",
	"/about-company": "settings",
	"/staff/sales-executive": "settings",
	"/staff/flow-chart": "settings",
	"/facebook-ads": "campaigns"
};
/** The module a nav route belongs to, or undefined when it is unrestricted. */
function moduleForRoute(route) {
	if (ROUTE_MODULE[route]) return ROUTE_MODULE[route];
	if (route.startsWith("/leads/")) return "leads";
	if (route.startsWith("/reports")) return "reports";
}
function canAccessRoute(route, roleKey, isPlatformAdmin, perms) {
	if (route === "/track-location") return roleKey === "company_admin";
	if (route === "/admin" || route.startsWith("/superadmin")) return isPlatformAdmin;
	return canViewRoute(route, perms);
}
/**
* Whether the signed-in member may see a route.
*
* Unmapped routes (Dashboard, Profile, Calendar…) are always visible, and while
* permissions are still loading we show everything rather than flashing an
* empty sidebar.
*/
function canViewRoute(route, perms) {
	if (!route || !perms) return true;
	const mod = moduleForRoute(route);
	if (!mod) return true;
	return perms.modules === "*" || perms.modules.includes(mod);
}
/** Drops nav children the member cannot view; returns undefined when none remain. */
function visibleChildren(item, perms) {
	if (!item.children) return void 0;
	const children = item.children.filter((c) => canViewRoute(c.to, perms));
	return children.length ? children : void 0;
}
function NavItem({ item, path, perms }) {
	const childActive = item.children?.some((c) => path.startsWith(c.to));
	const [open, setOpen] = (0, import_react.useState)(!!childActive);
	const base = "flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-[7px] text-[13px] font-normal tracking-[-0.005em] transition-colors";
	const children = visibleChildren(item, perms);
	if (!children) {
		const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: item.to,
			className: cn(base, active ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, {
				className: "h-[15px] w-[15px] shrink-0 opacity-80",
				strokeWidth: 1.8
			}), item.label]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		onClick: () => setOpen(!open),
		className: cn(base, childActive ? "text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, {
				className: "h-[15px] w-[15px] shrink-0 opacity-80",
				strokeWidth: 1.8
			}),
			item.label,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: cn("ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform", open && "rotate-180") })
		]
	}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ml-[18px] mt-0.5 space-y-0.5 border-l border-border pl-3",
		children: children.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: c.to,
			className: cn("block rounded-[7px] px-2 py-1.5 text-[12.5px]", path.startsWith(c.to) ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent"),
			children: c.label
		}, c.to))
	})] });
}
var QUICK_ACTIONS = [
	{
		label: "New Lead",
		icon: FilePlusCorner,
		action: "new-lead",
		path: "/leads"
	},
	{
		label: "New Booking",
		icon: Plane,
		action: "new-booking",
		path: "/bookings"
	},
	{
		label: "New Quotation",
		icon: FileText,
		action: "new-quotation",
		path: "/quotations"
	},
	{
		label: "New Invoice",
		icon: Receipt,
		action: "new-invoice",
		path: "/invoices"
	},
	{
		label: "Schedule Meeting",
		icon: Calendar,
		action: "new-meeting",
		path: "/meetings"
	},
	{
		label: "Start AutoDialer",
		icon: PhoneOutgoing,
		action: "autodialer",
		path: "/autodialer"
	},
	{
		label: "Export Report",
		icon: Download,
		action: "export",
		path: "/reports"
	}
];
/**
* Backend `moduleId` → the screen that owns that entity, so a global search hit
* opens the right page. Modules without their own screen fall back to the page
* that lists them (a flight lands on Bookings, a supplier on Master Listings).
*/
var ENTITY_LINK = {
	leads: "/leads",
	customers: "/contacts",
	contacts: "/contacts",
	companies: "/companies",
	meetings: "/meetings",
	"cold-data": "/cold-data",
	quotations: "/quotations",
	bookings: "/bookings",
	flights: "/bookings",
	transfers: "/bookings",
	visa: "/bookings",
	groups: "/bookings",
	hotels: "/master-listings",
	suppliers: "/master-listings",
	packages: "/packages",
	operations: "/live-operations",
	attendance: "/attendance/records",
	inbox: "/whatsapp/chats",
	support: "/whatsapp/chats",
	campaigns: "/whatsapp/marketing",
	automation: "/whatsapp/automation",
	finance: "/invoices",
	reports: "/reports",
	integrations: "/integrations",
	settings: "/settings"
};
/** The screen a search hit opens, or undefined when no screen owns it yet. */
function entityRoute(item) {
	if (item.moduleId === "leads") return {
		to: "/leads/$id",
		params: { id: item.id }
	};
	const to = ENTITY_LINK[item.moduleId];
	return to ? { to } : void 0;
}
function CommandPalette({ open, onClose, perms }) {
	const [q, setQ] = (0, import_react.useState)("");
	const [cursor, setCursor] = (0, import_react.useState)(0);
	const navigate = useNavigate();
	const inputRef = (0, import_react.useRef)(null);
	const search = useSearch(q);
	(0, import_react.useEffect)(() => {
		if (open) {
			setQ("");
			setCursor(0);
			setTimeout(() => inputRef.current?.focus(), 50);
		}
	}, [open]);
	const routeResults = q.length > 0 ? ALL_ROUTES.filter((r) => canViewRoute(r.to, perms) && r.label.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : [];
	/** Live entity hits, grouped by family, keeping only those a screen can open. */
	const entitySections = (0, import_react.useMemo)(() => {
		if (q.trim().length < 2) return [];
		return (search.data?.groups ?? []).map((g) => ({
			group: g.group,
			items: g.items.filter((it) => entityRoute(it))
		})).filter((g) => g.items.length > 0);
	}, [q, search.data]);
	const entityHits = (0, import_react.useMemo)(() => entitySections.flatMap((s) => s.items.map((it) => ({
		group: s.group,
		title: it.title,
		subtitle: it.subtitle,
		id: it.id,
		moduleId: it.moduleId
	}))), [entitySections]);
	const entityIndex = (0, import_react.useMemo)(() => {
		const index = {};
		entityHits.forEach((h, i) => {
			index[`${h.moduleId}:${h.id}`] = routeResults.length + i;
		});
		return index;
	}, [entityHits, routeResults.length]);
	const total = q ? routeResults.length + entityHits.length : QUICK_ACTIONS.length;
	const openEntity = (0, import_react.useCallback)((hit) => {
		if (hit.moduleId === "leads") navigate({
			to: "/leads/$id",
			params: { id: hit.id }
		});
		else {
			const to = ENTITY_LINK[hit.moduleId];
			if (to) navigate({ to });
		}
		onClose();
	}, [navigate, onClose]);
	const handleKey = (0, import_react.useCallback)((e) => {
		if (e.key === "ArrowDown") {
			e.preventDefault();
			setCursor((c) => Math.min(c + 1, Math.max(total - 1, 0)));
		}
		if (e.key === "ArrowUp") {
			e.preventDefault();
			setCursor((c) => Math.max(c - 1, 0));
		}
		if (e.key === "Escape") onClose();
		if (e.key === "Enter") {
			if (!q) {
				const action = QUICK_ACTIONS[cursor];
				if (action) {
					navigate({ to: action.path });
					onClose();
				}
				return;
			}
			if (cursor < routeResults.length) {
				const route = routeResults[cursor];
				if (route) {
					navigate({ to: route.to });
					onClose();
				}
				return;
			}
			const hit = entityHits[cursor - routeResults.length];
			if (hit) openEntity(hit);
		}
	}, [
		q,
		cursor,
		routeResults,
		entityHits,
		navigate,
		onClose,
		total,
		openEntity
	]);
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 flex items-start justify-center pt-[12vh]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute inset-0 bg-foreground/40 backdrop-blur-sm",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative w-full max-w-xl overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_30px_70px_-20px_rgba(0,0,0,0.4)]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 border-b px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 shrink-0 text-muted-foreground" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: inputRef,
							value: q,
							onChange: (e) => {
								setQ(e.target.value);
								setCursor(0);
							},
							onKeyDown: handleKey,
							placeholder: "Search pages, actions, leads, bookings...",
							className: "flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
						}),
						q && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setQ(""),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4 text-muted-foreground" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
							className: "rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground",
							children: "ESC"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-h-80 overflow-y-auto p-2",
					children: [
						!q && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground",
							children: "Quick Actions"
						}), QUICK_ACTIONS.map((a, i) => {
							const Icon = a.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => {
									navigate({ to: a.path });
									onClose();
								},
								className: cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors", cursor === i ? "bg-accent text-foreground" : "hover:bg-accent/60"),
								onMouseEnter: () => setCursor(i),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 shrink-0" }),
									a.label,
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "ml-auto h-3.5 w-3.5 opacity-40" })
								]
							}, a.action);
						})] }),
						q && routeResults.length === 0 && entityHits.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-3 py-6 text-center text-sm text-muted-foreground",
							children: q.trim().length >= 2 && search.isFetching ? "Searching…" : `No matches for "${q}"`
						}),
						q && routeResults.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground",
							children: "Pages"
						}), routeResults.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								navigate({ to: r.to });
								onClose();
							},
							className: cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors", cursor === i ? "bg-accent text-foreground" : "hover:bg-accent/60"),
							onMouseEnter: () => setCursor(i),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1",
								children: r.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: cn("text-[11px]", cursor === i ? "text-primary-foreground/60" : "text-muted-foreground"),
								children: r.section
							})]
						}, r.to))] }),
						q && entitySections.map((section) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground",
							children: section.group
						}), section.items.map((it) => {
							const i = entityIndex[`${it.moduleId}:${it.id}`] ?? -1;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => openEntity({
									group: section.group,
									title: it.title,
									subtitle: it.subtitle,
									id: it.id,
									moduleId: it.moduleId
								}),
								className: cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors", cursor === i ? "bg-accent text-foreground" : "hover:bg-accent/60"),
								onMouseEnter: () => setCursor(i),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "min-w-0 flex-1 truncate",
									children: it.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "max-w-[45%] truncate text-[11px] text-muted-foreground",
									children: it.subtitle
								})]
							}, `${it.moduleId}:${it.id}`);
						})] }, section.group))
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
								className: "rounded border bg-muted px-1 py-0.5 font-mono",
								children: "↑↓"
							}), " navigate"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
								className: "rounded border bg-muted px-1 py-0.5 font-mono",
								children: "↵"
							}), " open"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
								className: "rounded border bg-muted px-1 py-0.5 font-mono",
								children: "ESC"
							}), " close"]
						})
					]
				})
			]
		})]
	});
}
/** Backend `moduleId` → the screen that owns that data, so a notification deep-links to its entity. */
var NOTIF_LINK = {
	leads: "/leads",
	contacts: "/contacts",
	companies: "/companies",
	bookings: "/bookings",
	invoices: "/invoices",
	finance: "/invoices",
	quotations: "/quotations",
	meetings: "/meetings",
	followups: "/follow-ups",
	deadlines: "/deadlines",
	tasks: "/tasks",
	inbox: "/whatsapp/chats",
	visa: "/bookings",
	flights: "/bookings"
};
/** Backend alert → the shape the bell renders. `persisted` items can be marked read. */
function alertToNotif(alert, index, persisted) {
	return {
		id: persisted ? numericId(alert.id) : -(index + 1),
		kind: alert.level === "danger" ? "error" : alert.level === "warning" ? "warning" : alert.level === "success" ? "success" : "info",
		title: alert.title,
		body: alert.body ?? "",
		time: alert.createdAt ? formatDateTime(alert.createdAt) : "Just now",
		read: Boolean(alert.read),
		link: NOTIF_LINK[alert.moduleId ?? ""] ?? "/notifications",
		backendId: persisted ? alert.id : void 0
	};
}
var NOTIF_ICON = {
	success: CircleCheck,
	warning: TriangleAlert,
	info: Info,
	error: TriangleAlert
};
var NOTIF_COLOR = {
	success: "text-success bg-success-soft",
	warning: "text-warning bg-warning-soft",
	info: "text-primary bg-info-soft",
	error: "text-destructive bg-danger-soft"
};
function NotificationsPopover({ notifs, unread, onMarkAllRead, onDismiss, onOpenItem, onClose }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "absolute right-0 top-12 z-50 w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-4 w-4 text-primary" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold",
							children: "Notifications"
						}),
						unread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground",
							children: unread
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [unread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onMarkAllRead,
						className: "text-xs font-medium text-primary hover:underline",
						children: "Mark all read"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "grid h-7 w-7 place-items-center rounded-lg hover:bg-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-h-96 overflow-y-auto",
				children: [notifs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-8 w-8 opacity-30" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm",
						children: "All caught up!"
					})]
				}), notifs.map((n) => {
					const Icon = NOTIF_ICON[n.kind];
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => onOpenItem(n),
						className: cn("flex cursor-pointer gap-3 border-b px-4 py-3 transition-colors hover:bg-muted/40", !n.read && "bg-primary/5"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full", NOTIF_COLOR[n.kind]),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("text-sm", !n.read && "font-semibold"),
										children: n.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-xs text-muted-foreground",
										children: n.body
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 flex items-center gap-1 text-[11px] text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3 w-3" }), n.time]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: (e) => {
									e.stopPropagation();
									onDismiss(n);
								},
								className: "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded hover:bg-accent",
								title: "Dismiss",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5 text-muted-foreground" })
							})
						]
					}, n.id);
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-t p-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/notifications",
					onClick: onClose,
					className: "block w-full rounded-lg border py-2 text-center text-xs font-medium text-muted-foreground hover:bg-accent",
					children: "View all notifications"
				})
			})
		]
	});
}
function QuickCreateMenu() {
	const [open, setOpen] = (0, import_react.useState)(false);
	const ref = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if (ref.current && !ref.current.contains(e.target)) setOpen(false);
		};
		if (open) document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, [open]);
	const items = [
		{
			label: "New Lead",
			icon: UsersRound,
			path: "/leads"
		},
		{
			label: "New Booking",
			icon: Plane,
			path: "/bookings"
		},
		{
			label: "New Quotation",
			icon: FileText,
			path: "/quotations"
		},
		{
			label: "New Invoice",
			icon: Receipt,
			path: "/invoices"
		},
		{
			label: "Schedule Meeting",
			icon: Calendar,
			path: "/meetings"
		},
		{
			label: "New Follow Up",
			icon: PhoneForwarded,
			path: "/follow-ups"
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref,
		className: "relative",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: () => setOpen((v) => !v),
			className: "flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90",
			title: "Quick create",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden sm:inline",
					children: "Create"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: cn("h-3.5 w-3.5 transition-transform hidden sm:block", open && "rotate-180") })
			]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute right-0 top-full z-30 mt-1.5 w-52 overflow-hidden rounded-[16px] border border-border/80 bg-card shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)]",
			children: items.map((item) => {
				const Icon = item.icon;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: item.path,
					onClick: () => {
						setOpen(false);
						toast.success(`Opening ${item.label}`);
					},
					className: "flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-muted-foreground" }), item.label]
				}, item.label);
			})
		})]
	});
}
function DarkModeToggle() {
	const [dark, setDark] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const stored = window.localStorage.getItem("trevion-theme");
		const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
		const enabled = stored === null ? prefersDark : stored === "dark";
		setDark(enabled);
		document.documentElement.classList.toggle("dark", enabled);
	}, []);
	const toggle = () => {
		const next = !dark;
		setDark(next);
		document.documentElement.classList.toggle("dark", next);
		window.localStorage.setItem("trevion-theme", next ? "dark" : "light");
		toast(next ? "Dark mode on" : "Light mode on");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick: toggle,
		title: dark ? "Switch to light mode" : "Switch to dark mode",
		className: "grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
		children: dark ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "h-4 w-4" })
	});
}
function UserMenu() {
	const [open, setOpen] = (0, import_react.useState)(false);
	const ref = (0, import_react.useRef)(null);
	const { user, me, logout } = useAuth();
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if (ref.current && !ref.current.contains(e.target)) setOpen(false);
		};
		if (open) document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, [open]);
	const name = user?.name ?? "Workspace user";
	const role = me?.membership.roleKey.replace(/_/g, " ") ?? "member";
	const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref,
		className: "relative",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			onClick: () => setOpen((v) => !v),
			className: "grid h-9 w-9 place-items-center rounded-full bg-foreground/[0.08] text-[11px] font-semibold text-foreground ring-1 ring-border transition-all hover:ring-foreground/20",
			title: "User menu",
			children: initials || "U"
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "absolute right-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-[16px] border border-border/80 bg-card shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-b px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs capitalize text-muted-foreground",
							children: role
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 truncate text-xs text-primary",
							children: user?.email
						})
					]
				}),
				[
					{
						label: "My Profile",
						path: "/profile"
					},
					{
						label: "Settings",
						path: "/settings"
					},
					{
						label: "About Company",
						path: "/about-company"
					}
				].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: item.path,
					onClick: () => setOpen(false),
					className: "block px-4 py-2.5 text-sm hover:bg-accent",
					children: item.label
				}, item.label)),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-t",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: async () => {
							setOpen(false);
							await logout();
							toast("Signed out");
						},
						className: "w-full px-4 py-2.5 text-left text-sm text-destructive hover:bg-danger-soft",
						children: "Sign Out"
					})
				})
			]
		})]
	});
}
function Shell({ children }) {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const { user, me } = useAuth();
	const perms = me?.permissions;
	const roleKey = me?.membership.roleKey ?? null;
	const navigate = useNavigate();
	const { data: notifData } = useNotifications();
	const markRead = useMarkNotificationRead();
	const markAllRead = useMarkAllNotificationsRead();
	const [mobile, setMobile] = (0, import_react.useState)(false);
	const [cmdOpen, setCmdOpen] = (0, import_react.useState)(false);
	const [notifOpen, setNotifOpen] = (0, import_react.useState)(false);
	const [dismissed, setDismissed] = (0, import_react.useState)([]);
	const [isMac, setIsMac] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent));
	}, []);
	const notifs = (0, import_react.useMemo)(() => {
		const persisted = (notifData?.items ?? []).map((alert, index) => alertToNotif(alert, index, true));
		const derived = (notifData?.derived ?? []).map((alert, index) => alertToNotif(alert, index + persisted.length, false));
		return [...persisted, ...derived].filter((n) => !dismissed.includes(n.id));
	}, [notifData, dismissed]);
	const unreadCount = notifData?.unread ?? 0;
	const openNotif = (0, import_react.useCallback)((notif) => {
		if (notif.backendId && !notif.read) markRead.mutate(notif.backendId);
		setNotifOpen(false);
		navigate({ to: notif.link });
	}, [markRead, navigate]);
	const dismissNotif = (0, import_react.useCallback)((notif) => {
		setDismissed((ids) => [...ids, notif.id]);
		if (notif.backendId && !notif.read) markRead.mutate(notif.backendId);
	}, [markRead]);
	const displayName = user?.name ?? "Workspace user";
	const roleLabel = (me?.membership.roleKey ?? "member").replace(/_/g, " ");
	const initials = displayName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key === "k") {
				e.preventDefault();
				setCmdOpen((v) => !v);
			}
		};
		document.addEventListener("keydown", handler);
		return () => document.removeEventListener("keydown", handler);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen bg-background font-sans",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: cn("fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-200 lg:translate-x-0", mobile ? "translate-x-0" : "-translate-x-full"),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex h-[52px] items-center gap-2.5 border-b border-sidebar-border px-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-[26px] w-[26px] place-items-center rounded-[8px] bg-primary text-primary-foreground",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
									className: "h-[15px] w-[15px]",
									strokeWidth: 2.1
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[15px] font-semibold tracking-[-0.025em] text-foreground",
								children: "Trevion"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tracking-[0.05em] text-muted-foreground",
								children: "CRM"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "flex-1 space-y-5 overflow-y-auto px-2.5 py-3.5",
						onClick: () => setMobile(false),
						children: NAV.map((s) => {
							const items = s.items.filter((i) => i.children ? !!visibleChildren(i, perms) : canViewRoute(i.to, perms));
							if (!items.length) return null;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80",
								children: s.section
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-0.5",
								children: items.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavItem, {
									item: i,
									path,
									perms
								}, i.label))
							})] }, s.section);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "m-2.5 flex items-center gap-3 rounded-[14px] p-2.5 transition-colors hover:bg-muted/60",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-foreground/[0.08] text-[11px] font-semibold text-foreground",
							children: initials || "U"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-semibold text-foreground",
								children: displayName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-xs capitalize text-muted-foreground",
								children: roleLabel
							})]
						})]
					})
				]
			}),
			mobile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-30 bg-foreground/30 lg:hidden",
				onClick: () => setMobile(false)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-w-0 flex-1 flex-col lg:pl-[260px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "sticky top-0 z-20 flex h-[52px] items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-xl lg:px-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "lg:hidden",
							onClick: () => setMobile(true),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setCmdOpen(true),
							className: "relative flex h-9 max-w-sm flex-1 items-center gap-2 rounded-full border border-transparent bg-card px-3.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 shrink-0" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex-1 text-left",
									children: "Search pages, leads, bookings..."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("kbd", {
									className: "hidden items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium sm:flex",
									children: [isMac ? "⌘" : "Ctrl", " K"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ml-auto flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickCreateMenu, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DarkModeToggle, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setNotifOpen((v) => !v),
										className: "relative grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
										title: "Notifications",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-4 w-4" }), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-0.5 text-[9px] font-bold text-white",
											children: unreadCount
										})]
									}), notifOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "fixed inset-0 z-40",
										onClick: () => setNotifOpen(false)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationsPopover, {
										notifs,
										unread: unreadCount,
										onMarkAllRead: () => markAllRead.mutate(),
										onDismiss: dismissNotif,
										onOpenItem: openNotif,
										onClose: () => setNotifOpen(false)
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMenu, {})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					className: "mx-auto w-full max-w-[1560px] flex-1 px-4 pb-14 pt-6 lg:px-9 lg:pb-16 lg:pt-9",
					children: canAccessRoute(path, roleKey, Boolean(user?.isPlatformAdmin), perms) ? children : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "alert",
						className: "mx-auto max-w-lg rounded-xl border border-border bg-card p-6 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-lg font-semibold",
							children: "Access restricted"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted-foreground",
							children: "Your workspace role does not have permission to open this page. Ask an administrator to update your access."
						})]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandPalette, {
				open: cmdOpen,
				onClose: () => setCmdOpen(false),
				perms
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chatbot, {})
		]
	});
}
var Toaster$1 = ({ ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
		className: "toaster group",
		toastOptions: { classNames: {
			toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
			description: "group-[.toast]:text-muted-foreground",
			actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
			cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
		} },
		...props
	});
};
/**
* Live workspace updates.
*
* Inbox events use the authenticated Socket.IO connection. Notification data
* refreshes periodically while the API's SSE framing is being repaired.
*/
var RealtimeContext = (0, import_react.createContext)({ status: "idle" });
/** Maps a backend notification level to the matching toast style. */
function notify(payload) {
	const message = payload.body ? { description: payload.body } : void 0;
	switch (payload.level) {
		case "danger":
			toast.error(payload.title, message);
			break;
		case "warning":
			toast.warning(payload.title, message);
			break;
		case "success":
			toast.success(payload.title, message);
			break;
		default: toast.info(payload.title, message);
	}
}
function refreshFromNotification(queryClient) {
	queryClient.invalidateQueries({ queryKey: ["notifications"] });
	queryClient.invalidateQueries({ queryKey: ["dashboard"] });
	queryClient.invalidateQueries({ queryKey: ["workspace"] });
	queryClient.invalidateQueries({ queryKey: ["calendar"] });
}
/** Inbox/team-chat caches share the `["conversations"]` prefix, so one key covers list + thread. */
function refreshInbox(queryClient) {
	queryClient.invalidateQueries({ queryKey: ["conversations"] });
	queryClient.invalidateQueries({ queryKey: ["team-chat"] });
}
function RealtimeProvider({ children }) {
	const { status: authStatus } = useAuth();
	const queryClient = useQueryClient();
	const [status, setStatus] = (0, import_react.useState)("idle");
	(0, import_react.useEffect)(() => {
		if (authStatus !== "authenticated") return;
		const timer = window.setInterval(() => {
			queryClient.invalidateQueries({ queryKey: ["notifications"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
		}, 6e4);
		return () => window.clearInterval(timer);
	}, [authStatus, queryClient]);
	/** Socket.IO pushes notifications and inbox/team-chat updates. */
	(0, import_react.useEffect)(() => {
		if (authStatus !== "authenticated") {
			setStatus("idle");
			return;
		}
		setStatus("connecting");
		const socket = lookup(WS_URL, {
			path: "/ws",
			transports: ["websocket", "polling"],
			withCredentials: true
		});
		const onInbox = () => refreshInbox(queryClient);
		const onNotification = (payload) => {
			if (!payload?.title) return;
			notify(payload);
			refreshFromNotification(queryClient);
		};
		socket.on("connect", () => setStatus("connected"));
		socket.on("disconnect", () => setStatus("connecting"));
		socket.on("connect_error", () => setStatus("connecting"));
		socket.on("message:new", onInbox);
		socket.on("message:delivery", onInbox);
		socket.on("conversation:new", onInbox);
		socket.on("conversation:updated", onInbox);
		socket.on("team_message:new", onInbox);
		socket.on("team_message:updated", onInbox);
		socket.on("team_channel:new", onInbox);
		socket.on("notification:new", onNotification);
		return () => {
			socket.removeAllListeners();
			socket.disconnect();
			setStatus("idle");
		};
	}, [authStatus, queryClient]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RealtimeContext.Provider, {
		value: { status },
		children
	});
}
var styles_default = "/assets/styles-B4Trfyl6.css";
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message: describeThrown(error),
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
var MAX_SERIALIZED_LENGTH = 2e3;
function describeThrown(error) {
	if (error instanceof Response) return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	const { message } = error ?? {};
	if (typeof message === "string" && message.length > 0) return message;
	try {
		return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
	} catch {
		return String(error);
	}
}
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-7xl font-bold text-foreground",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Page not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "The page you're looking for doesn't exist or has been moved."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Go home"
					})
				})
			]
		})
	});
}
function ErrorComponent({ error, reset }) {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Something went wrong on our end. You can try refreshing or head back home."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
						children: "Go home"
					})]
				})
			]
		})
	});
}
var Route$53 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "Trevion CRM — Travel Agency CRM" },
			{
				name: "description",
				content: "Complete travel agency CRM: leads, follow-ups, itineraries, quotations, invoices, vouchers and bookings."
			},
			{
				name: "author",
				content: "Lovable"
			},
			{
				property: "og:title",
				content: "Trevion CRM — Travel Agency CRM"
			},
			{
				property: "og:description",
				content: "Complete travel agency CRM: leads, follow-ups, itineraries, quotations, invoices, vouchers and bookings."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		],
		links: [
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
			},
			{
				rel: "icon",
				href: "/favicon.ico",
				type: "image/x-icon"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function AuthGate({ children }) {
	const { status } = useAuth();
	if (status === "loading") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 bg-background",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-9 w-9 animate-spin rounded-full border-2 border-muted border-t-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: "Connecting to your workspace…"
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
function RootComponent() {
	const { queryClient } = Route$53.useRouteContext();
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const isPublicPage = pathname === "/login" || pathname === "/signup" || pathname === "/landing" || pathname.startsWith("/f/") || pathname.startsWith("/w/") || pathname.startsWith("/superadmin");
	const isSuperAdminPage = pathname.startsWith("/superadmin");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QueryClientProvider, {
		client: queryClient,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AuthProvider, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(RealtimeProvider, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthRedirect, {
			pathname,
			isSuperAdminPage
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthGate, { children: isPublicPage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) }) })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster$1, {})] })
	});
}
/** Sends an unauthenticated visitor to /landing, and a signed-in one away from it. */
function AuthRedirect({ pathname, isSuperAdminPage }) {
	const { status } = useAuth();
	const isPublic = pathname === "/login" || pathname === "/signup" || pathname === "/landing" || pathname.startsWith("/f/") || pathname.startsWith("/w/") || pathname.startsWith("/superadmin");
	const isSuperAdminLogin = pathname === "/superadmin/login";
	if (status === "anonymous" && !isPublic) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/login" });
	if (status === "anonymous" && isSuperAdminPage && !isSuperAdminLogin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/superadmin/login" });
	if (status === "authenticated" && (pathname === "/login" || pathname === "/signup")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/" });
	if (status === "authenticated" && isSuperAdminLogin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/superadmin" });
	return null;
}
var $$splitComponentImporter$50 = () => import("./routes-B97RcxTx.mjs");
var Route$52 = createFileRoute("/")({
	head: () => meta("Command Centre", "Live CRM command centre for leads, bookings, revenue and team operations."),
	component: lazyRouteComponent($$splitComponentImporter$50, "component")
});
var $$splitComponentImporter$49 = () => import("./about-company-DabOLD7V.mjs");
var Route$51 = createFileRoute("/about-company")({
	head: () => meta("About Company", "Company profile, bank accounts, tax details and branding settings."),
	component: lazyRouteComponent($$splitComponentImporter$49, "component")
});
var $$splitComponentImporter$48 = () => import("./academy-CAIadmpK.mjs");
var Route$50 = createFileRoute("/academy")({
	head: () => meta("Trevion Academy", "Video tutorials and product training for the Trevion Travel CRM."),
	component: lazyRouteComponent($$splitComponentImporter$48, "component")
});
var $$splitComponentImporter$47 = () => import("./admin-6pHz5NHz.mjs");
var Route$49 = createFileRoute("/admin")({ component: lazyRouteComponent($$splitComponentImporter$47, "component") });
var $$splitComponentImporter$46 = () => import("./assets-3v0_9uGH.mjs");
var Route$48 = createFileRoute("/assets")({
	head: () => meta("Assets Library", "Store pre-built itineraries and travel documents and share them with clients on WhatsApp."),
	component: lazyRouteComponent($$splitComponentImporter$46, "component")
});
var $$splitComponentImporter$45 = () => import("./autodialer-BFdYQpmU.mjs");
var Route$47 = createFileRoute("/autodialer")({
	head: () => meta("AutoDialer", "Run outbound dialing campaigns across CRM leads and cold data with live monitoring."),
	component: lazyRouteComponent($$splitComponentImporter$45, "component")
});
var $$splitComponentImporter$44 = () => import("./billing-CRJYo4AL.mjs");
var Route$46 = createFileRoute("/billing")({
	head: () => meta("Billing & Subscription", "Your Traveldesk plan, seats, usage meters and billing history."),
	component: lazyRouteComponent($$splitComponentImporter$44, "component")
});
/** Formats a plan/invoice amount using its own currency code. */
var $$splitComponentImporter$43 = () => import("./bookings-gMwnRfD2.mjs");
var Route$45 = createFileRoute("/bookings")({
	head: () => meta("Travel Bookings", "Booking workspace with transit tracking, day-wise operations, vendors, payments, vouchers and trip profit."),
	component: lazyRouteComponent($$splitComponentImporter$43, "component")
});
var TOURISH = [
	"Delight",
	"Getaway",
	"Explorer",
	"Signature",
	"Family Special",
	"Honeymoon",
	"Group Tour",
	"Luxury Retreat"
];
var FLIGHTS = [
	"AI-865",
	"6E-2043",
	"SG-819",
	"UK-995",
	"6E-6117",
	"IX-1224"
];
var TRAINS = [
	"Rajdhani 12951",
	"Shatabdi 12007",
	"Duronto 12213",
	"Tejas 82501"
];
var TIMES$2 = [
	"06:45",
	"09:20",
	"11:05",
	"14:20",
	"17:40",
	"21:15",
	"23:05"
];
var STATUS_CYCLE$2 = [
	"Confirmed",
	"On Trip",
	"Draft",
	"Completed",
	"Confirmed",
	"Cancelled",
	"On Trip",
	"Confirmed",
	"Completed",
	"Draft",
	"Confirmed",
	"On Trip"
];
var VEHICLES = [
	"Innova Crysta · HP-01-AB-4521",
	"Tempo Traveller 12-seater · HP-01-TT-8890",
	"Force Urbania · MH-12-XY-1122",
	"Sedan Dzire · GA-03-CD-7788"
];
var pad = (n) => String(n).padStart(2, "0");
var pmtOf = (pkg, paid) => paid >= pkg ? "Paid" : paid > 0 ? "Partial" : "Unpaid";
!LEADS.length || LEADS.slice(0, 30).map((l, i) => {
	const dest = DESTS$1[i % DESTS$1.length];
	const pkg = 42e3 + i % 8 * 21e3;
	const paid = i % 5 === 4 ? 0 : pkg - i % 4 * 9e3 - i % 3 * 3e3;
	const sd = 2 + i % 26;
	const ed = Math.min(30, sd + 4);
	return {
		id: `TRV-2026-${1041 + i}`,
		tour: `${dest} ${TOURISH[i % TOURISH.length]}`,
		customer: l.name,
		phone: l.phone,
		email: l.email,
		guests: l.pax + 1,
		dest,
		start: `${pad(sd)} Dec 2026`,
		end: `${pad(ed)} Dec 2026`,
		startISO: `2026-12-${pad(sd)}`,
		days: 5,
		arrival: FLIGHTS[i % FLIGHTS.length],
		arrivalTime: TIMES$2[i % TIMES$2.length],
		arrivalPrec: i % 3 === 0 ? "Delayed 25m" : "On time",
		returnTrain: TRAINS[i % TRAINS.length],
		dropTime: TIMES$2[(i + 3) % TIMES$2.length],
		dropPrec: i % 4 === 0 ? "Early 10m" : "On time",
		pkg,
		paid,
		status: STATUS_CYCLE$2[i % STATUS_CYCLE$2.length],
		paymentStatus: pmtOf(pkg, paid),
		daysTo: i % 12,
		ops: l.assigned === "Unassigned" ? STAFF[i % STAFF.length] : l.assigned,
		driver: STAFF[(i + 5) % STAFF.length],
		vehicle: VEHICLES[i % VEHICLES.length],
		extra: {},
		documents: []
	};
});
var $$splitComponentImporter$42 = () => import("./builder-DTMmZxm5.mjs");
var Route$44 = createFileRoute("/builder")({
	head: () => meta("Form Builder", "Build hosted lead-capture forms for your website, share them as a page or embed them with an iframe — every submission becomes a CRM lead."),
	component: lazyRouteComponent($$splitComponentImporter$42, "component")
});
/** Local preview: the same markup the hosted page renders, without a network round trip. */
var $$splitComponentImporter$41 = () => import("./calendar-BxqOes7Q.mjs");
var Route$43 = createFileRoute("/calendar")({
	head: () => meta("Events Calendar", "Month, week, day and list views of follow ups and visits/meetings."),
	component: lazyRouteComponent($$splitComponentImporter$41, "component")
});
var $$splitComponentImporter$40 = () => import("./cold-data-BIx8-FtT.mjs");
var Route$42 = createFileRoute("/cold-data")({
	head: () => meta("Cold Data", "Bulk upload cold contacts, convert them to CRM leads in 1 click, or dial them from the dialpad."),
	component: lazyRouteComponent($$splitComponentImporter$40, "component")
});
var $$splitComponentImporter$39 = () => import("./companies-kcmxWCc2.mjs");
var Route$41 = createFileRoute("/companies")({
	head: () => meta("Companies", "Manage corporate clients, contacts, travel policy, cost centres and consolidated billing."),
	component: lazyRouteComponent($$splitComponentImporter$39, "component")
});
var $$splitComponentImporter$38 = () => import("./contacts-CN1ZNVND.mjs");
var Route$40 = createFileRoute("/contacts")({
	head: () => meta("Contacts", "Manage customer contacts, companies, tags, birthdays and full communication history."),
	component: lazyRouteComponent($$splitComponentImporter$38, "component")
});
var $$splitComponentImporter$37 = () => import("./deadlines-BUsgR64e.mjs");
var Route$39 = createFileRoute("/deadlines")({
	head: () => meta("Deadline Management", "Track lead deadlines, reasons and reminders."),
	component: lazyRouteComponent($$splitComponentImporter$37, "component")
});
var $$splitComponentImporter$36 = () => import("./email-marketing-BORtcV78.mjs");
var Route$38 = createFileRoute("/email-marketing")({
	head: () => meta("Email Marketing", "Select or upload leads and send bulk email campaigns with delivery tracking."),
	component: lazyRouteComponent($$splitComponentImporter$36, "component")
});
var $$splitComponentImporter$35 = () => import("./email-templates-aqO2sZOs.mjs");
var Route$37 = createFileRoute("/email-templates")({
	head: () => meta("Email Templates", "Manage reusable email templates with variables and preview."),
	component: lazyRouteComponent($$splitComponentImporter$35, "component")
});
var $$splitComponentImporter$34 = () => import("./facebook-ads-CWnDR5UJ.mjs");
var Route$36 = createFileRoute("/facebook-ads")({
	head: () => meta("Facebook Ads", "Manage Facebook & Instagram ad campaigns and lead forms."),
	component: lazyRouteComponent($$splitComponentImporter$34, "component")
});
demoOnly([
	{
		id: 1,
		name: "Manali Winter Push",
		objective: "Lead Generation",
		status: "Active",
		budget: 15e3,
		spend: 8200,
		impressions: 45e3,
		clicks: 1200,
		leads: 85,
		ctr: 2.67,
		cpl: 96.5,
		startDate: "2026-11-01",
		endDate: "2026-11-30",
		form: "Manali Enquiry Form"
	},
	{
		id: 2,
		name: "Goa Honeymoon Blast",
		objective: "Lead Generation",
		status: "Active",
		budget: 2e4,
		spend: 12400,
		impressions: 62e3,
		clicks: 1850,
		leads: 120,
		ctr: 2.98,
		cpl: 103.3,
		startDate: "2026-11-05",
		endDate: "2026-12-05",
		form: "Goa Honeymoon Form"
	},
	{
		id: 3,
		name: "Dubai Luxury Leads",
		objective: "Conversions",
		status: "Paused",
		budget: 25e3,
		spend: 9800,
		impressions: 31e3,
		clicks: 620,
		leads: 28,
		ctr: 2,
		cpl: 350,
		startDate: "2026-10-20",
		endDate: "2026-11-20",
		form: "Dubai Package Form"
	},
	{
		id: 4,
		name: "Kashmir Winter Special",
		objective: "Awareness",
		status: "Completed",
		budget: 1e4,
		spend: 1e4,
		impressions: 88e3,
		clicks: 2400,
		leads: 65,
		ctr: 2.73,
		cpl: 153.8,
		startDate: "2026-10-01",
		endDate: "2026-10-31",
		form: "Kashmir Enquiry Form"
	},
	{
		id: 5,
		name: "Thailand Group Tour",
		objective: "Traffic",
		status: "Draft",
		budget: 18e3,
		spend: 0,
		impressions: 0,
		clicks: 0,
		leads: 0,
		ctr: 0,
		cpl: 0,
		startDate: "2026-12-01",
		endDate: "2026-12-31",
		form: "Thailand Group Form"
	}
]);
var $$splitComponentImporter$33 = () => import("./integrations-CDvVvnML.mjs");
var Route$35 = createFileRoute("/integrations")({
	head: () => meta("Integrations", "Connect Meta, WhatsApp, Google, OTA and payment integrations to Trevion CRM."),
	component: lazyRouteComponent($$splitComponentImporter$33, "component")
});
var $$splitComponentImporter$32 = () => import("./invoices-jcji-azd.mjs");
var Route$34 = createFileRoute("/invoices")({
	head: () => meta("Invoices", "GST-compliant invoices with IGST/CGST split, A4 preview, payment recording and aging report."),
	component: lazyRouteComponent($$splitComponentImporter$32, "component")
});
var BASE_ITEMS = [
	{
		desc: "Tour Package — Hotel & Meals",
		hsn: "996311",
		qty: 1,
		unit: "Package",
		rate: 0,
		disc: 0,
		tax: 5
	},
	{
		desc: "Airport Transfers — Private Vehicle",
		hsn: "996412",
		qty: 2,
		unit: "Trip",
		rate: 2500,
		disc: 0,
		tax: 5
	},
	{
		desc: "Sightseeing & Activity Permits",
		hsn: "998551",
		qty: 1,
		unit: "Pax",
		rate: 4500,
		disc: 10,
		tax: 18
	},
	{
		desc: "Travel Insurance (per traveller)",
		hsn: "997133",
		qty: 2,
		unit: "Pax",
		rate: 980,
		disc: 0,
		tax: 18
	}
];
function mkItems$1(base, seed) {
	const count = 2 + seed % 3;
	return BASE_ITEMS.slice(0, count).map((it, i) => ({
		...it,
		id: i + 1,
		rate: i === 0 ? base - seed % 5 * 2e3 : it.rate + seed % 4 * 300,
		qty: it.qty + seed % 2
	}));
}
function mkActivity$1(status, date, sp) {
	const items = [{
		title: "Invoice created",
		time: `${date}, 10:12 AM`,
		description: `Created by ${sp}`,
		tone: "blue"
	}, {
		title: "Sent to client via WhatsApp",
		time: `${date}, 10:40 AM`,
		description: "PDF attached with payment link",
		tone: "violet"
	}];
	if (status === "Paid" || status === "Partial") items.push({
		title: "Payment received",
		time: `${date}, 03:20 PM`,
		description: "UPI transfer confirmed",
		tone: "green"
	});
	if (status === "Overdue") items.push({
		title: "Payment overdue",
		time: "Auto-flagged",
		description: "Due date passed — reminder sent",
		tone: "red"
	});
	return items;
}
function mkPayments(amount, status) {
	if (status === "Paid") return [{
		id: 1,
		amount,
		mode: "UPI",
		ref: "UTR20261105001",
		date: "10 Nov 2026",
		by: STAFF[0]
	}];
	if (status === "Partial") return [{
		id: 1,
		amount: Math.round(amount * .5),
		mode: "Bank Transfer",
		ref: "NEFT20261101",
		date: "08 Nov 2026",
		by: STAFF[1]
	}];
	return [];
}
var statusCycle = [
	"Pending",
	"Paid",
	"Overdue",
	"Paid",
	"Pending",
	"Cancelled",
	"Partial",
	"Paid",
	"Overdue",
	"Paid",
	"Pending",
	"Paid"
];
INVOICES.map((raw, i) => {
	const lead = LEADS[i % Math.max(1, LEADS.length)];
	const sp = STAFF[i % Math.max(1, STAFF.length)] ?? raw.by;
	const status = statusCycle[i % statusCycle.length];
	const items = mkItems$1(raw.amount, i);
	return {
		id: i + 1,
		no: raw.no,
		date: raw.date,
		due: raw.due,
		dueISO: `2026-11-${String(10 + i * 2).padStart(2, "0")}`,
		subject: raw.subject,
		client: raw.client,
		company: i % 3 === 0 ? `${raw.client.split(" ")[1] ?? "Enterprises"} Pvt. Ltd.` : "Individual Booking",
		phone: lead?.phone ?? "",
		email: lead?.email ?? "",
		gstin: i % 3 === 0 ? `07ABCDE${1e3 + i}F1Z5` : "",
		address: `${10 + i}, MG Road, ${lead?.dest ?? ""} 110001`,
		salesperson: sp,
		status,
		items,
		taxMode: i % 2 === 0 ? "cgst" : "igst",
		payments: mkPayments(raw.amount, status),
		notes: i % 2 === 0 ? "50% advance received. Balance due before departure." : "",
		activity: mkActivity$1(status, raw.date, sp)
	};
});
var Route$33 = createFileRoute("/itineraries")({
	head: () => meta("Itineraries", "Build, preview and share premium day-wise travel itineraries."),
	component: Itineraries
});
var TEMPLATES = [
	{
		name: "Premium Honeymoon",
		days: 6,
		tag: "Best Seller"
	},
	{
		name: "Family Delight",
		days: 5,
		tag: "Family"
	},
	{
		name: "Adventure Trek",
		days: 7,
		tag: "Adventure"
	},
	{
		name: "Luxury Retreat",
		days: 4,
		tag: "Luxury"
	},
	{
		name: "Budget Explorer",
		days: 5,
		tag: "Budget"
	},
	{
		name: "Group Departure",
		days: 6,
		tag: "Group"
	}
];
var HOTEL_NAMES = [
	"The Himalayan Grand, Manali",
	"Taj Exotica, Goa",
	"Dal View Resort, Srinagar",
	"Backwater Bliss, Alleppey",
	"Rixos Premium, Dubai",
	"The Oberoi, Shimla",
	"Bali Cliff Resort",
	"Anantara Riverside, Bangkok",
	"Radisson Blu, Leh",
	"Barefoot Resort, Havelock",
	"Marina Bay Sands, Singapore",
	"Rambagh Palace, Jaipur"
];
var MEALS_OPTIONS = [
	"Breakfast only",
	"Breakfast & Dinner",
	"All Meals Included",
	"Room Only"
];
var TRANSPORT_OPTIONS = [
	"Private Innova Crysta",
	"Tempo Traveller",
	"Private Sedan",
	"Shared Transfer",
	"Force Urbania"
];
var DAY_TITLES = {
	1: "Arrival & Check-in",
	2: "Sightseeing & Activities",
	3: "Excursion Day",
	4: "Leisure & Shopping",
	5: "Adventure & Experiences",
	6: "Cultural Immersion",
	7: "Relaxation Day",
	8: "Departure"
};
var ACTS = {
	Manali: [
		"Solang Valley paragliding",
		"Rohtang Pass snow trip",
		"Mall Road & Hadimba Temple",
		"River rafting Kullu"
	],
	Goa: [
		"Baga Beach & water sports",
		"Old Goa churches",
		"Dudhsagar Falls day trip",
		"Anjuna flea market"
	],
	Kashmir: [
		"Shikara ride Dal Lake",
		"Gulmarg cable car",
		"Pahalgam Lidder valley",
		"Mughal Gardens"
	],
	Kerala: [
		"Alleppey houseboat cruise",
		"Periyar wildlife safari",
		"Kathakali performance",
		"Kovalam beach"
	],
	Dubai: [
		"Burj Khalifa 148th floor",
		"Desert Safari & BBQ",
		"Dubai Mall & aquarium",
		"Dhow cruise Creek"
	],
	Bali: [
		"Ubud rice terraces",
		"Tanah Lot temple sunset",
		"Seminyak beach club",
		"Mount Batur sunrise trek"
	],
	Thailand: [
		"Grand Palace & Wat Pho",
		"Floating market",
		"Phi Phi Islands boat",
		"Elephant sanctuary"
	],
	Ladakh: [
		"Pangong Lake day trip",
		"Khardung La pass",
		"Leh Palace & Shanti Stupa",
		"Magnetic Hill"
	],
	Shimla: [
		"The Ridge & Mall Road",
		"Jakhu Temple & Kufri",
		"Toy train Kalka-Shimla",
		"Wildflower Hall"
	],
	Andaman: [
		"Cellular Jail light show",
		"Radhanagar Beach",
		"Scuba diving Elephant Beach",
		"Glass-bottom boat"
	],
	Singapore: [
		"Gardens by the Bay",
		"Universal Studios",
		"Marina Bay Sands skypark",
		"Singapore Zoo"
	],
	Rajasthan: [
		"Amber Fort jeep ride",
		"City Palace & Hawa Mahal",
		"Sam Sand Dunes camel safari",
		"Mehrangarh Fort"
	]
};
var ROUTES = {
	Manali: "Delhi → Manali → Solang → Kullu → Delhi",
	Goa: "Fly In → North Goa → South Goa → Old Goa → Fly Out",
	Kashmir: "Fly Srinagar → Dal Lake → Gulmarg → Pahalgam → Fly Out",
	Kerala: "Fly Kochi → Munnar → Alleppey → Kovalam → Fly Out",
	Dubai: "Fly Dubai → Downtown → Desert → Marina → Fly Out",
	Bali: "Fly Bali → Seminyak → Ubud → Nusa Dua → Fly Out",
	Thailand: "Fly Bangkok → Pattaya → Phuket → Phi Phi → Fly Out",
	Ladakh: "Fly Leh → Nubra Valley → Pangong → Leh → Fly Out",
	Shimla: "Delhi → Chandigarh → Shimla → Kufri → Delhi",
	Andaman: "Fly Port Blair → Havelock → Neil Island → Fly Out",
	Singapore: "Fly Singapore → City tour → Sentosa → Gardens → Fly Out",
	Rajasthan: "Delhi → Jaipur → Jodhpur → Udaipur → Delhi"
};
var SUBJECTS$2 = [
	"Manali Honeymoon Special",
	"Goa Beach Getaway",
	"Kashmir Winter Escape",
	"Kerala Backwater Tour",
	"Dubai City Break",
	"Bali Island Hopper",
	"Thailand Phuket & Bangkok",
	"Leh Ladakh Road Trip",
	"Shimla Family Break",
	"Andaman Islands Escape",
	"Singapore Family Fun",
	"Rajasthan Heritage Trail"
];
var STATUS_CYCLE$1 = [
	"Sent",
	"Approved",
	"Draft",
	"Booked",
	"Sent",
	"Approved",
	"Sent",
	"Draft",
	"Booked",
	"Approved",
	"Sent",
	"Draft"
];
function pick$1(a, i) {
	return a[i % a.length];
}
function mkDays(dest, nights) {
	const acts = ACTS[dest] ?? [
		"Sightseeing",
		"Local market",
		"Free day",
		"Cultural tour"
	];
	return Array.from({ length: nights + 1 }, (_, n) => ({
		id: n + 1,
		title: DAY_TITLES[n + 1] ?? `Day ${n + 1}`,
		desc: n === 0 ? "Arrive & meet representative. Transfer to hotel. Check-in and leisure." : n === nights ? "Breakfast, check-out and transfer to airport/station. Tour ends with great memories." : `Full day: ${pick$1(acts, n)}. Return to hotel for dinner.`,
		hotel: n < nights ? pick$1(HOTEL_NAMES, (nights + n) % HOTEL_NAMES.length) : "Check-out day",
		meals: pick$1(MEALS_OPTIONS, n),
		transport: pick$1(TRANSPORT_OPTIONS, n),
		activities: pick$1(acts, n)
	}));
}
!LEADS.length || Array.from({ length: 24 }, (_, i) => {
	const dest = DESTS$1[i % DESTS$1.length];
	const lead = LEADS[i % LEADS.length];
	const nights = 3 + i % 6;
	const price = 85e3 + i % 10 * 22e3;
	return {
		id: i + 1,
		ref: `ITN-${String(1001 + i).slice(-4)}`,
		subject: `${SUBJECTS$2[i % SUBJECTS$2.length]} — ${nights + 1} Days`,
		client: lead.name,
		dest,
		duration: `${nights + 1}D / ${nights}N`,
		nights,
		pax: lead.pax + 1,
		startDate: `${String(2 + i % 24).padStart(2, "0")} Dec 2026`,
		endDate: `${String(2 + i % 24 + nights).padStart(2, "0")} Dec 2026`,
		price,
		costPrice: Math.round(price * .65),
		template: pick$1(TEMPLATES, i).name,
		locations: ROUTES[dest] ?? `${dest} circuit`,
		createdBy: pick$1(STAFF, i),
		createdAt: `${String(2 + i % 26).padStart(2, "0")} Nov 2026`,
		status: STATUS_CYCLE$1[i % STATUS_CYCLE$1.length],
		rating: 3 + i % 3,
		days: mkDays(dest, nights)
	};
});
var inp = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Lbl({ label, children, full }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: cn("block", full && "sm:col-span-2"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
function DayEditor({ days, onChange }) {
	const [open, setOpen] = (0, import_react.useState)(1);
	const upd = (id, p) => onChange(days.map((d) => d.id === id ? {
		...d,
		...p
	} : d));
	const add = () => onChange([...days, {
		id: (days.at(-1)?.id ?? 0) + 1,
		title: `Day ${days.length + 1}`,
		desc: "",
		hotel: "",
		meals: "Breakfast & Dinner",
		transport: "Private Innova Crysta",
		activities: ""
	}]);
	const rm = (id) => onChange(days.filter((d) => d.id !== id));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2",
		children: [days.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-xl border",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: () => setOpen(open === d.id ? null : d.id),
				className: "flex w-full items-center gap-3 p-3 text-left",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary",
						children: ["D", d.id]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-sm font-semibold",
							children: d.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-xs text-muted-foreground",
							children: d.hotel || "Hotel not set"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: (e) => {
							e.stopPropagation();
							rm(d.id);
						},
						disabled: days.length === 1,
						className: "grid h-6 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
					})
				]
			}), open === d.id && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-t p-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Day Title",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inp,
								value: d.title,
								onChange: (e) => upd(d.id, { title: e.target.value })
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Hotel",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inp,
								value: d.hotel,
								onChange: (e) => upd(d.id, { hotel: e.target.value })
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Meals",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: inp,
								value: d.meals,
								onChange: (e) => upd(d.id, { meals: e.target.value }),
								children: MEALS_OPTIONS.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Transport",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: inp,
								value: d.transport,
								onChange: (e) => upd(d.id, { transport: e.target.value }),
								children: TRANSPORT_OPTIONS.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Activities",
							full: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inp,
								value: d.activities,
								onChange: (e) => upd(d.id, { activities: e.target.value })
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Description",
							full: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
								value: d.desc,
								onChange: (e) => upd(d.id, { desc: e.target.value })
							})
						})
					]
				})
			})]
		}, d.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "outline",
			size: "sm",
			onClick: add,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Day"]
		})]
	});
}
var STEPS = [
	"Template",
	"Basic Details",
	"Day-wise Plan",
	"Review & Price"
];
function ItineraryWizard({ trigger, initial, onSave, leadOptions }) {
	const staffOptions = useStaffOptions();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [step, setStep] = (0, import_react.useState)(0);
	const [tpl, setTpl] = (0, import_react.useState)(initial?.template ?? TEMPLATES[0].name);
	const [dest, setDest] = (0, import_react.useState)(initial?.dest ?? DESTS$1[0]);
	const [subject, setSubject] = (0, import_react.useState)(initial?.subject ?? "");
	const [client, setClient] = (0, import_react.useState)(initial?.client ?? leadOptions[0]?.name ?? "");
	const [pax, setPax] = (0, import_react.useState)(initial?.pax ?? 2);
	const [price, setPrice] = (0, import_react.useState)(initial?.price ?? 95e3);
	const [costPrice, setCostPrice] = (0, import_react.useState)(initial?.costPrice ?? 62e3);
	const [days, setDays] = (0, import_react.useState)(initial?.days ?? mkDays(DESTS$1[0], 5));
	const chooseTemplate = (name) => {
		setTpl(name);
		const t = TEMPLATES.find((t) => t.name === name);
		if (t) setDays(mkDays(dest, t.days - 1));
	};
	const chooseDest = (d) => {
		setDest(d);
		const t = TEMPLATES.find((t) => t.name === tpl);
		setDays(mkDays(d, t ? t.days - 1 : 5));
	};
	const margin = price - costPrice;
	const marginPct = price > 0 ? (margin / price * 100).toFixed(1) : "0.0";
	const save = async () => {
		const selectedLead = leadOptions.find((lead) => lead.name === client);
		const start = initial?.startDate ? new Date(initial.startDate) : /* @__PURE__ */ new Date();
		if (!initial?.startDate) start.setDate(start.getDate() + 1);
		const end = new Date(start);
		end.setDate(end.getDate() + Math.max(0, days.length - 1));
		const itn = {
			id: initial?.id ?? Date.now(),
			ref: initial?.ref ?? `ITN-${String(Math.floor(Math.random() * 9e3) + 1e3)}`,
			subject: subject || `${dest} — ${days.length} Days`,
			client,
			dest,
			duration: `${days.length}D / ${days.length - 1}N`,
			nights: days.length - 1,
			pax,
			startDate: start.toISOString().slice(0, 10),
			endDate: end.toISOString().slice(0, 10),
			price,
			costPrice,
			template: tpl,
			locations: ROUTES[dest] ?? `${dest} circuit`,
			createdBy: initial?.createdBy ?? staffOptions[0] ?? "",
			createdAt: initial?.createdAt ?? (/* @__PURE__ */ new Date()).toISOString(),
			status: initial?.status ?? "Draft",
			rating: initial?.rating ?? 4,
			days,
			...selectedLead ? {
				leadRecordId: selectedLead.id,
				email: selectedLead.email,
				phone: selectedLead.phone
			} : {}
		};
		await onSave(itn);
		setOpen(false);
		setStep(0);
		toast.success(`${itn.ref} ${initial ? "updated" : "created"}`);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: (o) => {
			setOpen(o);
			if (!o) setStep(0);
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: initial ? "Edit Itinerary" : "Create Itinerary" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 flex flex-wrap items-center gap-2",
					children: STEPS.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-1 items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold", step === i ? "bg-primary text-primary-foreground" : step > i ? "bg-success text-white" : "bg-muted text-muted-foreground"),
								children: i + 1
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: cn("hidden text-xs sm:block", step === i ? "font-semibold text-foreground" : "text-muted-foreground"),
								children: s
							}),
							i < STEPS.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("h-px flex-1", step > i ? "bg-success" : "bg-border") })
						]
					}, s))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5",
					children: [
						step === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: TEMPLATES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => chooseTemplate(t.name),
								className: cn("rounded-[16px] border border-border/70 bg-muted/25 p-4 text-left transition-colors", tpl === t.name ? "border-primary ring-2 ring-ring/30" : "hover:bg-accent"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "blue",
										children: t.tag
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-xs font-medium text-muted-foreground",
									children: [t.days, " Days suggested"]
								})]
							}, t.name))
						}),
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Subject",
									full: true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inp,
										value: subject,
										onChange: (e) => setSubject(e.target.value),
										placeholder: "e.g. Manali Honeymoon — 6 Days"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Destination",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										className: inp,
										value: dest,
										onChange: (e) => chooseDest(e.target.value),
										children: DESTS$1.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: d }, d))
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Client",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										className: inp,
										value: client,
										onChange: (e) => setClient(e.target.value),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Select a saved lead"
										}), leadOptions.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: l.name,
											children: l.name
										}, l.id))]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "No. of Pax",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										className: inp,
										value: pax,
										onChange: (e) => setPax(Number(e.target.value))
									})
								})
							]
						}),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayEditor, {
							days,
							onChange: setDays
						}),
						step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "mb-3 text-sm font-semibold",
									children: "Review"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
									cols: 2,
									items: [
										{
											label: "Subject",
											value: subject || `${dest} Package`
										},
										{
											label: "Destination",
											value: dest
										},
										{
											label: "Client",
											value: client
										},
										{
											label: "Pax",
											value: `${pax} travellers`
										},
										{
											label: "Duration",
											value: `${days.length}D / ${days.length - 1}N`
										},
										{
											label: "Template",
											value: tpl
										}
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "mb-3 text-sm font-semibold",
										children: "Pricing"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid gap-3 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Selling Price (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inp,
												value: price,
												onChange: (e) => setPrice(Number(e.target.value))
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Cost Price (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inp,
												value: costPrice,
												onChange: (e) => setCostPrice(Number(e.target.value))
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-3 grid grid-cols-3 gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-warning-soft p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-muted-foreground",
													children: "Cost"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-lg font-bold text-warning",
													children: inr(costPrice)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-success-soft p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-muted-foreground",
													children: "Margin"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-lg font-bold text-success",
													children: inr(margin)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-info-soft p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-muted-foreground",
													children: "Margin %"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-lg font-bold text-primary",
													children: [marginPct, "%"]
												})]
											})
										]
									})
								]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex justify-between gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => step > 0 ? setStep(step - 1) : setOpen(false),
						children: step > 0 ? "Back" : "Cancel"
					}), step < STEPS.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => setStep(step + 1),
						children: "Next"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: () => void save(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), initial ? "Update" : "Create Itinerary"]
					})]
				})
			]
		})]
	});
}
var DTABS = [
	"Overview",
	"Day-wise Plan",
	"Pricing",
	"Documents"
];
function DetailDrawer({ itn, open, onClose, onEdit, onCreateQuote }) {
	const [tab, setTab] = (0, import_react.useState)("Overview");
	const margin = itn.price - itn.costPrice;
	const marginPct = itn.price > 0 ? (margin / itn.price * 100).toFixed(1) : "0.0";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange: (o) => {
			if (!o) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
					className: "flex flex-wrap items-center gap-2",
					children: [
						itn.ref,
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: itn.status }),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "blue",
							children: itn.dest
						})
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: [
						itn.subject,
						" · ",
						itn.client,
						" · ",
						inr(itn.price)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: onEdit,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendChoice, {
							name: itn.client,
							phone: itn.phone,
							email: itn.email,
							recordId: itn.leadRecordId ?? itn.recordId,
							subject: `Itinerary ${itn.ref}`,
							message: `Hello ${itn.client}, your ${itn.dest} itinerary (${itn.ref}) is ready for review.`,
							trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								disabled: !itn.phone,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !itn.email,
							onClick: () => {
								if (!itn.email) {
									toast.error("This itinerary has no linked customer email.");
									return;
								}
								const body = `${itn.subject}\n${itn.locations}\n${itn.duration} · ${itn.pax} travellers\n${inr(itn.price)}\n\n${itn.days.map((day) => `${day.title}: ${day.desc}`).join("\n")}`;
								api.post("/mailbox/send", {
									to: itn.email,
									subject: `Your ${itn.dest} travel itinerary`,
									body
								}).then(() => toast.success("Itinerary email queued")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not send itinerary email"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5" }), "Email"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								api.download(`/itineraries/pdf/${itn.id}`, `${itn.ref}.pdf`).then(() => toast.success("Itinerary PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not generate itinerary PDF"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "PDF"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: onCreateQuote,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" }), "Create Quote"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: DTABS,
						value: tab,
						onChange: setTab
					})
				}),
				tab === "Overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
					{
						label: "Ref",
						value: itn.ref
					},
					{
						label: "Client",
						value: itn.client
					},
					{
						label: "Destination",
						value: itn.dest
					},
					{
						label: "Duration",
						value: itn.duration
					},
					{
						label: "Pax",
						value: `${itn.pax} travellers`
					},
					{
						label: "Template",
						value: itn.template
					},
					{
						label: "Dates",
						value: `${itn.startDate} → ${itn.endDate}`
					},
					{
						label: "Route",
						value: itn.locations
					},
					{
						label: "Created By",
						value: itn.createdBy
					},
					{
						label: "Status",
						value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: itn.status })
					},
					{
						label: "Rating",
						value: "⭐".repeat(itn.rating)
					}
				] }),
				tab === "Day-wise Plan" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: itn.days.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-2 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary",
									children: ["D", d.id]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold",
									children: d.title
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-2 text-xs text-muted-foreground",
								children: d.desc
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 rounded bg-muted px-2 py-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "h-3.5 w-3.5 text-muted-foreground" }), d.hotel]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 rounded bg-muted px-2 py-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-3.5 w-3.5 text-muted-foreground" }), d.transport]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-2 flex items-center gap-1.5 rounded bg-muted px-2 py-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 text-muted-foreground" }), d.activities]
									})
								]
							})
						]
					}, d.id))
				}),
				tab === "Pricing" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
						{
							label: "Selling Price",
							value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-primary",
								children: inr(itn.price)
							})
						},
						{
							label: "Cost Price",
							value: inr(itn.costPrice)
						},
						{
							label: "Gross Margin",
							value: inr(margin)
						},
						{
							label: "Margin %",
							value: `${marginPct}%`
						}
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: margin,
						max: itn.price,
						tone: "green",
						showLabel: true
					})]
				}),
				tab === "Documents" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: [
						"Itinerary PDF",
						"Hotel Voucher",
						"Transport Voucher",
						"Quote PDF"
					].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm hover:bg-muted/40",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map, { className: "h-4 w-4 text-primary" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1",
								children: d
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								onClick: () => {
									if (d === "Itinerary PDF") api.download(`/itineraries/pdf/${itn.id}`, `${itn.ref}.pdf`).then(() => toast.success("Itinerary PDF downloaded")).catch((error) => toast.error(error instanceof Error ? error.message : "Could not download itinerary PDF"));
									else toast.info(`${d} is created from a confirmed booking. No such document is attached to this itinerary yet.`);
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								onClick: () => {
									if (!itn.phone) {
										toast.error("Add a valid customer phone number before sharing");
										return;
									}
									const phone = itn.phone.replace(/\D/g, "");
									window.open(`https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${itn.client}, your ${d.toLowerCase()} for ${itn.dest} (${itn.ref}) is ready. Please review the itinerary in your email or CRM link.`)}`, "_blank", "noopener,noreferrer");
									toast.info("WhatsApp draft opened. Attach the actual document before sending.");
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" })
							})
						]
					}, d))
				})
			]
		})
	});
}
function recordToItinerary(record) {
	const extra = record.extra ?? {};
	const days = Array.isArray(extra["itineraryDays"]) ? extra["itineraryDays"] : [];
	const nights = extraNumber(record, "nights", days.length > 1 ? days.length - 1 : 0);
	const price = typeof record.amount === "number" ? record.amount : extraNumber(record, "price", 0);
	const costPrice = extraNumber(record, "costPrice", Math.round(price * .65));
	return {
		id: numericId(record.id),
		recordId: record.id,
		ref: record.reference || `ITN-${record.id.slice(-4).toUpperCase()}`,
		subject: record.detail || record.name,
		client: record.name,
		dest: record.destination || extraString(record, "dest", "—"),
		duration: extraString(record, "duration", nights ? `${nights + 1}D / ${nights}N` : "—"),
		nights,
		pax: typeof record.pax === "number" ? record.pax : extraNumber(record, "pax", 1),
		startDate: extraString(record, "startDate", record.date?.slice(0, 10) ?? "—"),
		endDate: extraString(record, "endDate", "—"),
		price,
		costPrice,
		template: extraString(record, "template", "Custom"),
		locations: extraString(record, "locations", "—"),
		createdBy: record.owner || "—",
		createdAt: formatDateTime(record.createdAt),
		status: record.status || "Draft",
		rating: extraNumber(record, "rating", 4),
		days,
		leadRecordId: extraString(record, "sourceLeadId", void 0),
		email: record.email,
		phone: record.phone
	};
}
function itineraryToInput(itn) {
	return {
		name: itn.client,
		detail: itn.subject,
		destination: itn.dest,
		owner: itn.createdBy,
		date: itn.startDate ? new Date(itn.startDate).toISOString() : (/* @__PURE__ */ new Date()).toISOString(),
		amount: itn.price,
		currency: "INR",
		status: itn.status,
		pax: itn.pax,
		email: itn.email ?? "",
		phone: itn.phone ?? "",
		extra: {
			nights: itn.nights,
			duration: itn.duration,
			startDate: itn.startDate,
			endDate: itn.endDate,
			price: itn.price,
			costPrice: itn.costPrice,
			template: itn.template,
			locations: itn.locations,
			rating: itn.rating,
			dest: itn.dest,
			itineraryDays: itn.days,
			sourceLeadId: itn.leadRecordId ?? ""
		}
	};
}
var STATUS_TABS = [
	"All",
	"Draft",
	"Sent",
	"Approved",
	"Booked"
];
var VIEW_OPTS = [{
	value: "table",
	label: "Table"
}, {
	value: "cards",
	label: "Cards"
}];
function Itineraries() {
	const staffOptions = useStaffOptions();
	const itnQuery = useModuleRecords("itineraries", { pageSize: 500 });
	const createItn = useCreateRecord("itineraries");
	const updateItn = useUpdateRecord("itineraries");
	const deleteItn = useDeleteRecord("itineraries");
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const createQuote = useCreateRecord("quotations");
	const items = (0, import_react.useMemo)(() => (itnQuery.data?.items ?? []).map(recordToItinerary), [itnQuery.data]);
	const leadOptions = (leadsQuery.data?.items ?? []).map((lead) => ({
		id: lead.id,
		name: lead.name,
		email: lead.email,
		phone: lead.phone,
		destination: lead.destination
	}));
	const [view, setView] = (0, import_react.useState)("table");
	const [tab, setTab] = (0, import_react.useState)("All");
	const [q, setQ] = (0, import_react.useState)("");
	const [fDest, setFDest] = (0, import_react.useState)("All destinations");
	const [fStaff, setFStaff] = (0, import_react.useState)("All staff");
	const [activeId, setActiveId] = (0, import_react.useState)(null);
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const filtered = items.filter((it) => (tab === "All" || it.status === tab) && (fDest === "All destinations" || it.dest === fDest) && (fStaff === "All staff" || it.createdBy === fStaff) && (!q || (it.subject + it.client + it.dest + it.ref).toLowerCase().includes(q.toLowerCase())));
	const totalValue = items.reduce((s, i) => s + i.price, 0);
	const totalMargin = items.reduce((s, i) => s + (i.price - i.costPrice), 0);
	const booked = items.filter((i) => i.status === "Booked").length;
	const approved = items.filter((i) => i.status === "Approved").length;
	const avgMarginPct = items.length > 0 ? Math.round(totalMargin / totalValue * 100) : 0;
	const saveItem = async (itn) => {
		try {
			const input = itineraryToInput(itn);
			if (itn.recordId) await updateItn.mutateAsync({
				id: itn.recordId,
				input
			});
			else await createItn.mutateAsync(input);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const duplicate = async (itn) => {
		try {
			const input = {
				...itineraryToInput(itn),
				status: "Draft",
				extra: {
					...itineraryToInput(itn).extra,
					duplicatedFrom: itn.ref
				}
			};
			const created = await createItn.mutateAsync(input);
			toast.success(`Itinerary duplicated as ${created.reference}`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const remove = async (itn) => {
		if (!itn.recordId) {
			toast.error("Cannot delete — this itinerary has no backend record.");
			return;
		}
		try {
			await deleteItn.mutateAsync(itn.recordId);
			if (activeId === itn.id) setActiveId(null);
			toast.success("Itinerary deleted");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const exportItineraries = (picked) => {
		downloadCsv("itineraries.csv", [
			{
				key: "ref",
				label: "Reference"
			},
			{
				key: "subject",
				label: "Subject"
			},
			{
				key: "client",
				label: "Client"
			},
			{
				key: "dest",
				label: "Destination"
			},
			{
				key: "startDate",
				label: "Start date"
			},
			{
				key: "endDate",
				label: "End date"
			},
			{
				key: "duration",
				label: "Duration"
			},
			{
				key: "pax",
				label: "Travellers"
			},
			{
				key: "price",
				label: "Price"
			},
			{
				key: "costPrice",
				label: "Cost"
			},
			{
				key: "status",
				label: "Status"
			},
			{
				key: "createdBy",
				label: "Created by"
			}
		], picked);
		toast.success(`${picked.length} itineraries exported`);
	};
	const createQuoteFromItinerary = async (itn) => {
		if (!itn.leadRecordId) {
			toast.error("Link this itinerary to a saved lead before creating a quotation.");
			return;
		}
		try {
			const quote = await createQuote.mutateAsync({
				name: itn.client,
				detail: itn.subject,
				destination: itn.dest,
				owner: itn.createdBy,
				date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
				amount: itn.price,
				currency: "INR",
				status: "Draft",
				pax: itn.pax,
				email: itn.email ?? "",
				phone: itn.phone ?? "",
				extra: {
					sourceItineraryId: String(itn.id),
					sourceItineraryRef: itn.ref,
					sourceLeadId: itn.leadRecordId,
					items: [{
						id: 1,
						desc: `${itn.subject} · ${itn.duration}`,
						hsn: "",
						qty: 1,
						unit: "Package",
						rate: itn.price,
						discount: 0,
						tax: 0
					}],
					itineraryDays: itn.days,
					inclusions: [],
					exclusions: [],
					advancePct: 50,
					terms: "Price subject to supplier availability. Booking is confirmed after payment and supplier confirmation."
				}
			});
			await api.post("/relations", {
				fromId: itn.leadRecordId,
				toId: quote.id,
				kind: "quoted"
			});
			toast.success(`Quotation ${quote.reference} created and linked to ${itn.client}`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not create a quotation");
		}
	};
	const activeItem = items.find((i) => i.id === activeId) ?? null;
	const editingItem = items.find((i) => i.id === editingId) ?? null;
	const cols = [
		{
			key: "ref",
			label: "Ref / Subject",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold text-primary",
				children: it.ref
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-[200px] truncate text-xs text-muted-foreground",
				children: it.subject
			})] }),
			sortValue: (it) => it.ref
		},
		{
			key: "client",
			label: "Client",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: it.client,
					size: 28,
					tone: "blue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: it.client
				})]
			}),
			sortValue: (it) => it.client
		},
		{
			key: "dest",
			label: "Destination",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: it.dest
			}),
			sortValue: (it) => it.dest
		},
		{
			key: "duration",
			label: "Duration",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium",
				children: it.duration
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted-foreground",
				children: [it.pax, " pax"]
			})] }),
			sortValue: (it) => it.nights
		},
		{
			key: "price",
			label: "Price",
			align: "right",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(it.price)
			}),
			sortValue: (it) => it.price
		},
		{
			key: "margin",
			label: "Margin",
			align: "right",
			render: (it) => {
				const m = it.price - it.costPrice;
				const pct = it.price > 0 ? Math.round(m / it.price * 100) : 0;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-success font-medium",
					children: [pct, "%"]
				});
			},
			sortValue: (it) => it.price - it.costPrice
		},
		{
			key: "template",
			label: "Template",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: it.template
			}),
			sortValue: (it) => it.template
		},
		{
			key: "createdAt",
			label: "Created",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: it.createdAt
			}),
			sortValue: (it) => it.createdAt
		},
		{
			key: "status",
			label: "Status",
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: it.status }),
			sortValue: (it) => it.status
		},
		{
			key: "act",
			label: "",
			hideable: false,
			render: (it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-1",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						title: "View",
						onClick: () => setActiveId(it.id),
						className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						title: "Duplicate",
						onClick: () => void duplicate(it),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						title: "WhatsApp",
						disabled: !it.phone,
						onClick: () => {
							if (!it.phone) return;
							window.open(`https://wa.me/${it.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.`)}`, "_blank", "noopener,noreferrer");
							toast("WhatsApp opened with a draft. Review and send it in WhatsApp.");
						},
						className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-success hover:bg-success-soft disabled:opacity-40",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						title: "Delete",
						onClick: () => void remove(it),
						className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-destructive hover:bg-danger-soft",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
					})
				]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		itnQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading itineraries from the backend…"
		}),
		itnQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
			children: [
				"Could not load itineraries:",
				" ",
				itnQuery.error instanceof Error ? itnQuery.error.message : "Please try again."
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Itineraries",
			subtitle: `${items.length} itineraries · ${inr(totalValue)} portfolio value · ${avgMarginPct}% avg margin`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => exportItineraries(filtered),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItineraryWizard, {
				leadOptions,
				onSave: saveItem,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Create Itinerary"]
				})
			})] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Itineraries",
					value: items.length,
					sub: "Across all statuses",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Approved",
					value: approved,
					sub: "Awaiting booking",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Booked",
					value: booked,
					sub: "Converted to bookings",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Portfolio Value",
					value: inr(totalValue),
					sub: `${avgMarginPct}% avg margin`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" }),
					tone: "orange"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
					options: VIEW_OPTS,
					value: view,
					onChange: setView
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-1 flex-wrap justify-end gap-1",
					children: STATUS_TABS.map((s) => {
						const count = s === "All" ? items.length : items.filter((i) => i.status === s).length;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setTab(s),
							className: "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " + (tab === s ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]" : "text-muted-foreground hover:bg-muted hover:text-foreground"),
							children: [
								s,
								" (",
								count,
								")"
							]
						}, s);
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FilterBar, {
				flush: true,
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						setQ("");
						setFDest("All destinations");
						setFStaff("All staff");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), "Clear"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						localStorage.setItem("crm:itineraries:saved-view", JSON.stringify({
							q,
							fDest,
							fStaff,
							tab
						}));
						toast.success("Itinerary view saved on this device");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save view"]
				})] }),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search by ref, subject, client, destination...",
						value: q,
						onChange: setQ
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fDest,
						onChange: setFDest,
						options: ["All destinations", ...DESTS$1]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fStaff,
						onChange: setFStaff,
						options: ["All staff", ...staffOptions]
					})
				]
			})]
		}),
		view === "table" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols,
			rows: filtered,
			getRowId: (it) => it.id,
			onRowClick: (it) => setActiveId(it.id),
			label: "itineraries",
			empty: "No itineraries match your filters.",
			bulkActions: (ids, clear) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = filtered.filter((it) => ids.includes(it.id));
						if (picked.length !== 1 || !picked[0]?.phone) {
							toast.error("Open WhatsApp for one linked itinerary at a time.");
							return;
						}
						const it = picked[0];
						window.open(`https://wa.me/${it.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.`)}`, "_blank", "noopener,noreferrer");
						toast("WhatsApp opened with a draft. Review and send it in WhatsApp.");
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						exportItineraries(filtered.filter((it) => ids.includes(it.id)));
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: async () => {
						await Promise.allSettled(filtered.filter((it) => ids.includes(it.id)).map((it) => duplicate(it)));
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Duplicate"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					className: "text-destructive",
					onClick: async () => {
						const toDelete = filtered.filter((it) => ids.includes(it.id));
						await Promise.allSettled(toDelete.map((it) => it.recordId ? deleteItn.mutateAsync(it.recordId) : Promise.resolve()));
						toast.success(`${toDelete.length} itineraries deleted`);
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), "Delete"]
				})
			] })
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
			children: filtered.map((it) => {
				const margin = it.price - it.costPrice;
				const pct = it.price > 0 ? Math.round(margin / it.price * 100) : 0;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "flex flex-col",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-primary",
									children: it.ref
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-sm font-medium",
									children: it.subject
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: it.status })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex flex-wrap gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: it.dest
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "violet",
									children: it.duration
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
									tone: "gray",
									children: [it.pax, " pax"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-xs text-muted-foreground truncate",
							children: it.client
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-auto space-y-1 pt-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-xs text-muted-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Margin ",
										pct,
										"%"
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-foreground",
										children: inr(it.price)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
									value: margin,
									max: it.price,
									tone: "green"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2 pt-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											size: "sm",
											className: "flex-1",
											variant: "outline",
											onClick: () => setActiveId(it.id),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), "View"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "outline",
											disabled: !it.phone,
											onClick: () => {
												if (!it.phone) return;
												window.open(`https://wa.me/${it.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hello ${it.client}, your ${it.dest} itinerary (${it.ref}) is ready for review.`)}`, "_blank", "noopener,noreferrer");
												toast("WhatsApp opened with a draft. Review and send it in WhatsApp.");
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "outline",
											onClick: () => void duplicate(it),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" })
										})
									]
								})
							]
						})
					]
				}, it.id);
			})
		}),
		activeItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailDrawer, {
			itn: activeItem,
			open: !!activeId,
			onClose: () => setActiveId(null),
			onEdit: () => {
				setEditingId(activeId);
				setActiveId(null);
			},
			onCreateQuote: () => {
				createQuoteFromItinerary(activeItem);
			}
		}),
		editingItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItineraryWizard, {
			initial: editingItem,
			leadOptions,
			onSave: async (itn) => {
				await saveItem(itn);
				setEditingId(null);
			},
			trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {})
		})
	] });
}
var $$splitComponentImporter$31 = () => import("./live-operations-CBuuObUs.mjs");
var Route$32 = createFileRoute("/live-operations")({
	head: () => meta("Live Operations", "Track live tours, today's arrivals & departures and upcoming movements on the ground."),
	component: lazyRouteComponent($$splitComponentImporter$31, "component")
});
var TIMES$1 = [
	"05:40",
	"07:15",
	"09:20",
	"11:05",
	"13:30",
	"15:45",
	"17:40",
	"19:20",
	"21:15"
];
var STATUSES = [
	"Live",
	"Arriving",
	"Departing",
	"Upcoming",
	"Completed"
];
!LEADS.length || LEADS.slice(0, 12).map((l, i) => {
	const dest = DESTS$1[i % DESTS$1.length];
	const status = STATUSES[i % STATUSES.length];
	const pad = (n) => String(n).padStart(2, "0");
	return {
		id: `MV-${2200 + i}`,
		booking: `TRV-2026-${1041 + i}`,
		customer: l.name,
		dest,
		pax: l.pax + 1,
		arrival: `${pad(19 + i % 9)} Nov 2026, ${TIMES$1[i % TIMES$1.length]}`,
		departure: `${pad(21 + i % 8)} Nov 2026, ${TIMES$1[(i + 3) % TIMES$1.length]}`,
		ops: STAFF[i % STAFF.length],
		status,
		live: status === "Live",
		startToday: status === "Arriving" || status === "Departing",
		endToday: status === "Departing",
		upcoming7d: status === "Upcoming" || status === "Arriving"
	};
});
demoOnly([
	{
		time: "05:40",
		kind: "Arrival",
		booking: "TRV-2026-1041",
		customer: LEADS[0]?.name ?? "",
		dest: DESTS$1[0],
		pax: 3
	},
	{
		time: "07:15",
		kind: "Departure",
		booking: "TRV-2026-1046",
		customer: LEADS[5]?.name ?? "",
		dest: DESTS$1[2],
		pax: 2
	},
	{
		time: "09:20",
		kind: "Arrival",
		booking: "TRV-2026-1043",
		customer: LEADS[2]?.name ?? "",
		dest: DESTS$1[6],
		pax: 4
	},
	{
		time: "11:05",
		kind: "Arrival",
		booking: "TRV-2026-1048",
		customer: LEADS[7]?.name ?? "",
		dest: DESTS$1[4],
		pax: 2
	},
	{
		time: "13:30",
		kind: "Departure",
		booking: "TRV-2026-1044",
		customer: LEADS[3]?.name ?? "",
		dest: DESTS$1[8],
		pax: 5
	},
	{
		time: "17:40",
		kind: "Arrival",
		booking: "TRV-2026-1049",
		customer: LEADS[8]?.name ?? "",
		dest: DESTS$1[5],
		pax: 3
	},
	{
		time: "19:20",
		kind: "Departure",
		booking: "TRV-2026-1050",
		customer: LEADS[9]?.name ?? "",
		dest: DESTS$1[10],
		pax: 2
	},
	{
		time: "21:15",
		kind: "Arrival",
		booking: "TRV-2026-1052",
		customer: LEADS[11]?.name ?? "",
		dest: DESTS$1[1],
		pax: 6
	}
]);
var $$splitComponentImporter$30 = () => import("./login-BQ_tMJdC.mjs");
var Route$31 = createFileRoute("/login")({
	head: () => ({
		title: "Sign in — Trevion",
		meta: [{
			name: "description",
			content: "Sign in to your Trevion travel workspace."
		}]
	}),
	component: lazyRouteComponent($$splitComponentImporter$30, "component")
});
var $$splitComponentImporter$29 = () => import("./lost-leads-Bhv-GR5x.mjs");
var Route$30 = createFileRoute("/lost-leads")({
	head: () => meta("Lost Leads", "Lost leads are kept separate from the active pipeline so they are not called repeatedly."),
	component: lazyRouteComponent($$splitComponentImporter$29, "component")
});
var REASONS = [
	"Budget",
	"Not Interested",
	"No Response",
	"Date Mismatch",
	"Booked Elsewhere",
	"High Price"
];
LEADS.map((l, i) => ({
	id: l.id,
	name: l.name,
	phone: l.phone,
	email: l.email,
	status: l.status,
	stage: l.stage,
	source: l.source,
	assigned: l.assigned,
	created: l.created,
	reason: REASONS[i % REASONS.length]
}));
var $$splitComponentImporter$28 = () => import("./mailbox-DdZTjb7x.mjs");
var Route$29 = createFileRoute("/mailbox")({
	head: () => meta("Email Mailbox", "Read, reply, compose and manage emails with SMTP configuration."),
	component: lazyRouteComponent($$splitComponentImporter$28, "component")
});
var $$splitComponentImporter$27 = () => import("./master-listings-Cu4Dbxtr.mjs");
var Route$28 = createFileRoute("/master-listings")({
	head: () => meta("Master Listings", "Maintain reusable hotel, transport and activity master data for fast itinerary building."),
	component: lazyRouteComponent($$splitComponentImporter$27, "component")
});
var $$splitComponentImporter$26 = () => import("./meetings-qAYaE9vG.mjs");
var Route$27 = createFileRoute("/meetings")({
	head: () => meta("Meetings", "Schedule, run and track office, video and on-site meetings with travel leads."),
	component: lazyRouteComponent($$splitComponentImporter$26, "component")
});
var NAMES = [
	"Tushar Mohan",
	"Aman Khanna",
	"Riya Sethi",
	"Sahil Bansal",
	"Nikita Chopra",
	"Harsh Agarwal",
	"Simran Dutta",
	"Varun Jain",
	"Ishita Grover",
	"Gaurav Sood"
];
var SUBJECTS$1 = [
	"Manali package discussion",
	"Goa itinerary review",
	"Kashmir group quotation",
	"Dubai visa & package call",
	"Kerala houseboat options",
	"Bali honeymoon package",
	"Site visit — office",
	"Final price negotiation",
	"Payment & documents collection",
	"Ladakh road trip briefing"
];
var DESTS = [
	"Manali",
	"Goa",
	"Kashmir",
	"Kerala",
	"Dubai",
	"Bali",
	"Thailand",
	"Ladakh",
	"Shimla",
	"Andaman"
];
var MODES = [
	"Office",
	"Video",
	"Client Place"
];
var TIMES = [
	"10:00 AM",
	"11:30 AM",
	"12:00 PM",
	"01:30 PM",
	"02:15 PM",
	"03:20 PM",
	"04:00 PM",
	"05:00 PM",
	"06:30 PM",
	"08:40 PM"
];
var AGENDAS = [
	"Discuss 3N/4D package, hotel options & pricing",
	"Review customised itinerary and inclusions",
	"Group of 12 pax, negotiate per-head price",
	"Explain visa process, documents & timeline",
	"Compare 5-star vs 4-star options",
	"Finalise dates, advance payment & vouchers"
];
var pick = (a, i) => a[i % a.length];
Array.from({ length: 28 }, (_, i) => {
	const status = i % 7 === 0 ? "Completed" : i % 7 === 1 ? "Cancelled" : i % 7 === 2 ? "No-show" : "Scheduled";
	const day = status === "Scheduled" ? i % 3 === 0 ? 23 : 24 + i % 5 : 14 + i % 9;
	const host = pick(STAFF, i + 1);
	return {
		id: 9001 + i,
		subject: pick(SUBJECTS$1, i),
		lead: pick(NAMES, i * 2 + 1),
		phone: `+91 9${String(821456730 + i * 6319).slice(0, 9)}`,
		dest: pick(DESTS, i),
		mode: pick(MODES, i),
		day,
		date: `${String(day).padStart(2, "0")} Nov 2026`,
		dateISO: `2026-11-${String(day).padStart(2, "0")}`,
		time: pick(TIMES, i),
		duration: pick([
			30,
			45,
			60,
			90
		], i),
		status,
		attendees: pick([
			"Client, Spouse",
			"Client, Friend",
			"Client only",
			"Client, Spouse, Kid"
		], i),
		agenda: pick(AGENDAS, i),
		notes: status === "Completed" ? "Client agreed on Manali 3N/4D, advance expected this week." : "",
		host,
		outcome: status === "Completed" ? "Converted to quotation" : status === "No-show" ? "Client did not join" : "—",
		joinUrl: "https://meet.trevion.app/room/" + (9001 + i)
	};
});
var $$splitComponentImporter$25 = () => import("./notifications-Be59OXFN.mjs");
var Route$26 = createFileRoute("/notifications")({
	head: () => meta("Notifications", "View and manage all your notifications."),
	component: lazyRouteComponent($$splitComponentImporter$25, "component")
});
var $$splitComponentImporter$24 = () => import("./packages-VGEiMZIS.mjs");
var Route$25 = createFileRoute("/packages")({
	head: () => meta("Packages & Inventory", "Manage tour packages, hotel rates, sightseeing, transport, vehicle types, flight inventory and web packages."),
	component: lazyRouteComponent($$splitComponentImporter$24, "component")
});
var $$splitComponentImporter$23 = () => import("./profile-D2wegq8O.mjs");
var Route$24 = createFileRoute("/profile")({
	head: () => meta("My Profile", "View and edit your profile, password and preferences."),
	component: lazyRouteComponent($$splitComponentImporter$23, "component")
});
var $$splitComponentImporter$22 = () => import("./quotations-CeLqBqyc.mjs");
var Route$23 = createFileRoute("/quotations")({
	head: () => meta("Travel Quotations", "Build, send and track travel quotations with live GST totals, A4 preview and one-click invoice conversion."),
	component: lazyRouteComponent($$splitComponentImporter$22, "component")
});
var MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
function fmtDate(iso) {
	const parts = iso.split("-");
	const y = parts[0] ?? "";
	const m = Number(parts[1] ?? "1");
	return `${parts[2] ?? ""} ${MONTHS[Number.isFinite(m) ? m - 1 : 0] ?? ""} ${y}`;
}
var SUBJECTS = [
	"Manali Honeymoon Special — 6 Days",
	"Goa Beach Getaway — 4 Days",
	"Kashmir Winter Escape — 7 Days",
	"Kerala Backwater Tour — 5 Days",
	"Dubai City Break — 5 Days",
	"Bali Island Hopper — 6 Days",
	"Thailand Phuket & Bangkok — 6 Days",
	"Leh Ladakh Road Trip — 8 Days",
	"Shimla Family Break — 4 Days",
	"Andaman Islands Escape — 6 Days",
	"Singapore Family Fun — 5 Days",
	"Rajasthan Heritage Trail — 7 Days"
];
var STATUS_CYCLE = [
	"Draft",
	"Sent",
	"Accepted",
	"Sent",
	"Viewed",
	"Rejected",
	"Sent",
	"Accepted",
	"Expired",
	"Viewed",
	"Draft",
	"Sent",
	"Accepted",
	"Sent",
	"Rejected",
	"Viewed",
	"Accepted",
	"Sent",
	"Draft",
	"Expired",
	"Accepted",
	"Viewed",
	"Sent",
	"Rejected",
	"Accepted",
	"Sent",
	"Viewed",
	"Draft"
];
var INCLUSIONS = [
	"Accommodation on twin-sharing basis",
	"Daily breakfast & dinner at hotel",
	"All transfers & sightseeing by private car",
	"Assistance on arrival by our representative",
	"All applicable taxes & toll parking"
];
var EXCLUSIONS = [
	"Airfare / train fare unless specified",
	"Lunch, personal expenses & tips",
	"Entry tickets not mentioned in itinerary",
	"Anything not listed under inclusions"
];
var BASE_ITEM_LIB = [
	{
		desc: "Hotel — Deluxe Room (per night)",
		hsn: "996311",
		qty: 3,
		unit: "Night",
		rate: 4500,
		discount: 5,
		tax: 12
	},
	{
		desc: "Airport Transfers — Private Sedan",
		hsn: "996412",
		qty: 2,
		unit: "Trip",
		rate: 2200,
		discount: 0,
		tax: 5
	},
	{
		desc: "Sightseeing & Activities",
		hsn: "998551",
		qty: 1,
		unit: "Pax",
		rate: 6800,
		discount: 10,
		tax: 18
	},
	{
		desc: "Travel Insurance (per traveller)",
		hsn: "997133",
		qty: 2,
		unit: "Pax",
		rate: 950,
		discount: 0,
		tax: 18
	}
];
function mkItems(seed) {
	const count = 2 + seed % 3;
	return BASE_ITEM_LIB.slice(0, count).map((it, i) => ({
		...it,
		id: i + 1,
		qty: it.qty + seed % 2,
		rate: it.rate + seed % 5 * 250
	}));
}
function mkActivity(status, date, validUntil, salesperson) {
	const items = [{
		title: "Quotation created",
		time: `${fmtDate(date)}, 10:15 AM`,
		description: `Drafted by ${salesperson}`,
		tone: "blue"
	}];
	if (status !== "Draft") items.push({
		title: "Sent to client",
		time: `${fmtDate(date)}, 12:40 PM`,
		description: "Shared on WhatsApp & email",
		tone: "violet"
	});
	if (status === "Viewed" || status === "Accepted" || status === "Rejected") items.push({
		title: "Client viewed quotation",
		time: `${fmtDate(date)}, 03:05 PM`,
		tone: "orange"
	});
	if (status === "Accepted") items.push({
		title: "Quotation accepted",
		time: `${fmtDate(date)}, 06:20 PM`,
		description: "Advance payment link shared",
		tone: "green"
	});
	if (status === "Rejected") items.push({
		title: "Quotation rejected",
		time: `${fmtDate(date)}, 05:10 PM`,
		description: "Client selected another vendor",
		tone: "red"
	});
	if (status === "Expired") items.push({
		title: "Quotation expired",
		time: fmtDate(validUntil),
		tone: "red"
	});
	return items;
}
LEADS.slice(0, 28).map((l, i) => {
	const dest = DESTS$1[i % DESTS$1.length] ?? "Manali";
	const status = STATUS_CYCLE[i % STATUS_CYCLE.length] ?? "Draft";
	const salesperson = STAFF[(i + 1) % STAFF.length] ?? "Rahul Sharma";
	const date = `2026-${String(10 + Math.floor(i / 12)).padStart(2, "0")}-${String(2 + i % 26).padStart(2, "0")}`;
	const validUntil = `2026-12-${String(5 + i % 20).padStart(2, "0")}`;
	const advancePct = 50;
	const items = mkItems(i);
	return {
		id: i + 1,
		no: `QT-${String(1001 + i).slice(-4)}`,
		subject: SUBJECTS[i % SUBJECTS.length] ?? "Travel Package",
		client: l.name,
		company: i % 3 === 0 ? `${l.name.split(" ")[1] ?? "Enterprises"} Pvt. Ltd.` : "Individual Booking",
		phone: l.phone,
		email: l.email,
		dest,
		salesperson,
		pax: l.pax + 1,
		status,
		date,
		validUntil,
		items,
		inclusions: INCLUSIONS.slice(0, 4 + i % 2),
		exclusions: EXCLUSIONS.slice(0, 3 + i % 2),
		terms: "50% advance to confirm booking; balance before departure. Cancellation as per company policy. Rates subject to availability at the time of booking.",
		notes: i % 2 === 0 ? "Client requested a vegetarian meal plan and early check-in." : "",
		advancePct,
		activity: mkActivity(status, date, validUntil, salesperson),
		...status === "Accepted" ? { convertedTo: "" } : {}
	};
});
var $$splitComponentImporter$21 = () => import("./reports-Dd-GwIda.mjs");
var Route$22 = createFileRoute("/reports")({ component: lazyRouteComponent($$splitComponentImporter$21, "component") });
var $$splitComponentImporter$20 = () => import("./settings-C2e32f6X.mjs");
var Route$21 = createFileRoute("/settings")({
	head: () => meta("Settings", "Configure notifications, invoicing, attendance, roles, lead statuses, company and security."),
	component: lazyRouteComponent($$splitComponentImporter$20, "component")
});
var $$splitComponentImporter$19 = () => import("./signup-Dw12KS5B.mjs");
var Route$20 = createFileRoute("/signup")({
	head: () => ({
		title: "Create your workspace — Trevion",
		meta: [{
			name: "description",
			content: "Create a Trevion workspace for your travel agency. 14 days free, no card."
		}]
	}),
	component: lazyRouteComponent($$splitComponentImporter$19, "component")
});
var $$splitComponentImporter$18 = () => import("./superadmin-aowNP_us.mjs");
var Route$19 = createFileRoute("/superadmin")({
	head: () => meta("Platform Admin", "Super admin console for managing Travel CRM customer workspaces."),
	component: lazyRouteComponent($$splitComponentImporter$18, "component")
});
var $$splitComponentImporter$17 = () => import("./tags-7U7Y-sMA.mjs");
var Route$18 = createFileRoute("/tags")({
	head: () => meta("Tags Management", "Manage tags across leads, contacts, companies and packages."),
	component: lazyRouteComponent($$splitComponentImporter$17, "component")
});
var $$splitComponentImporter$16 = () => import("./tasks-D1n6b0hM.mjs");
var Route$17 = createFileRoute("/tasks")({
	head: () => meta("Tasks & Notes", "To-do list, sticky notes and bookmarks for your team."),
	component: lazyRouteComponent($$splitComponentImporter$16, "component")
});
var $$splitComponentImporter$15 = () => import("./tools-KpScsVb9.mjs");
var Route$16 = createFileRoute("/tools")({
	head: () => meta("Tools", "Connect Google Workspace, Microsoft 365 and custom SMTP email accounts."),
	component: lazyRouteComponent($$splitComponentImporter$15, "component")
});
var $$splitComponentImporter$14 = () => import("./track-location-DLugFK3l.mjs");
var Route$15 = createFileRoute("/track-location")({
	head: () => meta("Track Location", "Live field-staff tracking with last known location, ping history and route timeline."),
	component: lazyRouteComponent($$splitComponentImporter$14, "component")
});
var CYCLE = [
	"On field",
	"On field",
	"Office",
	"Offline",
	"On field",
	"Office",
	"On field",
	"Offline",
	"Office",
	"On field",
	"On field",
	"Office"
];
var PLACES = [
	"Sector 17, Chandigarh",
	"MG Road, Bengaluru",
	"Connaught Place, Delhi",
	"Bandra West, Mumbai",
	"Banjara Hills, Hyderabad",
	"Park Street, Kolkata",
	"Marine Drive, Kochi",
	"C.G. Road, Ahmedabad",
	"Civil Lines, Jaipur",
	"Anna Salai, Chennai",
	"Koregaon Park, Pune",
	"Salt Lake, Kolkata"
];
STAFF.slice(0, 12).map((name, i) => {
	const status = CYCLE[i % CYCLE.length];
	return {
		id: i + 1,
		name,
		status,
		location: status === "Offline" ? "— last seen " + PLACES[i % PLACES.length] : PLACES[i % PLACES.length],
		ping: status === "Offline" ? `${3 + i % 4} hrs ago` : status === "Office" ? "3 min ago" : `${1 + i % 5} min ago`,
		battery: status === "Offline" ? 8 + i % 10 : 40 + i * 7 % 55,
		accuracy: status === "Offline" ? "Low GPS" : status === "Office" ? "±12 m" : "±6 m",
		x: 12 + i * 7 % 76,
		y: 14 + i * 11 % 68
	};
});
var $$splitComponentImporter$13 = () => import("./vouchers-DJ1uM7ZO.mjs");
var Route$14 = createFileRoute("/vouchers")({
	head: () => meta("Vouchers", "Issue hotel and travel vouchers, record payments and settle balances."),
	component: lazyRouteComponent($$splitComponentImporter$13, "component")
});
var $$splitComponentImporter$12 = () => import("./workflows-CvrVeZQW.mjs");
var Route$13 = createFileRoute("/workflows")({
	head: () => meta("Workflows & Automation", "Design lead-to-cash automations on a visual canvas: new leads, quotations, WhatsApp, email, payments and AI-assisted follow-ups."),
	component: lazyRouteComponent($$splitComponentImporter$12, "component")
});
var $$splitComponentImporter$11 = () => import("./attendance.calendar-CsbfJ3X2.mjs");
var Route$12 = createFileRoute("/attendance/calendar")({
	head: () => meta("Attendance Calendar", "Month view of daily attendance, check-in/out and status for every employee."),
	component: lazyRouteComponent($$splitComponentImporter$11, "component")
});
var $$splitComponentImporter$10 = () => import("./attendance.leaves-O_BnUXKn.mjs");
var Route$11 = createFileRoute("/attendance/leaves")({
	head: () => meta("Leave Management", "Review, approve, reject and track employee leave requests."),
	component: lazyRouteComponent($$splitComponentImporter$10, "component")
});
var $$splitComponentImporter$9 = () => import("./attendance.records-C3cpW4jU.mjs");
var Route$10 = createFileRoute("/attendance/records")({
	head: () => meta("Attendance Records", "Matrix of monthly attendance status for every employee."),
	component: lazyRouteComponent($$splitComponentImporter$9, "component")
});
var $$splitComponentImporter$8 = () => import("./reports.index-CJecNQ_7.mjs");
var Route$9 = createFileRoute("/reports/")({
	head: () => meta("Reports", "Lead, sales, call, booking revenue, destination and staff performance reports."),
	component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
var $$splitComponentImporter$7 = () => import("./staff.flow-chart-6IsbWowG.mjs");
var Route$8 = createFileRoute("/staff/flow-chart")({
	head: () => meta("Flow Chart", "Organisation hierarchy of admins, team leaders and sales executives."),
	component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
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
var $$splitComponentImporter$6 = () => import("./staff.sales-executive-Coq1xPgu.mjs");
var Route$7 = createFileRoute("/staff/sales-executive")({
	head: () => meta("Sales Executive", "Manage sales executives, credentials and granular system permissions."),
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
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
var $$splitComponentImporter$5 = () => import("./superadmin.login-DAZZsx5B.mjs");
var Route$6 = createFileRoute("/superadmin/login")({
	head: () => ({
		title: "Super Admin Sign in — Trevion Platform",
		meta: [{
			name: "description",
			content: "Sign in to the Travel CRM platform super admin console."
		}]
	}),
	component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
var $$splitComponentImporter$4 = () => import("./whatsapp.automated-chats-7vAk_u9M.mjs");
var Route$5 = createFileRoute("/whatsapp/automated-chats")({
	head: () => meta("Automated Chats", "Build no-code WhatsApp chat flows that qualify leads automatically."),
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("./whatsapp.automation-6SRtn20P.mjs");
var Route$4 = createFileRoute("/whatsapp/automation")({
	head: () => meta("WhatsApp Automation", "Configure incoming-lead, meeting, status and payment-based WhatsApp automations, rule builder and drip sequences."),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("./whatsapp.chats-BZvkJC8z.mjs");
var Route$3 = createFileRoute("/whatsapp/chats")({
	head: () => meta("WhatsApp Chats", "Two-way WhatsApp inbox with conversation filters, message threads, quick replies and lead context."),
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./whatsapp.marketing-BYIpN1xT.mjs");
var Route$2 = createFileRoute("/whatsapp/marketing")({
	head: () => meta("WhatsApp Marketing", "Broadcast WhatsApp campaigns to leads, track delivery, reads, replies and failures."),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./whatsapp.templates-CyviAy5W.mjs");
var Route$1 = createFileRoute("/whatsapp/templates")({
	head: () => meta("WhatsApp Templates", "Manage approved WhatsApp message templates for marketing, utility, authentication, follow-ups and reminders."),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var IndexRoute = Route$52.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$53
});
var AboutCompanyRoute = Route$51.update({
	id: "/about-company",
	path: "/about-company",
	getParentRoute: () => Route$53
});
var AcademyRoute = Route$50.update({
	id: "/academy",
	path: "/academy",
	getParentRoute: () => Route$53
});
var AdminRoute = Route$49.update({
	id: "/admin",
	path: "/admin",
	getParentRoute: () => Route$53
});
var AssetsRoute = Route$48.update({
	id: "/assets",
	path: "/assets",
	getParentRoute: () => Route$53
});
var AutodialerRoute = Route$47.update({
	id: "/autodialer",
	path: "/autodialer",
	getParentRoute: () => Route$53
});
var BillingRoute = Route$46.update({
	id: "/billing",
	path: "/billing",
	getParentRoute: () => Route$53
});
var BookingsRoute = Route$45.update({
	id: "/bookings",
	path: "/bookings",
	getParentRoute: () => Route$53
});
var BuilderRoute = Route$44.update({
	id: "/builder",
	path: "/builder",
	getParentRoute: () => Route$53
});
var CalendarRoute = Route$43.update({
	id: "/calendar",
	path: "/calendar",
	getParentRoute: () => Route$53
});
var ColdDataRoute = Route$42.update({
	id: "/cold-data",
	path: "/cold-data",
	getParentRoute: () => Route$53
});
var CompaniesRoute = Route$41.update({
	id: "/companies",
	path: "/companies",
	getParentRoute: () => Route$53
});
var ContactsRoute = Route$40.update({
	id: "/contacts",
	path: "/contacts",
	getParentRoute: () => Route$53
});
var DeadlinesRoute = Route$39.update({
	id: "/deadlines",
	path: "/deadlines",
	getParentRoute: () => Route$53
});
var EmailMarketingRoute = Route$38.update({
	id: "/email-marketing",
	path: "/email-marketing",
	getParentRoute: () => Route$53
});
var EmailTemplatesRoute = Route$37.update({
	id: "/email-templates",
	path: "/email-templates",
	getParentRoute: () => Route$53
});
var FacebookAdsRoute = Route$36.update({
	id: "/facebook-ads",
	path: "/facebook-ads",
	getParentRoute: () => Route$53
});
var FollowUpsRoute = Route$54.update({
	id: "/follow-ups",
	path: "/follow-ups",
	getParentRoute: () => Route$53
});
var IntegrationsRoute = Route$35.update({
	id: "/integrations",
	path: "/integrations",
	getParentRoute: () => Route$53
});
var InvoicesRoute = Route$34.update({
	id: "/invoices",
	path: "/invoices",
	getParentRoute: () => Route$53
});
var ItinerariesRoute = Route$33.update({
	id: "/itineraries",
	path: "/itineraries",
	getParentRoute: () => Route$53
});
var LandingRoute = Route$1$57.update({
	id: "/landing",
	path: "/landing",
	getParentRoute: () => Route$53
});
var LiveOperationsRoute = Route$32.update({
	id: "/live-operations",
	path: "/live-operations",
	getParentRoute: () => Route$53
});
var LoginRoute = Route$31.update({
	id: "/login",
	path: "/login",
	getParentRoute: () => Route$53
});
var LostLeadsRoute = Route$30.update({
	id: "/lost-leads",
	path: "/lost-leads",
	getParentRoute: () => Route$53
});
var MailboxRoute = Route$29.update({
	id: "/mailbox",
	path: "/mailbox",
	getParentRoute: () => Route$53
});
var MasterListingsRoute = Route$28.update({
	id: "/master-listings",
	path: "/master-listings",
	getParentRoute: () => Route$53
});
var MeetingsRoute = Route$27.update({
	id: "/meetings",
	path: "/meetings",
	getParentRoute: () => Route$53
});
var NotificationsRoute = Route$26.update({
	id: "/notifications",
	path: "/notifications",
	getParentRoute: () => Route$53
});
var PackagesRoute = Route$25.update({
	id: "/packages",
	path: "/packages",
	getParentRoute: () => Route$53
});
var ProfileRoute = Route$24.update({
	id: "/profile",
	path: "/profile",
	getParentRoute: () => Route$53
});
var QuotationsRoute = Route$23.update({
	id: "/quotations",
	path: "/quotations",
	getParentRoute: () => Route$53
});
var ReportsRoute = Route$22.update({
	id: "/reports",
	path: "/reports",
	getParentRoute: () => Route$53
});
var SettingsRoute = Route$21.update({
	id: "/settings",
	path: "/settings",
	getParentRoute: () => Route$53
});
var SignupRoute = Route$20.update({
	id: "/signup",
	path: "/signup",
	getParentRoute: () => Route$53
});
var SuperadminRoute = Route$19.update({
	id: "/superadmin",
	path: "/superadmin",
	getParentRoute: () => Route$53
});
var TagsRoute = Route$18.update({
	id: "/tags",
	path: "/tags",
	getParentRoute: () => Route$53
});
var TasksRoute = Route$17.update({
	id: "/tasks",
	path: "/tasks",
	getParentRoute: () => Route$53
});
var ToolsRoute = Route$16.update({
	id: "/tools",
	path: "/tools",
	getParentRoute: () => Route$53
});
var TrackLocationRoute = Route$15.update({
	id: "/track-location",
	path: "/track-location",
	getParentRoute: () => Route$53
});
var VouchersRoute = Route$14.update({
	id: "/vouchers",
	path: "/vouchers",
	getParentRoute: () => Route$53
});
var WorkflowsRoute = Route$13.update({
	id: "/workflows",
	path: "/workflows",
	getParentRoute: () => Route$53
});
var AttendanceCalendarRoute = Route$12.update({
	id: "/attendance/calendar",
	path: "/attendance/calendar",
	getParentRoute: () => Route$53
});
var AttendanceLeavesRoute = Route$11.update({
	id: "/attendance/leaves",
	path: "/attendance/leaves",
	getParentRoute: () => Route$53
});
var AttendanceRecordsRoute = Route$10.update({
	id: "/attendance/records",
	path: "/attendance/records",
	getParentRoute: () => Route$53
});
var LeadsIndexRoute = Route$1$1.update({
	id: "/leads/",
	path: "/leads/",
	getParentRoute: () => Route$53
});
var LeadsIdRoute = Route$1$55.update({
	id: "/leads/$id",
	path: "/leads/$id",
	getParentRoute: () => Route$53
});
var ReportsIndexRoute = Route$9.update({
	id: "/",
	path: "/",
	getParentRoute: () => ReportsRoute
});
var ReportsCategoryRoute = Route$56.update({
	id: "/$category",
	path: "/$category",
	getParentRoute: () => ReportsRoute
});
var StaffFlowChartRoute = Route$8.update({
	id: "/staff/flow-chart",
	path: "/staff/flow-chart",
	getParentRoute: () => Route$53
});
var StaffSalesExecutiveRoute = Route$7.update({
	id: "/staff/sales-executive",
	path: "/staff/sales-executive",
	getParentRoute: () => Route$53
});
var SuperadminLoginRoute = Route$6.update({
	id: "/login",
	path: "/login",
	getParentRoute: () => SuperadminRoute
});
var WhatsappAutomatedChatsRoute = Route$5.update({
	id: "/whatsapp/automated-chats",
	path: "/whatsapp/automated-chats",
	getParentRoute: () => Route$53
});
var WhatsappAutomationRoute = Route$4.update({
	id: "/whatsapp/automation",
	path: "/whatsapp/automation",
	getParentRoute: () => Route$53
});
var WhatsappChatsRoute = Route$3.update({
	id: "/whatsapp/chats",
	path: "/whatsapp/chats",
	getParentRoute: () => Route$53
});
var WhatsappMarketingRoute = Route$2.update({
	id: "/whatsapp/marketing",
	path: "/whatsapp/marketing",
	getParentRoute: () => Route$53
});
var WhatsappTemplatesRoute = Route$1.update({
	id: "/whatsapp/templates",
	path: "/whatsapp/templates",
	getParentRoute: () => Route$53
});
var FOrgSlugFormSlugRoute = Route.update({
	id: "/f/$orgSlug/$formSlug",
	path: "/f/$orgSlug/$formSlug",
	getParentRoute: () => Route$53
});
var WOrgSlugPageSlugRoute = Route$55.update({
	id: "/w/$orgSlug/$pageSlug",
	path: "/w/$orgSlug/$pageSlug",
	getParentRoute: () => Route$53
});
var ReportsRouteChildren = {
	ReportsCategoryRoute,
	ReportsIndexRoute
};
var ReportsRouteWithChildren = ReportsRoute._addFileChildren(ReportsRouteChildren);
var SuperadminRouteChildren = { SuperadminLoginRoute };
var rootRouteChildren = {
	IndexRoute,
	AboutCompanyRoute,
	AcademyRoute,
	AdminRoute,
	AssetsRoute,
	AutodialerRoute,
	BillingRoute,
	BookingsRoute,
	BuilderRoute,
	CalendarRoute,
	ColdDataRoute,
	CompaniesRoute,
	ContactsRoute,
	DeadlinesRoute,
	EmailMarketingRoute,
	EmailTemplatesRoute,
	FacebookAdsRoute,
	FollowUpsRoute,
	IntegrationsRoute,
	InvoicesRoute,
	ItinerariesRoute,
	LandingRoute,
	LiveOperationsRoute,
	LoginRoute,
	LostLeadsRoute,
	MailboxRoute,
	MasterListingsRoute,
	MeetingsRoute,
	NotificationsRoute,
	PackagesRoute,
	ProfileRoute,
	QuotationsRoute,
	ReportsRoute: ReportsRouteWithChildren,
	SettingsRoute,
	SignupRoute,
	SuperadminRoute: SuperadminRoute._addFileChildren(SuperadminRouteChildren),
	TagsRoute,
	TasksRoute,
	ToolsRoute,
	TrackLocationRoute,
	VouchersRoute,
	WorkflowsRoute,
	AttendanceCalendarRoute,
	AttendanceLeavesRoute,
	AttendanceRecordsRoute,
	LeadsIdRoute,
	StaffFlowChartRoute,
	StaffSalesExecutiveRoute,
	WhatsappAutomatedChatsRoute,
	WhatsappAutomationRoute,
	WhatsappChatsRoute,
	WhatsappMarketingRoute,
	WhatsappTemplatesRoute,
	LeadsIndexRoute,
	FOrgSlugFormSlugRoute,
	WOrgSlugPageSlugRoute
};
var routeTree = Route$53._addFileChildren(rootRouteChildren)._addFileTypes();
var getRouter = () => {
	const queryClient = new QueryClient();
	return createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { getRouter };
