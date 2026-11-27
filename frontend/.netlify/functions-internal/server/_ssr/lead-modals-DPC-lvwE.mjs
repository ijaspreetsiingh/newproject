import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { At as Mic, Kn as CalendarPlus, L as Sparkles, Mt as MessageCircle, Rt as Mail, _ as UserCheck, gt as PhoneCall, mn as FileSpreadsheet, q as Send, v as Upload } from "../_libs/lucide-react.mjs";
import { F as Stepper, S as Pill, b as NativeSelect } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { i as SOURCES, o as STATUSES, r as LEADS, t as DESTS } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { a as whatsappWebUrl, n as mailtoUrl, r as sendInCrmWhatsApp, t as logOutboundActivity } from "./messaging-BDKULwJE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/lead-modals-DPC-lvwE.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Lbl({ label, children, full }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: cn("block", full && "sm:col-span-2"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
function UpdateStatusModal({ trigger, name, current = "New", onStatus }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [fu, setFu] = (0, import_react.useState)(false);
	const [lost, setLost] = (0, import_react.useState)(false);
	const [status, setStatus] = (0, import_react.useState)(current);
	const [text, setText] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Update Lead Status — ", name] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Status",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: status,
								onChange: setStatus,
								options: STATUSES
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Comment"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									value: text,
									onChange: (e) => setText(e.target.value),
									rows: 3,
									placeholder: "Add a remark...",
									className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 pr-10 text-sm outline-none"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setText((t) => t + (t ? " " : "") + "Client asked to call back tomorrow evening.");
										toast.success("Voice-to-text captured");
									},
									className: "absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "h-3.5 w-3.5" })
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: fu,
								onChange: (e) => setFu(e.target.checked),
								className: "h-4 w-4 accent-primary"
							}), "Schedule Follow Up"]
						}),
						fu && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
								label: "Follow Up Title",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									placeholder: "e.g. Share Manali itinerary"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
								label: "Follow Up Date & Time",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "datetime-local",
									className: inputCls
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: lost,
								onChange: (e) => setLost(e.target.checked),
								className: "h-4 w-4 accent-primary"
							}), "Mark as Lost Lead"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-semibold text-muted-foreground",
							children: "Lead History"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 border-l-2 border-primary/30 pl-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "No Answer" }), " · 04 Nov 2026, 11:20 AM — Call not picked"] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Call Back" }), " · 03 Nov 2026, 05:10 PM — Asked for Manali package details"] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "New" }), " · 02 Nov 2026, 09:02 AM — Lead created via WhatsApp"] })
							]
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: async () => {
							const next = lost ? "Not Interested" : status;
							try {
								await onStatus?.(next, text);
								setOpen(false);
								toast.success(`Status updated to ${next}`);
							} catch (error) {
								toast.error(error instanceof Error ? error.message : "Could not update lead status");
							}
						},
						children: "Update Status"
					})]
				})
			]
		})]
	});
}
function MeetingModal({ trigger, leadName, onScheduled }) {
	const staffOptions = useStaffOptions();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [title, setTitle] = (0, import_react.useState)(leadName ? `Package Discussion - ${leadName}` : "");
	const [at, setAt] = (0, import_react.useState)("");
	const [agenda, setAgenda] = (0, import_react.useState)("");
	const [host, setHost] = (0, import_react.useState)("Unassigned");
	const [sendMail, setSendMail] = (0, import_react.useState)(false);
	const [sendWa, setSendWa] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Schedule Meeting" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Meeting Host",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								options: staffOptions,
								value: host,
								onChange: setHost
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Title",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: title,
								onChange: (e) => setTitle(e.target.value),
								placeholder: "e.g. Site visit / itinerary walkthrough"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Description",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								className: cn(inputCls, "h-auto py-2"),
								placeholder: "Agenda...",
								value: agenda,
								onChange: (event) => setAgenda(event.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Scheduled At",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "datetime-local",
								className: inputCls,
								value: at,
								onChange: (e) => setAt(e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: sendMail,
									onChange: (event) => setSendMail(event.target.checked),
									className: "h-4 w-4 accent-primary"
								}), "Send Mail"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: sendWa,
									onChange: (event) => setSendWa(event.target.checked),
									className: "h-4 w-4 accent-primary"
								}), "Send on WhatsApp"]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setOpen(false),
							children: "Cancel"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "The meeting is saved to the CRM calendar. Tick the boxes to open a pre-filled WhatsApp or email invitation after saving."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: async () => {
								if (!title.trim() || !at) {
									toast.error("Meeting title and date/time are required");
									return;
								}
								try {
									await onScheduled?.(title.trim(), at, agenda.trim(), host, {
										sendMail,
										sendWa
									});
									setOpen(false);
								} catch (error) {
									toast.error(error instanceof Error ? error.message : "Could not schedule the meeting");
								}
							},
							children: "Create Meeting"
						})
					]
				})
			]
		})]
	});
}
var HOTELS = [
	"3 Star",
	"4 Star",
	"5 Star",
	"Premium Resort",
	"Homestay"
];
var MEALS = [
	"Room Only",
	"Breakfast Only",
	"MAP (Breakfast + Dinner)",
	"AP (All Meals)"
];
var VISA = [
	"Not Required",
	"e-Visa",
	"Sticker Visa",
	"In Process",
	"Approved"
];
function AddLeadWizard({ trigger, onCreated }) {
	const staffOptions = useStaffOptions();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [step, setStep] = (0, import_react.useState)(0);
	const [f, setF] = (0, import_react.useState)({
		name: "",
		phone: "",
		email: "",
		source: SOURCES[0] ?? "WhatsApp",
		dest: DESTS[0] ?? "Manali",
		tripType: "FIT",
		travelDate: "",
		pax: 2,
		budget: 45e3,
		hotel: HOTELS[1] ?? "4 Star",
		meals: MEALS[1] ?? "Breakfast Only",
		transfers: true,
		flight: false,
		visa: "Not Required",
		assigned: "Unassigned",
		notes: ""
	});
	const set = (k, v) => setF((p) => ({
		...p,
		[k]: v
	}));
	const steps = [
		"Contact",
		"Trip Requirements",
		"Assignment",
		"Review"
	];
	const reset = () => {
		setStep(0);
		setF((p) => ({
			...p,
			name: "",
			phone: "",
			email: "",
			notes: ""
		}));
	};
	const canNext = step === 0 ? f.name.trim().length > 1 && f.phone.trim().length > 5 : true;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: (o) => {
			setOpen(o);
			if (!o) reset();
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Add New Lead" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stepper, {
					steps,
					current: step
				}),
				step === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Full Name *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: f.name,
								onChange: (e) => set("name", e.target.value),
								placeholder: "e.g. Tushar Mohan"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Phone Number *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: f.phone,
								onChange: (e) => set("phone", e.target.value),
								placeholder: "+91 98xxxxxxxx"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Email",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "email",
								className: inputCls,
								value: f.email,
								onChange: (e) => set("email", e.target.value),
								placeholder: "name@gmail.com"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Source",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.source,
								onChange: (v) => set("source", v),
								options: SOURCES
							})
						})
					]
				}),
				step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Destination",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.dest,
								onChange: (v) => set("dest", v),
								options: DESTS
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Trip Type",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.tripType,
								onChange: (v) => set("tripType", v),
								options: ["FIT", "Group"]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Travel Date",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								className: inputCls,
								value: f.travelDate,
								onChange: (e) => set("travelDate", e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "No. of Travellers (pax)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								className: inputCls,
								value: f.pax,
								onChange: (e) => set("pax", Number(e.target.value))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Budget (₹)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								className: inputCls,
								value: f.budget,
								onChange: (e) => set("budget", Number(e.target.value))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Hotel Category",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.hotel,
								onChange: (v) => set("hotel", v),
								options: HOTELS
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Meals",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.meals,
								onChange: (v) => set("meals", v),
								options: MEALS
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Visa",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.visa,
								onChange: (v) => set("visa", v),
								options: VISA
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-5 sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: f.transfers,
									onChange: (e) => set("transfers", e.target.checked),
									className: "h-4 w-4 accent-primary"
								}), "Airport transfers needed"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: f.flight,
									onChange: (e) => set("flight", e.target.checked),
									className: "h-4 w-4 accent-primary"
								}), "Flight needed"]
							})]
						})
					]
				}),
				step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Assign To",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: f.assigned,
								onChange: (v) => set("assigned", v),
								options: staffOptions
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Priority",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, { options: [
								"Hot",
								"Warm",
								"Cold"
							] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Notes",
							full: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								className: cn(inputCls, "h-auto py-2"),
								value: f.notes,
								onChange: (e) => set("notes", e.target.value),
								placeholder: "Requirements, call preferences, references..."
							})
						})
					]
				}),
				step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground",
									children: (f.name || "NL").split(" ").map((w) => w[0]).slice(0, 2).join("")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold",
									children: f.name || "New Lead"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										f.phone || "—",
										" · ",
										f.email || "no email"
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: f.source
								})
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid gap-3 sm:grid-cols-2",
						children: [
							["Destination", f.dest],
							["Trip Type", f.tripType],
							["Travel Date", f.travelDate || "TBD"],
							["Travellers", `${f.pax} pax`],
							["Budget", `₹${f.budget.toLocaleString("en-IN")}`],
							["Hotel", f.hotel],
							["Meals", f.meals],
							["Visa", f.visa],
							["Transfers", f.transfers ? "Included" : "Not included"],
							["Flight", f.flight ? "Required" : "Not required"],
							["Assigned To", f.assigned]
						].map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-muted p-2.5 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] uppercase tracking-wide text-muted-foreground",
								children: k
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium",
								children: v
							})]
						}, k))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						disabled: step === 0,
						onClick: () => setStep((s) => Math.max(0, s - 1)),
						children: "Back"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => setOpen(false),
							children: "Cancel"
						}), step < steps.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							disabled: !canNext,
							onClick: () => setStep((s) => s + 1),
							children: "Next"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							onClick: () => {
								onCreated?.(f);
								setOpen(false);
								toast.success(`Lead "${f.name}" created and assigned to ${f.assigned}`);
								reset();
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), "Create Lead"]
						})]
					})]
				})
			]
		})]
	});
}
function CallModal({ trigger, leadName = "Lead", phone = "", onLogged }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [phase, setPhase] = (0, import_react.useState)("idle");
	const [secs, setSecs] = (0, import_react.useState)(0);
	const [outcome, setOutcome] = (0, import_react.useState)("Connected");
	const [notes, setNotes] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (phase !== "connected") return;
		const t = setInterval(() => setSecs((s) => s + 1), 1e3);
		return () => clearInterval(t);
	}, [phase]);
	const mmss = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
	const end = () => {
		setPhase("idle");
		setSecs(0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: (o) => {
			setOpen(o);
			if (!o) end();
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Call — ", leadName] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center gap-2 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative grid h-20 w-20 place-items-center rounded-full bg-primary/10 text-lg font-bold text-primary",
							children: [leadName.split(" ").map((w) => w[0]).slice(0, 2).join(""), phase === "connected" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute inset-0 animate-ping rounded-full border-2 border-success/50" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: phone || "+91 98xxxxxxxx"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: phase === "idle" ? "Ready to open your phone app" : phase === "calling" ? "Phone app opened · return here after the call" : `Call time estimate · ${mmss}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-2 pt-1",
							children: phase === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								onClick: () => {
									if (!phone) {
										toast.error("This lead has no phone number");
										return;
									}
									window.location.href = `tel:${phone.replace(/[^+\d*#]/g, "")}`;
									setPhase("calling");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-4 w-4" }), "Open Phone App"]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [phase === "calling" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setPhase("connected"),
								children: "Mark Connected"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: end,
								children: "End Call"
							})] })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
						label: "Call Outcome",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: outcome,
							onChange: setOutcome,
							options: [
								"Connected",
								"No Answer",
								"Busy",
								"Switched Off",
								"Wrong Number"
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
						label: "Notes",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							className: cn(inputCls, "h-auto py-2"),
							value: notes,
							onChange: (e) => setNotes(e.target.value),
							placeholder: "Discussed Manali 5N/6D package, sharing quote…"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: async () => {
							try {
								await onLogged?.({
									outcome,
									notes,
									duration: phase === "connected" ? mmss : "0s"
								});
								setOpen(false);
								toast.success(`Call logged · ${outcome}`);
								setNotes("");
								setOutcome("Connected");
								end();
							} catch (error) {
								toast.error(error instanceof Error ? error.message : "Could not log this call");
							}
						},
						children: "Save to Activity"
					})]
				})
			]
		})]
	});
}
function FollowUpModal({ trigger, leadName = "Lead", onScheduled }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [title, setTitle] = (0, import_react.useState)(`Follow up: ${leadName.split(" ")[0] ?? ""}`);
	const [date, setDate] = (0, import_react.useState)(() => {
		const d = /* @__PURE__ */ new Date();
		d.setDate(d.getDate() + 1);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	});
	const [time, setTime] = (0, import_react.useState)("10:00");
	const [priority, setPriority] = (0, import_react.useState)("High");
	const [reminder, setReminder] = (0, import_react.useState)("30 mins before");
	const [sendWa, setSendWa] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Schedule Follow Up" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Follow Up Title",
							full: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: title,
								onChange: (e) => setTitle(e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Date",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								className: inputCls,
								value: date,
								onChange: (e) => setDate(e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Time",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "time",
								className: inputCls,
								value: time,
								onChange: (e) => setTime(e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Priority",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: priority,
								onChange: setPriority,
								options: [
									"High",
									"Medium",
									"Low"
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Reminder",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: reminder,
								onChange: setReminder,
								options: [
									"At time",
									"5 mins before",
									"15 mins before",
									"30 mins before",
									"1 hour before"
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: sendWa,
								onChange: (event) => setSendWa(event.target.checked),
								className: "h-4 w-4 accent-primary"
							}), "Send WhatsApp reminder after scheduling"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Notes",
							full: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								className: cn(inputCls, "h-auto py-2"),
								placeholder: "What to discuss…"
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: async () => {
							if (!title.trim() || (/* @__PURE__ */ new Date(`${date}T${time}:00`)).getTime() <= Date.now()) {
								toast.error("Enter a title and choose a future due time");
								return;
							}
							const at = `${date} ${time}`;
							try {
								await onScheduled?.({
									title: title.trim(),
									at,
									priority,
									sendWa
								});
								setOpen(false);
								toast.success(`Follow up scheduled for ${date} ${time}`);
							} catch (error) {
								toast.error(error instanceof Error ? error.message : "Could not schedule this follow-up");
							}
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, { className: "h-4 w-4" }), "Schedule"]
					})]
				})
			]
		})]
	});
}
function AssignModal({ trigger, leadName = "Lead", current = "Unassigned", onAssign }) {
	const staffOptions = useStaffOptions();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [staff, setStaff] = (0, import_react.useState)(current === "Unassigned" ? "" : current);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Assign Lead — ", leadName] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Assign To",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: staff,
								onChange: setStaff,
								options: staffOptions
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
							label: "Handover Note",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								className: cn(inputCls, "h-auto py-2"),
								placeholder: "Context for the new owner…"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								defaultChecked: true,
								className: "h-4 w-4 accent-primary"
							}), "Notify assignee on WhatsApp & email"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: async () => {
							try {
								await onAssign?.(staff);
								setOpen(false);
								toast.success(`Lead assigned to ${staff}`);
							} catch (error) {
								toast.error(error instanceof Error ? error.message : "Could not assign the lead");
							}
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-4 w-4" }), "Assign"]
					})]
				})
			]
		})]
	});
}
var IMPORT_FIELDS = [
	"Name",
	"Phone",
	"Email",
	"Source",
	"Destination",
	"Budget"
];
var CSV_COLS = [
	"Column A",
	"Column B",
	"Column C",
	"Column D",
	"Column E",
	"Column F"
];
function ImportLeadsModal({ trigger, onImported }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [fileName, setFileName] = (0, import_react.useState)("");
	const [drag, setDrag] = (0, import_react.useState)(false);
	const [mapping, setMapping] = (0, import_react.useState)(() => Object.fromEntries(IMPORT_FIELDS.map((f, i) => [f, CSV_COLS[i] ?? ""])));
	const preview = LEADS.slice(0, 6).map((l, i) => ({
		name: l.name,
		phone: l.phone,
		dest: l.dest,
		budget: l.budget,
		state: i === 2 ? "Invalid phone" : i === 4 ? "Duplicate" : "Valid"
	}));
	const valid = preview.filter((p) => p.state === "Valid").length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: (o) => {
			setOpen(o);
			if (!o) {
				setFileName("");
				setDrag(false);
			}
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Import Leads" }) }),
				!fileName ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					onDragOver: (e) => {
						e.preventDefault();
						setDrag(true);
					},
					onDragLeave: () => setDrag(false),
					onDrop: (e) => {
						e.preventDefault();
						setDrag(false);
						const name = e.dataTransfer.files[0]?.name;
						setFileName(name ?? "leads-export.csv");
					},
					className: cn("grid cursor-pointer place-items-center rounded-xl border-2 border-dashed py-10 text-center transition-colors", drag ? "border-primary bg-primary/5" : "border-border"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "mb-2 h-6 w-6 text-muted-foreground" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium",
							children: "Drop your CSV / Excel here"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "or click to browse · .csv, .xlsx up to 10 MB"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "file",
							accept: ".csv,.xlsx",
							className: "hidden",
							onChange: (e) => setFileName(e.target.files?.[0]?.name ?? "leads-export.csv")
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 rounded-lg border bg-muted/50 p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "h-5 w-5 text-success" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium",
										children: fileName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "6 rows detected · 6 columns"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => setFileName(""),
									children: "Replace"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-semibold text-muted-foreground",
							children: "Map columns to CRM fields"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: IMPORT_FIELDS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
								label: f,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: mapping[f] ?? "",
									onChange: (v) => setMapping((m) => ({
										...m,
										[f]: v
									})),
									options: CSV_COLS
								})
							}, f))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex items-center gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-muted-foreground",
									children: "Validation preview"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
									tone: "green",
									children: [valid, " valid"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
									tone: "red",
									children: [preview.length - valid, " issues"]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto rounded-lg border",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "bg-muted/60 text-left uppercase tracking-wide text-muted-foreground",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: [
										"Name",
										"Phone",
										"Destination",
										"Budget",
										"Status"
									].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold",
										children: h
									}, h)) })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: preview.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-t",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: r.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: r.phone
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: r.dest
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3 py-2",
											children: ["₹", r.budget.toLocaleString("en-IN")]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: r.state === "Valid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: "green",
												children: "Valid"
											}) : r.state === "Duplicate" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: "orange",
												children: "Duplicate"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: "red",
												children: "Invalid phone"
											})
										})
									]
								}, i)) })]
							})
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						disabled: !fileName,
						onClick: () => {
							onImported?.(valid);
							setOpen(false);
							toast.success(`Imported ${valid} leads · ${preview.length - valid} skipped`);
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-4 w-4" }),
							"Import ",
							valid,
							" Leads"
						]
					})]
				})
			]
		})]
	});
}
var WA_TEMPLATES = [
	{
		name: "Package Itinerary",
		body: "Hi {{name}}, sharing the detailed itinerary & inclusions for your trip. Tap to view and confirm dates 😊"
	},
	{
		name: "Quotation Follow-up",
		body: "Hi {{name}}, following up on the quotation shared. Shall I block the rooms before the weekend?"
	},
	{
		name: "Payment Reminder",
		body: "Hi {{name}}, a gentle reminder for the booking advance. Confirming slots on receipt of payment."
	},
	{
		name: "Visa Documents",
		body: "Hi {{name}}, please share passport scans & photos so we can start the visa process."
	}
];
function WhatsAppModal({ trigger, leadName = "Lead", phone = "", email = "", recordId, subject = "Travel update", initialMessage, onSent }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [sending, setSending] = (0, import_react.useState)(false);
	const first = leadName.split(" ")[0] ?? "";
	const [text, setText] = (0, import_react.useState)(initialMessage ?? (WA_TEMPLATES[0]?.body ?? "").replace("{{name}}", first));
	const [template, setTemplate] = (0, import_react.useState)(initialMessage ? "Custom" : WA_TEMPLATES[0]?.name ?? "");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["WhatsApp — ", leadName] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: WA_TEMPLATES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => {
									setTemplate(t.name);
									setText(t.body.replace("{{name}}", first));
								},
								className: cn("rounded-full border px-3 py-1 text-xs font-medium", template === t.name ? "border-success bg-success-soft text-success" : "text-muted-foreground"),
								children: t.name
							}, t.name))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs text-muted-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5 text-success" }),
								"Sending to ",
								phone || "+91 98xxxxxxxx"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 5,
							className: cn(inputCls, "h-auto py-2"),
							value: text,
							onChange: (e) => setText(e.target.value)
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Choose where to send. CRM WhatsApp uses your connected WhatsApp provider; WhatsApp Web opens the chat in your browser."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-end gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setOpen(false),
								children: "Cancel"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								disabled: !email,
								title: email ? `Email ${leadName}` : "No email address saved for this lead",
								onClick: () => {
									const url = mailtoUrl(email, subject, text);
									if (!url) {
										toast.error("Add an email address before sending an email");
										return;
									}
									logOutboundActivity({
										recordId,
										type: "email",
										body: text,
										meta: { subject }
									});
									onSent?.(text);
									window.location.href = url;
									setOpen(false);
									toast.info("Email draft opened. Review and send it from your mail app.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Email"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								onClick: () => {
									const url = whatsappWebUrl(phone, text);
									if (!url) {
										toast.error("Add a valid phone number before opening WhatsApp");
										return;
									}
									logOutboundActivity({
										recordId,
										type: "whatsapp",
										body: text,
										meta: { channel: "WhatsApp Web" }
									});
									onSent?.(text);
									window.open(url, "_blank", "noopener,noreferrer");
									setOpen(false);
									toast.info("WhatsApp Web opened. Review and send the message there.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), "WhatsApp Web"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								disabled: sending,
								onClick: async () => {
									if (!phone.trim()) {
										toast.error("Add a valid phone number before sending");
										return;
									}
									setSending(true);
									try {
										const result = await sendInCrmWhatsApp({
											name: leadName,
											phone,
											email,
											message: text,
											recordId
										});
										onSent?.(text);
										setOpen(false);
										if (result.delivery === "sent") toast.success(`Message sent to ${leadName}`);
										else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
									} catch (error) {
										toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
									} finally {
										setSending(false);
									}
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), sending ? "Sending…" : "CRM WhatsApp"]
							})
						]
					})]
				})
			]
		})]
	});
}
//#endregion
export { ImportLeadsModal as a, WhatsAppModal as c, FollowUpModal as i, AssignModal as n, MeetingModal as o, CallModal as r, UpdateStatusModal as s, AddLeadWizard as t };
