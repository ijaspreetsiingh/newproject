import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { dt as useReport } from "./hooks-BX3CM8Hn.mjs";
import { pn as FileText, xn as Download } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, S as Pill, i as DataTablePro, n as Card, p as Empty, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { c as inr } from "./crm-data-DHnPecvX.mjs";
import { t as Route } from "./reports._category-D3FIEx8T.mjs";
import { a as XAxis, c as Bar, d as ResponsiveContainer, f as Tooltip, i as YAxis, r as BarChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reports._category-WpF3hg9x.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var REPORT_CATEGORIES = [
	{
		slug: "overview",
		label: "Overview",
		description: "High-level CRM overview and KPIs."
	},
	{
		slug: "lead",
		label: "Lead Reports",
		description: "Lead pipeline, sources, statuses and history."
	},
	{
		slug: "sales",
		label: "Sales Reports",
		description: "Sales count, revenue, profit and loss."
	},
	{
		slug: "call",
		label: "Call Reports",
		description: "Call logs, durations and agent performance."
	},
	{
		slug: "booking",
		label: "Booking Reports",
		description: "Bookings, revenue, travellers and departures."
	},
	{
		slug: "voucher",
		label: "Voucher Reports",
		description: "Hotel, transport and flight voucher tracking."
	},
	{
		slug: "invoice",
		label: "Invoice & GST",
		description: "Invoices, receipts, GST and payments."
	},
	{
		slug: "customer",
		label: "Customer Reports",
		description: "Customer profiles, birthdays and company contacts."
	},
	{
		slug: "supplier",
		label: "Supplier Reports",
		description: "Purchase, payments and hotel rates."
	},
	{
		slug: "operations",
		label: "Operations Reports",
		description: "Passport/visa, branches and audit history."
	},
	{
		slug: "marketing",
		label: "Marketing Reports",
		description: "Email tracking, SMS and campaign analytics."
	},
	{
		slug: "staff",
		label: "Staff Reports",
		description: "Staff performance and activity."
	},
	{
		slug: "charts",
		label: "Charts & Analytics",
		description: "Visual charts and destination analysis."
	}
];
var REPORTS = [
	{
		id: "lead-status",
		title: "Lead Status Report",
		category: "lead",
		description: "Leads grouped by status.",
		columns: [
			"Lead",
			"Status",
			"Stage",
			"Assigned",
			"Destination",
			"Budget",
			"Created"
		]
	},
	{
		id: "lead-created-by",
		title: "Lead Created By",
		category: "lead",
		description: "Leads created by each user.",
		columns: [
			"Created By",
			"Leads",
			"Converted",
			"Conversion %",
			"Revenue"
		]
	},
	{
		id: "lead-source",
		title: "Lead by Source",
		category: "lead",
		description: "Leads grouped by source.",
		columns: [
			"Source",
			"Leads",
			"Converted",
			"Conversion %",
			"Revenue"
		]
	},
	{
		id: "lead-destination",
		title: "Lead by Destination",
		category: "lead",
		description: "Leads grouped by destination.",
		columns: [
			"Destination",
			"Leads",
			"Converted",
			"Avg Budget",
			"Revenue"
		]
	},
	{
		id: "lead-followup",
		title: "Lead Follow-up Report",
		category: "lead",
		description: "Follow-up activity per lead.",
		columns: [
			"Lead",
			"Phone",
			"Last Follow-up",
			"Next Follow-up",
			"Status",
			"Assigned"
		]
	},
	{
		id: "lead-booked",
		title: "Lead Booked Wise",
		category: "lead",
		description: "Leads that converted to bookings.",
		columns: [
			"Lead",
			"Booking ID",
			"Destination",
			"Travel Date",
			"Pax",
			"Value",
			"Status"
		]
	},
	{
		id: "lead-package",
		title: "Lead Package Report",
		category: "lead",
		description: "Packages attached to leads.",
		columns: [
			"Lead",
			"Package",
			"Destination",
			"Price",
			"Status"
		]
	},
	{
		id: "lead-service",
		title: "Lead Service Report",
		category: "lead",
		description: "Additional services on leads.",
		columns: [
			"Lead",
			"Service",
			"Qty",
			"Price",
			"Total"
		]
	},
	{
		id: "lead-flight",
		title: "Lead Flight Report",
		category: "lead",
		description: "Flight requirements on leads.",
		columns: [
			"Lead",
			"Route",
			"Airline",
			"Cabin",
			"Pax",
			"Fare"
		]
	},
	{
		id: "lead-traveller",
		title: "Lead Traveller Report",
		category: "lead",
		description: "Traveller details on leads.",
		columns: [
			"Lead",
			"Traveller",
			"Age",
			"Passport",
			"Visa"
		]
	},
	{
		id: "lead-bill",
		title: "Lead Bill Report",
		category: "lead",
		description: "Billing summary per lead.",
		columns: [
			"Lead",
			"Invoice",
			"Amount",
			"Paid",
			"Balance",
			"Status"
		]
	},
	{
		id: "lead-months",
		title: "Lead Months Report",
		category: "lead",
		description: "Leads grouped by month.",
		columns: [
			"Month",
			"Leads",
			"Converted",
			"Conversion %",
			"Revenue"
		]
	},
	{
		id: "tag-wise",
		title: "Tag Wise Report",
		category: "lead",
		description: "Leads/contacts grouped by tag.",
		columns: [
			"Tag",
			"Leads",
			"Contacts",
			"Companies",
			"Usage"
		]
	},
	{
		id: "lead-status-change",
		title: "Lead Status Change",
		category: "lead",
		description: "History of lead status changes.",
		columns: [
			"Lead",
			"From",
			"To",
			"Changed By",
			"Date"
		]
	},
	{
		id: "combine-lead",
		title: "Combine Lead Wise",
		category: "lead",
		description: "Combined lead view with bookings.",
		columns: [
			"Lead",
			"Destination",
			"Status",
			"Booking",
			"Invoice",
			"Revenue"
		]
	},
	{
		id: "all-leads-history",
		title: "All Leads History",
		category: "lead",
		description: "Full lead activity history.",
		columns: [
			"Lead",
			"Action",
			"By",
			"Date",
			"Notes"
		]
	},
	{
		id: "enquiry-type",
		title: "Enquiry Type Report",
		category: "lead",
		description: "Leads by enquiry type.",
		columns: [
			"Enquiry Type",
			"Leads",
			"Converted",
			"Conversion %"
		]
	},
	{
		id: "contact-wise",
		title: "Contact Wise Report",
		category: "lead",
		description: "Activity per contact.",
		columns: [
			"Contact",
			"Company",
			"Leads",
			"Bookings",
			"Revenue"
		]
	},
	{
		id: "customer-type",
		title: "Customer Type Report",
		category: "lead",
		description: "Leads by customer type.",
		columns: [
			"Customer Type",
			"Leads",
			"Converted",
			"Revenue"
		]
	},
	{
		id: "sales-count",
		title: "Sales Count",
		category: "sales",
		description: "Sales count by period.",
		columns: [
			"Period",
			"Sales",
			"Revenue",
			"Avg Value"
		]
	},
	{
		id: "salesperson-wise",
		title: "Salesperson Wise",
		category: "sales",
		description: "Performance by salesperson.",
		columns: [
			"Salesperson",
			"Leads",
			"Converted",
			"Revenue",
			"Conversion %"
		]
	},
	{
		id: "sale-report",
		title: "Sale Report",
		category: "sales",
		description: "Detailed sale report.",
		columns: [
			"Invoice",
			"Client",
			"Destination",
			"Amount",
			"Date",
			"Status"
		]
	},
	{
		id: "sale-purchase",
		title: "Sale Purchase Report",
		category: "sales",
		description: "Sale vs purchase comparison.",
		columns: [
			"Period",
			"Sale",
			"Purchase",
			"Profit",
			"Margin %"
		]
	},
	{
		id: "profit-loss",
		title: "Profit & Loss Report",
		category: "sales",
		description: "P&L summary.",
		columns: [
			"Period",
			"Revenue",
			"Cost",
			"Expenses",
			"Profit",
			"Margin %"
		]
	},
	{
		id: "overview-report",
		title: "Overview Report",
		category: "sales",
		description: "Business overview.",
		columns: [
			"Metric",
			"Value",
			"Change",
			"Trend"
		]
	},
	{
		id: "calls-report",
		title: "Calls Report",
		category: "call",
		description: "Call summary.",
		columns: [
			"Agent",
			"Total Calls",
			"Connected",
			"Missed",
			"Avg Duration"
		]
	},
	{
		id: "call-history",
		title: "Call History",
		category: "call",
		description: "Detailed call log.",
		columns: [
			"Date",
			"Agent",
			"Lead",
			"Phone",
			"Outcome",
			"Duration"
		]
	},
	{
		id: "user-calls",
		title: "User Calls Report",
		category: "call",
		description: "Calls per user.",
		columns: [
			"User",
			"Outgoing",
			"Incoming",
			"Missed",
			"Total"
		]
	},
	{
		id: "daily-calls",
		title: "Daily Calls Report",
		category: "call",
		description: "Calls per day.",
		columns: [
			"Date",
			"Total",
			"Connected",
			"Missed",
			"Avg Duration"
		]
	},
	{
		id: "booking-revenue",
		title: "Booking Revenue Report",
		category: "booking",
		description: "Revenue from bookings.",
		columns: [
			"Booking",
			"Client",
			"Destination",
			"Value",
			"Cost",
			"Profit",
			"Status"
		]
	},
	{
		id: "bookings-month",
		title: "Bookings per Month",
		category: "booking",
		description: "Monthly booking counts.",
		columns: [
			"Month",
			"Bookings",
			"Pax",
			"Revenue",
			"Profit"
		]
	},
	{
		id: "book-user-wise",
		title: "Book User Wise",
		category: "booking",
		description: "Bookings by user.",
		columns: [
			"User",
			"Bookings",
			"Pax",
			"Revenue",
			"Profit"
		]
	},
	{
		id: "upcoming-travel",
		title: "Upcoming Travel Booked",
		category: "booking",
		description: "Upcoming trips.",
		columns: [
			"Booking",
			"Client",
			"Destination",
			"Travel Date",
			"Pax",
			"Status"
		]
	},
	{
		id: "group-departure-summary",
		title: "Group Departure Summary",
		category: "booking",
		description: "Group departure overview.",
		columns: [
			"Group",
			"Destination",
			"Departure",
			"Booked/Max",
			"Fill %",
			"Status"
		]
	},
	{
		id: "group-departure-details",
		title: "Group Departure Details",
		category: "booking",
		description: "Detailed group departure info.",
		columns: [
			"Group",
			"Client",
			"Pax",
			"Room",
			"Payment",
			"Status"
		]
	},
	{
		id: "tour-date",
		title: "Tour Date Report",
		category: "booking",
		description: "Bookings by tour date.",
		columns: [
			"Tour Date",
			"Bookings",
			"Pax",
			"Revenue"
		]
	},
	{
		id: "all-traveller",
		title: "All Traveller Report",
		category: "booking",
		description: "All travellers list.",
		columns: [
			"Booking",
			"Traveller",
			"Age",
			"Passport",
			"Visa"
		]
	},
	{
		id: "hotel-voucher-report",
		title: "Hotel Voucher Report",
		category: "voucher",
		description: "Hotel vouchers issued.",
		columns: [
			"Voucher",
			"Client",
			"Hotel",
			"City",
			"Dates",
			"Amount",
			"Status"
		]
	},
	{
		id: "transport-voucher-report",
		title: "Transport Voucher Report",
		category: "voucher",
		description: "Transport vouchers issued.",
		columns: [
			"Voucher",
			"Client",
			"Vehicle",
			"Route",
			"Dates",
			"Amount",
			"Status"
		]
	},
	{
		id: "flight-voucher-report",
		title: "Flight Voucher Report",
		category: "voucher",
		description: "Flight vouchers issued.",
		columns: [
			"Voucher",
			"Client",
			"Airline",
			"Route",
			"Date",
			"Amount",
			"Status"
		]
	},
	{
		id: "upcoming-vouchers",
		title: "Upcoming Vouchers",
		category: "voucher",
		description: "Vouchers for upcoming trips.",
		columns: [
			"Voucher",
			"Type",
			"Client",
			"Date",
			"Status"
		]
	},
	{
		id: "invoice-list-report",
		title: "Invoice List Report",
		category: "invoice",
		description: "All invoices.",
		columns: [
			"Invoice",
			"Client",
			"Amount",
			"Paid",
			"Balance",
			"Status",
			"Due Date"
		]
	},
	{
		id: "invoice-receipt",
		title: "Invoice Receipt Report",
		category: "invoice",
		description: "Receipts issued.",
		columns: [
			"Receipt",
			"Invoice",
			"Client",
			"Amount",
			"Date",
			"Mode"
		]
	},
	{
		id: "b2b-invoice",
		title: "B2B Invoice Report",
		category: "invoice",
		description: "B2B invoices.",
		columns: [
			"Invoice",
			"Company",
			"Amount",
			"GST",
			"Status"
		]
	},
	{
		id: "b2c-invoice",
		title: "B2C Invoice Report",
		category: "invoice",
		description: "B2C invoices.",
		columns: [
			"Invoice",
			"Client",
			"Amount",
			"GST",
			"Status"
		]
	},
	{
		id: "invoice-gst",
		title: "Invoice GST Report",
		category: "invoice",
		description: "GST summary.",
		columns: [
			"Invoice",
			"Client",
			"Taxable",
			"CGST",
			"SGST",
			"IGST",
			"Total"
		]
	},
	{
		id: "customer-payment-received",
		title: "Customer Payment Received",
		category: "invoice",
		description: "Payments received from customers.",
		columns: [
			"Date",
			"Client",
			"Invoice",
			"Amount",
			"Mode",
			"Reference"
		]
	},
	{
		id: "bill-payment-reminder",
		title: "Bill Payment Reminder",
		category: "invoice",
		description: "Overdue payment reminders.",
		columns: [
			"Client",
			"Invoice",
			"Amount",
			"Due Date",
			"Days Overdue"
		]
	},
	{
		id: "cancel-refund",
		title: "Cancel & Refund Report",
		category: "invoice",
		description: "Cancellations and refunds.",
		columns: [
			"Booking",
			"Client",
			"Reason",
			"Refund Amount",
			"Status",
			"Date"
		]
	},
	{
		id: "combine-billing-cancel",
		title: "Combine Billing Cancel",
		category: "invoice",
		description: "Combined billing cancellations.",
		columns: [
			"Invoice",
			"Client",
			"Original",
			"Adjusted",
			"Status"
		]
	},
	{
		id: "bill-info",
		title: "Bill Info Report",
		category: "invoice",
		description: "Bill details.",
		columns: [
			"Bill No",
			"Client",
			"Amount",
			"Date",
			"Status"
		]
	},
	{
		id: "customer-report",
		title: "Customer Report",
		category: "customer",
		description: "Customer list and activity.",
		columns: [
			"Customer",
			"Phone",
			"Email",
			"Leads",
			"Bookings",
			"Revenue"
		]
	},
	{
		id: "birthday-report",
		title: "Birthday Report",
		category: "customer",
		description: "Upcoming birthdays.",
		columns: [
			"Customer",
			"Birthday",
			"Phone",
			"Email",
			"Last Contact"
		]
	},
	{
		id: "company-contacts",
		title: "Company Contacts Report",
		category: "customer",
		description: "Contacts per company.",
		columns: [
			"Company",
			"Contact",
			"Designation",
			"Phone",
			"Email"
		]
	},
	{
		id: "purchase-report",
		title: "Purchase Report",
		category: "supplier",
		description: "Purchase summary.",
		columns: [
			"Supplier",
			"PO",
			"Amount",
			"Date",
			"Status"
		]
	},
	{
		id: "supplier-payment-paid",
		title: "Supplier Payment Paid",
		category: "supplier",
		description: "Payments made to suppliers.",
		columns: [
			"Supplier",
			"Payment",
			"Amount",
			"Date",
			"Mode"
		]
	},
	{
		id: "hotel-rates-report",
		title: "Hotel Rates Report",
		category: "supplier",
		description: "Hotel rate comparison.",
		columns: [
			"Hotel",
			"City",
			"Room Type",
			"Rate",
			"Meal Plan"
		]
	},
	{
		id: "passport-visa",
		title: "Passport & Visa Report",
		category: "operations",
		description: "Passport and visa status.",
		columns: [
			"Traveller",
			"Passport",
			"Expiry",
			"Visa",
			"Status"
		]
	},
	{
		id: "branch-report",
		title: "Branch Report",
		category: "operations",
		description: "Branch-wise performance.",
		columns: [
			"Branch",
			"Staff",
			"Leads",
			"Bookings",
			"Revenue"
		]
	},
	{
		id: "login-history",
		title: "Login History",
		category: "operations",
		description: "User login activity.",
		columns: [
			"User",
			"IP",
			"Device",
			"Login Time",
			"Status"
		]
	},
	{
		id: "history-report",
		title: "History Report",
		category: "operations",
		description: "System activity history.",
		columns: [
			"Date",
			"User",
			"Action",
			"Module",
			"Details"
		]
	},
	{
		id: "kyc-report",
		title: "KYC Report",
		category: "operations",
		description: "KYC verification status.",
		columns: [
			"Client",
			"Type",
			"Status",
			"Verified By",
			"Date"
		]
	},
	{
		id: "email-tracking",
		title: "Email Tracking Report",
		category: "marketing",
		description: "Email campaign tracking.",
		columns: [
			"Campaign",
			"Sent",
			"Opened",
			"Clicked",
			"Bounced"
		]
	},
	{
		id: "schedule-sms",
		title: "Schedule SMS Report",
		category: "marketing",
		description: "Scheduled SMS status.",
		columns: [
			"Campaign",
			"Scheduled",
			"Sent",
			"Failed",
			"Status"
		]
	},
	{
		id: "staff-performance",
		title: "Staff Performance",
		category: "staff",
		description: "Staff performance metrics.",
		columns: [
			"Staff",
			"Leads",
			"Calls",
			"Converted",
			"Revenue",
			"Conversion %"
		]
	},
	{
		id: "charts",
		title: "Charts",
		category: "charts",
		description: "Visual charts and analytics.",
		columns: [
			"Metric",
			"Value",
			"Change",
			"Period"
		]
	},
	{
		id: "destination-analysis",
		title: "Destination Analysis",
		category: "charts",
		description: "Destination performance.",
		columns: [
			"Destination",
			"Leads",
			"Bookings",
			"Revenue",
			"Conversion %"
		]
	}
];
function getReportsByCategory(slug) {
	return REPORTS.filter((r) => r.category === slug);
}
/**
* Which backend report serves each UI report.
*
* The screen's catalogue is a superset of the reports the API can run, and the
* two use different names. This maps a UI report id onto the backend key that
* actually produces rows; an id with no entry has no API implementation yet and
* the screen shows an empty state rather than fabricated numbers.
*/
var REPORT_API_KEY = {
	"lead-status": "leads-by-status",
	"lead-created-by": "leads-by-owner",
	"lead-source": "leads-by-source",
	"lead-destination": "leads-by-destination",
	"lead-months": "revenue-by-month",
	"tag-wise": "customer-by-type",
	"combine-lead": "sales",
	"contact-wise": "customer-by-type",
	"customer-type": "customer-by-type",
	"sales-count": "sales",
	"salesperson-wise": "revenue-by-owner",
	"sale-report": "finance",
	"sale-purchase": "finance",
	"profit-loss": "finance",
	"overview-report": "sales",
	"calls-report": "team",
	"call-history": "team",
	"user-calls": "revenue-by-owner",
	"daily-calls": "revenue-by-month",
	"booking-revenue": "bookings",
	"bookings-month": "revenue-by-month",
	"book-user-wise": "revenue-by-owner",
	"upcoming-travel": "bookings",
	"group-departure-summary": "group-by-status",
	"tour-date": "bookings",
	"all-traveller": "bookings",
	"hotel-voucher-report": "hotel-by-status",
	"transport-voucher-report": "transfer-by-status",
	"flight-voucher-report": "flight-by-status",
	"upcoming-vouchers": "bookings",
	"invoice-list-report": "finance",
	"invoice-receipt": "finance",
	"b2b-invoice": "b2b",
	"b2c-invoice": "b2b",
	"invoice-gst": "tcs",
	"customer-payment-received": "invoices-by-payment-mode",
	"bill-payment-reminder": "finance",
	"cancel-refund": "cancellation",
	"combine-billing-cancel": "refund",
	"bill-info": "finance",
	"customer-report": "customer-by-status",
	"birthday-report": "customer-by-type",
	"company-contacts": "customer-by-type",
	"purchase-report": "supplier",
	"supplier-payment-paid": "supplier",
	"hotel-rates-report": "hotels-by-destination",
	"passport-visa": "visa-by-status",
	"branch-report": "revenue-by-branch",
	"login-history": "operations",
	"history-report": "operations",
	"kyc-report": "operations",
	"email-tracking": "campaign-by-status",
	"schedule-sms": "campaign-by-status",
	"staff-performance": "team",
	charts: "sales",
	"destination-analysis": "destination"
};
/** The backend report key behind a UI report, or undefined when none exists yet. */
function apiKeyForReport(id) {
	return REPORT_API_KEY[id];
}
var GROUP_KEYS = [
	"byDestination",
	"byOwner",
	"byStatus",
	"bySource",
	"series"
];
var MONEY_HINTS = [
	"revenue",
	"value",
	"cost",
	"margin",
	"amount",
	"total",
	"budget",
	"fare",
	"paid",
	"balance"
];
var PERCENT_HINTS = [
	"percent",
	"rate",
	"conversion",
	"fill",
	"ctr"
];
/** Nicer header text for the backend's terse row keys. */
var LABELS = {
	label: "Group",
	count: "Count",
	value: "Value",
	revenue: "Revenue",
	cost: "Cost",
	margin: "Margin",
	month: "Month"
};
function prettyLabel(key) {
	if (LABELS[key]) return LABELS[key];
	return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}
function isMoney(col) {
	const c = col.toLowerCase();
	return MONEY_HINTS.some((h) => c.includes(h));
}
function isPercent(col) {
	const c = col.toLowerCase();
	return PERCENT_HINTS.some((h) => c.includes(h));
}
/**
* Flattens any report payload into a table.
*
* Group-by reports carry no `rows`, only a `by*` array — the first non-empty
* one is the table's data source, so a report still renders whatever shape the
* API chose to return instead of showing an empty grid.
*/
function toTable(data) {
	if (!data) return {
		rows: [],
		columns: []
	};
	let source = data.rows ?? [];
	if (source.length === 0) for (const key of GROUP_KEYS) {
		const arr = data[key];
		if (arr && arr.length) {
			source = arr;
			break;
		}
	}
	if (source.length === 0) return {
		rows: [],
		columns: []
	};
	const columns = Object.keys(source[0] ?? {}).filter((c) => c !== "id");
	return {
		rows: source.map((record, index) => {
			const row = { id: index + 1 };
			for (const key of columns) {
				const value = record[key];
				row[key] = typeof value === "number" ? value : String(value ?? "—");
			}
			return row;
		}),
		columns
	};
}
function ReportCategoryPage() {
	const { category } = Route.useParams();
	const cat = REPORT_CATEGORIES.find((c) => c.slug === category) ?? REPORT_CATEGORIES[0];
	const reports = getReportsByCategory(cat.slug);
	const [selectedId, setSelectedId] = (0, import_react.useState)(reports[0]?.id ?? "");
	const selected = reports.find((r) => r.id === selectedId) ?? reports[0];
	const reportKey = selected ? apiKeyForReport(selected.id) : void 0;
	const report = useReport(reportKey ?? "");
	const data = report.data;
	const { rows, columns } = (0, import_react.useMemo)(() => toTable(data), [data]);
	const cols = columns.map((col) => ({
		key: col,
		label: prettyLabel(col),
		render: (row) => {
			const value = row[col];
			if (typeof value === "number") {
				if (isMoney(col)) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-medium",
					children: inr(value)
				});
				if (isPercent(col)) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-sm",
					children: [value, "%"]
				});
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm",
					children: value.toLocaleString("en-IN")
				});
			}
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: String(value)
			});
		},
		sortValue: (row) => row[col] ?? ""
	}));
	const chartValueCol = columns.find((c) => isMoney(c)) ?? columns.find((c) => c === "count") ?? columns[1];
	const chartNameCol = columns[0];
	const chartData = rows.slice(0, 8).map((row, index) => ({
		name: String(row[chartNameCol ?? ""] ?? `R${index + 1}`).slice(0, 14),
		value: typeof row[chartValueCol ?? ""] === "number" ? row[chartValueCol ?? ""] : 0
	}));
	const summary = data?.summary;
	const totalValue = rows.reduce((sum, row) => sum + (chartValueCol && typeof row[chartValueCol] === "number" ? row[chartValueCol] : 0), 0);
	const exportReport = () => {
		if (!reportKey) return;
		api.download(`/reports/${reportKey}/export.xlsx`, `${reportKey ?? "report"}.xlsx`).then(() => toast.success("Report exported to Excel")).catch((error) => toast.error(errorMessage(error)));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: cat.label,
				subtitle: `${reports.length} reports available · ${cat.description}`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: exportReport,
					disabled: !reportKey,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-1 border-b",
				children: REPORT_CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: `/reports/${c.slug}`,
					className: `-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${c.slug === cat.slug ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`,
					children: c.label
				}, c.slug))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-[260px_1fr]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Reports",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1",
						children: reports.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSelectedId(r.id),
							className: `flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors ${r.id === selectedId ? "bg-primary/10 text-primary" : "hover:bg-muted/60"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "mt-0.5 h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium",
								children: r.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: r.description
							})] })]
						}, r.id))
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-4",
					children: selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
							title: selected.title,
							actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "blue",
								children: selected.category
							}),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-3 text-sm text-muted-foreground",
								children: selected.description
							}), !reportKey ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { text: `The "${selected.title}" report has no backend implementation yet, so no figures are shown. Pick one of the live reports from the list.` }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								report.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Running report…"
								}),
								report.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
									children: "Could not run this report."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "Records",
										value: summary?.records ?? rows.length,
										sub: summary?.records === void 0 ? "In view" : "Matched",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-5 w-5" }),
										tone: "blue"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "Revenue",
										value: inr(summary?.revenue ?? totalValue),
										sub: "Total",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-5 w-5" }),
										tone: "green"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "Avg Value",
										value: inr(summary?.averageValue ?? 0),
										sub: "Per record",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-5 w-5" }),
										tone: "violet"
									})
								] })
							] })]
						}),
						reportKey && chartData.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Chart",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-56",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
									width: "100%",
									height: "100%",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
										data: chartData,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
												dataKey: "name",
												tick: { fontSize: 11 }
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { tick: { fontSize: 11 } }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
												dataKey: "value",
												fill: "hsl(var(--primary))",
												radius: [
													4,
													4,
													0,
													0
												]
											})
										]
									})
								})
							})
						}),
						reportKey && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
							cols,
							rows,
							getRowId: (row) => row["id"],
							label: "records",
							total: rows.length,
							empty: report.isLoading ? "Running report…" : "No data for this report."
						})
					] })
				})]
			})
		]
	});
}
//#endregion
export { ReportCategoryPage as component };
