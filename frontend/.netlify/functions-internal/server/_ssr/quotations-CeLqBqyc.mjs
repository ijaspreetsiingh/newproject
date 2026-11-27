import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as useCurrentOrganization, F as useDeleteRecord, Lt as useUpdateRecord, T as useCreateRecord, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { $t as IndianRupee, C as TrendingUp, Cn as Copy, D as Ticket, Fn as CircleCheck, Jn as CalendarClock, Mt as MessageCircle, O as Target, Rt as Mail, T as Trash2, W as Share2, X as Rows3, _n as Eye, ar as Ban, it as QrCode, n as X, or as BadgeCheck, ot as Plus, pn as FileText, q as Send, qt as LayoutGrid, vt as Pencil, x as Trophy, xn as Download } from "../_libs/lucide-react.mjs";
import { C as Progress, D as SheetContent, E as Sheet, I as TabBar, L as Timeline, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, T as SegmentedControl, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, p as Empty, w as SearchBox, x as PageHeader, y as KanbanBoard } from "./kit-DUwfeiWe.mjs";
import { n as extraNumber, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF, c as inr, r as LEADS, t as DESTS } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { t as SendChoice } from "./send-choice-B_zOxoZM.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/quotations-CeLqBqyc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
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
var ONES = [
	"",
	"One",
	"Two",
	"Three",
	"Four",
	"Five",
	"Six",
	"Seven",
	"Eight",
	"Nine",
	"Ten",
	"Eleven",
	"Twelve",
	"Thirteen",
	"Fourteen",
	"Fifteen",
	"Sixteen",
	"Seventeen",
	"Eighteen",
	"Nineteen"
];
var TENS = [
	"",
	"",
	"Twenty",
	"Thirty",
	"Forty",
	"Fifty",
	"Sixty",
	"Seventy",
	"Eighty",
	"Ninety"
];
function twoDigit(n) {
	if (n < 20) return ONES[n] ?? "";
	const t = TENS[Math.floor(n / 10)] ?? "";
	const o = ONES[n % 10] ?? "";
	return o ? `${t} ${o}` : t;
}
function amountInWords(amount) {
	const n = Math.round(amount);
	if (n <= 0) return "Zero Rupees Only";
	const crore = Math.floor(n / 1e7);
	const lakh = Math.floor(n % 1e7 / 1e5);
	const thousand = Math.floor(n % 1e5 / 1e3);
	const hundred = Math.floor(n % 1e3 / 100);
	const rest = n % 100;
	const parts = [];
	if (crore) parts.push(`${twoDigit(crore)} Crore`);
	if (lakh) parts.push(`${twoDigit(lakh)} Lakh`);
	if (thousand) parts.push(`${twoDigit(thousand)} Thousand`);
	if (hundred) parts.push(`${ONES[hundred] ?? ""} Hundred`);
	if (rest) parts.push(twoDigit(rest));
	return `${parts.join(" ")} Rupees Only`;
}
var lineGross = (i) => i.qty * i.rate;
var lineNet = (i) => lineGross(i) * (1 - i.discount / 100);
function quoteTotals(items) {
	const subtotal = items.reduce((s, i) => s + lineGross(i), 0);
	const discount = items.reduce((s, i) => s + lineGross(i) * i.discount / 100, 0);
	const taxable = subtotal - discount;
	const tax = items.reduce((s, i) => s + lineNet(i) * i.tax / 100, 0);
	return {
		subtotal,
		discount,
		taxable,
		tax,
		total: Math.round(taxable + tax)
	};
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
	const dest = DESTS[i % DESTS.length] ?? "Manali";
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
function recordToQuote(record) {
	const extra = record.extra ?? {};
	const items = Array.isArray(extra["items"]) ? extra["items"] : [];
	const asStrings = (value, fallback) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : fallback;
	const status = [
		"Draft",
		"Sent",
		"Viewed",
		"Accepted",
		"Rejected",
		"Expired"
	].includes(record.status) ? record.status : "Draft";
	const date = record.date?.slice(0, 10) || record.createdAt.slice(0, 10);
	const validUntil = typeof extra["validUntil"] === "string" ? extra["validUntil"] : date;
	const salesperson = record.owner || "Unassigned";
	return {
		id: numericId(record.id),
		recordId: record.id,
		no: record.reference || `QT-${record.id.slice(-6)}`,
		subject: record.detail || record.name,
		client: record.name,
		company: typeof extra["company"] === "string" ? extra["company"] : "Individual Booking",
		phone: record.phone,
		email: record.email,
		dest: record.destination || "—",
		salesperson,
		pax: record.pax ?? extraNumber(record, "pax", 1),
		status,
		date,
		validUntil,
		items,
		inclusions: asStrings(extra["inclusions"], []),
		exclusions: asStrings(extra["exclusions"], []),
		terms: typeof extra["terms"] === "string" ? extra["terms"] : "",
		notes: record.notes,
		advancePct: extraNumber(record, "advancePct", 50),
		activity: [],
		...typeof extra["convertedTo"] === "string" && extra["convertedTo"] ? { convertedTo: extra["convertedTo"] } : {},
		...typeof extra["sourceLeadId"] === "string" ? { sourceLeadId: extra["sourceLeadId"] } : {},
		...typeof extra["sourceItineraryId"] === "string" ? { sourceItineraryId: extra["sourceItineraryId"] } : {},
		...typeof extra["sourcePackageId"] === "string" ? { sourcePackageId: extra["sourcePackageId"] } : {},
		...Array.isArray(extra["itineraryDays"]) ? { itineraryDays: extra["itineraryDays"] } : {}
	};
}
function quoteToRecordInput(quote) {
	return {
		name: quote.client,
		reference: quote.no,
		detail: quote.subject,
		destination: quote.dest,
		owner: quote.salesperson,
		date: quote.date,
		amount: quoteTotals(quote.items).total,
		status: quote.status,
		pax: quote.pax,
		email: quote.email,
		phone: quote.phone,
		notes: quote.notes,
		extra: {
			company: quote.company,
			validUntil: quote.validUntil,
			items: quote.items,
			inclusions: quote.inclusions,
			exclusions: quote.exclusions,
			terms: quote.terms,
			advancePct: quote.advancePct,
			convertedTo: quote.convertedTo ?? "",
			...quote.sourceLeadId ? { sourceLeadId: quote.sourceLeadId } : {},
			...quote.sourceItineraryId ? { sourceItineraryId: quote.sourceItineraryId } : {},
			...quote.sourcePackageId ? { sourcePackageId: quote.sourcePackageId } : {},
			...quote.itineraryDays ? { itineraryDays: quote.itineraryDays } : {}
		}
	};
}
var STATUS_TABS = [
	"All",
	"Draft",
	"Sent",
	"Viewed",
	"Accepted",
	"Rejected",
	"Expired"
];
var inp = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function QrPlaceholder({ size = 84 }) {
	const on = /* @__PURE__ */ new Set([
		0,
		1,
		2,
		3,
		4,
		5,
		6,
		8,
		13,
		14,
		16,
		20,
		21,
		24,
		26,
		27,
		28,
		31,
		32,
		33,
		34,
		35,
		40,
		41,
		42,
		43,
		44,
		45,
		46,
		48,
		10,
		11,
		18,
		25,
		30,
		36,
		37
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid shrink-0 grid-cols-7 gap-[2px] rounded border bg-white p-1.5",
		style: {
			width: size,
			height: size
		},
		"aria-label": "UPI payment QR",
		children: Array.from({ length: 49 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("rounded-[1px]", on.has(i) ? "bg-slate-800" : "bg-slate-100") }, i))
	});
}
function BulletEditor({ title, items, onChange }) {
	const update = (idx, v) => onChange(items.map((x, i) => i === idx ? v : x));
	const remove = (idx) => onChange(items.filter((_, i) => i !== idx));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-3 flex items-center justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
				className: "text-sm font-semibold text-foreground",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => onChange([...items, ""]),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Add"]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2",
			children: [items.map((it, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground",
						children: "•"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: inp,
						value: it,
						onChange: (e) => update(idx, e.target.value),
						placeholder: "Add a point"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => remove(idx),
						title: "Remove",
						className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
					})
				]
			}, idx)), items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "py-2 text-xs text-muted-foreground",
				children: [
					"No ",
					title.toLowerCase(),
					" added yet."
				]
			})]
		})]
	});
}
function useQuotationBusinessProfile() {
	const organizationQuery = useCurrentOrganization();
	const banksQuery = useQuery({
		queryKey: ["organization", "bank-accounts"],
		queryFn: () => api.get("/organizations/current/bank-accounts")
	});
	const organization = organizationQuery.data ?? {};
	return {
		companyName: String(organization["legalName"] || organization["name"] || "Company profile not set"),
		address: String(organization["address"] ?? ""),
		gstin: String(organization["gstin"] ?? ""),
		phone: String(organization["phone"] ?? ""),
		email: String(organization["supportEmail"] ?? ""),
		bank: banksQuery.data?.[0]
	};
}
function QuoteDoc({ q }) {
	const profile = useQuotationBusinessProfile();
	const t = quoteTotals(q.items);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto w-full max-w-[720px] rounded-lg border bg-white p-6 text-slate-800 shadow-sm",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between border-b-2 border-slate-800 pb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-11 w-11 place-items-center rounded-lg bg-slate-900 text-sm font-black text-white",
						children: profile.companyName.slice(0, 2).toUpperCase()
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-base font-extrabold uppercase tracking-tight text-slate-900",
							children: profile.companyName
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500",
							children: profile.address || "Company address not configured"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500",
							children: [
								profile.gstin ? `GSTIN: ${profile.gstin}` : "",
								profile.phone,
								profile.email
							].filter(Boolean).join(" · ") || "Complete the company profile to show tax and contact details."
						})
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-lg font-black tracking-wide text-slate-900",
							children: "QUOTATION"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-500",
							children: ["No: ", q.no]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-500",
							children: ["Date: ", fmtDate(q.date)]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-500",
							children: ["Valid: ", fmtDate(q.validUntil)]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid grid-cols-2 gap-4 text-[11px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold uppercase tracking-wide text-slate-400",
						children: "Quotation For"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm font-bold text-slate-900",
						children: q.client
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: q.company
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: q.phone
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: q.email
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold uppercase tracking-wide text-slate-400",
							children: "Trip Summary"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-slate-700",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: q.dest }),
								" · ",
								q.pax,
								" Travellers"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500",
							children: ["Consultant: ", q.salesperson]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500",
							children: ["Prepared by: ", profile.companyName]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-center text-sm font-bold text-slate-900",
				children: q.subject
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "mt-4 w-full border-collapse text-[11px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "bg-slate-900 text-left text-white",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5",
							children: "#"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5",
							children: "Description"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5",
							children: "SAC"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5 text-right",
							children: "Qty"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5 text-right",
							children: "Rate"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5 text-right",
							children: "Disc%"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5 text-right",
							children: "Tax%"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-2 py-1.5 text-right",
							children: "Amount"
						})
					]
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: q.items.map((i, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-b border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: idx + 1
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: i.desc
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: i.hsn
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-2 py-1.5 text-right",
							children: [
								i.qty,
								" ",
								i.unit
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5 text-right",
							children: inr(i.rate)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-2 py-1.5 text-right",
							children: [i.discount, "%"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-2 py-1.5 text-right",
							children: [i.tax, "%"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5 text-right font-medium",
							children: inr(Math.round(lineNet(i)))
						})
					]
				}, i.id)) })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-col items-end",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-[260px] space-y-1 text-[11px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
							k: "Subtotal",
							v: inr(Math.round(t.subtotal))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
							k: "Discount",
							v: `- ${inr(Math.round(t.discount))}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
							k: "Taxable Value",
							v: inr(Math.round(t.taxable))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
							k: "GST",
							v: inr(Math.round(t.tax))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between border-t-2 border-slate-800 pt-1.5 text-sm font-bold text-slate-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(t.total) })]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-[11px] italic text-slate-600",
					children: ["Amount in words: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: amountInWords(t.total) })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid grid-cols-2 gap-4 text-[11px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold uppercase tracking-wide text-slate-400",
					children: "Inclusions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-1 list-disc space-y-0.5 pl-4 text-slate-600",
					children: q.inclusions.map((x, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: x }, i))
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold uppercase tracking-wide text-slate-400",
					children: "Exclusions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-1 list-disc space-y-0.5 pl-4 text-slate-600",
					children: q.exclusions.map((x, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: x }, i))
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 rounded border border-slate-200 p-2 text-[10px] leading-relaxed text-slate-500",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold text-slate-700",
					children: "Terms & Conditions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: q.terms })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex items-end justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-[70px] w-[70px] place-items-center rounded border bg-slate-100 text-slate-400",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-8 w-8" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] text-slate-500",
						children: profile.bank ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: profile.bank.name }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
							"A/c ",
							profile.bank.accountNumber,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
							"IFSC ",
							profile.bank.ifsc
						] }) : "Payment account not configured. Add a verified company bank account before sending this quotation."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center text-[11px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mb-1 h-10 w-40 border-b border-dashed border-slate-400" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-semibold text-slate-700",
							children: ["For ", profile.companyName]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-400",
							children: "Authorised Signatory"
						})
					]
				})]
			})
		]
	});
}
function Row({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-slate-500",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium text-slate-800",
			children: v
		})]
	});
}
function LineItemsEditor({ items, onChange }) {
	const t = quoteTotals(items);
	const update = (id, patch) => onChange(items.map((i) => i.id === id ? {
		...i,
		...patch
	} : i));
	const add = () => onChange([...items, {
		id: (items.at(-1)?.id ?? 0) + 1,
		desc: "",
		hsn: "",
		qty: 1,
		unit: "Nos",
		rate: 0,
		discount: 0,
		tax: 18
	}]);
	const remove = (id) => onChange(items.filter((i) => i.id !== id));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
				className: "mb-3 text-sm font-semibold text-foreground",
				children: "Item Details"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "text-left text-xs text-muted-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "Description"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "HSN/SAC"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "Qty"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "Unit"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "Rate"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "Disc%"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 font-semibold",
								children: "Tax%"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 pr-2 text-right font-semibold",
								children: "Amount"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "w-8" })
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: items.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-t",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inp,
									value: i.desc,
									onChange: (e) => update(i.id, { desc: e.target.value }),
									placeholder: "Service description"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: cn(inp, "w-20"),
									value: i.hsn,
									onChange: (e) => update(i.id, { hsn: e.target.value })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-16"),
									value: i.qty,
									onChange: (e) => update(i.id, { qty: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: cn(inp, "w-16"),
									value: i.unit,
									onChange: (e) => update(i.id, { unit: e.target.value })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-24"),
									value: i.rate,
									onChange: (e) => update(i.id, { rate: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-16"),
									value: i.discount,
									onChange: (e) => update(i.id, { discount: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-16"),
									value: i.tax,
									onChange: (e) => update(i.id, { tax: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2 text-right font-medium",
								children: inr(Math.round(lineNet(i)))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => remove(i.id),
									disabled: items.length === 1,
									title: "Remove line",
									className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent disabled:opacity-40",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
								})
							})
						]
					}, i.id)) })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				className: "mt-3",
				onClick: add,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Item"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 rounded-lg bg-muted/50 p-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h5", {
					className: "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
					children: "Financial Summary"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryRow, {
							k: "Subtotal",
							v: inr(Math.round(t.subtotal))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryRow, {
							k: "Discount",
							v: `- ${inr(Math.round(t.discount))}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryRow, {
							k: "Taxable Value",
							v: inr(Math.round(t.taxable))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryRow, {
							k: "GST",
							v: inr(Math.round(t.tax))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between border-t pt-1.5 text-base font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(t.total) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "pt-1 text-xs italic text-muted-foreground",
							children: amountInWords(t.total)
						})
					]
				})]
			})
		]
	});
}
function SummaryRow({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: v
		})]
	});
}
var COMPOSER_TABS = [
	"Client & Trip Info",
	"Line Items",
	"Inclusions & Exclusions",
	"Terms & Conditions",
	"Payment Schedule",
	"Bank & UPI",
	"Notes"
];
function QuoteComposer({ open, onOpenChange, initial, onSave }) {
	const staffOptions = useStaffOptions();
	useQuotationBusinessProfile();
	const [draft, setDraft] = (0, import_react.useState)(initial);
	const [tab, setTab] = (0, import_react.useState)(COMPOSER_TABS[0] ?? "Client & Trip Info");
	const t = quoteTotals(draft.items);
	const advance = Math.round(t.total * draft.advancePct / 100);
	const balance = t.total - advance;
	const set = (k, v) => setDraft((d) => ({
		...d,
		[k]: v
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-5xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }),
						" Quotation Composer — ",
						draft.no
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid gap-5 xl:grid-cols-[1fr_400px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
								tabs: COMPOSER_TABS,
								value: tab,
								onChange: setTab
							}),
							tab === "Client & Trip Info" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 rounded-[16px] border border-border/70 bg-muted/25 p-4 sm:grid-cols-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Client Name",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inp,
											value: draft.client,
											onChange: (e) => set("client", e.target.value)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Company",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inp,
											value: draft.company,
											onChange: (e) => set("company", e.target.value)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Phone",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inp,
											value: draft.phone,
											onChange: (e) => set("phone", e.target.value)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Email",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inp,
											value: draft.email,
											onChange: (e) => set("email", e.target.value)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Subject",
										full: true,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inp,
											value: draft.subject,
											onChange: (e) => set("subject", e.target.value)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Destination",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.dest,
											onChange: (v) => set("dest", v),
											options: DESTS
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "No. of Travellers",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											className: inp,
											value: draft.pax,
											onChange: (e) => set("pax", Number(e.target.value))
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Salesperson",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.salesperson,
											onChange: (v) => set("salesperson", v),
											options: staffOptions
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Status",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.status,
											onChange: (v) => set("status", v),
											options: STATUS_TABS.slice(1)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Quotation Date",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											className: inp,
											value: draft.date,
											onChange: (e) => set("date", e.target.value)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Valid Until",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											className: inp,
											value: draft.validUntil,
											onChange: (e) => set("validUntil", e.target.value)
										})
									})
								]
							}),
							tab === "Line Items" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LineItemsEditor, {
								items: draft.items,
								onChange: (v) => set("items", v)
							}),
							tab === "Inclusions & Exclusions" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BulletEditor, {
									title: "Inclusions",
									items: draft.inclusions,
									onChange: (v) => set("inclusions", v)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BulletEditor, {
									title: "Exclusions",
									items: draft.exclusions,
									onChange: (v) => set("exclusions", v)
								})]
							}),
							tab === "Terms & Conditions" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Terms & Conditions",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 7,
										className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
										value: draft.terms,
										onChange: (e) => set("terms", e.target.value)
									})
								})
							}),
							tab === "Payment Schedule" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid gap-3 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Advance %",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inp,
												value: draft.advancePct,
												onChange: (e) => set("advancePct", Number(e.target.value))
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Advance Due Date",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												className: inp,
												defaultValue: draft.validUntil
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4 space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-medium",
												children: [
													"Booking Advance (",
													draft.advancePct,
													"%)"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-muted-foreground",
												children: ["Due ", fmtDate(draft.validUntil)]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: inr(advance)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-medium",
												children: "Balance Before Departure"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-muted-foreground",
												children: ["Due ", fmtDate(draft.validUntil)]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: inr(balance)
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-3 rounded-lg bg-info-soft p-3 text-xs text-primary",
										children: draft.advancePct > 0 ? `Total of ${inr(t.total)} split into an advance and a balance. Confirm the advance policy and due date with the customer before acceptance.` : "No advance percentage is set. Confirm payment milestones with the customer before sending."
									})
								]
							}),
							tab === "Bank & UPI" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-4 rounded-[16px] border border-border/70 bg-muted/25 p-4 sm:grid-cols-[1fr_auto]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-3 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Bank Name",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inp,
												defaultValue: "HDFC Bank"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Account Number",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inp,
												defaultValue: "50100234567890"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "IFSC Code",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inp,
												defaultValue: "HDFC0001234"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "UPI ID",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inp,
												defaultValue: "trevion@hdfcbank"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Branch",
											full: true,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inp,
												defaultValue: "Connaught Place, New Delhi"
											})
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrPlaceholder, { size: 120 }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-center text-[11px] text-muted-foreground",
										children: [
											"Scan to pay via UPI",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
											"trevion@hdfcbank"
										]
									})]
								})]
							}),
							tab === "Notes" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Internal / Client Notes",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 6,
										className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
										value: draft.notes,
										onChange: (e) => set("notes", e.target.value)
									})
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sticky top-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-2 flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground",
									children: "Live A4 Preview"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: inr(t.total)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-[72vh] overflow-y-auto rounded-lg border bg-muted/40 p-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteDoc, { q: draft })
							})]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex flex-wrap justify-end gap-2 border-t bg-card pt-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => onOpenChange(false),
							children: "Cancel"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendChoice, {
							name: draft.client,
							phone: draft.phone,
							email: draft.email,
							recordId: draft.recordId,
							subject: `Quotation ${draft.no}`,
							message: `Hello ${draft.client}, your travel quotation ${draft.no} for ${draft.dest} is ready for review.`,
							trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), "WhatsApp"]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							disabled: !draft.email || !draft.recordId,
							onClick: () => {
								if (!draft.recordId || !draft.email) {
									toast.error("Save the quotation and add the customer's email before sending.");
									return;
								}
								api.post(`/finance/quotations/${encodeURIComponent(draft.no)}/send`, { to: draft.email }).then(() => toast.success(`Quotation email queued for ${draft.email}`)).catch((e) => toast.error(e instanceof Error ? e.message : "Could not send quotation"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Email"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							disabled: !draft.recordId,
							onClick: () => {
								if (!draft.recordId) {
									toast.error("Save the quotation before downloading its PDF.");
									return;
								}
								api.download(`/finance/quotations/${encodeURIComponent(draft.no)}/quote.pdf`, `${draft.no}.pdf`).then(() => toast.success("Quotation PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download quotation PDF"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "PDF"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							onClick: async () => {
								if (!draft.client.trim() || !draft.dest.trim() || !draft.date || !draft.validUntil || draft.validUntil < draft.date) {
									toast.error("Enter a customer, destination and valid quotation dates before saving");
									return;
								}
								if (!draft.items.length || draft.items.some((item) => !item.desc.trim() || item.qty <= 0 || item.rate < 0)) {
									toast.error("Add valid priced quotation items before saving");
									return;
								}
								if (await onSave(draft)) onOpenChange(false);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "h-4 w-4" }), "Save Quotation"]
						})
					]
				})
			]
		})
	});
}
function Field({ label, children, full }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: cn("block", full && "sm:col-span-2"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
var DETAIL_TABS = [
	"Overview",
	"Activity",
	"Line Items",
	"Documents",
	"Notes & Tasks"
];
function QuoteDetailDrawer({ quote, onClose, onStatus, onConvert, converting, onEdit }) {
	const [tab, setTab] = (0, import_react.useState)(DETAIL_TABS[0] ?? "Overview");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open: !!quote,
		onOpenChange: (o) => {
			if (!o) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
			className: "flex w-full flex-col overflow-y-auto sm:max-w-2xl",
			children: quote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
					className: "flex flex-wrap items-center gap-2",
					children: [
						quote.no,
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: quote.status }),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "violet",
							children: quote.dest
						})
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: [
						quote.subject,
						" · ",
						quote.client,
						" · ",
						inr(quoteTotals(quote.items).total)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => onEdit(quote),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendChoice, {
							name: quote.client,
							phone: quote.phone,
							email: quote.email,
							recordId: quote.recordId,
							subject: `Quotation ${quote.no}`,
							message: `Hello ${quote.client}, your travel quotation ${quote.no} for ${quote.dest} is ready for review.`,
							trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !quote.email || !quote.recordId,
							onClick: () => {
								if (!quote.recordId || !quote.email) return;
								api.post(`/finance/quotations/${encodeURIComponent(quote.no)}/send`, { to: quote.email }).then(() => toast.success(`Quotation email queued for ${quote.email}`)).catch((e) => toast.error(e instanceof Error ? e.message : "Could not send quotation"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5" }), "Email"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !quote.recordId,
							onClick: () => {
								if (!quote.recordId) return;
								api.download(`/finance/quotations/${encodeURIComponent(quote.no)}/quote.pdf`, `${quote.no}.pdf`).then(() => toast.success("Quotation PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download quotation PDF"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "PDF"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
						tabs: DETAIL_TABS,
						value: tab,
						onChange: setTab
					})
				}),
				tab === "Overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						title: "Workflow",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: quote.status === "Sent" ? "default" : "outline",
									onClick: () => onStatus(quote.id, "Sent"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Mark Sent"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: quote.status === "Viewed" ? "default" : "outline",
									onClick: () => onStatus(quote.id, "Viewed"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), "Mark Viewed"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: quote.status === "Accepted" ? "default" : "outline",
									onClick: () => onStatus(quote.id, "Accepted"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), "Mark Accepted"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: "outline",
									onClick: () => onStatus(quote.id, "Rejected"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-3.5 w-3.5" }), "Mark Rejected"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									disabled: converting,
									onClick: () => onConvert(quote.id),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5" }), "Create Booking Draft"]
								})
							]
						}), quote.convertedTo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 rounded-lg bg-success-soft p-2 text-xs font-medium text-success",
							children: ["Linked booking ", quote.convertedTo]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Quotation Details",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
							{
								label: "Client",
								value: quote.client
							},
							{
								label: "Company",
								value: quote.company
							},
							{
								label: "Phone",
								value: quote.phone
							},
							{
								label: "Email",
								value: quote.email
							},
							{
								label: "Destination",
								value: quote.dest
							},
							{
								label: "Travellers",
								value: `${quote.pax} pax`
							},
							{
								label: "Salesperson",
								value: quote.salesperson
							},
							{
								label: "Quotation Date",
								value: fmtDate(quote.date)
							},
							{
								label: "Valid Until",
								value: fmtDate(quote.validUntil)
							},
							{
								label: "Grand Total",
								value: inr(quoteTotals(quote.items).total)
							}
						] })
					})]
				}),
				tab === "Activity" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, { items: quote.activity }),
				tab === "Line Items" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [quote.items.map((i, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold",
								children: idx + 1
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate font-medium",
									children: i.desc
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										i.qty,
										" ",
										i.unit,
										" × ",
										inr(i.rate),
										" · SAC ",
										i.hsn,
										" · GST ",
										i.tax,
										"%"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold",
								children: inr(Math.round(lineNet(i)))
							})
						]
					}, i.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-muted/50 p-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryRow, {
								k: "Taxable Value",
								v: inr(Math.round(quoteTotals(quote.items).taxable))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryRow, {
								k: "GST",
								v: inr(Math.round(quoteTotals(quote.items).tax))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 flex justify-between border-t pt-1.5 font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(quoteTotals(quote.items).total) })]
							})
						]
					})]
				}),
				tab === "Documents" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: [
						"Quotation PDF",
						"Itinerary — Day wise",
						"Hotel rate confirmation"
					].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm hover:bg-muted/40",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4 text-primary" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1",
								children: d
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								onClick: () => {
									if (d !== "Quotation PDF") {
										toast.info(`${d} is uploaded from the itinerary/operations module.`);
										return;
									}
									if (!quote.recordId) {
										toast.error("Save the quotation before downloading its PDF.");
										return;
									}
									api.download(`/finance/quotations/${encodeURIComponent(quote.no)}/quote.pdf`, `${quote.no}.pdf`).then(() => toast.success("Quotation PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download quotation PDF"));
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" })
							})
						]
					}, d))
				}),
				tab === "Notes & Tasks" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Notes",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: quote.notes || "No notes added for this quotation."
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Follow-up Tasks",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: ["Call to confirm quotation", "Share payment link"].map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 rounded-lg border p-2.5 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-4 w-4 text-warning" }), task]
							}, task))
						})
					})]
				})
			] })
		})
	});
}
function PreviewDialog({ quote, open, onOpenChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, { children: ["Quotation Preview — ", quote?.no ?? ""] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: quote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteDoc, { q: quote })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						disabled: !quote?.recordId,
						onClick: () => {
							if (!quote?.recordId) return;
							api.download(`/finance/quotations/${encodeURIComponent(quote.no)}/quote.pdf`, `${quote.no}.pdf`).then(() => toast.success("Quotation PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download quotation PDF"));
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Download"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						disabled: !quote?.recordId,
						onClick: () => {
							if (!quote?.recordId) return;
							api.post(`/finance/quotations/${encodeURIComponent(quote.no)}/share-link`, {}).then(async ({ url }) => {
								await navigator.clipboard.writeText(url);
								toast.success("Secure customer quote link copied");
							}).catch((e) => toast.error(e instanceof Error ? e.message : "Could not create quotation link"));
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-4 w-4" }), "Share"]
					})]
				})
			]
		})
	});
}
function Quotations() {
	const staffOptions = useStaffOptions();
	const quotesQuery = useModuleRecords("quotations", { pageSize: 500 });
	const createQuote = useCreateRecord("quotations");
	const updateQuote = useUpdateRecord("quotations");
	const deleteQuote = useDeleteRecord("quotations");
	const createBookingFromQuote = useCreateRecord("bookings");
	const bookingsForConversion = useModuleRecords("bookings", { pageSize: 500 });
	const [localQuotes, setLocalQuotes] = (0, import_react.useState)([]);
	const quotes = quotesQuery.isSuccess ? (quotesQuery.data?.items ?? []).map(recordToQuote) : localQuotes;
	const [tab, setTab] = (0, import_react.useState)("All");
	const [view, setView] = (0, import_react.useState)("table");
	const [q, setQ] = (0, import_react.useState)("");
	const [fClient, setFClient] = (0, import_react.useState)("");
	const [fDest, setFDest] = (0, import_react.useState)("");
	const [fSales, setFSales] = (0, import_react.useState)("");
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [minAmt, setMinAmt] = (0, import_react.useState)("");
	const [maxAmt, setMaxAmt] = (0, import_react.useState)("");
	const [activeId, setActiveId] = (0, import_react.useState)(null);
	const [composer, setComposer] = (0, import_react.useState)(null);
	const [previewId, setPreviewId] = (0, import_react.useState)(null);
	const [convertingQuoteId, setConvertingQuoteId] = (0, import_react.useState)(null);
	const valueOf = (r) => quoteTotals(r.items).total;
	const filtered = (0, import_react.useMemo)(() => {
		return quotes.filter((r) => {
			const total = valueOf(r);
			return (tab === "All" || r.status === tab) && (r.no + r.subject + r.client + r.dest).toLowerCase().includes(q.toLowerCase()) && (!fClient || r.client === fClient) && (!fDest || r.dest === fDest) && (!fSales || r.salesperson === fSales) && (!from || r.date >= from) && (!to || r.date <= to) && (!minAmt || total >= Number(minAmt)) && (!maxAmt || total <= Number(maxAmt));
		});
	}, [
		quotes,
		tab,
		q,
		fClient,
		fDest,
		fSales,
		from,
		to,
		minAmt,
		maxAmt
	]);
	const counts = (0, import_react.useMemo)(() => {
		const map = { All: quotes.length };
		for (const s of STATUS_TABS.slice(1)) map[s] = quotes.filter((r) => r.status === s).length;
		return map;
	}, [quotes]);
	const tabLabels = STATUS_TABS.map((s) => `${s} (${counts[s] ?? 0})`);
	const totalValue = quotes.reduce((s, r) => s + valueOf(r), 0);
	const accepted = quotes.filter((r) => r.status === "Accepted").length;
	const rejected = quotes.filter((r) => r.status === "Rejected").length;
	const decided = accepted + rejected;
	const winRate = decided ? Math.round(accepted / decided * 100) : 0;
	const avg = quotes.length ? Math.round(totalValue / quotes.length) : 0;
	const clients = Array.from(new Set(quotes.map((r) => r.client)));
	const sales = Array.from(new Set(quotes.map((r) => r.salesperson)));
	const active = quotes.find((x) => x.id === activeId) ?? null;
	const previewQuote = quotes.find((x) => x.id === previewId) ?? null;
	const patch = (id, p) => setLocalQuotes((prev) => prev.map((x) => x.id === id ? {
		...x,
		...p
	} : x));
	const pushActivity = (id, item) => setLocalQuotes((prev) => prev.map((x) => x.id === id ? {
		...x,
		activity: [item, ...x.activity]
	} : x));
	const onStatus = async (id, status) => {
		const quote = quotes.find((row) => row.id === id);
		if (quote?.recordId) try {
			await updateQuote.mutateAsync({
				id: quote.recordId,
				input: { status }
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update quotation");
			return;
		}
		const tone = status === "Accepted" ? "green" : status === "Rejected" || status === "Expired" ? "red" : "violet";
		patch(id, { status });
		pushActivity(id, {
			title: `Status changed to ${status}`,
			time: "Just now",
			tone
		});
		toast.success(`Quotation marked as ${status}`);
	};
	const onConvert = async (id) => {
		const quote = quotes.find((row) => row.id === id);
		if (!quote?.recordId) {
			toast.error("Save this quotation to the workspace before converting it");
			return;
		}
		if (quote.convertedTo) {
			toast.error(`This quotation was already converted to ${quote.convertedTo}`);
			return;
		}
		if (bookingsForConversion.isLoading) {
			toast.error("Checking for an existing booking. Please try again in a moment.");
			return;
		}
		if (convertingQuoteId !== null) return;
		setConvertingQuoteId(id);
		let bookingNumber = "";
		let relationWarning = false;
		try {
			const refreshedBookings = await bookingsForConversion.refetch();
			if (refreshedBookings.isError) throw refreshedBookings.error;
			const booking = (refreshedBookings.data?.items ?? []).find((record) => record.extra?.["sourceQuotationId"] === quote.recordId) ?? await createBookingFromQuote.mutateAsync({
				name: quote.client,
				detail: quote.subject,
				destination: quote.dest,
				owner: quote.salesperson,
				date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
				amount: quoteTotals(quote.items).total,
				currency: "INR",
				status: "Draft",
				pax: quote.pax,
				email: quote.email,
				phone: quote.phone,
				notes: quote.notes,
				extra: {
					sourceQuotationId: quote.recordId,
					sourceLeadId: quote.sourceLeadId ?? "",
					sourceItineraryId: quote.sourceItineraryId ?? "",
					sourcePackageId: quote.sourcePackageId ?? "",
					itineraryDays: quote.itineraryDays ?? [],
					quotationNumber: quote.no,
					items: quote.items,
					advancePct: quote.advancePct,
					terms: quote.terms,
					bookingStage: "Needs travel dates and supplier confirmation"
				}
			});
			bookingNumber = booking.reference || booking.name;
			relationWarning = (await Promise.allSettled([api.post("/relations", {
				fromId: quote.recordId,
				toId: booking.id,
				kind: "booked"
			}), ...quote.sourceLeadId ? [api.post("/relations", {
				fromId: quote.sourceLeadId,
				toId: booking.id,
				kind: "booked"
			})] : []])).some((result) => result.status === "rejected");
			await updateQuote.mutateAsync({
				id: quote.recordId,
				input: {
					status: "Accepted",
					extra: {
						...quoteToRecordInput(quote).extra,
						convertedTo: bookingNumber,
						convertedBookingId: booking.id
					}
				}
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not convert quotation");
			return;
		} finally {
			setConvertingQuoteId(null);
		}
		patch(id, {
			status: "Accepted",
			convertedTo: bookingNumber
		});
		pushActivity(id, {
			title: `Booking draft ${bookingNumber} created`,
			time: "Just now",
			description: "Quotation linked to a draft booking. Add confirmed travel dates and suppliers before issuing an invoice.",
			tone: "green"
		});
		toast.success(`Booking draft ${bookingNumber} is linked to the quotation`);
		if (relationWarning) toast.error("The booking was saved, but one related-record link could not be created. The source quotation ID remains on the booking for recovery.");
	};
	const sendQuoteEmail = async (quote) => {
		if (!quote.recordId || !quote.email) throw new Error("Save the quotation and add the customer's email first");
		await api.post(`/finance/quotations/${encodeURIComponent(quote.no)}/send`, { to: quote.email });
		await updateQuote.mutateAsync({
			id: quote.recordId,
			input: { status: "Sent" }
		});
	};
	const exportQuotes = (picked) => {
		downloadCsv("quotations.csv", [
			{
				key: "no",
				label: "Quotation number"
			},
			{
				key: "client",
				label: "Client"
			},
			{
				key: "email",
				label: "Email"
			},
			{
				key: "phone",
				label: "Phone"
			},
			{
				key: "subject",
				label: "Description"
			},
			{
				key: "dest",
				label: "Destination"
			},
			{
				key: "pax",
				label: "Travellers"
			},
			{
				key: "date",
				label: "Date"
			},
			{
				key: "validUntil",
				label: "Valid until"
			},
			{
				key: "total",
				label: "Total"
			},
			{
				key: "status",
				label: "Status"
			},
			{
				key: "salesperson",
				label: "Salesperson"
			}
		], picked.map((quote) => ({
			...quote,
			total: quoteTotals(quote.items).total
		})));
		toast.success(`${picked.length} quotation${picked.length === 1 ? "" : "s"} exported`);
	};
	const resetFilters = () => {
		setQ("");
		setFClient("");
		setFDest("");
		setFSales("");
		setFrom("");
		setTo("");
		setMinAmt("");
		setMaxAmt("");
		toast("Filters cleared");
	};
	const blankQuote = (packageDraft) => {
		const salesperson = staffOptions[0] ?? "";
		const date = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
		const expires = /* @__PURE__ */ new Date();
		expires.setDate(expires.getDate() + 15);
		const validUntil = expires.toISOString().slice(0, 10);
		const packageName = packageDraft?.name?.trim() ?? "";
		const packagePrice = Number(packageDraft?.price) || 0;
		return {
			id: Math.max(0, ...quotes.map((x) => x.id)) + 1,
			no: `QT-${String(1001 + quotes.length).slice(-4)}`,
			subject: packageName || "New Travel Quotation",
			client: "",
			company: "",
			phone: "",
			email: "",
			dest: packageDraft?.destination ?? "",
			salesperson,
			pax: Math.max(1, Number(packageDraft?.pax) || 1),
			status: "Draft",
			date,
			validUntil,
			items: packageName ? [{
				id: 1,
				desc: packageName,
				hsn: "",
				qty: Math.max(1, Number(packageDraft?.pax) || 1),
				unit: "Traveller",
				rate: packagePrice,
				discount: 0,
				tax: 0
			}] : [],
			inclusions: packageDraft?.inclusions ?? [],
			exclusions: packageDraft?.exclusions ?? [],
			terms: "",
			notes: "",
			advancePct: 0,
			activity: mkActivity("Draft", date, validUntil, salesperson),
			...packageDraft?.id ? {
				sourcePackageId: String(packageDraft.id),
				itineraryDays: packageDraft.itinerary ?? []
			} : {}
		};
	};
	(0, import_react.useEffect)(() => {
		const raw = window.sessionStorage.getItem("crm.packageDraft");
		if (!raw) return;
		window.sessionStorage.removeItem("crm.packageDraft");
		try {
			const packageDraft = JSON.parse(raw);
			setComposer({
				mode: "new",
				quote: blankQuote(packageDraft)
			});
			toast.info("Review the package quotation, then choose a customer before saving.");
		} catch {
			toast.error("Could not load the selected package into a quotation");
		}
	}, []);
	(0, import_react.useEffect)(() => {
		const raw = window.sessionStorage.getItem("crm.leadDraft");
		if (!raw) return;
		window.sessionStorage.removeItem("crm.leadDraft");
		try {
			const source = JSON.parse(raw);
			const quote = blankQuote();
			const pax = Math.max(1, Number(source.pax) || 1);
			const budget = Number(source.budget) || 0;
			setComposer({
				mode: "new",
				quote: {
					...quote,
					client: source.name ?? "",
					phone: source.phone ?? "",
					email: source.email ?? "",
					dest: source.destination ?? "",
					pax,
					subject: source.destination ? `${source.destination} Travel Quotation` : quote.subject,
					items: budget > 0 ? [{
						id: 1,
						desc: source.destination ? `${source.destination} travel package` : "Travel package",
						hsn: "",
						qty: 1,
						unit: "Package",
						rate: budget,
						discount: 0,
						tax: 0
					}] : [],
					...source.id ? { sourceLeadId: source.id } : {}
				}
			});
			toast.info("Lead details carried into a quotation draft. Review the client, item pricing and validity before saving.");
		} catch {
			toast.error("Could not load the selected lead into a quotation");
		}
	}, []);
	const saveComposer = async (draftQuote) => {
		const existing = quotes.find((row) => row.id === draftQuote.id);
		let savedRecord;
		try {
			if (existing?.recordId) savedRecord = await updateQuote.mutateAsync({
				id: existing.recordId,
				input: quoteToRecordInput(draftQuote)
			});
			else savedRecord = await createQuote.mutateAsync(quoteToRecordInput(draftQuote));
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save quotation");
			return false;
		}
		const savedQuote = {
			...draftQuote,
			recordId: savedRecord.id,
			no: savedRecord.reference || draftQuote.no
		};
		if (savedQuote.sourceLeadId) try {
			await api.post("/relations", {
				fromId: savedQuote.sourceLeadId,
				toId: savedRecord.id,
				kind: "quoted"
			});
		} catch {
			toast.info("Quotation saved. The lead reference is retained in its details; a relationship link could not be added.");
		}
		setLocalQuotes((prev) => {
			if (prev.some((x) => x.id === draftQuote.id)) return prev.map((x) => x.id === draftQuote.id ? {
				...savedQuote,
				activity: [{
					title: "Quotation updated",
					time: "Just now",
					tone: "orange"
				}, ...x.activity]
			} : x);
			return [savedQuote, ...prev];
		});
		toast.success(composer?.mode === "edit" ? `Quotation ${draftQuote.no} updated` : `Quotation ${draftQuote.no} created`);
		return true;
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Travel Quotations",
			subtitle: `${quotes.length.toLocaleString("en-IN")} quotations · ${counts["Sent"] ?? 0} awaiting client response · ₹${(totalValue / 1e5).toFixed(1)}L quoted`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => exportQuotes(filtered),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				onClick: () => setComposer({
					mode: "new",
					quote: blankQuote()
				}),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Quotation"]
			})] })
		}),
		quotesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading quotations from the backend…"
		}),
		quotesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: [
				"Could not load quotations:",
				" ",
				quotesQuery.error instanceof Error ? quotesQuery.error.message : "Please try again."
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Quotations",
					value: quotes.length,
					sub: `${counts["Draft"] ?? 0} drafts`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Sent",
					value: counts["Sent"] ?? 0,
					sub: `${counts["Viewed"] ?? 0} viewed by client`,
					tone: "violet",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Accepted / Won",
					value: accepted,
					sub: `${winRate}% win rate`,
					tone: "green",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Lost",
					value: rejected,
					sub: `${counts["Expired"] ?? 0} expired`,
					tone: "red",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Quoted Value",
					value: inr(totalValue),
					sub: "Across all quotations",
					tone: "violet",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Win Rate",
					value: `${winRate}%`,
					sub: `${accepted} won · ${rejected} lost`,
					tone: "green",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg Quote Value",
					value: inr(avg),
					sub: "Per quotation",
					tone: "orange",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ticket, { className: "h-5 w-5" })
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
					tabs: tabLabels,
					value: `${tab} (${counts[tab] ?? 0})`,
					onChange: (v) => setTab(v.split(" (")[0] ?? "All"),
					className: "mb-0"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
					options: [{
						value: "table",
						label: "Table",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rows3, { className: "h-3.5 w-3.5" })
					}, {
						value: "board",
						label: "Board",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "h-3.5 w-3.5" })
					}],
					value: view,
					onChange: setView
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FilterBar, {
				flush: true,
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					size: "sm",
					onClick: resetFilters,
					children: "Clear all"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => {
						localStorage.setItem("crm:quotations:saved-view", JSON.stringify({
							tab,
							view,
							q,
							fClient,
							fDest,
							fSales,
							from,
							to,
							minAmt,
							maxAmt
						}));
						toast.success("Quotation view saved on this device");
					},
					children: "Save view"
				})] }),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search by number, subject, client, destination…",
						value: q,
						onChange: setQ
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fClient,
						onChange: setFClient,
						placeholder: "All clients",
						options: clients
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fDest,
						onChange: setFDest,
						placeholder: "All destinations",
						options: DESTS
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fSales,
						onChange: setFSales,
						placeholder: "All salespeople",
						options: sales
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: from,
						onChange: (e) => setFrom(e.target.value),
						className: inp,
						"aria-label": "From date"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: to,
						onChange: (e) => setTo(e.target.value),
						className: inp,
						"aria-label": "To date"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						value: minAmt,
						onChange: (e) => setMinAmt(e.target.value),
						placeholder: "Min ₹",
						className: cn(inp, "w-24")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						value: maxAmt,
						onChange: (e) => setMaxAmt(e.target.value),
						placeholder: "Max ₹",
						className: cn(inp, "w-24")
					})
				]
			})]
		}),
		view === "table" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols: [
				{
					key: "no",
					label: "Quote No & Subject",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold text-primary",
						children: r.no
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: r.subject
					})] }),
					sortValue: (r) => r.no
				},
				{
					key: "client",
					label: "Client & Company",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: r.client }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: r.company
					})] }),
					sortValue: (r) => r.client
				},
				{
					key: "dest",
					label: "Destination",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "blue",
						children: r.dest
					}),
					sortValue: (r) => r.dest
				},
				{
					key: "salesperson",
					label: "Salesperson",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: r.salesperson
					}),
					sortValue: (r) => r.salesperson
				},
				{
					key: "pax",
					label: "Pax",
					align: "right",
					render: (r) => r.pax,
					sortValue: (r) => r.pax
				},
				{
					key: "amount",
					label: "Amount",
					align: "right",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold",
						children: inr(valueOf(r))
					}),
					sortValue: (r) => valueOf(r)
				},
				{
					key: "status",
					label: "Status",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status }),
					sortValue: (r) => r.status
				},
				{
					key: "validUntil",
					label: "Valid Until",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: fmtDate(r.validUntil)
					}),
					sortValue: (r) => r.validUntil
				},
				{
					key: "date",
					label: "Date",
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: fmtDate(r.date)
					}),
					sortValue: (r) => r.date
				},
				{
					key: "act",
					label: "",
					hideable: false,
					render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							title: "Preview",
							onClick: (e) => {
								e.stopPropagation();
								setPreviewId(r.id);
							},
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							title: "Edit",
							onClick: (e) => {
								e.stopPropagation();
								setComposer({
									mode: "edit",
									quote: r
								});
							},
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
						})]
					})
				}
			],
			rows: filtered,
			getRowId: (r) => r.id,
			onRowClick: (r) => setActiveId(r.id),
			label: "quotations",
			empty: "No quotations match the current filters.",
			bulkActions: (ids, clear) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = quotes.filter((quote) => ids.includes(quote.id));
						if (picked.length !== 1 || !picked[0]?.phone) {
							toast.error("Open WhatsApp for one quotation at a time so the customer can review it.");
							return;
						}
						const quote = picked[0];
						window.open(`https://wa.me/${quote.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hello ${quote.client}, your travel quotation ${quote.no} for ${quote.dest} is ready for review.`)}`, "_blank", "noopener,noreferrer");
						toast("WhatsApp opened with a draft. Review and send it in WhatsApp.");
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = quotes.filter((quote) => ids.includes(quote.id));
						Promise.all(picked.map(sendQuoteEmail)).then(() => {
							toast.success(`${picked.length} quotation email(s) queued`);
							clear();
						}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not send selected quotations"));
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5" }), "Email"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						ids.forEach((id) => onStatus(Number(id), "Sent"));
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Send"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						ids.forEach((id) => onStatus(Number(id), "Accepted"));
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), "Mark Accepted"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = quotes.filter((x) => ids.includes(x.id));
						Promise.all(picked.map((quote) => {
							const input = quoteToRecordInput({
								...quote,
								no: "",
								status: "Draft",
								convertedTo: "",
								activity: []
							});
							delete input.reference;
							return createQuote.mutateAsync({
								...input,
								status: "Draft"
							});
						})).then(() => {
							toast.success(`${picked.length} quotation(s) duplicated as drafts`);
							clear();
						}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not duplicate quotations"));
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), "Duplicate"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						exportQuotes(quotes.filter((quote) => ids.includes(quote.id)));
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const matches = quotes.filter((x) => ids.includes(x.id)).filter((x) => Boolean(x.recordId));
						Promise.all(matches.map((x) => deleteQuote.mutateAsync(x.recordId))).then(() => {
							toast.success(`Deleted ${matches.length} quotation(s)`);
							clear();
						}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not delete quotations"));
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), "Delete"]
				})
			] })
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KanbanBoard, {
			columns: [
				{
					key: "Draft",
					title: "Draft",
					tone: "blue"
				},
				{
					key: "Sent",
					title: "Sent",
					tone: "violet"
				},
				{
					key: "Viewed",
					title: "Viewed",
					tone: "orange"
				},
				{
					key: "Accepted",
					title: "Accepted",
					tone: "green"
				},
				{
					key: "Rejected",
					title: "Rejected",
					tone: "red"
				},
				{
					key: "Expired",
					title: "Expired",
					tone: "gray"
				}
			],
			items: filtered,
			getColumn: (r) => r.status,
			getKey: (r) => r.id,
			onMove: (id, to) => onStatus(Number(id), to),
			onCardClick: (r) => setActiveId(r.id),
			renderCard: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-semibold text-primary",
						children: r.no
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-bold",
						children: inr(valueOf(r))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 truncate text-sm font-medium",
					children: r.subject
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: r.client
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "blue",
						children: r.dest
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] text-muted-foreground",
						children: [r.pax, " pax"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: r.status === "Draft" ? 15 : r.status === "Sent" ? 45 : r.status === "Viewed" ? 65 : r.status === "Accepted" ? 100 : 30,
						tone: r.status === "Accepted" ? "green" : "blue",
						showLabel: true
					})
				})
			] })
		}),
		filtered.length === 0 && view === "table" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: "No quotations to show" })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteDetailDrawer, {
			quote: active,
			onClose: () => setActiveId(null),
			onStatus,
			onConvert,
			converting: createBookingFromQuote.isPending || convertingQuoteId !== null || bookingsForConversion.isLoading,
			onEdit: (quote) => {
				setActiveId(null);
				setComposer({
					mode: "edit",
					quote
				});
			}
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewDialog, {
			quote: previewQuote,
			open: !!previewQuote,
			onOpenChange: (o) => {
				if (!o) setPreviewId(null);
			}
		}),
		composer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteComposer, {
			open: true,
			onOpenChange: (o) => {
				if (!o) setComposer(null);
			},
			initial: composer.quote,
			onSave: saveComposer
		}, `${composer.mode}-${composer.quote.id}`),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 flex items-center gap-2 text-xs text-muted-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-3.5 w-3.5" }), "Every quotation includes a UPI QR, GST-compliant totals and an amount-in-words block ready for sharing."]
		})
	] });
}
//#endregion
export { QrPlaceholder, amountInWords, Quotations as component, fmtDate };
