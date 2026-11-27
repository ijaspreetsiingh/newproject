import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { E as useCreateTag, F as useDeleteRecord, I as useDeleteTag, Lt as useUpdateRecord, St as useTimeline, T as useCreateRecord, bt as useTags, n as useAddTimelineEvent, rt as useModuleRecords, zt as useUpdateTag } from "./hooks-BX3CM8Hn.mjs";
import { A as Tag, In as ChevronRight, Jn as CalendarClock, Mt as MessageCircle, N as StickyNote, Rt as Mail, T as Trash2, Wn as Calendar, Zn as Building2, c as Wallet, dt as Phone, m as UserRound, n as X, ot as Plus, pn as FileText, u as Users, v as Upload, vt as Pencil, xn as Download } from "../_libs/lucide-react.mjs";
import { D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, t as Avatar, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { n as extraNumber, s as numericId, t as extraBool } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF, c as inr } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/contacts-CIN1hdcD.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Contacts & Companies — seed data.
* Realistic Indian travel-agency CRM records: companies, the contacts that
* belong to them, a tag cloud and a communication timeline per contact.
*/
var SOURCES = [
	"Manual",
	"Website",
	"WhatsApp",
	"Meta Ads",
	"Google Ads",
	"Referral",
	"Justdial",
	"MakeMyTrip",
	"GMB",
	"LinkedIn"
];
var INDUSTRIES = [
	"IT / Software",
	"Manufacturing",
	"Healthcare",
	"Finance",
	"Retail",
	"Travel & Tourism",
	"Education",
	"Consulting",
	"Other"
];
var MANAGERS = STAFF.slice(0, 6);
var TAG_NAMES = [
	{
		id: 1,
		name: "VIP",
		tone: "violet",
		usage: 3
	},
	{
		id: 2,
		name: "Corporate",
		tone: "blue",
		usage: 7
	},
	{
		id: 3,
		name: "Honeymoon",
		tone: "orange",
		usage: 2
	},
	{
		id: 4,
		name: "Family",
		tone: "green",
		usage: 4
	},
	{
		id: 5,
		name: "Group",
		tone: "blue",
		usage: 5
	},
	{
		id: 6,
		name: "Repeat",
		tone: "green",
		usage: 4
	},
	{
		id: 7,
		name: "Referral",
		tone: "gray",
		usage: 3
	},
	{
		id: 8,
		name: "High Budget",
		tone: "violet",
		usage: 3
	},
	{
		id: 9,
		name: "Prospect",
		tone: "orange",
		usage: 3
	},
	{
		id: 10,
		name: "Partner",
		tone: "blue",
		usage: 1
	}
].map((t) => t.name);
var COMPANIES = [
	{
		id: 1,
		name: "Acme Corp",
		industry: "Manufacturing",
		gstin: "07AABCA1234A1Z5",
		pan: "AABCA1234A",
		website: "www.acme.com",
		phone: "+91 22 4000 1111",
		email: "travel@acme.com",
		billingAddress: "12, Industrial Area, Andheri East",
		city: "Mumbai",
		state: "Maharashtra",
		country: "India",
		pincode: "400001",
		size: "201-1000",
		status: "Active",
		accountManager: "Rahul Sharma",
		contacts: 4,
		openLeads: 2,
		bookings: 6,
		revenue: 125e4,
		outstanding: 18e4,
		tags: ["Corporate", "High Budget"],
		notes: "Monthly consolidated invoice. Prefers 4-star hotels.",
		travelPolicy: "Economy class for < 4 hrs, business for > 4 hrs. Hotel cap ₹8,000/night.",
		costCentres: [
			"Sales",
			"Engineering",
			"HR"
		],
		gstApplicable: true,
		paymentTerms: "Net 30"
	},
	{
		id: 2,
		name: "Globex Industries",
		industry: "IT / Software",
		gstin: "29AABCG5678B1Z2",
		pan: "AABCG5678B",
		website: "www.globex.com",
		phone: "+91 80 4100 2222",
		email: "admin@globex.com",
		billingAddress: "Tech Park, Whitefield",
		city: "Bengaluru",
		state: "Karnataka",
		country: "India",
		pincode: "560066",
		size: "1000+",
		status: "Active",
		accountManager: "Priya Verma",
		contacts: 3,
		openLeads: 1,
		bookings: 3,
		revenue: 78e4,
		outstanding: 0,
		tags: ["Corporate", "Group"],
		notes: "Quarterly team offsites.",
		travelPolicy: "Any class with approval. Hotel cap ₹6,000/night.",
		costCentres: ["Engineering", "Marketing"],
		gstApplicable: true,
		paymentTerms: "Net 15"
	},
	{
		id: 3,
		name: "Initech Solutions",
		industry: "Consulting",
		gstin: "27AABCI9012C1Z9",
		pan: "AABCI9012C",
		website: "www.initech.com",
		phone: "+91 20 4200 3333",
		email: "travel@initech.com",
		billingAddress: "Baner Road, Baner",
		city: "Pune",
		state: "Maharashtra",
		country: "India",
		pincode: "411045",
		size: "51-200",
		status: "Active",
		accountManager: "Amit Kumar",
		contacts: 2,
		openLeads: 1,
		bookings: 2,
		revenue: 42e4,
		outstanding: 95e3,
		tags: ["Corporate"],
		notes: "Needs visa handling for Dubai trips.",
		travelPolicy: "Economy only. Hotel cap ₹5,000/night.",
		costCentres: ["Consulting", "Admin"],
		gstApplicable: true,
		paymentTerms: "Net 30"
	},
	{
		id: 4,
		name: "Umbrella Group",
		industry: "Healthcare",
		gstin: "36AABCU3456D1Z1",
		pan: "AABCU3456D",
		website: "www.umbrella.com",
		phone: "+91 40 4300 4444",
		email: "ops@umbrella.com",
		billingAddress: "Hi-Tech City, Madhapur",
		city: "Hyderabad",
		state: "Telangana",
		country: "India",
		pincode: "500081",
		size: "1000+",
		status: "Prospect",
		accountManager: "BD Admin 3",
		contacts: 2,
		openLeads: 1,
		bookings: 0,
		revenue: 0,
		outstanding: 0,
		tags: ["Prospect"],
		notes: "Exploring Kerala group tour.",
		travelPolicy: "TBD",
		costCentres: [],
		gstApplicable: true,
		paymentTerms: "Advance"
	},
	{
		id: 5,
		name: "Stark Enterprises",
		industry: "Manufacturing",
		gstin: "03AABCS6789E1Z8",
		pan: "AABCS6789E",
		website: "www.stark.com",
		phone: "+91 172 4400 5555",
		email: "travel@stark.com",
		billingAddress: "Industrial Estate, Phase 1",
		city: "Chandigarh",
		state: "Punjab",
		country: "India",
		pincode: "160002",
		size: "201-1000",
		status: "Active",
		accountManager: "Neha Singh",
		contacts: 3,
		openLeads: 2,
		bookings: 4,
		revenue: 69e4,
		outstanding: 12e4,
		tags: ["Corporate", "Group"],
		notes: "Monthly staff incentive trips.",
		travelPolicy: "Economy class. Hotel cap ₹7,000/night.",
		costCentres: ["Operations", "Sales"],
		gstApplicable: true,
		paymentTerms: "Net 30"
	},
	{
		id: 6,
		name: "Wayne Travels",
		industry: "Travel & Tourism",
		gstin: "24AABCW0123F1Z4",
		pan: "AABCW0123F",
		website: "www.waynetravels.com",
		phone: "+91 79 4500 6666",
		email: "info@waynetravels.com",
		billingAddress: "CG Road, Navrangpura",
		city: "Ahmedabad",
		state: "Gujarat",
		country: "India",
		pincode: "380009",
		size: "11-50",
		status: "Active",
		accountManager: "BD Admin 3",
		contacts: 2,
		openLeads: 0,
		bookings: 6,
		revenue: 98e4,
		outstanding: 45e3,
		tags: ["Partner", "Repeat"],
		notes: "B2B partner; commission 8%.",
		travelPolicy: "Flexible",
		costCentres: ["Partner"],
		gstApplicable: true,
		paymentTerms: "Net 15"
	},
	{
		id: 7,
		name: "Soylent Co.",
		industry: "Retail",
		gstin: "08AABCS4567G1Z7",
		pan: "AABCS4567G",
		website: "www.soylent.com",
		phone: "+91 141 4600 7777",
		email: "admin@soylent.com",
		billingAddress: "MI Road",
		city: "Jaipur",
		state: "Rajasthan",
		country: "India",
		pincode: "302001",
		size: "51-200",
		status: "Prospect",
		accountManager: "Amit Kumar",
		contacts: 1,
		openLeads: 1,
		bookings: 0,
		revenue: 0,
		outstanding: 0,
		tags: ["Prospect"],
		notes: "Asked for Goa honeymoon quote.",
		travelPolicy: "TBD",
		costCentres: [],
		gstApplicable: false,
		paymentTerms: "Advance"
	}
];
var COMPANY_NAMES = COMPANIES.map((c) => c.name);
var CONTACT_STATUSES = [
	"Active",
	"Inactive",
	"Prospect"
];
var CHANNELS = [
	"WhatsApp",
	"Call",
	"Email"
];
var COMPANY_STATUSES = [
	"Active",
	"Inactive",
	"Prospect"
];
var COMPANY_SIZES = [
	"1-10",
	"11-50",
	"51-200",
	"201-1000",
	"1000+"
];
var inputCls = "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Field({ label, children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("space-y-1", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
function FieldRow({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-2 gap-3",
		children
	});
}
function FieldRow3({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-3 gap-3",
		children
	});
}
/** Sheet-based create/edit drawer with sticky footer. */
function FormSheet({ open, onOpenChange, title, children, onSave, saveLabel = "Save", wide }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: cn("w-full overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-[640px]"),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: title }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 space-y-4",
					children
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => onOpenChange(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: onSave,
						children: saveLabel
					})]
				})
			]
		})
	});
}
/** Toggle chip picker for tags / multi-select strings. */
function ChipPicker({ options, selected, onToggle }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex flex-wrap gap-1.5",
		children: options.map((o) => {
			const on = selected.includes(o);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onToggle(o),
				className: cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent"),
				children: [on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3 w-3" }), o]
			}, o);
		})
	});
}
/**
* Activity timeline — a chronological communication history for a contact.
* Shows calls, WhatsApp, emails, meetings and notes, and lets the agent log
* a new interaction. Used inside the contact detail drawer.
*/
var TYPE_META = {
	Call: {
		icon: Phone,
		tone: "text-primary bg-info-soft",
		label: "Call"
	},
	WhatsApp: {
		icon: MessageCircle,
		tone: "text-success bg-success-soft",
		label: "WhatsApp"
	},
	Email: {
		icon: Mail,
		tone: "text-violet bg-violet-soft",
		label: "Email"
	},
	Meeting: {
		icon: CalendarClock,
		tone: "text-warning bg-warning-soft",
		label: "Meeting"
	},
	Note: {
		icon: StickyNote,
		tone: "text-muted-foreground bg-muted",
		label: "Note"
	}
};
function ActivityTimeline({ activities, onAdd }) {
	const [adding, setAdding] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)({
		contactId: 0,
		type: "Call",
		title: "",
		description: "",
		date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
		time: "",
		by: "BD Admin 3",
		outcome: ""
	});
	async function save() {
		if (!draft.title.trim()) {
			toast.error("Title is required");
			return;
		}
		try {
			await onAdd({
				...draft,
				id: Date.now()
			});
			toast.success("Activity saved to the contact timeline");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save the activity");
			return;
		}
		setAdding(false);
		setDraft({
			...draft,
			title: "",
			description: "",
			outcome: ""
		});
	}
	const sorted = [...activities].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold",
					children: "Communication History"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => setAdding(true),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Log Activity"]
				})]
			}),
			sorted.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid place-items-center rounded-lg border border-dashed py-8 text-sm text-muted-foreground",
				children: "No activity yet. Log the first interaction."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "relative space-y-3 border-l pl-5",
				children: sorted.map((a) => {
					const meta = TYPE_META[a.type];
					const Icon = meta.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: cn("absolute -left-[22px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-card", meta.tone),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3 w-3" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
											tone: "blue",
											children: meta.label
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-medium",
											children: a.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "ml-auto text-[11px] text-muted-foreground",
											children: [
												a.date,
												" · ",
												a.time
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-muted-foreground",
									children: a.description
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["by ", a.by] }), a.outcome && a.outcome !== "—" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3 w-3" }), a.outcome]
									})]
								})
							]
						})]
					}, a.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: adding,
				onOpenChange: setAdding,
				title: "Log Activity",
				onSave: save,
				saveLabel: "Log Activity",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Type",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: inputCls,
								value: draft.type,
								onChange: (e) => setDraft({
									...draft,
									type: e.target.value
								}),
								children: Object.entries(TYPE_META).map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: k,
									children: v.label
								}, k))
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
								placeholder: "e.g. Follow-up call"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Description",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								className: inputCls + " min-h-[70px]",
								value: draft.description,
								onChange: (e) => setDraft({
									...draft,
									description: e.target.value
								}),
								placeholder: "What was discussed?"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-3 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.date,
										onChange: (e) => setDraft({
											...draft,
											date: e.target.value
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Time",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "time",
										className: inputCls,
										value: draft.time,
										onChange: (e) => setDraft({
											...draft,
											time: e.target.value
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "By",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.by,
										onChange: (e) => setDraft({
											...draft,
											by: e.target.value
										})
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Outcome",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.outcome,
								onChange: (e) => setDraft({
									...draft,
									outcome: e.target.value
								}),
								placeholder: "e.g. Interested, Quotation sent"
							})
						})
					]
				})
			})
		]
	});
}
/**
* Contacts tab — full CRUD with company linkage, communication timeline,
* tag filters, birthday/anniversary tabs and a rich detail drawer.
*/
function emptyContact() {
	return {
		id: 0,
		name: "",
		phone: "",
		email: "",
		companyId: 0,
		company: "—",
		designation: "",
		city: "",
		country: "India",
		tags: [],
		source: "Manual",
		status: "Prospect",
		preferred: "WhatsApp",
		birthday: "",
		anniversary: "",
		lastContact: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
		notes: "",
		leads: 0,
		bookings: 0,
		revenue: 0,
		gstin: ""
	};
}
function recordToContact(record) {
	const extra = record.extra ?? {};
	const tags = Array.isArray(extra["tags"]) ? extra["tags"].map(String) : [];
	const status = record.status === "Active" || record.status === "Inactive" ? record.status : "Prospect";
	const preferred = extra["preferred"] === "Call" || extra["preferred"] === "Email" ? extra["preferred"] : "WhatsApp";
	return {
		id: numericId(record.reference || record.id),
		backendId: record.id,
		name: record.name,
		phone: record.phone,
		email: record.email,
		companyId: Number(extra["companyId"]) || 0,
		company: String(extra["companyName"] ?? "—"),
		designation: String(extra["designation"] ?? ""),
		city: String(extra["city"] ?? ""),
		country: String(extra["country"] ?? "India"),
		tags,
		source: record.source || "Manual",
		status,
		preferred,
		birthday: String(extra["birthday"] ?? ""),
		anniversary: String(extra["anniversary"] ?? ""),
		lastContact: String(extra["lastContact"] ?? record.updatedAt.slice(0, 10)),
		notes: record.notes,
		leads: extraNumber(record, "leads"),
		bookings: extraNumber(record, "bookings"),
		revenue: record.amount || extraNumber(record, "revenue"),
		gstin: String(extra["gstin"] ?? "")
	};
}
function contactToInput(contact) {
	return {
		name: contact.name,
		phone: contact.phone,
		email: contact.email,
		source: contact.source,
		status: contact.status,
		notes: contact.notes,
		amount: contact.revenue,
		extra: {
			companyId: contact.companyId,
			companyName: contact.company,
			designation: contact.designation,
			city: contact.city,
			country: contact.country,
			tags: contact.tags,
			preferred: contact.preferred,
			birthday: contact.birthday,
			anniversary: contact.anniversary,
			lastContact: contact.lastContact,
			leads: contact.leads,
			bookings: contact.bookings,
			gstin: contact.gstin
		}
	};
}
function ContactsTab() {
	const [rows, setRows] = (0, import_react.useState)([]);
	const contactsQuery = useModuleRecords("customers", { pageSize: 500 });
	useModuleRecords("companies", { pageSize: 500 });
	const createContact = useCreateRecord("customers");
	const createLead = useCreateRecord("leads");
	const updateContact = useUpdateRecord("customers");
	const deleteContact = useDeleteRecord("customers");
	const [tab, setTab] = (0, import_react.useState)("All Contacts");
	const [search, setSearch] = (0, import_react.useState)("");
	const [companyFilter, setCompanyFilter] = (0, import_react.useState)("All companies");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [tagFilter, setTagFilter] = (0, import_react.useState)("All tags");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyContact());
	const [importOpen, setImportOpen] = (0, import_react.useState)(false);
	const [importFile, setImportFile] = (0, import_react.useState)(null);
	const [importBusy, setImportBusy] = (0, import_react.useState)(false);
	const timelineQuery = useTimeline(selected?.backendId);
	const addTimelineEvent = useAddTimelineEvent();
	(0, import_react.useEffect)(() => {
		if (contactsQuery.data) setRows(contactsQuery.data.items.map(recordToContact));
	}, [contactsQuery.data]);
	const activities = (timelineQuery.data?.events ?? []).map((event, index) => {
		const meta = event.meta ?? {};
		const kind = [
			"Call",
			"WhatsApp",
			"Email",
			"Meeting",
			"Note"
		].includes(String(meta["activityType"])) ? String(meta["activityType"]) : "Note";
		return {
			id: numericId(event.id) || index + 1,
			contactId: selected?.id ?? 0,
			type: kind,
			title: String(meta["title"] ?? event.type),
			description: String(meta["description"] ?? event.body),
			date: event.createdAt.slice(0, 10),
			time: new Date(event.createdAt).toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit"
			}),
			by: event.actorName ?? "Team member",
			outcome: String(meta["outcome"] ?? "")
		};
	});
	const filtered = (0, import_react.useMemo)(() => rows.filter((c) => {
		if (tab === "Birthdays" && !c.birthday) return false;
		if (tab === "Anniversaries" && !c.anniversary) return false;
		if (tab === "No Company" && c.companyId !== 0) return false;
		if (companyFilter !== "All companies" && c.company !== companyFilter) return false;
		if (statusFilter !== "All statuses" && c.status !== statusFilter) return false;
		if (tagFilter !== "All tags" && !c.tags.includes(tagFilter)) return false;
		if (search && !`${c.name} ${c.phone} ${c.email} ${c.company} ${c.city} ${c.tags.join(" ")}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	}), [
		rows,
		tab,
		search,
		companyFilter,
		statusFilter,
		tagFilter
	]);
	const stats = (0, import_react.useMemo)(() => ({
		total: rows.length,
		active: rows.filter((c) => c.status === "Active").length,
		companies: new Set(rows.filter((c) => c.companyId !== 0).map((c) => c.companyId)).size,
		revenue: rows.reduce((s, c) => s + c.revenue, 0),
		noCompany: rows.filter((c) => c.companyId === 0).length
	}), [rows]);
	const upcomingBirthdays = (0, import_react.useMemo)(() => rows.filter((c) => c.birthday).map((c) => ({
		c,
		d: c.birthday.slice(5)
	})).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 5), [rows]);
	const selectedActivities = activities;
	function openCreate() {
		setEditing(null);
		setDraft(emptyContact());
		setCreating(true);
	}
	function openEdit(c) {
		setEditing(c);
		setDraft({
			...c,
			tags: [...c.tags]
		});
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim() || !draft.phone.trim()) {
			toast.error("Name and phone are required");
			return;
		}
		if (editing) {
			if (!editing.backendId) return;
			updateContact.mutate({
				id: editing.backendId,
				input: contactToInput(draft)
			}, {
				onSuccess: () => toast.success(`Contact "${draft.name}" updated`),
				onError: (error) => toast.error(errorMessage(error))
			});
		} else createContact.mutate(contactToInput(draft), {
			onSuccess: () => toast.success(`Contact "${draft.name}" created`),
			onError: (error) => toast.error(errorMessage(error))
		});
		setCreating(false);
		setEditing(null);
		setDraft(emptyContact());
	}
	function remove(c) {
		if (!c.backendId) return;
		deleteContact.mutate(c.backendId, {
			onSuccess: () => {
				if (selected?.id === c.id) setSelected(null);
				toast.success(`Contact "${c.name}" deleted`);
			},
			onError: (error) => toast.error(errorMessage(error))
		});
	}
	async function addActivity(a) {
		if (!selected?.backendId) throw new Error("Save this contact before logging activity");
		await addTimelineEvent.mutateAsync({
			recordId: selected.backendId,
			type: "communication",
			body: a.description || a.title,
			meta: {
				activityType: a.type,
				title: a.title,
				description: a.description,
				outcome: a.outcome,
				happenedAt: `${a.date}T${a.time || "00:00"}:00`
			}
		});
		await contactsQuery.refetch();
	}
	async function createLeadFromContact(contact) {
		if (!contact.backendId) {
			toast.error("Save this contact before creating a linked lead");
			return;
		}
		try {
			const lead = await createLead.mutateAsync({
				name: contact.name,
				phone: contact.phone,
				email: contact.email,
				destination: contact.city,
				source: "Contact",
				status: "New",
				notes: contact.notes,
				amount: 0,
				extra: {
					customerRecordId: contact.backendId,
					companyId: contact.companyId || null,
					companyName: contact.company
				}
			});
			await api.post("/relations", {
				fromId: contact.backendId,
				toId: lead.id,
				kind: "related"
			});
			if (contact.backendId) {
				await updateContact.mutateAsync({
					id: contact.backendId,
					input: { extra: {
						...contactToInput(contact).extra,
						leads: contact.leads + 1
					} }
				});
				await addTimelineEvent.mutateAsync({
					recordId: contact.backendId,
					type: "lead_created",
					body: `Lead ${lead.reference || lead.name} created from this contact`
				});
			}
			toast.success(`Lead ${lead.reference || lead.name} created and linked to ${contact.name}`);
			await contactsQuery.refetch();
		} catch (error) {
			toast.error(errorMessage(error));
		}
	}
	const exportContacts = () => {
		const columns = [
			"Name",
			"Phone",
			"Email",
			"Company",
			"Designation",
			"City",
			"Country",
			"Status",
			"Tags",
			"Birthday",
			"Anniversary"
		];
		const quote = (value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`;
		const csv = [columns, ...filtered.map((contact) => [
			contact.name,
			contact.phone,
			contact.email,
			contact.company,
			contact.designation,
			contact.city,
			contact.country,
			contact.status,
			contact.tags.join("; "),
			contact.birthday,
			contact.anniversary
		])].map((row) => row.map(quote).join(",")).join("\r\n");
		const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
		const link = document.createElement("a");
		link.href = url;
		link.download = "contacts.csv";
		link.click();
		URL.revokeObjectURL(url);
		toast.success(`${filtered.length} contacts exported to CSV`);
	};
	const importContacts = async () => {
		if (!importFile) {
			toast.error("Choose a CSV or Excel file first");
			return;
		}
		setImportBusy(true);
		try {
			const buffer = await importFile.arrayBuffer();
			const bytes = new Uint8Array(buffer);
			let binary = "";
			for (let offset = 0; offset < bytes.length; offset += 32768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
			const isCsv = importFile.name.toLowerCase().endsWith(".csv");
			const result = await api.post("/workspace/customers/import", {
				filename: importFile.name,
				...isCsv ? { csv: new TextDecoder().decode(buffer) } : { base64: btoa(binary) }
			});
			await contactsQuery.refetch();
			setImportOpen(false);
			setImportFile(null);
			toast.success(`Imported ${result.created} contacts${result.skipped ? `; skipped ${result.skipped}` : ""}`);
			if (result.issues?.length) toast.warning(`${result.issues.length} rows need review`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not import contacts");
		} finally {
			setImportBusy(false);
		}
	};
	const cols = [
		{
			key: "name",
			label: "Contact",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: c.name,
					size: 30,
					tone: "blue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: (e) => {
							e.stopPropagation();
							setSelected(c);
						},
						className: "truncate font-semibold text-primary hover:underline",
						children: c.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "truncate text-xs text-muted-foreground",
						children: [
							c.designation,
							" · ",
							c.city
						]
					})]
				})]
			}),
			sortValue: (c) => c.name
		},
		{
			key: "contact",
			label: "Contact Info",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: c.phone
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: c.email || "—"
			})] }),
			sortValue: (c) => c.phone
		},
		{
			key: "company",
			label: "Company",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium",
				children: c.company
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: c.tags.slice(0, 2).join(", ") || "—"
			})] }),
			sortValue: (c) => c.company
		},
		{
			key: "status",
			label: "Status",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: c.status }),
			sortValue: (c) => c.status
		},
		{
			key: "activity",
			label: "Activity",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
					c.leads,
					" leads · ",
					c.bookings,
					" bookings"
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-muted-foreground",
					children: [inr(c.revenue), " revenue"]
				})]
			}),
			sortValue: (c) => c.revenue,
			align: "right"
		},
		{
			key: "last",
			label: "Last Contact",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: c.lastContact
			}),
			sortValue: (c) => c.lastContact
		},
		{
			key: "actions",
			label: "Actions",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => {
							if (!c.phone) {
								toast.error("This contact has no phone number");
								return;
							}
							window.location.href = `tel:${c.phone.replace(/[^+\d*#]/g, "")}`;
						},
						title: "Call",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => {
							if (!c.phone) {
								toast.error("This contact has no phone number");
								return;
							}
							window.open(`https://wa.me/${c.phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer");
						},
						title: "Open WhatsApp",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => openEdit(c),
						title: "Edit",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => remove(c),
						title: "Delete",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
					})
				]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Contacts",
				subtitle: `${rows.length} contacts · ${stats.active} active · ${stats.companies} companies · ${inr(stats.revenue)} revenue`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => setImportOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-4 w-4" }), "Import"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: exportContacts,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						onClick: openCreate,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Contact"]
					})
				] })
			}),
			contactsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: "Loading contacts saved in your workspace…"
			}),
			contactsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
				children: "Could not load contacts from the workspace API."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Contacts",
					value: stats.total,
					sub: "All records",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "Reachable",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Companies",
					value: stats.companies,
					sub: "Linked",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "No Company",
					value: stats.noCompany,
					sub: "Individuals",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b border-border/60 px-3 py-2.5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						className: "mb-0",
						tabs: [
							"All Contacts",
							"Birthdays",
							"Anniversaries",
							"No Company"
						],
						value: tab,
						onChange: (v) => setTab(v)
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
					flush: true,
					right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: companyFilter,
								onChange: setCompanyFilter,
								options: ["All companies", ...COMPANY_NAMES],
								placeholder: "Company"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: statusFilter,
								onChange: setStatusFilter,
								options: ["All statuses", ...CONTACT_STATUSES],
								placeholder: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: tagFilter,
								onChange: setTagFilter,
								options: ["All tags", ...TAG_NAMES],
								placeholder: "Tag"
							})
						]
					}),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search name, phone, email, company, tag…",
						value: search,
						onChange: setSearch
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-[1fr_320px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					cols,
					rows: filtered,
					getRowId: (c) => c.id,
					onRowClick: (c) => setSelected(c),
					label: "contacts",
					total: filtered.length,
					empty: "No contacts match your filters."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Upcoming Birthdays",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [upcomingBirthdays.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: "No birthdays recorded."
								}), upcomingBirthdays.map(({ c }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setSelected(c),
									className: "flex w-full items-center justify-between rounded-lg border p-2 text-left hover:bg-muted/40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
											name: c.name,
											size: 28,
											tone: "orange"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-medium",
											children: c.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-muted-foreground",
											children: c.birthday
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: "orange",
										children: "Birthday"
									})]
								}, c.id))]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Tag Cloud",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5",
								children: TAG_NAMES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setTagFilter(t),
									className: "rounded-full bg-muted px-2.5 py-1 text-xs hover:bg-accent",
									children: [
										t,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-muted-foreground",
											children: [
												"(",
												rows.filter((c) => c.tags.includes(t)).length,
												")"
											]
										})
									]
								}, t))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Actions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									className: "w-full justify-start",
									size: "sm",
									onClick: () => toast.error("Birthday wishes require an approved WhatsApp or email campaign; create one from Marketing."),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-4 w-4" }), "Send Birthday Wishes"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									className: "w-full justify-start",
									size: "sm",
									onClick: exportContacts,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export CSV"]
								})]
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit Contact — ${editing.name}` : "New Contact",
				onSave: save,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Personal Information",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Full Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "e.g. Tushar Mohan"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Phone *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.phone,
									onChange: (e) => setDraft({
										...draft,
										phone: e.target.value
									}),
									placeholder: "+91 98xxxxxxxx"
								})
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Email",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.email,
									onChange: (e) => setDraft({
										...draft,
										email: e.target.value
									}),
									placeholder: "name@gmail.com"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Designation",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.designation,
									onChange: (e) => setDraft({
										...draft,
										designation: e.target.value
									}),
									placeholder: "e.g. Director"
								})
							})] })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Company & Location",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Company",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: String(draft.companyId),
										onChange: (v) => {
											const comp = COMPANIES.find((c) => c.id === Number(v));
											setDraft({
												...draft,
												companyId: Number(v),
												company: comp ? comp.name : "—",
												gstin: comp ? comp.gstin : ""
											});
										},
										options: ["—", ...COMPANY_NAMES]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "City",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.city,
										onChange: (e) => setDraft({
											...draft,
											city: e.target.value
										}),
										placeholder: "Delhi"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Country",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.country,
										onChange: (e) => setDraft({
											...draft,
											country: e.target.value
										})
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "GSTIN (for billing)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.gstin,
										onChange: (e) => setDraft({
											...draft,
											gstin: e.target.value
										}),
										placeholder: "07AABCA1234A1Z5"
									})
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Source & Preferences",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Source",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.source,
											onChange: (v) => setDraft({
												...draft,
												source: v
											}),
											options: SOURCES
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
											options: CONTACT_STATUSES
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Preferred Channel",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.preferred,
											onChange: (v) => setDraft({
												...draft,
												preferred: v
											}),
											options: CHANNELS
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Birthday",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.birthday,
										onChange: (e) => setDraft({
											...draft,
											birthday: e.target.value
										})
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Anniversary",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.anniversary,
										onChange: (e) => setDraft({
											...draft,
											anniversary: e.target.value
										})
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Tags",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipPicker, {
										options: TAG_NAMES,
										selected: draft.tags,
										onToggle: (v) => setDraft({
											...draft,
											tags: draft.tags.includes(v) ? draft.tags.filter((x) => x !== v) : [...draft.tags, v]
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Notes",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										className: inputCls + " min-h-[80px]",
										value: draft.notes,
										onChange: (e) => setDraft({
											...draft,
											notes: e.target.value
										}),
										placeholder: "Preferences, allergies, special requests…"
									})
								})
							]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContactDetail, {
				contact: selected,
				activities: selectedActivities,
				onClose: () => setSelected(null),
				onEdit: () => {
					if (selected) {
						openEdit(selected);
						setSelected(null);
					}
				},
				onDelete: () => {
					if (selected) remove(selected);
				},
				onAddActivity: addActivity,
				onCreateLead: () => selected && void createLeadFromContact(selected)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: importOpen,
				onOpenChange: setImportOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-[480px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Import Contacts" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block cursor-pointer rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground",
								children: [importFile?.name ?? "Choose a CSV / Excel file", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "sr-only",
									type: "file",
									accept: ".csv,.xlsx,.xls",
									onChange: (event) => setImportFile(event.target.files?.[0] ?? null)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Supported: .csv, .xlsx up to 10 MB. Map columns after upload."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => setImportOpen(false),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									disabled: importBusy,
									onClick: () => void importContacts(),
									children: importBusy ? "Importing…" : "Import"
								})]
							})
						]
					})]
				})
			})
		]
	});
}
function ContactDetail({ contact, activities, onClose, onEdit, onDelete, onAddActivity, onCreateLead }) {
	if (!contact) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 flex justify-end",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute inset-0 bg-foreground/20",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative flex h-full w-full max-w-[560px] flex-col border-l bg-card shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
							name: contact.name,
							size: 36,
							tone: "blue"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: contact.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								contact.designation,
								" · ",
								contact.company
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "grid h-7 w-7 place-items-center rounded-lg hover:bg-accent",
						children: "✕"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 space-y-4 overflow-y-auto p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-1.5",
							children: [
								contact.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: t
								}, t)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: contact.status }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "violet",
									children: contact.preferred
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-3 gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Leads"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-lg font-bold",
										children: contact.leads
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Bookings"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-lg font-bold",
										children: contact.bookings
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Revenue"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-bold",
										children: inr(contact.revenue)
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
							{
								label: "Phone",
								value: contact.phone
							},
							{
								label: "Email",
								value: contact.email || "—"
							},
							{
								label: "Company",
								value: contact.company
							},
							{
								label: "Designation",
								value: contact.designation || "—"
							},
							{
								label: "City",
								value: `${contact.city}, ${contact.country}`
							},
							{
								label: "Source",
								value: contact.source
							},
							{
								label: "Birthday",
								value: contact.birthday || "—"
							},
							{
								label: "Anniversary",
								value: contact.anniversary || "—"
							},
							{
								label: "Last Contact",
								value: contact.lastContact
							},
							{
								label: "GSTIN",
								value: contact.gstin || "—"
							}
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Actions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-4 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											if (contact.phone) window.location.href = `tel:${contact.phone.replace(/[^+\d*#]/g, "")}`;
											else toast.error("This contact has no phone number");
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4" }), "Call"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											if (contact.phone) window.open(`https://wa.me/${contact.phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer");
											else toast.error("This contact has no phone number");
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), "WhatsApp"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											if (contact.email) window.location.href = `mailto:${contact.email}`;
											else toast.error("This contact has no email address");
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Email"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: onCreateLead,
										disabled: !contact.backendId,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Lead"]
									})
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityTimeline, {
							activities,
							onAdd: onAddActivity
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Notes",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: contact.notes || "No notes yet."
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 border-t p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: onEdit,
						children: "Edit"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: onDelete,
						children: "Delete"
					})]
				})
			]
		})]
	});
}
/**
* Companies tab — full CRUD with linked contacts, travel policy, cost
* centres, outstanding aging and consolidated billing. Cross-links to the
* contacts that belong to each company.
*/
function emptyCompany() {
	return {
		id: 0,
		name: "",
		industry: INDUSTRIES[0],
		gstin: "",
		pan: "",
		website: "",
		phone: "",
		email: "",
		billingAddress: "",
		city: "",
		state: "",
		country: "India",
		pincode: "",
		size: "11-50",
		status: "Prospect",
		accountManager: MANAGERS[0],
		contacts: 0,
		openLeads: 0,
		bookings: 0,
		revenue: 0,
		outstanding: 0,
		tags: [],
		notes: "",
		travelPolicy: "",
		costCentres: [],
		gstApplicable: true,
		paymentTerms: "Net 30"
	};
}
function recordToCompany(record) {
	const extra = record.extra ?? {};
	const tags = Array.isArray(extra["tags"]) ? extra["tags"].map(String) : [];
	const costCentres = Array.isArray(extra["costCentres"]) ? extra["costCentres"].map(String) : [];
	const size = [
		"1-10",
		"11-50",
		"51-200",
		"201-1000",
		"1000+"
	].includes(String(extra["size"])) ? String(extra["size"]) : "11-50";
	const status = record.status === "Inactive" || record.status === "Prospect" ? record.status : record.status === "Pending" ? "Prospect" : "Active";
	return {
		id: numericId(record.reference || record.id),
		backendId: record.id,
		name: record.name,
		industry: String(extra["industry"] ?? "Other"),
		gstin: String(extra["gstin"] ?? ""),
		pan: String(extra["pan"] ?? ""),
		website: String(extra["website"] ?? ""),
		phone: record.phone,
		email: record.email,
		billingAddress: String(extra["billingAddress"] ?? ""),
		city: String(extra["city"] ?? ""),
		state: String(extra["state"] ?? ""),
		country: String(extra["country"] ?? "India"),
		pincode: String(extra["pincode"] ?? ""),
		size,
		status,
		accountManager: record.owner || "Unassigned",
		contacts: extraNumber(record, "contacts"),
		openLeads: extraNumber(record, "openLeads"),
		bookings: extraNumber(record, "bookings"),
		revenue: record.amount || extraNumber(record, "revenue"),
		outstanding: extraNumber(record, "outstanding"),
		tags,
		notes: record.notes,
		travelPolicy: String(extra["travelPolicy"] ?? ""),
		costCentres,
		gstApplicable: extraBool(record, "gstApplicable", true),
		paymentTerms: String(extra["paymentTerms"] ?? "Net 30")
	};
}
function companyToInput(company) {
	return {
		name: company.name,
		phone: company.phone,
		email: company.email,
		owner: company.accountManager,
		status: company.status,
		notes: company.notes,
		extra: {
			industry: company.industry,
			gstin: company.gstin,
			pan: company.pan,
			website: company.website,
			billingAddress: company.billingAddress,
			city: company.city,
			state: company.state,
			country: company.country,
			pincode: company.pincode,
			size: company.size,
			tags: company.tags,
			travelPolicy: company.travelPolicy,
			costCentres: company.costCentres,
			gstApplicable: company.gstApplicable,
			paymentTerms: company.paymentTerms
		}
	};
}
function CompaniesTab() {
	const [rows, setRows] = (0, import_react.useState)([]);
	const companiesQuery = useModuleRecords("companies", { pageSize: 500 });
	const contactsQuery = useModuleRecords("customers", { pageSize: 500 });
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const bookingsQuery = useModuleRecords("bookings", { pageSize: 500 });
	const invoicesQuery = useModuleRecords("finance", { pageSize: 500 });
	const createCompany = useCreateRecord("companies");
	const updateCompany = useUpdateRecord("companies");
	const deleteCompany = useDeleteRecord("companies");
	const [tab, setTab] = (0, import_react.useState)("All Companies");
	const [search, setSearch] = (0, import_react.useState)("");
	const [industryFilter, setIndustryFilter] = (0, import_react.useState)("All industries");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyCompany());
	const [importOpen, setImportOpen] = (0, import_react.useState)(false);
	const [importFile, setImportFile] = (0, import_react.useState)(null);
	const [importBusy, setImportBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!companiesQuery.data) return;
		const contacts = contactsQuery.data?.items ?? [];
		const leads = leadsQuery.data?.items ?? [];
		const bookings = bookingsQuery.data?.items ?? [];
		const invoices = invoicesQuery.data?.items ?? [];
		const belongs = (record, company) => String(record.extra?.["companyId"] ?? "") === company.backendId || String(record.extra?.["companyName"] ?? record.extra?.["company"] ?? "").trim().toLowerCase() === company.name.trim().toLowerCase();
		setRows(companiesQuery.data.items.map((record) => {
			const company = recordToCompany(record);
			const companyContacts = contacts.filter((item) => belongs(item, company));
			const companyLeads = leads.filter((item) => belongs(item, company) && ![
				"Won",
				"Lost",
				"Closed",
				"Cancelled"
			].includes(item.status));
			const companyBookings = bookings.filter((item) => belongs(item, company) && !["Cancelled", "Refunded"].includes(item.status));
			const companyInvoices = invoices.filter((item) => (item.tab === "Invoices" || item.tab === null) && belongs(item, company));
			const outstanding = companyInvoices.reduce((sum, invoice) => {
				if (["Paid", "Cancelled"].includes(invoice.status)) return sum;
				const collected = (Array.isArray(invoice.extra?.["payments"]) ? invoice.extra["payments"] : []).reduce((paid, payment) => paid + Number(payment["amount"] ?? 0), 0);
				return sum + Math.max(0, invoice.amount - collected);
			}, 0);
			const revenue = companyInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
			return {
				...company,
				contacts: companyContacts.length,
				openLeads: companyLeads.length,
				bookings: companyBookings.length,
				revenue,
				outstanding
			};
		}));
	}, [
		companiesQuery.data,
		contactsQuery.data,
		leadsQuery.data,
		bookingsQuery.data,
		invoicesQuery.data
	]);
	const filtered = (0, import_react.useMemo)(() => rows.filter((c) => {
		if (tab === "Active" && c.status !== "Active") return false;
		if (tab === "Prospects" && c.status !== "Prospect") return false;
		if (tab === "Partners" && !c.tags.includes("Partner")) return false;
		if (industryFilter !== "All industries" && c.industry !== industryFilter) return false;
		if (statusFilter !== "All statuses" && c.status !== statusFilter) return false;
		if (search && !`${c.name} ${c.city} ${c.industry} ${c.gstin} ${c.tags.join(" ")}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	}), [
		rows,
		tab,
		search,
		industryFilter,
		statusFilter
	]);
	const stats = (0, import_react.useMemo)(() => ({
		total: rows.length,
		active: rows.filter((c) => c.status === "Active").length,
		prospects: rows.filter((c) => c.status === "Prospect").length,
		revenue: rows.reduce((s, c) => s + c.revenue, 0),
		outstanding: rows.reduce((s, c) => s + c.outstanding, 0),
		contacts: rows.reduce((s, c) => s + c.contacts, 0)
	}), [rows]);
	const linkedContacts = (0, import_react.useMemo)(() => (contactsQuery.data?.items ?? []).filter((record) => selected && (String(record.extra?.["companyId"] ?? "") === selected.backendId || String(record.extra?.["companyName"] ?? record.extra?.["company"] ?? "").toLowerCase() === selected.name.toLowerCase())).map((record) => ({
		id: numericId(record.reference || record.id),
		backendId: record.id,
		name: record.name,
		phone: record.phone,
		email: record.email,
		companyId: selected ? selected.id : 0,
		company: selected?.name ?? "",
		designation: String(record.extra?.["designation"] ?? ""),
		city: String(record.extra?.["city"] ?? ""),
		country: String(record.extra?.["country"] ?? ""),
		tags: Array.isArray(record.extra?.["tags"]) ? record.extra["tags"].map(String) : [],
		source: record.source,
		status: record.status === "Inactive" ? "Inactive" : record.status === "Active" ? "Active" : "Prospect",
		preferred: "Email",
		birthday: "",
		anniversary: "",
		lastContact: record.updatedAt.slice(0, 10),
		notes: record.notes,
		leads: 0,
		bookings: 0,
		revenue: record.amount,
		gstin: String(record.extra?.["gstin"] ?? "")
	})), [contactsQuery.data, selected]);
	const allOutstandingInvoices = (0, import_react.useMemo)(() => (invoicesQuery.data?.items ?? []).filter((record) => record.tab === "Invoices" || record.tab === null).filter((record) => !["Paid", "Cancelled"].includes(record.status)).map((record) => {
		const dueDate = String(record.extra?.["dueISO"] ?? record.extra?.["dueDate"] ?? "").slice(0, 10);
		const daysOverdue = dueDate ? Math.max(0, Math.floor((Date.now() - (/* @__PURE__ */ new Date(`${dueDate}T00:00:00Z`)).getTime()) / 864e5)) : 0;
		const collected = (Array.isArray(record.extra?.["payments"]) ? record.extra["payments"] : []).reduce((sum, payment) => sum + Number(payment["amount"] ?? 0), 0);
		return {
			id: numericId(record.reference || record.id),
			invoiceNo: record.reference || record.name,
			amount: Math.max(0, record.amount - collected),
			dueDate: dueDate || "—",
			daysOverdue,
			bucket: daysOverdue > 60 ? "60+" : daysOverdue > 30 ? "31-60" : daysOverdue > 0 ? "1-30" : "Current",
			companyId: String(record.extra?.["companyId"] ?? ""),
			companyName: String(record.extra?.["companyName"] ?? record.extra?.["company"] ?? "")
		};
	}).filter((invoice) => invoice.amount > 0), [invoicesQuery.data]);
	const companyInvoices = (0, import_react.useMemo)(() => selected ? allOutstandingInvoices.filter((invoice) => invoice.companyId === selected.backendId || invoice.companyName.trim().toLowerCase() === selected.name.trim().toLowerCase()) : [], [allOutstandingInvoices, selected]);
	function exportCompanies() {
		const columns = [
			"name",
			"industry",
			"gstin",
			"pan",
			"website",
			"phone",
			"email",
			"billingAddress",
			"city",
			"state",
			"country",
			"pincode",
			"size",
			"status",
			"accountManager",
			"paymentTerms",
			"travelPolicy",
			"notes"
		];
		const escape = (value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`;
		const csv = [columns.join(","), ...rows.map((company) => columns.map((key) => escape(company[key])).join(","))].join("\r\n");
		const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
		const link = document.createElement("a");
		link.href = url;
		link.download = "companies.csv";
		link.click();
		URL.revokeObjectURL(url);
	}
	async function importCompanies() {
		if (!importFile) {
			toast.error("Choose a CSV or Excel file first");
			return;
		}
		if (importFile.size > 10485760) {
			toast.error("The file must be 10 MB or smaller");
			return;
		}
		setImportBusy(true);
		try {
			const bytes = new Uint8Array(await importFile.arrayBuffer());
			let binary = "";
			bytes.forEach((byte) => {
				binary += String.fromCharCode(byte);
			});
			const result = await api.post("/workspace/companies/import", {
				filename: importFile.name,
				base64: btoa(binary)
			});
			await companiesQuery.refetch();
			toast.success(`Imported ${result.created} companies${result.skipped ? `; ${result.skipped} rows skipped` : ""}`);
			if (result.issues?.length) toast.warning(result.issues.slice(0, 3).map((issue) => `Row ${issue.row}: ${issue.message}`).join(" · "));
			setImportOpen(false);
			setImportFile(null);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setImportBusy(false);
		}
	}
	function openCreate() {
		setEditing(null);
		setDraft(emptyCompany());
		setCreating(true);
	}
	function openEdit(c) {
		setEditing(c);
		setDraft({
			...c,
			tags: [...c.tags],
			costCentres: [...c.costCentres]
		});
		setCreating(true);
	}
	async function save() {
		if (!draft.name.trim()) {
			toast.error("Company name is required");
			return;
		}
		try {
			if (editing) {
				if (!editing.backendId) throw new Error("This company is not linked to a workspace record");
				await updateCompany.mutateAsync({
					id: editing.backendId,
					input: companyToInput(draft)
				});
				toast.success(`Company "${draft.name}" updated`);
			} else {
				await createCompany.mutateAsync(companyToInput(draft));
				toast.success(`Company "${draft.name}" created`);
			}
			setCreating(false);
			setEditing(null);
			setDraft(emptyCompany());
		} catch (error) {
			toast.error(errorMessage(error));
		}
	}
	function remove(c) {
		if (!c.backendId) return;
		deleteCompany.mutate(c.backendId, {
			onSuccess: () => {
				if (selected?.id === c.id) setSelected(null);
				toast.success(`Company "${c.name}" deleted`);
			},
			onError: (error) => toast.error(errorMessage(error))
		});
	}
	const cols = [
		{
			key: "name",
			label: "Company",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-4 w-4" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: (e) => {
							e.stopPropagation();
							setSelected(c);
						},
						className: "truncate font-semibold text-primary hover:underline",
						children: c.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "truncate text-xs text-muted-foreground",
						children: [
							c.industry,
							" · ",
							c.city
						]
					})]
				})]
			}),
			sortValue: (c) => c.name
		},
		{
			key: "gstin",
			label: "GSTIN",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs",
				children: c.gstin || "—"
			}),
			sortValue: (c) => c.gstin
		},
		{
			key: "contacts",
			label: "Contacts",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [c.contacts, " contacts"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-muted-foreground",
					children: [c.openLeads, " open leads"]
				})]
			}),
			sortValue: (c) => c.contacts
		},
		{
			key: "business",
			label: "Business",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [c.bookings, " bookings"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground",
					children: inr(c.revenue)
				})]
			}),
			sortValue: (c) => c.revenue,
			align: "right"
		},
		{
			key: "outstanding",
			label: "Outstanding",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: c.outstanding > 0 ? "text-sm font-semibold text-warning" : "text-sm text-muted-foreground",
				children: inr(c.outstanding)
			}),
			sortValue: (c) => c.outstanding,
			align: "right"
		},
		{
			key: "status",
			label: "Status",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: c.status }),
			sortValue: (c) => c.status
		},
		{
			key: "manager",
			label: "Account Mgr",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs",
				children: c.accountManager
			}),
			sortValue: (c) => c.accountManager
		},
		{
			key: "actions",
			label: "Actions",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						size: "sm",
						variant: "ghost",
						title: "Call",
						disabled: !c.phone,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: c.phone ? `tel:${c.phone}` : void 0,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						size: "sm",
						variant: "ghost",
						title: "Email",
						disabled: !c.email,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: c.email ? `mailto:${c.email}` : void 0,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5" })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => openEdit(c),
						title: "Edit",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => remove(c),
						title: "Delete",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
					})
				]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Companies",
				subtitle: `${rows.length} companies · ${stats.active} active · ${stats.contacts} contacts · ${inr(stats.revenue)} revenue · ${inr(stats.outstanding)} outstanding`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => setImportOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-4 w-4" }), "Import"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: exportCompanies,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						onClick: openCreate,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Company"]
					})
				] })
			}),
			companiesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: "Loading companies saved in your workspace…"
			}),
			companiesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
				children: "Could not load companies from the workspace API."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Companies",
					value: stats.total,
					sub: "All records",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "Paying clients",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Prospects",
					value: stats.prospects,
					sub: "In pipeline",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Outstanding",
					value: inr(stats.outstanding),
					sub: "To collect",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-5 w-5" }),
					tone: "red"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b border-border/60 px-3 py-2.5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						className: "mb-0",
						tabs: [
							"All Companies",
							"Active",
							"Prospects",
							"Partners"
						],
						value: tab,
						onChange: (v) => setTab(v)
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
					flush: true,
					right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: industryFilter,
							onChange: setIndustryFilter,
							options: ["All industries", ...INDUSTRIES],
							placeholder: "Industry"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: statusFilter,
							onChange: setStatusFilter,
							options: ["All statuses", ...COMPANY_STATUSES],
							placeholder: "Status"
						})]
					}),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search company, city, GSTIN, tag…",
						value: search,
						onChange: setSearch
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-[1fr_340px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					cols,
					rows: filtered,
					getRowId: (c) => c.id,
					onRowClick: (c) => setSelected(c),
					label: "companies",
					total: filtered.length,
					empty: "No companies match your filters."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Top Companies by Revenue",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: [...rows].sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setSelected(c),
									className: "flex w-full items-center justify-between rounded-lg border p-2 text-left hover:bg-muted/40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-sm font-medium",
											children: c.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-muted-foreground",
											children: [
												c.city,
												" · ",
												c.contacts,
												" contacts"
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-semibold",
										children: inr(c.revenue)
									})]
								}, c.id))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Outstanding Aging",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 text-sm",
								children: [[
									"Current",
									"1-30",
									"31-60",
									"60+"
								].map((bucket) => {
									const amt = allOutstandingInvoices.filter((i) => i.bucket === bucket).reduce((s, i) => s + i.amount, 0);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: bucket === "Current" ? "Current (not due)" : `${bucket} days`
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: bucket === "60+" ? "font-medium text-destructive" : "font-medium",
											children: inr(amt)
										})]
									}, bucket);
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between border-t pt-2 font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Outstanding" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(stats.outstanding) })]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Actions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										className: "w-full justify-start",
										size: "sm",
										onClick: () => {
											window.location.assign("/invoices");
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Generate Consolidated Invoice"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										className: "w-full justify-start",
										size: "sm",
										disabled: !selected,
										onClick: () => {
											if (selected) openEdit(selected);
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-4 w-4" }), "Edit Travel Policy"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										className: "w-full justify-start",
										size: "sm",
										disabled: !rows.some((company) => company.email && company.outstanding > 0),
										onClick: () => {
											const recipients = rows.filter((company) => company.email && company.outstanding > 0).map((company) => company.email).join(",");
											window.location.href = `mailto:${encodeURIComponent(recipients)}?subject=${encodeURIComponent("Outstanding travel invoice reminder")}`;
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-4 w-4" }), "Send Payment Reminders"]
									})
								]
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit Company — ${editing.name}` : "New Company",
				onSave: save,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Company Identity",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Company Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Acme Corp"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Industry",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.industry,
									onChange: (v) => setDraft({
										...draft,
										industry: v
									}),
									options: INDUSTRIES
								})
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "GSTIN",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.gstin,
									onChange: (e) => setDraft({
										...draft,
										gstin: e.target.value
									}),
									placeholder: "07AABCA1234A1Z5"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "PAN",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.pan,
									onChange: (e) => setDraft({
										...draft,
										pan: e.target.value
									}),
									placeholder: "AABCA1234A"
								})
							})] })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Contact Details",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Website",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.website,
										onChange: (e) => setDraft({
											...draft,
											website: e.target.value
										}),
										placeholder: "www.acme.com"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Phone",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.phone,
										onChange: (e) => setDraft({
											...draft,
											phone: e.target.value
										}),
										placeholder: "+91 22 4000 1111"
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Email",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.email,
										onChange: (e) => setDraft({
											...draft,
											email: e.target.value
										}),
										placeholder: "travel@acme.com"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Billing Address",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.billingAddress,
										onChange: (e) => setDraft({
											...draft,
											billingAddress: e.target.value
										}),
										placeholder: "Street, area"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "City",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inputCls,
											value: draft.city,
											onChange: (e) => setDraft({
												...draft,
												city: e.target.value
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "State",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inputCls,
											value: draft.state,
											onChange: (e) => setDraft({
												...draft,
												state: e.target.value
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Pincode",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inputCls,
											value: draft.pincode,
											onChange: (e) => setDraft({
												...draft,
												pincode: e.target.value
											})
										})
									})
								] })
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Account & Billing",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Size",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.size,
										onChange: (v) => setDraft({
											...draft,
											size: v
										}),
										options: COMPANY_SIZES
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
										options: COMPANY_STATUSES
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Account Manager",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.accountManager,
										onChange: (v) => setDraft({
											...draft,
											accountManager: v
										}),
										options: MANAGERS
									})
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Payment Terms",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.paymentTerms,
									onChange: (v) => setDraft({
										...draft,
										paymentTerms: v
									}),
									options: [
										"Advance",
										"Net 15",
										"Net 30",
										"Net 45",
										"Net 60"
									]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "GST Applicable",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex h-9 items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: draft.gstApplicable,
										onChange: (e) => setDraft({
											...draft,
											gstApplicable: e.target.checked
										}),
										className: "h-4 w-4 accent-primary"
									}), "Charge GST"]
								})
							})] })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Travel Policy & Cost Centres",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Travel Policy",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										className: inputCls + " min-h-[70px]",
										value: draft.travelPolicy,
										onChange: (e) => setDraft({
											...draft,
											travelPolicy: e.target.value
										}),
										placeholder: "Economy class for < 4 hrs, hotel cap ₹8,000/night…"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Cost Centres (comma separated)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.costCentres.join(", "),
										onChange: (e) => setDraft({
											...draft,
											costCentres: e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
										}),
										placeholder: "Sales, Engineering, HR"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Tags",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipPicker, {
										options: TAG_NAMES,
										selected: draft.tags,
										onToggle: (v) => setDraft({
											...draft,
											tags: draft.tags.includes(v) ? draft.tags.filter((x) => x !== v) : [...draft.tags, v]
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Notes",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										className: inputCls + " min-h-[60px]",
										value: draft.notes,
										onChange: (e) => setDraft({
											...draft,
											notes: e.target.value
										}),
										placeholder: "Procurement notes, preferences…"
									})
								})
							]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompanyDetail, {
				company: selected,
				linkedContacts,
				invoices: companyInvoices,
				onClose: () => setSelected(null),
				onEdit: () => {
					if (selected) {
						openEdit(selected);
						setSelected(null);
					}
				},
				onDelete: () => {
					if (selected) remove(selected);
				},
				onSelectContact: () => {
					window.location.assign("/contacts");
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: importOpen,
				onOpenChange: setImportOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-[480px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Import Companies" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block cursor-pointer rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground",
								children: [importFile?.name ?? "Drop CSV / Excel here or click to browse", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "sr-only",
									type: "file",
									accept: ".csv,.xlsx,.xls",
									onChange: (event) => setImportFile(event.target.files?.[0] ?? null)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Supported: .csv, .xlsx up to 10 MB."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => setImportOpen(false),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									disabled: importBusy,
									onClick: () => void importCompanies(),
									children: importBusy ? "Importing…" : "Import"
								})]
							})
						]
					})]
				})
			})
		]
	});
}
function CompanyDetail({ company, linkedContacts, invoices, onClose, onEdit, onDelete, onSelectContact }) {
	if (!company) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 flex justify-end",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute inset-0 bg-foreground/20",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative flex h-full w-full max-w-[640px] flex-col border-l bg-card shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-4 w-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: company.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								company.industry,
								" · ",
								company.city
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "grid h-7 w-7 place-items-center rounded-lg hover:bg-accent",
						children: "✕"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 space-y-4 overflow-y-auto p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-1.5",
							children: [
								company.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: t
								}, t)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: company.status }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
									tone: "violet",
									children: [company.size, " employees"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-4 gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Contacts"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-lg font-bold",
										children: company.contacts
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Leads"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-lg font-bold",
										children: company.openLeads
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Bookings"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-lg font-bold",
										children: company.bookings
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted-foreground",
										children: "Revenue"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-bold",
										children: inr(company.revenue)
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
							{
								label: "Industry",
								value: company.industry
							},
							{
								label: "GSTIN",
								value: company.gstin || "—"
							},
							{
								label: "PAN",
								value: company.pan || "—"
							},
							{
								label: "Website",
								value: company.website || "—"
							},
							{
								label: "Phone",
								value: company.phone || "—"
							},
							{
								label: "Email",
								value: company.email || "—"
							},
							{
								label: "Billing Address",
								value: `${company.billingAddress}, ${company.city}, ${company.state} ${company.pincode}`
							},
							{
								label: "Account Manager",
								value: company.accountManager
							},
							{
								label: "Payment Terms",
								value: company.paymentTerms
							},
							{
								label: "GST Applicable",
								value: company.gstApplicable ? "Yes" : "No"
							},
							{
								label: "Cost Centres",
								value: company.costCentres.join(", ") || "—"
							}
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: `Linked Contacts (${linkedContacts.length})`,
							children: linkedContacts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "py-4 text-center text-sm text-muted-foreground",
								children: "No contacts linked to this company."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: linkedContacts.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => onSelectContact(c),
									className: "flex w-full items-center gap-2 rounded-lg border p-2 text-left hover:bg-muted/40",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
											name: c.name,
											size: 30,
											tone: "blue"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate text-sm font-medium",
												children: c.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "truncate text-xs text-muted-foreground",
												children: [
													c.designation,
													" · ",
													c.phone
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4 text-muted-foreground" })
									]
								}, c.id))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Travel Policy",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: company.travelPolicy || "No travel policy defined."
							})
						}),
						company.outstanding > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Outstanding Invoices",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									invoices.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted-foreground",
										children: "No detailed invoice data."
									}),
									invoices.map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between rounded-lg border p-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-medium",
											children: inv.invoiceNo
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-muted-foreground",
											children: [
												"Due ",
												inv.dueDate,
												" ·",
												" ",
												inv.daysOverdue > 0 ? `${inv.daysOverdue}d overdue` : "not due"
											]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-right",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-semibold",
												children: inr(inv.amount)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: inv.bucket === "60+" ? "red" : inv.bucket === "31-60" ? "orange" : inv.bucket === "1-30" ? "orange" : "green",
												children: inv.bucket
											})]
										})]
									}, inv.id)),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between border-t pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-semibold",
											children: "Total Outstanding"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-bold text-warning",
											children: inr(company.outstanding)
										})]
									})
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Notes",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: company.notes || "No notes yet."
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Actions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => window.location.assign("/leads"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Lead"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => window.location.assign("/quotations"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), "New Quotation"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => window.location.assign("/invoices"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Consolidated Invoice"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: onEdit,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-4 w-4" }), "Edit Policy"]
									})
								]
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 border-t p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: onEdit,
						children: "Edit"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: onDelete,
						children: "Delete"
					})]
				})
			]
		})]
	});
}
/**
* Tags management — CRUD for the contact/company tag cloud, backed by the
* organisation's `/tags` API. Usage counts are computed server-side: the
* backend counts how many records carry each tag.
*/
var TYPES = [
	"Lead",
	"Contact",
	"Company",
	"Package",
	"General"
];
var COLORS = [
	"blue",
	"green",
	"red",
	"orange",
	"violet",
	"gray",
	"pink"
];
var STATUSES = ["Active", "Inactive"];
function emptyDraft() {
	return {
		name: "",
		type: "General",
		color: "blue",
		status: "Active"
	};
}
function TagsTab() {
	const [search, setSearch] = (0, import_react.useState)("");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyDraft());
	const tagsQuery = useTags();
	const createTag = useCreateTag();
	const updateTag = useUpdateTag();
	const deleteTag = useDeleteTag();
	const rows = tagsQuery.data ?? [];
	const filtered = rows.filter((t) => !search || t.name.toLowerCase().includes(search.toLowerCase()));
	const stats = {
		total: rows.length,
		used: rows.filter((t) => t.count > 0).length,
		totalUsage: rows.reduce((s, t) => s + t.count, 0),
		mostUsed: [...rows].sort((a, b) => b.count - a.count)[0]?.name ?? "—"
	};
	function openCreate() {
		setEditing(null);
		setDraft(emptyDraft());
		setCreating(true);
	}
	function openEdit(t) {
		setEditing(t);
		setDraft({
			name: t.name,
			type: t.type,
			color: t.color,
			status: t.status
		});
		setCreating(true);
	}
	function save() {
		const name = draft.name.trim();
		if (!name) {
			toast.error("Tag name is required");
			return;
		}
		const done = (message) => {
			toast.success(message);
			setCreating(false);
			setEditing(null);
			setDraft(emptyDraft());
		};
		const failed = (e) => toast.error(e instanceof Error ? e.message : "Could not save tag");
		if (editing) updateTag.mutate({
			id: editing.id,
			input: {
				name,
				type: draft.type,
				color: draft.color,
				status: draft.status
			}
		}, {
			onSuccess: () => done(`Tag "${name}" updated`),
			onError: failed
		});
		else createTag.mutate({
			name,
			type: draft.type,
			color: draft.color,
			status: draft.status
		}, {
			onSuccess: () => done(`Tag "${name}" created`),
			onError: failed
		});
	}
	function remove(t) {
		deleteTag.mutate(t.id, {
			onSuccess: () => toast.success(`Tag "${t.name}" deleted`),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete tag")
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Tags",
				subtitle: `${rows.length} tags · ${stats.used} in use · ${stats.totalUsage} total assignments`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Tag"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Tags",
					value: stats.total,
					sub: "Defined",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "In Use",
					value: stats.used,
					sub: "Has assignments",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Assignments",
					value: stats.totalUsage,
					sub: "Across all records",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Most Used",
					value: stats.mostUsed,
					sub: "Top tag",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search tags…",
				value: search,
				onChange: setSearch
			}) }),
			tagsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Tags",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-2 text-sm text-muted-foreground",
					children: "Loading tags…"
				})
			}),
			tagsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Tags",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-2 text-sm text-destructive",
					children: tagsQuery.error instanceof Error ? tagsQuery.error.message : "Could not load tags."
				})
			}),
			!tagsQuery.isLoading && !tagsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Tag Cloud",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [filtered.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "group flex items-center gap-2 rounded-[10px] border border-input bg-card px-3 py-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: t.color,
								children: t.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-muted-foreground",
								children: [t.count, " uses"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-6 w-6 place-items-center rounded hover:bg-accent",
									onClick: () => openEdit(t),
									title: "Edit",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3 w-3" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-6 w-6 place-items-center rounded hover:bg-accent",
									onClick: () => remove(t),
									title: "Delete",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3 w-3" })
								})]
							})
						]
					}, t.id)), filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-4 text-sm text-muted-foreground",
						children: "No tags found."
					})]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Tag List",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 font-semibold",
									children: "Tag"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 font-semibold",
									children: "Type"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 font-semibold",
									children: "Color"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 font-semibold",
									children: "Status"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-center font-semibold",
									children: "Usage"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right font-semibold",
									children: "Actions"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [filtered.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t hover:bg-muted/40",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
										tone: t.color,
										children: t.name
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2.5 text-muted-foreground",
									children: t.type
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs capitalize text-muted-foreground",
										children: t.color
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-medium ${t.status === "Active" ? "text-success" : "text-muted-foreground"}`,
										children: t.status
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2.5 text-center font-semibold",
									children: t.count
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-end gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "grid h-7 w-7 place-items-center rounded-md border hover:bg-accent",
											onClick: () => openEdit(t),
											title: "Edit",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "grid h-7 w-7 place-items-center rounded-md border hover:bg-accent",
											onClick: () => remove(t),
											title: "Delete",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
										})]
									})
								})
							]
						}, t.id)), filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							colSpan: 6,
							className: "px-3 py-6 text-center text-sm text-muted-foreground",
							children: "No tags found."
						}) })] })]
					})
				})
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit Tag — ${editing.name}` : "New Tag",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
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
									placeholder: "VIP"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Type",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: inputCls,
									value: draft.type,
									onChange: (e) => setDraft({
										...draft,
										type: e.target.value
									}),
									children: TYPES.map((type) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: type,
										children: type
									}, type))
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: inputCls,
									value: draft.status,
									onChange: (e) => setDraft({
										...draft,
										status: e.target.value
									}),
									children: STATUSES.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: status,
										children: status
									}, status))
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Color",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: COLORS.map((color) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setDraft({
											...draft,
											color
										}),
										className: `flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${draft.color === color ? "border-primary ring-2 ring-ring/30" : ""}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `inline-block h-3 w-3 rounded-full ${color === "blue" ? "bg-primary" : color === "green" ? "bg-success" : color === "red" ? "bg-destructive" : color === "orange" ? "bg-warning" : color === "violet" ? "bg-violet" : color === "pink" ? "bg-pink" : "bg-muted-foreground"}` }), color]
									}, color))
								})
							})
						]
					})
				})
			})
		]
	});
}
/**
* Contacts & Companies module — top-level orchestrator.
*
* Contacts and companies are deeply linked (a contact belongs to a company,
* a company lists its contacts), so they live in a single module with a tab
* bar. The module accepts an initial tab so the /companies route can land
* directly on the Companies view while sharing the same state and data.
*/
var TABS = [
	{
		label: "Contacts",
		icon: Users,
		component: ContactsTab
	},
	{
		label: "Companies",
		icon: Building2,
		component: CompaniesTab
	},
	{
		label: "Tags",
		icon: Tag,
		component: TagsTab
	}
];
function ContactsModule({ initialTab = "Contacts" }) {
	const [tab, setTab] = (0, import_react.useState)(initialTab);
	const ActiveComponent = (TABS.find((t) => t.label === tab) ?? TABS[0]).component;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mb-5 inline-flex max-w-full flex-wrap gap-0.5 rounded-full bg-muted/70 p-1",
		children: TABS.map((t) => {
			const Icon = t.icon;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: () => setTab(t.label),
				className: cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all", tab === t.label ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.10)]" : "text-muted-foreground hover:text-foreground"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3.5 w-3.5" }), t.label]
			}, t.label);
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveComponent, {})] });
}
//#endregion
export { ContactsModule as t };
