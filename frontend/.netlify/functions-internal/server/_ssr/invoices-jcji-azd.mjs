import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as useCurrentOrganization, H as useEInvoiceStatus, Lt as useUpdateRecord, T as useCreateRecord, U as useFinanceTaxSummary, W as useGenerateEInvoice, h as useCancelCreditNote, k as useCreditNotes, r as useApplyCreditNote, rt as useModuleRecords, st as usePaymentLedger, ut as useRecordPayment, x as useCreateCreditNote } from "./hooks-BX3CM8Hn.mjs";
import { $t as IndianRupee, C as TrendingUp, Mt as MessageCircle, On as Clock, Q as RotateCcw, W as Share2, Y as Save, _n as Eye, c as Wallet, et as RefreshCw, it as QrCode, n as X, nt as Receipt, or as BadgeCheck, ot as Plus, pn as FileText, q as Send, w as TrendingDown, xn as Download } from "../_libs/lucide-react.mjs";
import { C as Progress, D as SheetContent, E as Sheet, I as TabBar, L as Timeline, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, T as SegmentedControl, a as DescriptionList, b as NativeSelect, g as FormBody, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, t as Avatar, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { i as formatDate, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF, c as inr, n as INVOICES, r as LEADS } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { t as SendChoice } from "./send-choice-B_zOxoZM.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/invoices-jcji-azd.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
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
function mkItems(base, seed) {
	const count = 2 + seed % 3;
	return BASE_ITEMS.slice(0, count).map((it, i) => ({
		...it,
		id: i + 1,
		rate: i === 0 ? base - seed % 5 * 2e3 : it.rate + seed % 4 * 300,
		qty: it.qty + seed % 2
	}));
}
function mkActivity(status, date, sp) {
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
	const items = mkItems(raw.amount, i);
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
		activity: mkActivity(status, raw.date, sp)
	};
});
function recordToInvoice(record, gstByRef) {
	const extra = record.extra ?? {};
	const items = (Array.isArray(extra["items"]) ? extra["items"] : []).map((item, index) => ({
		id: typeof item["id"] === "number" ? item["id"] : index + 1,
		desc: String(item["desc"] ?? item["description"] ?? "Travel service"),
		hsn: String(item["hsn"] ?? ""),
		qty: Number(item["qty"] ?? 1),
		unit: String(item["unit"] ?? "Nos"),
		rate: Number(item["rate"] ?? 0),
		disc: Number(item["disc"] ?? item["discount"] ?? 0),
		tax: Number(item["tax"] ?? 0)
	}));
	const rawPayments = Array.isArray(extra["payments"]) ? extra["payments"] : [];
	const status = [
		"Pending",
		"Paid",
		"Overdue",
		"Cancelled",
		"Partial"
	].includes(record.status) ? record.status : "Pending";
	const dueISO = typeof extra["dueISO"] === "string" ? extra["dueISO"] : record.date.slice(0, 10);
	const gstLine = gstByRef?.get(record.reference ?? "");
	return {
		id: numericId(record.id),
		backendId: record.id,
		no: record.reference || `INV-${record.id.slice(-6)}`,
		date: formatDate(record.date),
		due: formatDate(dueISO),
		dueISO,
		subject: record.detail || record.name,
		client: record.name,
		company: typeof extra["company"] === "string" ? extra["company"] : "Individual Booking",
		phone: record.phone,
		email: record.email,
		gstin: String(extra["gstin"] ?? ""),
		address: String(extra["address"] ?? ""),
		salesperson: record.owner || "Unassigned",
		status,
		items,
		taxMode: extra["taxMode"] === "igst" ? "igst" : "cgst",
		payments: rawPayments,
		...typeof extra["received"] === "number" ? { received: extra["received"] } : {},
		...gstLine ? { gst: {
			taxable: gstLine.taxable,
			tax: gstLine.tax,
			total: gstLine.total,
			rate: gstLine.rate
		} } : {},
		notes: record.notes,
		activity: []
	};
}
function invoiceToRecordInput(invoice) {
	return {
		name: invoice.client,
		...invoice.no === "INV-DRAFT" ? {} : { reference: invoice.no },
		detail: invoice.subject,
		destination: "",
		owner: invoice.salesperson,
		date: invoice.date,
		amount: totals(invoice.items).total,
		status: invoice.status,
		email: invoice.email,
		phone: invoice.phone,
		notes: invoice.notes,
		extra: {
			company: invoice.company,
			due: invoice.due,
			dueISO: invoice.dueISO,
			gstin: invoice.gstin,
			address: invoice.address,
			items: invoice.items,
			taxMode: invoice.taxMode,
			payments: invoice.payments
		}
	};
}
var lineGross = (it) => it.qty * it.rate;
var lineNet = (it) => lineGross(it) * (1 - it.disc / 100);
function totals(items) {
	const subtotal = items.reduce((s, i) => s + lineGross(i), 0);
	const disc = items.reduce((s, i) => s + lineGross(i) * i.disc / 100, 0);
	const taxable = subtotal - disc;
	const tax = items.reduce((s, i) => s + lineNet(i) * i.tax / 100, 0);
	return {
		subtotal,
		disc,
		taxable,
		tax,
		total: Math.round(taxable + tax)
	};
}
function collected(inv) {
	return inv.received ?? inv.payments.reduce((s, p) => s + p.amount, 0);
}
/** The invoice's payable total — the backend GST working paper wins when it has a line. */
function invoiceTotalOf(inv) {
	return inv.gst?.total ?? totals(inv.items).total;
}
function balance(inv) {
	return invoiceTotalOf(inv) - collected(inv);
}
var AGE_COLS = [
	"0–30 days",
	"31–60 days",
	"61–90 days",
	"90+ days"
];
function ageBucket(inv) {
	const diff = Math.floor((Date.now() - new Date(inv.dueISO).getTime()) / 864e5);
	if (diff <= 0) return AGE_COLS[0];
	if (diff <= 30) return AGE_COLS[0];
	if (diff <= 60) return AGE_COLS[1];
	if (diff <= 90) return AGE_COLS[2];
	return AGE_COLS[3];
}
function InvoiceDocument({ inv }) {
	const organizationQuery = useCurrentOrganization();
	const banksQuery = useQuery({
		queryKey: ["organization", "bank-accounts"],
		queryFn: () => api.get("/organizations/current/bank-accounts")
	});
	const organization = organizationQuery.data ?? {};
	const companyName = String(organization["legalName"] || organization["name"] || "Company profile not set");
	const companyAddress = String(organization["address"] ?? "");
	const companyGstin = String(organization["gstin"] ?? "");
	const companyPhone = String(organization["phone"] ?? "");
	const companyEmail = String(organization["supportEmail"] ?? "");
	const bank = banksQuery.data?.[0];
	const t = totals(inv.items);
	const paid = collected(inv);
	const bal = t.total - paid;
	inv.taxMode;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto w-full max-w-[720px] rounded-lg border bg-white p-7 text-slate-800 shadow-sm text-[12px]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between border-b-2 border-slate-800 pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-10 w-10 place-items-center rounded-lg bg-slate-900 text-sm font-black text-white",
						children: companyName.slice(0, 2).toUpperCase()
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-base font-extrabold uppercase tracking-tight text-slate-900",
							children: companyName
						}),
						companyAddress && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500",
							children: companyAddress
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500",
							children: [
								companyGstin ? `GSTIN: ${companyGstin}` : "",
								companyPhone,
								companyEmail
							].filter(Boolean).join(" · ") || "Complete the company profile to show tax and contact details."
						})
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xl font-black tracking-wide text-slate-900",
							children: "TAX INVOICE"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500",
							children: ["No: ", inv.no]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500",
							children: ["Date: ", inv.date]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500",
							children: ["Due: ", inv.due]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-1 inline-flex rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700",
							children: inv.taxMode === "igst" ? "Interstate (IGST)" : "Intrastate (CGST+SGST)"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid grid-cols-2 gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold uppercase tracking-wide text-slate-400 text-[10px]",
						children: "Bill To"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 font-bold text-slate-900",
						children: inv.client
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: inv.company
					}),
					inv.gstin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-slate-500",
						children: ["GSTIN: ", inv.gstin]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: inv.phone
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: inv.email
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-slate-500",
						children: inv.address
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold uppercase tracking-wide text-slate-400 text-[10px]",
							children: "Subject"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 font-semibold text-slate-700",
							children: inv.subject
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500 mt-1",
							children: ["Salesperson: ", inv.salesperson]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "mt-5 w-full border-collapse",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
					className: "bg-slate-900 text-white text-left",
					children: [
						"#",
						"Description",
						"HSN",
						"Qty",
						"Rate",
						"Disc%",
						"Tax%",
						"Amount"
					].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "px-2 py-1.5 font-semibold",
						children: h
					}, h))
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: inv.items.map((it, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-b border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: idx + 1
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: it.desc
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: it.hsn
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-2 py-1.5",
							children: [
								it.qty,
								" ",
								it.unit
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5",
							children: inr(it.rate)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-2 py-1.5",
							children: [it.disc, "%"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-2 py-1.5",
							children: [it.tax, "%"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-2 py-1.5 text-right font-medium",
							children: inr(Math.round(lineNet(it)))
						})
					]
				}, it.id)) })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 flex flex-col items-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-56 space-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "Subtotal",
							v: inr(Math.round(t.subtotal))
						}),
						t.disc > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "Discount",
							v: `- ${inr(Math.round(t.disc))}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "Taxable Value",
							v: inr(Math.round(t.taxable))
						}),
						inv.taxMode === "igst" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "IGST",
							v: inr(Math.round(t.tax))
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "CGST",
							v: inr(Math.round(t.tax / 2))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "SGST",
							v: inr(Math.round(t.tax / 2))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between border-t-2 border-slate-800 pt-1.5 text-sm font-bold text-slate-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(t.total) })]
						}),
						paid > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocRow, {
							k: "Amount Paid",
							v: `- ${inr(paid)}`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between font-semibold text-slate-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Balance Due" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: bal > 0 ? "text-rose-600" : "text-green-700",
								children: inr(bal)
							})]
						})] })
					]
				})
			}),
			inv.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 rounded border border-slate-200 p-2 text-[10px] text-slate-500",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-semibold text-slate-700",
					children: "Notes: "
				}), inv.notes]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-end justify-between border-t pt-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-[72px] w-[72px] place-items-center rounded border bg-slate-100 text-slate-400",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-8 w-8" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-[10px] text-slate-500",
						children: bank ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-700",
								children: [bank.name, bank.branch ? ` · ${bank.branch}` : ""]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["A/c ", bank.accountNumber] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["IFSC ", bank.ifsc] })
						] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Payment account not configured. Add a verified company bank account before sending this invoice." })
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center text-[10px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mb-1 h-10 w-40 border-b border-dashed border-slate-400" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-semibold text-slate-700",
							children: ["For ", companyName]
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
function DocRow({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex justify-between text-[11px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-slate-500",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium text-slate-800",
			children: v
		})]
	});
}
var inp = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function LineItemsEditor({ items, onChange }) {
	const t = totals(items);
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
		disc: 0,
		tax: 0
	}]);
	const remove = (id) => onChange(items.filter((i) => i.id !== id));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
				className: "mb-3 text-sm font-semibold",
				children: "Line Items"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "text-left text-xs text-muted-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: [
							"Description",
							"HSN",
							"Qty",
							"Unit",
							"Rate",
							"Disc%",
							"Tax%",
							"Amount",
							""
						].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "py-2 pr-2 font-semibold",
							children: h
						}, h)) })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: items.map((it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-t",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: cn(inp, "min-w-[180px]"),
									value: it.desc,
									onChange: (e) => update(it.id, { desc: e.target.value }),
									placeholder: "Service"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: cn(inp, "w-20"),
									value: it.hsn,
									onChange: (e) => update(it.id, { hsn: e.target.value })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-16"),
									value: it.qty,
									onChange: (e) => update(it.id, { qty: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: cn(inp, "w-16"),
									value: it.unit,
									onChange: (e) => update(it.id, { unit: e.target.value })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-24"),
									value: it.rate,
									onChange: (e) => update(it.id, { rate: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-16"),
									value: it.disc,
									onChange: (e) => update(it.id, { disc: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: cn(inp, "w-16"),
									value: it.tax,
									onChange: (e) => update(it.id, { tax: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2 pr-2 font-medium text-right",
								children: inr(Math.round(lineNet(it)))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => remove(it.id),
									disabled: items.length === 1,
									className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 text-muted-foreground hover:bg-accent disabled:opacity-40",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
								})
							})
						]
					}, it.id)) })]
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
				className: "mt-4 rounded-lg bg-muted/50 p-3 text-sm space-y-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: "Subtotal"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(Math.round(t.subtotal)) })]
					}),
					t.disc > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: "Discount"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["- ", inr(Math.round(t.disc))] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: "Taxable"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(Math.round(t.taxable)) })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: "Tax"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(Math.round(t.tax)) })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between border-t pt-1.5 font-bold text-base",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(t.total) })]
					})
				]
			})
		]
	});
}
var HEAD_SECTIONS = [
	{
		title: "Invoice Details",
		fields: [
			{ label: "Invoice No" },
			{
				label: "Invoice Date",
				type: "date"
			},
			{
				label: "Due Date",
				type: "date"
			},
			{
				label: "Status",
				type: "select",
				options: [
					"Pending",
					"Paid",
					"Overdue",
					"Partial",
					"Cancelled"
				]
			},
			{
				label: "Tax Mode",
				type: "select",
				options: ["CGST + SGST (Intrastate)", "IGST (Interstate)"]
			},
			{ label: "Invoice Description" }
		]
	},
	{
		title: "Client Details",
		fields: [
			{
				label: "Lead / Client",
				type: "select",
				options: []
			},
			{ label: "Company" },
			{
				label: "Email",
				type: "email"
			},
			{ label: "Phone" },
			{ label: "GSTIN" },
			{
				label: "Billing Address",
				type: "textarea",
				full: true
			}
		]
	},
	{
		title: "Bank & Payment",
		fields: [
			{ label: "Bank Name" },
			{ label: "Account Number" },
			{ label: "IFSC Code" },
			{ label: "UPI ID" },
			{
				label: "Show QR Code on Invoice",
				type: "toggle",
				value: "off"
			}
		]
	}
];
function InvoiceDrawer({ trigger, title, initial, onSave }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const savedLeads = leadsQuery.data?.items ?? [];
	const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const dueDefault = /* @__PURE__ */ new Date();
	dueDefault.setDate(dueDefault.getDate() + 7);
	const [fields, setFields] = (0, import_react.useState)(() => ({
		"Invoice No": initial?.no ?? "INV-DRAFT",
		"Invoice Date": today,
		"Due Date": dueDefault.toISOString().slice(0, 10),
		Status: initial?.status ?? "Pending",
		"Tax Mode": initial?.taxMode === "igst" ? "IGST (Interstate)" : "CGST + SGST (Intrastate)",
		"Invoice Description": initial?.subject ?? "",
		"Lead / Client": initial?.client ?? "",
		Company: initial?.company ?? "",
		Email: initial?.email ?? "",
		Phone: initial?.phone ?? "",
		GSTIN: initial?.gstin ?? "",
		"Billing Address": initial?.address ?? "",
		"Bank Name": "",
		"Account Number": "",
		"IFSC Code": "",
		"UPI ID": "",
		"Show QR Code on Invoice": "off"
	}));
	const [items, setItems] = (0, import_react.useState)(initial?.items ?? []);
	const [taxMode, setTaxMode] = (0, import_react.useState)(initial?.taxMode ?? "cgst");
	const [previewOpen, setPreviewOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const raw = window.sessionStorage.getItem("crm.leadDraft");
		if (!raw) return;
		window.sessionStorage.removeItem("crm.leadDraft");
		try {
			const source = JSON.parse(raw);
			setFields((prev) => ({
				...prev,
				"Invoice Description": source.destination ? `${source.destination} Tour Package` : "Travel services",
				"Lead / Client": source.name ?? "",
				Company: "",
				Email: source.email ?? "",
				Phone: source.phone ?? "",
				GSTIN: "",
				"Billing Address": ""
			}));
			setItems([{
				id: 1,
				desc: source.destination ? `${source.destination} travel package` : "Travel services",
				hsn: "",
				qty: Math.max(1, Number(source.pax) || 1),
				unit: "Pax",
				rate: Math.round((Number(source.budget) || 0) / Math.max(1, Number(source.pax) || 1)),
				disc: 0,
				tax: 0
			}]);
			toast.info("Lead details carried into an invoice draft. Review the client, pricing and GST before saving.");
		} catch {
			toast.error("Could not load the selected lead into an invoice");
		}
	}, []);
	const draft = {
		...initial ?? {},
		id: initial?.id ?? Date.now(),
		no: fields["Invoice No"] || "INV-DRAFT",
		date: fields["Invoice Date"] || today,
		due: fields["Due Date"] || today,
		dueISO: fields["Due Date"] || today,
		subject: fields["Invoice Description"] || "Travel services",
		client: fields["Lead / Client"] || "",
		company: fields["Company"] || "",
		phone: fields["Phone"] || "",
		email: fields["Email"] || "",
		gstin: fields["GSTIN"] || "",
		address: fields["Billing Address"] || "",
		salesperson: "Unassigned",
		status: fields["Status"] || "Pending",
		items,
		taxMode,
		payments: [],
		notes: "",
		activity: []
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			onClick: () => setOpen(true),
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-4xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: title }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-5",
					children: [
						leadsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "Loading saved clients…"
						}),
						leadsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							role: "alert",
							className: "text-sm text-destructive",
							children: "Could not load saved leads. You can retry after reconnecting to the workspace."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormBody, { sections: HEAD_SECTIONS.map((section) => ({
							...section,
							fields: section.fields.map((field) => ({
								...field,
								value: fields[field.label] ?? "",
								...field.label === "Lead / Client" ? { options: savedLeads.map((lead) => lead.name) } : {},
								onChange: (value) => {
									setFields((current) => {
										const next = {
											...current,
											[field.label]: value
										};
										if (field.label === "Lead / Client") {
											const selected = savedLeads.find((lead) => lead.name === value);
											if (selected) Object.assign(next, {
												Email: selected.email,
												Phone: selected.phone,
												Company: String(selected.extra?.["company"] ?? "")
											});
										}
										return next;
									});
									if (field.label === "Tax Mode") setTaxMode(value.startsWith("IGST") ? "igst" : "cgst");
								}
							}))
						})) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-4 w-4 text-muted-foreground" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-medium",
									children: "Tax Mode"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "ml-auto flex overflow-hidden rounded-lg border",
									children: ["cgst", "igst"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setTaxMode(m),
										className: cn("px-3 py-1.5 text-xs font-medium", taxMode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"),
										children: m === "cgst" ? "CGST + SGST" : "IGST"
									}, m))
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LineItemsEditor, {
							items,
							onChange: setItems
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex flex-wrap gap-2 justify-between border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						onClick: () => setPreviewOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" }), "Preview A4"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setOpen(false),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							disabled: !onSave,
							onClick: async () => {
								if (!draft.client.trim() || !draft.date || !draft.dueISO || draft.dueISO < draft.date || totals(draft.items).total <= 0) {
									toast.error("Choose a saved client, valid invoice dates and priced line items before saving");
									return;
								}
								if (draft.status === "Paid" || draft.status === "Partial") {
									toast.error("Create the invoice first, then record received money in the payment ledger");
									return;
								}
								try {
									if (await onSave?.(draft)) setOpen(false);
								} catch (error) {
									toast.error(error instanceof Error ? error.message : "Could not save invoice");
								}
							},
							children: "Save Invoice"
						})]
					})]
				})
			]
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open: previewOpen,
		onOpenChange: setPreviewOpen,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, { children: ["Invoice Preview — ", draft.no] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceDocument, { inv: draft })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						disabled: !draft.backendId,
						onClick: () => {
							api.download(`/finance/invoices/${encodeURIComponent(draft.no)}/invoice.pdf`, `${draft.no}.pdf`).then(() => toast.success("Invoice PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download invoice"));
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Download PDF"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						disabled: !draft.phone || !draft.backendId,
						onClick: () => {
							if (!draft.phone || !draft.backendId) {
								toast.error("Save the invoice first and add a customer phone number");
								return;
							}
							window.open(`https://wa.me/${draft.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hello ${draft.client}, your invoice ${draft.no} is ready. Please contact us if you need help with payment.`)}`, "_blank", "noopener,noreferrer");
							toast.info("WhatsApp draft opened. Review it and attach the invoice PDF before sending.");
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), "Send on WhatsApp"]
					})]
				})
			]
		})
	})] });
}
function RecordPaymentDrawer({ inv, onRecorded }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const bal = balance(inv);
	const [amount, setAmount] = (0, import_react.useState)(String(bal));
	const [mode, setMode] = (0, import_react.useState)("UPI");
	const [ref, setRef] = (0, import_react.useState)("");
	const [date, setDate] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
	const [saving, setSaving] = (0, import_react.useState)(false);
	if (bal <= 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			onClick: () => setOpen(true),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-3.5 w-3.5" }), "Record Payment"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, { children: ["Record Payment — ", inv.no] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-muted/50 p-3 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted-foreground",
										children: "Invoice Total"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: inr(invoiceTotalOf(inv))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between mt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted-foreground",
										children: "Already Collected"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-success",
										children: inr(collected(inv))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between mt-1 border-t pt-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: "Balance Due"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-destructive",
										children: inr(bal)
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Amount Received (₹)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								className: inp,
								value: amount,
								onChange: (e) => setAmount(e.target.value)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Payment Mode"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: mode,
								onChange: (v) => setMode(v),
								options: [
									"UPI",
									"Bank Transfer",
									"Cash",
									"Cheque",
									"Card"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Reference / UTR No."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inp,
								value: ref,
								onChange: (e) => setRef(e.target.value),
								placeholder: "e.g. UTR20261105001"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Payment Date"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								className: inp,
								value: date,
								onChange: (e) => setDate(e.target.value)
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: saving || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || Number(amount) > bal,
						onClick: async () => {
							const p = {
								id: Date.now(),
								amount: Number(amount),
								mode,
								ref,
								date,
								by: ""
							};
							setSaving(true);
							try {
								await onRecorded(p);
								setOpen(false);
							} catch {} finally {
								setSaving(false);
							}
						},
						children: "Confirm Payment"
					})]
				})
			]
		})]
	});
}
var DETAIL_TABS = [
	"Overview",
	"Line Items",
	"Payments",
	"Credit Notes",
	"Documents",
	"Activity"
];
var GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;
function EInvoicePanel({ inv }) {
	const status = useEInvoiceStatus(inv.backendId);
	const generate = useGenerateEInvoice();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [form, setForm] = (0, import_react.useState)(() => {
		const gstin = (inv.gstin || "").trim().toUpperCase();
		return {
			buyerGstin: GSTIN_RE.test(gstin) ? gstin : "",
			buyerName: inv.company || inv.client || "",
			buyerAddr: inv.address || "",
			buyerState: GSTIN_RE.test(gstin) ? gstin.slice(0, 2) : "",
			buyerPincode: ""
		};
	});
	const irn = status.data;
	const hasIrn = Boolean(irn?.hasIrn);
	const downloadQr = () => {
		if (!inv.backendId) return;
		api.get(`/einvoice/${inv.backendId}/qr`).then(({ qrDataUrl }) => {
			const link = document.createElement("a");
			link.href = qrDataUrl;
			link.download = `${inv.no}-irn-qr.png`;
			link.click();
		}).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download the IRN QR code"));
	};
	const submit = async () => {
		if (!inv.backendId) {
			toast.error("Save this invoice before generating its IRN.");
			return;
		}
		if (!GSTIN_RE.test(form.buyerGstin.trim().toUpperCase())) {
			toast.error("Enter a valid 15-character buyer GSTIN.");
			return;
		}
		if (!form.buyerName.trim() || !form.buyerAddr.trim()) {
			toast.error("Buyer name and address are required for an IRN.");
			return;
		}
		if (!/^\d{2}$/.test(form.buyerState.trim())) {
			toast.error("Buyer state must be a 2-digit GST state code (e.g. 07 for Delhi).");
			return;
		}
		if (!/^\d{6}$/.test(form.buyerPincode.trim())) {
			toast.error("Buyer pincode must be 6 digits.");
			return;
		}
		setSaving(true);
		try {
			const result = await generate.mutateAsync({
				recordId: inv.backendId,
				buyerGstin: form.buyerGstin.trim().toUpperCase(),
				buyerName: form.buyerName.trim(),
				buyerAddr: form.buyerAddr.trim(),
				buyerState: form.buyerState.trim(),
				buyerPincode: form.buyerPincode.trim()
			});
			if (result.status === "not_configured") toast.warning(result.message || "e-Invoicing is not configured for this workspace.");
			else {
				toast.success(`IRN generated: ${result.irn ?? ""}`);
				setOpen(false);
			}
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not generate the IRN");
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "e-Invoice (IRN & QR)",
		children: hasIrn ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
				{
					label: "IRN",
					value: irn?.irn || "—"
				},
				{
					label: "Ack No",
					value: irn?.ackNo || "—"
				},
				{
					label: "Ack Date",
					value: irn?.ackDate || "—"
				},
				{
					label: "Generated",
					value: irn?.generatedAt ? formatDate(irn.generatedAt) : "—"
				}
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					tone: "green",
					children: "IRN active"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: downloadQr,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-3.5 w-3.5" }), "Download QR"]
				})]
			})]
		}) : open ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Buyer GSTIN"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: inp,
						value: form.buyerGstin,
						onChange: (e) => setForm((f) => ({
							...f,
							buyerGstin: e.target.value.toUpperCase()
						})),
						placeholder: "07ABCDE1234F1Z5",
						maxLength: 15
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Buyer Name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: inp,
						value: form.buyerName,
						onChange: (e) => setForm((f) => ({
							...f,
							buyerName: e.target.value
						}))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Buyer Address"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: inp,
						value: form.buyerAddr,
						onChange: (e) => setForm((f) => ({
							...f,
							buyerAddr: e.target.value
						}))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1 block text-xs font-medium text-muted-foreground",
							children: "State Code"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: inp,
							value: form.buyerState,
							onChange: (e) => setForm((f) => ({
								...f,
								buyerState: e.target.value.replace(/\D/g, "")
							})),
							placeholder: "07",
							maxLength: 2
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1 block text-xs font-medium text-muted-foreground",
							children: "Pincode"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: inp,
							value: form.buyerPincode,
							onChange: (e) => setForm((f) => ({
								...f,
								buyerPincode: e.target.value.replace(/\D/g, "")
							})),
							placeholder: "110001",
							maxLength: 6
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						disabled: saving,
						onClick: submit,
						children: "Generate IRN"
					})]
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "No IRN on record. Reporting an invoice to the IRP generates its IRN and signed QR code, which this workspace stores for the PDF and GST returns."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: () => setOpen(true),
					disabled: !inv.backendId,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "h-3.5 w-3.5" }), "Generate IRN"]
				}),
				!inv.backendId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Save the invoice first."
				})
			]
		})
	});
}
function CreditNotesPanel({ inv }) {
	const notes = useCreditNotes({ invoiceReference: inv.no });
	const create = useCreateCreditNote();
	const apply = useApplyCreditNote();
	const cancel = useCancelCreditNote();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [reason, setReason] = (0, import_react.useState)("");
	const [amount, setAmount] = (0, import_react.useState)("");
	const [gstRate, setGstRate] = (0, import_react.useState)("18");
	const [issuedOn, setIssuedOn] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
	const rows = notes.data?.items ?? [];
	const credited = rows.filter((n) => n.status !== "cancelled").reduce((sum, n) => sum + n.amount, 0);
	const invoiceTotal = invoiceTotalOf(inv);
	const remaining = Math.max(0, invoiceTotal - credited);
	const submit = async () => {
		if (!inv.backendId) {
			toast.error("Save the invoice before issuing a credit note.");
			return;
		}
		const value = Number(amount);
		if (reason.trim().length < 3) {
			toast.error("Give a reason for the credit note.");
			return;
		}
		if (!Number.isFinite(value) || value <= 0) {
			toast.error("Enter a valid credit amount.");
			return;
		}
		if (value > remaining + .5) {
			toast.error(`Only ${inr(remaining)} is left on ${inv.no} to credit.`);
			return;
		}
		setSaving(true);
		try {
			await create.mutateAsync({
				invoiceReference: inv.no,
				customerName: inv.client,
				...inv.gstin ? { customerGstin: inv.gstin } : {},
				reason: reason.trim(),
				amount: value,
				currency: "INR",
				gstRate: Number(gstRate) || 0,
				issuedOn
			});
			toast.success("Credit note issued");
			setOpen(false);
			setReason("");
			setAmount("");
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not issue the credit note");
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-muted/50 p-3 text-sm space-y-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: "Invoice Total"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold",
							children: inr(invoiceTotal)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: "Credited"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-destructive",
							children: inr(credited)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between border-t pt-1.5 font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Remaining to Credit" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(remaining) })]
					})
				]
			}),
			rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground",
				children: "No credit notes yet."
			}) : rows.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-9 w-9 place-items-center rounded-lg bg-danger-soft text-destructive",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-4 w-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "truncate text-sm font-semibold",
							children: [
								n.reference,
								" · ",
								inr(n.amount)
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "truncate text-xs text-muted-foreground",
							children: [
								n.reason,
								" · GST ",
								n.gstRate,
								"% · ",
								n.issuedOn
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: n.status === "applied" ? "green" : n.status === "cancelled" ? "gray" : "blue",
						children: n.status
					}),
					n.status === "issued" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							disabled: apply.isPending,
							onClick: () => {
								apply.mutateAsync(n.id).then(() => toast.success(`Credit note ${n.reference} applied`)).catch((e) => toast.error(e instanceof Error ? e.message : "Could not apply"));
							},
							children: "Apply"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							disabled: cancel.isPending,
							onClick: () => {
								cancel.mutateAsync(n.id).then(() => toast.success(`Credit note ${n.reference} cancelled`)).catch((e) => toast.error(e instanceof Error ? e.message : "Could not cancel"));
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
						})]
					})
				]
			}, n.id)),
			open ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3 rounded-[14px] border border-border/70 p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1 block text-xs font-medium text-muted-foreground",
							children: "Reason"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: inp,
							value: reason,
							onChange: (e) => setReason(e.target.value),
							placeholder: "e.g. Trip cancelled — hotel downgraded"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "Amount (₹)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: inp,
									value: amount,
									onChange: (e) => setAmount(e.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "GST %"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									className: inp,
									value: gstRate,
									onChange: (e) => setGstRate(e.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "Issued On"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									className: inp,
									value: issuedOn,
									onChange: (e) => setIssuedOn(e.target.value)
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "sm",
							onClick: () => setOpen(false),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							disabled: saving || !inv.backendId,
							onClick: submit,
							children: "Issue Credit Note"
						})]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				variant: "outline",
				disabled: !inv.backendId,
				onClick: () => setOpen(true),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "New Credit Note"]
			})
		]
	});
}
function InvoiceDetailDrawer({ inv, open, onClose, onPayment, onStatusChange }) {
	const [tab, setTab] = (0, import_react.useState)("Overview");
	const ledger = usePaymentLedger("finance", inv.backendId ? inv.no : void 0);
	const ledgerRows = ledger.data?.items;
	const paymentRows = ledgerRows ? ledgerRows.map((row, index) => ({
		id: index + 1,
		amount: row.amount,
		mode: row.method || "Cash",
		ref: row.referenceNo || row.receiptNo || "",
		date: row.paidOn,
		by: row.kind === "refund" ? "Refund" : "Received",
		refund: row.kind === "refund"
	})) : inv.payments.map((p) => ({
		...p,
		refund: false
	}));
	const ledgerTotals = ledger.data?.totals ?? null;
	const t = totals(inv.items);
	const grandTotal = invoiceTotalOf(inv);
	const taxableAmt = inv.gst ? inv.gst.taxable : Math.round(t.taxable);
	const taxAmt = inv.gst ? inv.gst.tax : Math.round(t.tax);
	const paid = ledgerTotals ? ledgerTotals.net : collected(inv);
	const bal = ledgerTotals ? ledgerTotals.balance : grandTotal - paid;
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
						inv.no,
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: inv.status }),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "blue",
							children: inv.client
						})
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: [
						inv.subject,
						" · ",
						inv.date,
						" → Due ",
						inv.due
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								api.download(`/finance/invoices/${encodeURIComponent(inv.no)}/invoice.pdf`, `${inv.no}.pdf`).then(() => toast.success("Invoice PDF downloaded")).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download invoice"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "PDF"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendChoice, {
							name: inv.client,
							phone: inv.phone,
							email: inv.email,
							recordId: inv.backendId,
							subject: `Invoice ${inv.no}`,
							message: `Hello ${inv.client}, your invoice ${inv.no} is ready.`,
							trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								disabled: !inv.phone,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "WhatsApp"]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !inv.email,
							onClick: () => {
								if (!inv.email) return;
								api.post(`/finance/invoices/${encodeURIComponent(inv.no)}/send`, { to: inv.email }).then(() => toast.success(`Invoice email queued for ${inv.email}`)).catch((e) => toast.error(e instanceof Error ? e.message : "Could not send invoice email"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Email"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								api.post(`/finance/invoices/${encodeURIComponent(inv.no)}/payment-link`, {}).then(async (result) => {
									await navigator.clipboard.writeText(result.url);
									toast.success("Secure payment link copied");
								}).catch((e) => toast.error(e instanceof Error ? e.message : "Could not create payment link"));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" }), "Share"]
						}),
						inv.status !== "Paid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: () => {
								onStatusChange(inv.id, "Paid");
								onClose();
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "h-3.5 w-3.5" }), "Mark Paid"]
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
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
							{
								label: "Invoice No",
								value: inv.no
							},
							{
								label: "Client",
								value: inv.client
							},
							{
								label: "Company",
								value: inv.company
							},
							{
								label: "Phone",
								value: inv.phone
							},
							{
								label: "Email",
								value: inv.email
							},
							{
								label: "GSTIN",
								value: inv.gstin || "—"
							},
							{
								label: "Date",
								value: inv.date
							},
							{
								label: "Due Date",
								value: inv.due
							},
							{
								label: "Tax Mode",
								value: inv.taxMode === "igst" ? "IGST (Interstate)" : "CGST + SGST (Intrastate)"
							},
							{
								label: "Salesperson",
								value: inv.salesperson
							}
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
							title: "Financial Summary",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Grand Total"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold",
											children: inr(grandTotal)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Collected"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-success",
											children: inr(paid)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between border-t pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold",
											children: "Balance Due"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: cn("font-bold", bal > 0 ? "text-destructive" : "text-success"),
											children: inr(bal)
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
									value: paid,
									max: grandTotal || 1,
									tone: bal === 0 ? "green" : "orange",
									showLabel: true
								})
							})]
						}),
						bal > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecordPaymentDrawer, {
							inv,
							onRecorded: (p) => onPayment(inv.id, p)
						})
					]
				}),
				tab === "Line Items" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [inv.items.map((it, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "grid h-7 w-7 place-items-center rounded-md bg-muted text-xs font-semibold",
								children: idx + 1
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-medium truncate",
									children: it.desc
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										it.qty,
										" ",
										it.unit,
										" × ",
										inr(it.rate),
										" · SAC ",
										it.hsn,
										" · GST ",
										it.tax,
										"%",
										it.disc > 0 ? ` · Disc ${it.disc}%` : ""
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold",
								children: inr(Math.round(lineNet(it)))
							})
						]
					}, it.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-muted/50 p-3 text-sm space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Taxable"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(taxableAmt) })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-muted-foreground",
									children: [inv.taxMode === "igst" ? "IGST" : "CGST + SGST", inv.gst ? ` @ ${inv.gst.rate}%` : ""]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(taxAmt) })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between border-t pt-1.5 font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(grandTotal) })]
							})
						]
					})]
				}),
				tab === "Payments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [paymentRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground",
						children: "No payments recorded yet."
					}) : paymentRows.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("grid h-9 w-9 place-items-center rounded-lg", p.refund ? "bg-danger-soft text-destructive" : "bg-success-soft text-success"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold",
									children: inr(p.amount)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										p.mode,
										" · Ref: ",
										p.ref || "—",
										" · ",
										p.date,
										" · ",
										p.by
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: p.refund ? "red" : "green",
								children: p.refund ? "Refunded" : "Received"
							})
						]
					}, p.id)), bal > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecordPaymentDrawer, {
						inv,
						onRecorded: (p) => onPayment(inv.id, p)
					})]
				}),
				tab === "Credit Notes" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditNotesPanel, { inv }),
				tab === "Documents" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: ["Invoice PDF", "Payment Receipt"].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
										if (d === "Invoice PDF") api.download(`/finance/invoices/${encodeURIComponent(inv.no)}/invoice.pdf`, `${inv.no}.pdf`).catch((e) => toast.error(e instanceof Error ? e.message : "Could not download invoice"));
										else toast.error("Open the Payments tab and pick a ledger row to download its receipt.");
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" })
								})
							]
						}, d))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EInvoicePanel, { inv })]
				}),
				tab === "Activity" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, { items: inv.activity })
			]
		})
	});
}
function AgingReport({ invoices }) {
	const overdue = invoices.filter((i) => i.status === "Overdue" || i.status === "Pending");
	const buckets = AGE_COLS.map((label) => {
		const rows = overdue.filter((i) => ageBucket(i) === label);
		return {
			label,
			count: rows.length,
			amount: rows.reduce((s, i) => s + balance(i), 0)
		};
	});
	const totalDue = overdue.reduce((s, i) => s + balance(i), 0);
	const maxAmt = Math.max(...buckets.map((b) => b.amount), 1);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
			children: buckets.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-semibold text-muted-foreground",
					children: b.label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-xl font-bold text-foreground",
					children: inr(b.amount)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [
						b.count,
						" invoice",
						b.count !== 1 ? "s" : ""
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: b.amount,
						max: maxAmt,
						tone: b.label === "90+ days" ? "red" : b.label === "61–90 days" ? "orange" : "blue"
					})
				})
			] }, b.label))
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: `Outstanding Invoices (${overdue.length}) · Total Due: ${inr(totalDue)}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols: [
					{
						key: "no",
						label: "Invoice No",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-primary",
							children: i.no
						}),
						sortValue: (i) => i.no
					},
					{
						key: "client",
						label: "Client",
						render: (i) => i.client,
						sortValue: (i) => i.client
					},
					{
						key: "due",
						label: "Due Date",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted-foreground",
							children: i.due
						}),
						sortValue: (i) => i.dueISO
					},
					{
						key: "total",
						label: "Invoice Amt",
						align: "right",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: inr(invoiceTotalOf(i))
						}),
						sortValue: (i) => invoiceTotalOf(i)
					},
					{
						key: "paid",
						label: "Collected",
						align: "right",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-success",
							children: inr(collected(i))
						}),
						sortValue: (i) => collected(i)
					},
					{
						key: "balance",
						label: "Balance Due",
						align: "right",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-bold text-destructive",
							children: inr(balance(i))
						}),
						sortValue: (i) => balance(i)
					},
					{
						key: "age",
						label: "Aging Bucket",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: ageBucket(i) === "90+ days" ? "red" : ageBucket(i) === "61–90 days" ? "orange" : "gray",
							children: ageBucket(i)
						}),
						sortValue: (i) => i.dueISO
					},
					{
						key: "status",
						label: "Status",
						render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: i.status }),
						sortValue: (i) => i.status
					}
				],
				rows: overdue,
				getRowId: (i) => i.id,
				label: "overdue invoices",
				selectable: false,
				empty: "No outstanding invoices."
			})
		})]
	});
}
var STATUS_TABS = [
	"All",
	"Pending",
	"Partial",
	"Paid",
	"Overdue",
	"Cancelled"
];
var VIEW_OPTS = [{
	value: "table",
	label: "Invoices"
}, {
	value: "aging",
	label: "Aging Report"
}];
function Invoices() {
	const staffOptions = useStaffOptions();
	const invoicesQuery = useModuleRecords("finance", { pageSize: 500 });
	const taxSummary = useFinanceTaxSummary();
	const createInvoice = useCreateRecord("finance");
	const updateInvoice = useUpdateRecord("finance");
	const recordPaymentMut = useRecordPayment();
	const [localRows, setRows] = (0, import_react.useState)([]);
	const gstByRef = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const line of taxSummary.data?.invoices ?? []) map.set(line.reference, line);
		return map;
	}, [taxSummary.data]);
	const rows = invoicesQuery.isSuccess ? (invoicesQuery.data?.items ?? []).map((record) => recordToInvoice(record, gstByRef)) : localRows;
	const [tab, setTab] = (0, import_react.useState)("All");
	const [view, setView] = (0, import_react.useState)("table");
	const [q, setQ] = (0, import_react.useState)("");
	const [fSales, setFSales] = (0, import_react.useState)("All staff");
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [activeId, setActiveId] = (0, import_react.useState)(null);
	const filtered = (0, import_react.useMemo)(() => {
		return rows.filter((i) => {
			if (tab !== "All" && i.status !== tab) return false;
			if (fSales !== "All staff" && i.salesperson !== fSales) return false;
			if (from && i.date < from) return false;
			if (to && i.date > to) return false;
			if (q && !(i.no + i.client + i.subject).toLowerCase().includes(q.toLowerCase())) return false;
			return true;
		});
	}, [
		rows,
		tab,
		fSales,
		from,
		to,
		q
	]);
	const activeInv = rows.find((i) => i.id === activeId) ?? null;
	const totalRevenue = rows.reduce((s, i) => s + invoiceTotalOf(i), 0);
	const totalCollected = rows.reduce((s, i) => s + collected(i), 0);
	const totalDue = rows.reduce((s, i) => s + balance(i), 0);
	const paidCount = rows.filter((i) => i.status === "Paid").length;
	const overdueCount = rows.filter((i) => i.status === "Overdue").length;
	const recordPayment = async (invId, payment) => {
		const invoice = rows.find((row) => row.id === invId);
		if (!invoice?.backendId) {
			toast.error("This invoice is not connected to a backend record");
			return;
		}
		try {
			await recordPaymentMut.mutateAsync({
				module: "finance",
				reference: invoice.no,
				amount: payment.amount,
				currency: "INR",
				method: payment.mode,
				...payment.ref ? { referenceNo: payment.ref } : {},
				paidOn: payment.date
			});
			await invoicesQuery.refetch();
			toast.success(`Payment of ${inr(payment.amount)} recorded`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not record payment");
			throw error;
		}
	};
	const changeStatus = async (invId, status) => {
		const invoice = rows.find((row) => row.id === invId);
		if (status === "Paid" && invoice && balance(invoice) > 0) {
			toast.error("Record the received payment in the ledger before marking this invoice paid.");
			return;
		}
		if (invoice?.backendId) try {
			await updateInvoice.mutateAsync({
				id: invoice.backendId,
				input: { status }
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update invoice");
			return;
		}
		else setRows((prev) => prev.map((item) => item.id === invId ? {
			...item,
			status
		} : item));
		toast.success(`Invoice marked ${status}`);
	};
	const openInvoiceWhatsApp = (invoice) => {
		const phone = invoice.phone.replace(/\D/g, "");
		if (!phone) {
			toast.error("Add a valid customer phone number before opening WhatsApp");
			return;
		}
		const message = `Hello ${invoice.client}, invoice ${invoice.no} for ${inr(invoiceTotalOf(invoice))} has an outstanding balance of ${inr(balance(invoice))}. Please review the invoice and contact us if you have any questions.`;
		window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
		toast.info("WhatsApp draft opened. Review and send it, then attach the invoice PDF if needed.");
	};
	const sendInvoiceReminder = async (invoice) => {
		if (!invoice.backendId || !invoice.email) throw new Error(`Invoice ${invoice.no} needs a saved record and customer email`);
		await api.post(`/finance/invoices/${encodeURIComponent(invoice.no)}/send`, {
			to: invoice.email,
			note: `Outstanding balance: ${inr(balance(invoice))}. Please let us know if you have already made this payment.`
		});
	};
	const tabCounts = STATUS_TABS.map((s) => ({
		key: s,
		count: s === "All" ? rows.length : rows.filter((i) => i.status === s).length
	}));
	const cols = [
		{
			key: "no",
			label: "Invoice",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold text-primary",
				children: i.no
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: i.subject
			})] }),
			sortValue: (i) => i.no
		},
		{
			key: "client",
			label: "Client",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: i.client,
					size: 28,
					tone: "blue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-medium",
						children: i.client
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: i.company
					})]
				})]
			}),
			sortValue: (i) => i.client
		},
		{
			key: "date",
			label: "Date",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: i.date
			}),
			sortValue: (i) => i.date
		},
		{
			key: "due",
			label: "Due Date",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: i.due
			}),
			sortValue: (i) => i.dueISO
		},
		{
			key: "total",
			label: "Amount",
			align: "right",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(invoiceTotalOf(i))
			}),
			sortValue: (i) => invoiceTotalOf(i)
		},
		{
			key: "collected",
			label: "Collected",
			align: "right",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-success",
				children: inr(collected(i))
			}),
			sortValue: (i) => collected(i)
		},
		{
			key: "balance",
			label: "Balance",
			align: "right",
			render: (i) => {
				const bal = balance(i);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: cn("font-semibold", bal > 0 ? "text-destructive" : "text-success"),
					children: inr(bal)
				});
			},
			sortValue: (i) => balance(i)
		},
		{
			key: "status",
			label: "Status",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: i.status }),
			sortValue: (i) => i.status
		},
		{
			key: "salesperson",
			label: "By",
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: i.salesperson.split(" ")[0]
			}),
			sortValue: (i) => i.salesperson
		},
		{
			key: "act",
			label: "",
			hideable: false,
			render: (i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-1",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						title: "View",
						onClick: () => setActiveId(i.id),
						className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendChoice, {
						name: i.client,
						phone: i.phone,
						email: i.email,
						recordId: i.backendId,
						subject: `Invoice ${i.no}`,
						message: `Hello ${i.client}, invoice ${i.no} for ${inr(invoiceTotalOf(i))} has an outstanding balance of ${inr(balance(i))}. Please review the invoice and contact us if you have any questions.`,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							title: "Send invoice",
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
						})
					}),
					i.status !== "Paid" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						title: "Mark as Paid",
						onClick: () => changeStatus(i.id, "Paid"),
						className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-success hover:bg-success-soft",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "h-3.5 w-3.5" })
					})
				]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Invoices",
			subtitle: `${rows.length} invoices · ${inr(totalRevenue)} billed · ${inr(totalDue)} outstanding`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => {
					downloadCsv("invoices.csv", [
						{
							key: "no",
							label: "Invoice number"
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
							key: "date",
							label: "Invoice date"
						},
						{
							key: "due",
							label: "Due date"
						},
						{
							key: "total",
							label: "Total"
						},
						{
							key: "received",
							label: "Received"
						},
						{
							key: "balance",
							label: "Balance"
						},
						{
							key: "status",
							label: "Status"
						}
					], filtered.map((invoice) => ({
						...invoice,
						total: totals(invoice.items).total,
						received: collected(invoice),
						balance: balance(invoice)
					})));
					toast.success(`${filtered.length} invoices exported`);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceDrawer, {
				title: "Create New Invoice",
				onSave: async (inv) => {
					try {
						const saved = await createInvoice.mutateAsync(invoiceToRecordInput(inv));
						toast.success(`Invoice ${saved.reference || saved.name} created as ${saved.status}`);
						return true;
					} catch (error) {
						toast.error(error instanceof Error ? error.message : "Could not create invoice");
						return false;
					}
				},
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Invoice"]
				})
			})] })
		}),
		invoicesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading invoices from the backend…"
		}),
		invoicesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: [
				"Could not load invoices:",
				" ",
				invoicesQuery.error instanceof Error ? invoicesQuery.error.message : "Please try again."
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Billed",
					value: inr(totalRevenue),
					sub: "Across all invoices",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Collected",
					value: inr(totalCollected),
					sub: `${paidCount} invoices fully paid`,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Outstanding",
					value: inr(totalDue),
					sub: "Pending collection",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingDown, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Overdue",
					value: overdueCount,
					sub: "Needs follow-up",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-5 w-5" }),
					tone: "red"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
						options: VIEW_OPTS,
						value: view,
						onChange: setView
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-1 flex-wrap justify-end gap-1",
						children: tabCounts.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								setTab(t.key);
								setView("table");
							},
							className: "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " + (tab === t.key && view === "table" ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]" : "text-muted-foreground hover:bg-muted hover:text-foreground"),
							children: [
								t.key,
								" (",
								t.count,
								")"
							]
						}, t.key))
					})]
				}), view !== "aging" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FilterBar, {
					flush: true,
					right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						onClick: () => {
							setQ("");
							setFSales("All staff");
							setFrom("");
							setTo("");
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), "Clear"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						onClick: () => {
							localStorage.setItem("crm:invoices:saved-view", JSON.stringify({
								tab,
								view,
								q,
								fSales,
								from,
								to
							}));
							toast.success("Invoice view saved on this device");
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save view"]
					})] }),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
							placeholder: "Search by invoice no, client, subject...",
							value: q,
							onChange: setQ
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
							value: fSales,
							onChange: setFSales,
							options: ["All staff", ...staffOptions]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: from,
							onChange: (e) => setFrom(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: to,
							onChange: (e) => setTo(e.target.value),
							className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground"
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[13px] font-semibold tracking-[-0.01em]",
							children: "Collection progress"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11.5px] text-muted-foreground",
							children: [paidCount, " invoices fully paid"]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "green",
							children: [totalRevenue > 0 ? Math.round(totalCollected / totalRevenue * 100) : 0, "%"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						className: "mt-3",
						value: totalCollected,
						max: totalRevenue,
						tone: "green"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 overflow-hidden rounded-[12px] border border-border/70 bg-border/50",
						children: [
							{
								label: "Billed",
								value: inr(totalRevenue)
							},
							{
								label: "Collected",
								value: inr(totalCollected)
							},
							{
								label: "Outstanding",
								value: inr(totalDue)
							},
							{
								label: "Overdue invoices",
								value: String(overdueCount)
							}
						].map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between border-b border-border/50 bg-card px-3 py-2 text-[12px] last:border-b-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted-foreground",
								children: row.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-foreground",
								children: row.value
							})]
						}, row.label))
					})
				]
			})]
		}),
		view === "aging" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgingReport, { invoices: rows }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols,
			rows: filtered,
			getRowId: (i) => i.id,
			onRowClick: (i) => setActiveId(i.id),
			label: "invoices",
			empty: "No invoices match your filters.",
			bulkActions: (ids, clear) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						Promise.all(ids.map((id) => changeStatus(Number(id), "Paid"))).then(() => clear());
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "h-3.5 w-3.5" }), "Mark Paid"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = filtered.filter((invoice) => ids.includes(String(invoice.id)));
						if (picked.length !== 1) {
							toast.error("Open WhatsApp for one customer at a time");
							return;
						}
						openInvoiceWhatsApp(picked[0]);
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), "Send WhatsApp"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = filtered.filter((invoice) => ids.includes(String(invoice.id)));
						downloadCsv("selected-invoices.csv", [
							{
								key: "no",
								label: "Invoice number"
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
								key: "total",
								label: "Total"
							},
							{
								key: "received",
								label: "Received"
							},
							{
								key: "balance",
								label: "Balance"
							},
							{
								key: "status",
								label: "Status"
							}
						], picked.map((invoice) => ({
							...invoice,
							total: invoiceTotalOf(invoice),
							received: collected(invoice),
							balance: balance(invoice)
						})));
						toast.success(`${picked.length} invoices exported`);
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const picked = filtered.filter((invoice) => ids.includes(String(invoice.id)));
						Promise.all(picked.map(sendInvoiceReminder)).then(() => {
							toast.success(`${picked.length} invoice reminders queued`);
							clear();
						}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not queue invoice reminders"));
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Send Reminder"]
				})
			] }),
			toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [filtered.length, " invoices in view"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [inr(filtered.reduce((s, i) => s + invoiceTotalOf(i), 0)), " total value"] })]
			})
		}) }),
		activeInv && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceDetailDrawer, {
			inv: activeInv,
			open: !!activeId,
			onClose: () => setActiveId(null),
			onPayment: recordPayment,
			onStatusChange: changeStatus
		})
	] });
}
//#endregion
export { Invoices as component };
