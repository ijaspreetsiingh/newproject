import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as useCurrentOrganization, It as useUpdateOrganization, Ot as useUpdateAttendanceSettings, Pt as useUpdateModuleStatuses, a as useAttendanceSettings, at as useModuleStatuses, g as useChangeMyPassword } from "./hooks-BX3CM8Hn.mjs";
import { In as ChevronRight, Jn as CalendarClock, T as Trash2, U as ShieldCheck, Ut as ListChecks, Zn as Building2, fr as ArrowDown, k as Tags, nt as Receipt, ot as Plus, sr as ArrowUp, tr as Bell } from "../_libs/lucide-react.mjs";
import { P as StatusPill, _ as FormDrawer, n as Card, p as Empty, v as IconBtn, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { t as Switch } from "./switch-CvziVj_V.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/settings-C2e32f6X.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SECTIONS = [
	{
		label: "Notification Settings",
		icon: Bell
	},
	{
		label: "Invoice Settings",
		icon: Receipt
	},
	{
		label: "Attendance Configuration",
		icon: CalendarClock
	},
	{
		label: "Role Labels Configuration",
		icon: Tags
	},
	{
		label: "Lead Status Configuration",
		icon: ListChecks
	},
	{
		label: "Company Settings",
		icon: Building2
	},
	{
		label: "Security Settings",
		icon: ShieldCheck
	}
];
var ic = "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
/** Reads one settings-JSON bucket, merged over its defaults. */
function readBucket(settings, key, fallback) {
	const raw = settings?.[key];
	if (raw && typeof raw === "object" && !Array.isArray(raw)) return {
		...fallback,
		...raw
	};
	return fallback;
}
var Loading = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "py-16 text-center text-sm text-muted-foreground",
	children: "Loading…"
});
function Settings() {
	const [section, setSection] = (0, import_react.useState)("Notification Settings");
	const orgQuery = useCurrentOrganization();
	const updateOrg = useUpdateOrganization();
	const org = orgQuery.data;
	const save = (patch) => updateOrg.mutateAsync(patch);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
		title: "Settings",
		subtitle: "Manage your organisation preferences and configurations."
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid items-start gap-5 lg:grid-cols-[272px_minmax(0,1fr)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
			className: "rounded-[18px] border border-border/80 bg-card p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:sticky lg:top-[76px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "px-2.5 pb-1.5 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80",
				children: "Configuration"
			}), SECTIONS.map((s) => {
				const Icon = s.icon;
				const active = section === s.label;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setSection(s.label),
					className: cn("flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors", active ? "bg-[#f1f1f4] text-foreground dark:bg-white/10" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
							className: cn("h-4 w-4 shrink-0", active ? "text-foreground" : "text-muted-foreground"),
							strokeWidth: 1.9
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: s.label
						}),
						active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground/70" })
					]
				}, s.label);
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-w-0 space-y-4",
			children: orgQuery.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(orgQuery.error) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				section === "Notification Settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationSettings, {
					org,
					save,
					saving: updateOrg.isPending
				}),
				section === "Invoice Settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceSettings, {
					org,
					save,
					saving: updateOrg.isPending
				}),
				section === "Attendance Configuration" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AttendanceSettings, {}),
				section === "Role Labels Configuration" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleLabels, {
					org,
					save,
					saving: updateOrg.isPending
				}),
				section === "Lead Status Configuration" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LeadStatuses, {}),
				section === "Company Settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompanySettings, {
					org,
					save,
					saving: updateOrg.isPending
				}),
				section === "Security Settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SecuritySettings, {
					org,
					save,
					saving: updateOrg.isPending
				})
			] })
		})]
	})] });
}
var EVENTS = [
	"New Lead",
	"Lead Assigned",
	"Follow Up Due",
	"Meeting Reminder",
	"WhatsApp Reply",
	"Invoice Paid",
	"Leave Request",
	"AutoDialer Completed"
];
var TONES = [
	"Default",
	"Chime",
	"Bell",
	"Alert",
	"Popup",
	"Doorbell"
];
var DEFAULT_ROW = {
	web: true,
	app: true,
	sound: true,
	tone: "Default"
};
var defaultEvents = () => Object.fromEntries(EVENTS.map((e, i) => [e, {
	web: true,
	app: true,
	sound: i % 4 !== 3,
	tone: TONES[i % TONES.length] ?? "Default"
}]));
function NotificationSettings({ org, save, saving }) {
	const [rows, setRows] = (0, import_react.useState)(defaultEvents);
	(0, import_react.useEffect)(() => {
		if (!org) return;
		const stored = readBucket(org.settings, "notifications", { events: defaultEvents() });
		setRows({
			...defaultEvents(),
			...stored.events
		});
	}, [org]);
	const update = (ev, patch) => setRows((r) => ({
		...r,
		[ev]: {
			...r[ev] ?? DEFAULT_ROW,
			...patch
		}
	}));
	const allOn = EVENTS.every((e) => {
		const r = rows[e];
		return !!r && r.web && r.app && r.sound;
	});
	const selectAll = (v) => setRows((r) => Object.fromEntries(EVENTS.map((e) => [e, {
		web: v,
		app: v,
		sound: v,
		tone: r[e]?.tone ?? "Default"
	}])));
	const onSave = () => void save({ settings: { notifications: { events: rows } } }).then(() => toast.success("Notification settings saved")).catch((error) => toast.error(errorMessage(error)));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Notification Settings",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
			className: "flex items-center gap-2 text-xs font-medium text-muted-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
				checked: allOn,
				onCheckedChange: selectAll
			}), "Select all"]
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-[13px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "border-b border-border/70 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-semibold",
							children: "CRM Event"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 text-center font-semibold",
							children: "WEB Popup"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 text-center font-semibold",
							children: "APP Popup"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 text-center font-semibold",
							children: "Sound"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-semibold",
							children: "Tone"
						})
					] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: EVENTS.map((ev) => {
					const r = rows[ev] ?? DEFAULT_ROW;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-t border-border/70 transition-colors hover:bg-muted/40",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "whitespace-nowrap px-3 py-2.5 font-medium text-foreground",
								children: ev
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-2.5 text-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									checked: r.web,
									onCheckedChange: (v) => update(ev, { web: v })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-2.5 text-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									checked: r.app,
									onCheckedChange: (v) => update(ev, { app: v })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-2.5 text-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									checked: r.sound,
									onCheckedChange: (v) => update(ev, { sound: v })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-2.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: "h-8 rounded-[8px] border border-input bg-card px-2 text-xs outline-none",
									value: r.tone,
									onChange: (e) => update(ev, { tone: e.target.value }),
									children: TONES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
								})
							})
						]
					}, ev);
				}) })]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-5 flex justify-end border-t border-border/70 pt-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				disabled: saving,
				onClick: onSave,
				children: "Save"
			})
		})]
	});
}
var INVOICE_DEFAULT = {
	gstMode: "CGST + SGST",
	prefix: "INV-",
	dueDays: 7,
	currency: "INR",
	terms: "50% advance required to confirm booking. Balance payable before travel date. Cancellation as per company policy.",
	qr: true
};
function InvoiceSettings({ org, save, saving }) {
	const [form, setForm] = (0, import_react.useState)(INVOICE_DEFAULT);
	(0, import_react.useEffect)(() => {
		if (!org) return;
		setForm(readBucket(org.settings, "invoice", INVOICE_DEFAULT));
	}, [org]);
	const set = (key, value) => setForm((f) => ({
		...f,
		[key]: value
	}));
	const onSave = () => void save({ settings: { invoice: form } }).then(() => toast.success("Invoice settings saved")).catch((error) => toast.error(errorMessage(error)));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Invoice Settings",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Default GST Mode"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							className: ic,
							value: form.gstMode,
							onChange: (e) => set("gstMode", e.target.value),
							children: ["CGST + SGST", "IGST"].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Invoice Prefix"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.prefix,
							onChange: (e) => set("prefix", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Payment Due (days)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							className: ic,
							value: form.dueDays,
							onChange: (e) => set("dueDays", Number(e.target.value))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Currency"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							className: ic,
							value: form.currency,
							onChange: (e) => set("currency", e.target.value),
							children: [
								["INR", "INR (₹)"],
								["USD", "USD ($)"],
								["AED", "AED (د.إ)"],
								["EUR", "EUR (€)"]
							].map(([v, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: v,
								children: l
							}, v))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Invoice Terms & Conditions"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
							value: form.terms,
							onChange: (e) => set("terms", e.target.value)
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-foreground",
					children: "UPI / QR Code on Invoice"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Print a payment QR code on every invoice."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
					checked: form.qr,
					onCheckedChange: (v) => set("qr", v)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 flex justify-end border-t border-border/70 pt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					disabled: saving,
					onClick: onSave,
					children: "Save"
				})
			})
		]
	});
}
var DAYS = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun"
];
var DEFAULT_WORKING_DAYS = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat"
];
function AttendanceSettings() {
	const query = useAttendanceSettings();
	const update = useUpdateAttendanceSettings();
	const [form, setForm] = (0, import_react.useState)({
		workingDays: DEFAULT_WORKING_DAYS,
		shiftStart: "09:30",
		shiftEnd: "18:30",
		graceMinutes: 15,
		halfDayHours: 4,
		autoAbsentAfterMinutes: 0
	});
	(0, import_react.useEffect)(() => {
		const data = query.data;
		if (!data) return;
		setForm({
			workingDays: data.workingDays,
			shiftStart: data.shiftStart,
			shiftEnd: data.shiftEnd,
			graceMinutes: data.graceMinutes,
			halfDayHours: Math.round(data.halfDayAfterMinutes / 60),
			autoAbsentAfterMinutes: data.autoAbsentAfterMinutes
		});
	}, [query.data]);
	const toggleDay = (d) => setForm((f) => ({
		...f,
		workingDays: f.workingDays.includes(d) ? f.workingDays.filter((x) => x !== d) : [...f.workingDays, d]
	}));
	const onSave = () => {
		if (form.workingDays.length === 0) {
			toast.error("Select at least one working day");
			return;
		}
		update.mutateAsync({
			workingDays: form.workingDays,
			shiftStart: form.shiftStart,
			shiftEnd: form.shiftEnd,
			graceMinutes: form.graceMinutes,
			halfDayAfterMinutes: form.halfDayHours * 60,
			autoAbsentAfterMinutes: form.autoAbsentAfterMinutes
		}).then(() => toast.success("Attendance configuration saved")).catch((error) => toast.error(errorMessage(error)));
	};
	if (query.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Attendance Configuration",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Loading, {})
	});
	if (query.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Attendance Configuration",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(query.error) })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Attendance Configuration",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Work Start Time"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "time",
							className: ic,
							value: form.shiftStart,
							onChange: (e) => setForm((f) => ({
								...f,
								shiftStart: e.target.value
							}))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Work End Time"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "time",
							className: ic,
							value: form.shiftEnd,
							onChange: (e) => setForm((f) => ({
								...f,
								shiftEnd: e.target.value
							}))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Grace Period (minutes)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							className: ic,
							value: form.graceMinutes,
							onChange: (e) => setForm((f) => ({
								...f,
								graceMinutes: Number(e.target.value)
							}))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Half-Day After (hours)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							className: ic,
							value: form.halfDayHours,
							onChange: (e) => setForm((f) => ({
								...f,
								halfDayHours: Number(e.target.value)
							}))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Auto-Mark Absent After (minutes · 0 to disable)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							className: ic,
							value: form.autoAbsentAfterMinutes,
							onChange: (e) => setForm((f) => ({
								...f,
								autoAbsentAfterMinutes: Number(e.target.value)
							}))
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-2 text-xs font-medium text-muted-foreground",
					children: "Working Days"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: DAYS.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => toggleDay(d),
						className: cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", form.workingDays.includes(d) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"),
						children: d
					}, d))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 flex justify-end border-t border-border/70 pt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					disabled: update.isPending,
					onClick: onSave,
					children: "Save"
				})
			})
		]
	});
}
var DEFAULT_ROLES = [
	"Company Admin",
	"Team Leader",
	"Sales Executive",
	"Telecaller",
	"Accountant",
	"Support Staff"
];
function RoleLabels({ org, save, saving }) {
	const [roles, setRoles] = (0, import_react.useState)(DEFAULT_ROLES);
	(0, import_react.useEffect)(() => {
		if (!org) return;
		const stored = org.settings?.["roleLabels"];
		setRoles(Array.isArray(stored) && stored.every((r) => typeof r === "string") ? stored : DEFAULT_ROLES);
	}, [org]);
	const onSave = () => {
		const clean = roles.map((r) => r.trim()).filter(Boolean);
		if (clean.length === 0) {
			toast.error("Add at least one role label");
			return;
		}
		save({ settings: { roleLabels: clean } }).then(() => toast.success("Role labels saved")).catch((error) => toast.error(errorMessage(error)));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Role Labels Configuration",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => setRoles((r) => [...r, "New Role"]),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Role"]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-3 text-xs text-muted-foreground",
				children: "These labels are used across the CRM to describe staff designations."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: roles.map((role, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: ic,
						value: role,
						onChange: (e) => setRoles((r) => r.map((x, idx) => idx === i ? e.target.value : x))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
						title: "Remove role",
						onClick: () => setRoles((r) => r.filter((_, idx) => idx !== i)),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
					})]
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 flex justify-end border-t border-border/70 pt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					disabled: saving,
					onClick: onSave,
					children: "Save"
				})
			})
		]
	});
}
function LeadStatuses() {
	const query = useModuleStatuses();
	const update = useUpdateModuleStatuses();
	const [statuses, setStatuses] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		const leads = query.data?.modules.find((m) => m.id === "leads");
		if (leads) setStatuses(leads.statuses);
	}, [query.data]);
	const move = (i, dir) => setStatuses((s) => {
		const j = i + dir;
		if (j < 0 || j >= s.length) return s;
		const copy = [...s];
		const a = copy[i];
		const b = copy[j];
		if (a === void 0 || b === void 0) return s;
		copy[i] = b;
		copy[j] = a;
		return copy;
	});
	const onSave = () => {
		const clean = statuses.map((s) => s.trim()).filter(Boolean);
		if (clean.length === 0) {
			toast.error("Add at least one status");
			return;
		}
		update.mutateAsync({ leads: clean }).then(() => toast.success("Lead statuses saved")).catch((error) => toast.error(errorMessage(error)));
	};
	if (query.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Lead Status Configuration",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Loading, {})
	});
	if (query.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Lead Status Configuration",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: errorMessage(query.error) })
	});
	const customised = query.data?.modules.find((m) => m.id === "leads")?.customised ?? false;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Lead Status Configuration",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			variant: "outline",
			onClick: () => setStatuses((s) => [...s, "New Status"]),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Status"]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mb-3 text-xs text-muted-foreground",
				children: [
					"The order below is the pipeline order used across leads",
					!customised && " (showing the shipped defaults)",
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: statuses.map((name, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 rounded-[12px] border border-border/80 bg-muted/20 p-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: name || "New" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: cn(ic, "min-w-[160px] flex-1"),
							value: name,
							onChange: (e) => setStatuses((s) => s.map((x, idx) => idx === i ? e.target.value : x))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
							title: "Move up",
							onClick: () => move(i, -1),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-3.5 w-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
							title: "Move down",
							onClick: () => move(i, 1),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-3.5 w-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
							title: "Remove status",
							onClick: () => setStatuses((s) => s.filter((_, idx) => idx !== i)),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
						})
					]
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 flex justify-end border-t border-border/70 pt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					disabled: update.isPending,
					onClick: onSave,
					children: "Save"
				})
			})
		]
	});
}
var TIMEZONES = [
	"Asia/Kolkata",
	"Asia/Dubai",
	"Asia/Singapore",
	"UTC"
];
var CURRENCIES = [
	["INR", "INR (₹)"],
	["USD", "USD ($)"],
	["AED", "AED (د.إ)"],
	["EUR", "EUR (€)"]
];
function CompanySettings({ org, save, saving }) {
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		legalName: "",
		gstin: "",
		supportEmail: "",
		phone: "",
		address: "",
		currency: "INR",
		financialYear: "April – March",
		timezone: "Asia/Kolkata",
		logoUrl: ""
	});
	(0, import_react.useEffect)(() => {
		if (!org) return;
		setForm({
			name: org.name ?? "",
			legalName: org.legalName ?? "",
			gstin: org.gstin ?? "",
			supportEmail: org.supportEmail ?? "",
			phone: org.phone ?? "",
			address: org.address ?? "",
			currency: org.currency ?? "INR",
			financialYear: org.financialYear ?? "April – March",
			timezone: org.timezone ?? "Asia/Kolkata",
			logoUrl: org.logoUrl ?? ""
		});
	}, [org]);
	const set = (key, value) => setForm((f) => ({
		...f,
		[key]: value
	}));
	const onSave = () => {
		if (form.name.trim().length < 2) {
			toast.error("Company name must be at least 2 characters");
			return;
		}
		const payload = {
			name: form.name.trim(),
			legalName: form.legalName.trim(),
			gstin: form.gstin.trim(),
			phone: form.phone.trim(),
			address: form.address.trim(),
			currency: form.currency,
			financialYear: form.financialYear,
			timezone: form.timezone,
			logoUrl: form.logoUrl.trim()
		};
		if (form.supportEmail.trim()) payload["supportEmail"] = form.supportEmail.trim();
		save(payload).then(() => toast.success("Company settings saved")).catch((error) => toast.error(errorMessage(error)));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Company Settings",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Company Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.name,
							onChange: (e) => set("name", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Legal Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.legalName,
							onChange: (e) => set("legalName", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "GSTIN"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.gstin,
							onChange: (e) => set("gstin", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Support Email"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "email",
							className: ic,
							value: form.supportEmail,
							onChange: (e) => set("supportEmail", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Phone"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.phone,
							onChange: (e) => set("phone", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Financial Year"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.financialYear,
							onChange: (e) => set("financialYear", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Address"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.address,
							onChange: (e) => set("address", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Time Zone"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							className: ic,
							value: form.timezone,
							onChange: (e) => set("timezone", e.target.value),
							children: TIMEZONES.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Currency"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							className: ic,
							value: form.currency,
							onChange: (e) => set("currency", e.target.value),
							children: CURRENCIES.map(([v, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: v,
								children: l
							}, v))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
							children: "Logo URL"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: ic,
							value: form.logoUrl,
							onChange: (e) => set("logoUrl", e.target.value),
							placeholder: "https://…/logo.png"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex items-center gap-3 rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand text-white",
					children: form.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: form.logoUrl,
						alt: "Company logo",
						className: "h-full w-full object-contain"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-6 w-6" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-foreground",
						children: "Company Logo"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Shown on invoices, quotations and vouchers. Paste a hosted image URL above and save."
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 flex justify-end border-t border-border/70 pt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					disabled: saving,
					onClick: onSave,
					children: "Save"
				})
			})
		]
	});
}
var SECURITY_DEFAULT = {
	twoFa: true,
	sessionTimeout: "30 minutes",
	passwordPolicy: "Strong (8+ chars, mixed)",
	ipAllowlist: "",
	loginAlerts: true
};
function SecuritySettings({ org, save, saving }) {
	const [form, setForm] = (0, import_react.useState)(SECURITY_DEFAULT);
	const changePassword = useChangeMyPassword();
	(0, import_react.useEffect)(() => {
		if (!org) return;
		setForm(readBucket(org.settings, "security", SECURITY_DEFAULT));
	}, [org]);
	const set = (key, value) => setForm((f) => ({
		...f,
		[key]: value
	}));
	const onSave = () => void save({ settings: { security: form } }).then(() => toast.success("Security settings saved")).catch((error) => toast.error(errorMessage(error)));
	const onChangePassword = (values) => {
		const currentPassword = values["Current Password"] ?? "";
		const newPassword = values["New Password"] ?? "";
		const confirm = values["Confirm New Password"] ?? "";
		if (!currentPassword || !newPassword) {
			toast.error("Enter your current and new password");
			return;
		}
		if (newPassword !== confirm) {
			toast.error("New passwords do not match");
			return;
		}
		changePassword.mutateAsync({
			currentPassword,
			newPassword
		}).then(() => toast.success("Password updated")).catch((error) => toast.error(errorMessage(error)));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		title: "Security Settings",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-foreground",
						children: "Two-Factor Authentication"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Require an OTP on every new login."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
						checked: form.twoFa,
						onCheckedChange: (v) => set("twoFa", v)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
								children: "Session Timeout"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: ic,
								value: form.sessionTimeout,
								onChange: (e) => set("sessionTimeout", e.target.value),
								children: [
									"15 minutes",
									"30 minutes",
									"1 hour",
									"4 hours"
								].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
								children: "Password Policy"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: ic,
								value: form.passwordPolicy,
								onChange: (e) => set("passwordPolicy", e.target.value),
								children: [
									"Basic (6+ chars)",
									"Strong (8+ chars, mixed)",
									"Strict (12+ chars, symbol)"
								].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1.5 block text-[11.5px] font-medium text-muted-foreground",
								children: "IP Allowlist (one per line)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
								value: form.ipAllowlist,
								onChange: (e) => set("ipAllowlist", e.target.value),
								placeholder: "103.21.44.10\n49.36.180.22"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-foreground",
						children: "Login Alerts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Email a notification for logins from a new device."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
						checked: form.loginAlerts,
						onCheckedChange: (v) => set("loginAlerts", v)
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5 flex justify-end gap-2 border-t border-border/70 pt-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
				title: "Change Password",
				submit: "Update Password",
				onSubmit: onChangePassword,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					children: "Change Password"
				}),
				sections: [{
					title: "Change Password",
					fields: [
						{
							label: "Current Password",
							placeholder: "••••••••"
						},
						{
							label: "New Password",
							placeholder: "••••••••"
						},
						{
							label: "Confirm New Password",
							placeholder: "••••••••"
						}
					]
				}]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				disabled: saving,
				onClick: onSave,
				children: "Save"
			})]
		})]
	});
}
//#endregion
export { Settings as component };
