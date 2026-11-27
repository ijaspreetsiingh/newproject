import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Dt as useUpdateAcademyProgress, t as useAcademyCourses } from "./hooks-BX3CM8Hn.mjs";
import { Fn as CircleCheck, Nn as CirclePlay, ct as Play } from "../_libs/lucide-react.mjs";
import { S as Pill, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { t as Switch } from "./switch-CvziVj_V.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/academy-CAIadmpK.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CATEGORIES = [
	"Leads",
	"WhatsApp",
	"Bookings",
	"Invoices",
	"Settings",
	"Reports"
];
var VIDEOS = [
	{
		id: "v1",
		title: "Lead Capture & Auto-Assign",
		desc: "Learn how leads flow from Meta, WhatsApp and website forms into the CRM and get auto-assigned to your team.",
		duration: "06:24",
		category: "Leads",
		chapters: [
			"Overview of lead sources",
			"Setting up auto-assign rules",
			"Round-robin vs manual assignment",
			"Verifying the assignment log"
		]
	},
	{
		id: "v2",
		title: "Lead Status & Pipeline Management",
		desc: "Configure lead statuses and move leads through your sales pipeline with confidence.",
		duration: "08:10",
		category: "Leads",
		chapters: [
			"Default statuses",
			"Custom status colours",
			"Bulk status updates",
			"Pipeline reporting"
		]
	},
	{
		id: "v3",
		title: "WhatsApp Templates & Automation",
		desc: "Create approved template messages and trigger them automatically on status changes.",
		duration: "09:42",
		category: "WhatsApp",
		chapters: [
			"Connecting WhatsApp Business",
			"Creating a template",
			"Automation triggers",
			"Reading delivery reports"
		]
	},
	{
		id: "v4",
		title: "WhatsApp Inbox & Quick Replies",
		desc: "Manage client conversations, use quick replies and never miss a WhatsApp enquiry.",
		duration: "05:58",
		category: "WhatsApp",
		chapters: [
			"The shared inbox",
			"Quick reply library",
			"Assigning chats",
			"Closing conversations"
		]
	},
	{
		id: "v5",
		title: "Creating a Tour Booking",
		desc: "Convert a qualified lead into a confirmed tour booking with passengers and itinerary.",
		duration: "11:05",
		category: "Bookings",
		chapters: [
			"Booking form walkthrough",
			"Adding passengers",
			"Attaching itineraries",
			"Confirming a booking"
		]
	},
	{
		id: "v6",
		title: "Vouchers & Travel Documents",
		desc: "Generate hotel, cab and activity vouchers from a confirmed booking in a few clicks.",
		duration: "07:16",
		category: "Bookings",
		chapters: [
			"Voucher types",
			"Generating a hotel voucher",
			"Sharing with the client",
			"Downloading as PDF"
		]
	},
	{
		id: "v7",
		title: "Raising Invoices & Payments",
		desc: "Create GST invoices, record part payments and track outstanding balances.",
		duration: "10:30",
		category: "Invoices",
		chapters: [
			"Invoice settings",
			"Creating an invoice",
			"Recording a payment",
			"Outstanding report"
		]
	},
	{
		id: "v8",
		title: "Quotations & Approvals",
		desc: "Build branded quotations, send for approval and convert into bookings.",
		duration: "08:47",
		category: "Invoices",
		chapters: [
			"Quotation builder",
			"Applying discounts",
			"Approval workflow",
			"Converting to booking"
		]
	},
	{
		id: "v9",
		title: "Notification & Tone Setup",
		desc: "Configure popup, app and sound notifications with the right tone for every CRM event.",
		duration: "04:52",
		category: "Settings",
		chapters: [
			"Notification channels",
			"Choosing tones",
			"Select all behaviour",
			"Global test notification"
		]
	},
	{
		id: "v10",
		title: "Roles, Permissions & Attendance",
		desc: "Set up role labels, working hours, week-offs and geo-fence attendance rules.",
		duration: "09:20",
		category: "Settings",
		chapters: [
			"Role labels",
			"Working hours",
			"Week-off days",
			"Geo-fence attendance"
		]
	},
	{
		id: "v11",
		title: "Admin Insights Dashboard",
		desc: "Read the dashboards to understand lead sources, conversion and team performance.",
		duration: "12:08",
		category: "Reports",
		chapters: [
			"My Insights",
			"Company Insights",
			"Source breakdown",
			"Call analytics"
		]
	},
	{
		id: "v12",
		title: "Exporting Reports",
		desc: "Export lead, booking and invoice reports to Excel and schedule recurring emails.",
		duration: "06:36",
		category: "Reports",
		chapters: [
			"Report builder",
			"Applying filters",
			"Exporting to Excel",
			"Scheduling email reports"
		]
	}
];
var GRADIENTS = {
	Leads: {
		from: "#2563EB",
		to: "#7C3AED"
	},
	WhatsApp: {
		from: "#16A34A",
		to: "#059669"
	},
	Bookings: {
		from: "#F59E0B",
		to: "#EA580C"
	},
	Invoices: {
		from: "#0EA5E9",
		to: "#2563EB"
	},
	Settings: {
		from: "#64748B",
		to: "#334155"
	},
	Reports: {
		from: "#7C3AED",
		to: "#DB2777"
	}
};
var FALLBACK = {
	from: "#2563EB",
	to: "#1E40AF"
};
function Academy() {
	const [category, setCategory] = (0, import_react.useState)("All");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const coursesQuery = useAcademyCourses();
	const updateProgress = useUpdateAcademyProgress();
	const demoSeeds = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_API_URL": "https://api.ci.invalid/api/v1"
	}["VITE_DEMO_SEED_DATA"] === "true";
	const videos = coursesQuery.isSuccess ? coursesQuery.data.items.map((course) => ({
		id: course.id,
		title: course.title,
		desc: course.description,
		duration: course.duration,
		category: course.category,
		chapters: course.chapters,
		...course.videoUrl ? { videoUrl: course.videoUrl } : {},
		progress: course.progress
	})) : demoSeeds && !coursesQuery.isError ? VIDEOS : [];
	const total = videos.length;
	const done = videos.filter((video) => (video.progress ?? 0) >= 100).length;
	const pct = total ? Math.round(done / total * 100) : 0;
	const list = videos.filter((v) => category === "All" || v.category === category);
	const markComplete = async (v) => {
		if (!v.videoUrl) {
			toast.error("This course has no video uploaded yet, so it cannot be marked complete.");
			return;
		}
		try {
			await updateProgress.mutateAsync({
				courseId: v.id,
				percent: 100
			});
			toast.success(`"${v.title}" marked as completed`);
			setSelected((current) => current?.id === v.id ? {
				...current,
				progress: 100
			} : current);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save course progress");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Trevion Academy",
			subtitle: "Learn the CRM at your own pace with short video tutorials."
		}),
		coursesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading courses and your saved progress…"
		}),
		coursesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load academy courses: ", coursesQuery.error instanceof Error ? coursesQuery.error.message : "Please try again."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			title: "Your Progress",
			className: "mb-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-3xl font-bold text-foreground",
					children: [pct, "%"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Overall completion"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-bold text-foreground",
						children: done
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Videos completed"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-bold text-foreground",
						children: total
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Total videos"
					})] })]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 h-2 w-full overflow-hidden rounded-full bg-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-2 rounded-full bg-primary transition-all",
					style: { width: `${pct}%` }
				})
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mb-4 flex flex-wrap gap-2",
			children: ["All", ...CATEGORIES].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => setCategory(c),
				className: cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", category === c ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"),
				children: c
			}, c))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
			children: list.map((v) => {
				const g = GRADIENTS[v.category] ?? FALLBACK;
				const isDone = (v.progress ?? 0) >= 100;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "button",
					tabIndex: 0,
					onClick: () => setSelected(v),
					className: "group cursor-pointer overflow-hidden rounded-[18px] border border-border/80 bg-card text-left shadow-card transition-shadow hover:shadow-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative grid aspect-video w-full place-items-center",
						style: { backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})` },
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-12 w-12 text-white/90 transition-transform group-hover:scale-110" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute bottom-2 right-2 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-medium text-white",
								children: v.duration
							}),
							isDone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3 w-3" }), "Completed"]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "line-clamp-2 text-sm font-semibold text-foreground",
							children: v.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center justify-between",
							onClick: (e) => e.stopPropagation(),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "blue",
								children: v.category
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-2 text-[11px] font-medium text-muted-foreground",
								children: ["Completed", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									disabled: !v.videoUrl || updateProgress.isPending,
									checked: isDone,
									onCheckedChange: () => void markComplete(v)
								})]
							})]
						})]
					})]
				}, v.id);
			})
		}),
		!coursesQuery.isLoading && !coursesQuery.isError && list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground",
			children: "No courses are available in this category yet. A company administrator can publish training courses from the Academy API."
		}),
		selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerModal, {
			video: selected,
			done: (selected.progress ?? 0) >= 100,
			onClose: () => setSelected(null),
			onComplete: () => void markComplete(selected)
		})
	] });
}
function PlayerModal({ video, done, onClose, onComplete }) {
	const [chapter, setChapter] = (0, import_react.useState)(0);
	const g = GRADIENTS[video.category] ?? FALLBACK;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open: true,
		onOpenChange: (o) => {
			if (!o) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: video.title }) }),
				video.videoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
					src: video.videoUrl,
					controls: true,
					playsInline: true,
					onEnded: onComplete,
					className: "aspect-video w-full rounded-lg bg-black",
					"aria-label": video.title
				}, video.videoUrl) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative grid aspect-video w-full place-items-center overflow-hidden rounded-lg p-8 text-center text-white",
					style: { backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})` },
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-12 w-12" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 max-w-sm text-sm",
						children: "Training content is not uploaded yet. Ask your company administrator to add the course video."
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: video.desc
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
					children: "Chapters"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1",
					children: video.chapters.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => {
							setChapter(i);
							toast(video.videoUrl ? `Selected chapter: ${c}` : "A video must be uploaded before chapters can be played.");
						},
						className: cn("flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors", chapter === i ? "border-primary bg-info-soft text-primary" : "hover:bg-accent"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3.5 w-3.5 shrink-0" }), c]
					}, c))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: onClose,
						children: "Close"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: done || !video.videoUrl,
						onClick: onComplete,
						children: done ? "Completed" : "Mark as Completed"
					})]
				})
			]
		})
	});
}
//#endregion
export { Academy as component };
