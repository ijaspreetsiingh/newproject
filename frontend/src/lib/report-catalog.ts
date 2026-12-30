export type ReportCategory = {
  slug: string;
  label: string;
  description: string;
};

export const REPORT_CATEGORIES: ReportCategory[] = [
  { slug: "overview", label: "Overview", description: "High-level CRM overview and KPIs." },
  { slug: "lead", label: "Lead Reports", description: "Lead pipeline, sources, statuses and history." },
  { slug: "sales", label: "Sales Reports", description: "Sales count, revenue, profit and loss." },
  { slug: "call", label: "Call Reports", description: "Call logs, durations and agent performance." },
  { slug: "booking", label: "Booking Reports", description: "Bookings, revenue, travellers and departures." },
  { slug: "voucher", label: "Voucher Reports", description: "Hotel, transport and flight voucher tracking." },
  { slug: "invoice", label: "Invoice & GST", description: "Invoices, receipts, GST and payments." },
  { slug: "customer", label: "Customer Reports", description: "Customer profiles, birthdays and company contacts." },
  { slug: "supplier", label: "Supplier Reports", description: "Purchase, payments and hotel rates." },
  { slug: "operations", label: "Operations Reports", description: "Passport/visa, branches and audit history." },
  { slug: "marketing", label: "Marketing Reports", description: "Email tracking, SMS and campaign analytics." },
  { slug: "staff", label: "Staff Reports", description: "Staff performance and activity." },
  { slug: "charts", label: "Charts & Analytics", description: "Visual charts and destination analysis." },
];

export type ReportDef = {
  id: string;
  title: string;
  category: string;
  description: string;
  columns: string[];
};

export const REPORTS: ReportDef[] = [
  // Lead
  { id: "lead-status", title: "Lead Status Report", category: "lead", description: "Leads grouped by status.", columns: ["Lead", "Status", "Stage", "Assigned", "Destination", "Budget", "Created"] },
  { id: "lead-created-by", title: "Leads by Owner", category: "lead", description: "Lead records grouped by their assigned owner.", columns: ["Owner", "Leads", "Value"] },
  { id: "lead-source", title: "Lead by Source", category: "lead", description: "Leads grouped by source.", columns: ["Source", "Leads", "Converted", "Conversion %", "Revenue"] },
  { id: "lead-destination", title: "Lead by Destination", category: "lead", description: "Leads grouped by destination.", columns: ["Destination", "Leads", "Converted", "Avg Budget", "Revenue"] },
  { id: "lead-followup", title: "Lead Follow-up Report", category: "lead", description: "Follow-up activity per lead.", columns: ["Lead", "Phone", "Last Follow-up", "Next Follow-up", "Status", "Assigned"] },
  { id: "lead-booked", title: "Lead Booked Wise", category: "lead", description: "Leads that converted to bookings.", columns: ["Lead", "Booking ID", "Destination", "Travel Date", "Pax", "Value", "Status"] },
  { id: "lead-package", title: "Lead Package Report", category: "lead", description: "Packages attached to leads.", columns: ["Lead", "Package", "Destination", "Price", "Status"] },
  { id: "lead-service", title: "Lead Service Report", category: "lead", description: "Additional services on leads.", columns: ["Lead", "Service", "Qty", "Price", "Total"] },
  { id: "lead-flight", title: "Lead Flight Report", category: "lead", description: "Flight requirements on leads.", columns: ["Lead", "Route", "Airline", "Cabin", "Pax", "Fare"] },
  { id: "lead-traveller", title: "Lead Traveller Report", category: "lead", description: "Traveller details on leads.", columns: ["Lead", "Traveller", "Age", "Passport", "Visa"] },
  { id: "lead-bill", title: "Lead Bill Report", category: "lead", description: "Billing summary per lead.", columns: ["Lead", "Invoice", "Amount", "Paid", "Balance", "Status"] },
  { id: "lead-months", title: "Lead Dates by Month", category: "lead", description: "Leads grouped by their saved travel date month.", columns: ["Month", "Leads", "Value"] },
  { id: "tag-wise", title: "Tag Wise Report", category: "lead", description: "Leads/contacts grouped by tag.", columns: ["Tag", "Leads", "Contacts", "Companies", "Usage"] },
  { id: "lead-status-change", title: "Lead Status Change", category: "lead", description: "History of lead status changes.", columns: ["Lead", "From", "To", "Changed By", "Date"] },
  { id: "combine-lead", title: "Combine Lead Wise", category: "lead", description: "Combined lead view with bookings.", columns: ["Lead", "Destination", "Status", "Booking", "Invoice", "Revenue"] },
  { id: "all-leads-history", title: "All Leads History", category: "lead", description: "Full lead activity history.", columns: ["Lead", "Action", "By", "Date", "Notes"] },
  { id: "enquiry-type", title: "Leads by Enquiry Type", category: "lead", description: "Lead records grouped by their enquiry type.", columns: ["Enquiry Type", "Leads", "Value"] },
  { id: "contact-wise", title: "Contact Wise Report", category: "lead", description: "Activity per contact.", columns: ["Contact", "Company", "Leads", "Bookings", "Revenue"] },
  { id: "customer-type", title: "Customers by Type", category: "customer", description: "Customer records grouped by customer type.", columns: ["Type", "Customers", "Value"] },
  // Sales
  { id: "sales-count", title: "Sales Count", category: "sales", description: "Sales count by period.", columns: ["Period", "Sales", "Revenue", "Avg Value"] },
  { id: "salesperson-wise", title: "Salesperson Wise", category: "sales", description: "Performance by salesperson.", columns: ["Salesperson", "Leads", "Converted", "Revenue", "Conversion %"] },
  { id: "sale-report", title: "Sale Report", category: "sales", description: "Detailed sale report.", columns: ["Invoice", "Client", "Destination", "Amount", "Date", "Status"] },
  { id: "sale-purchase", title: "Sale Purchase Report", category: "sales", description: "Sale vs purchase comparison.", columns: ["Period", "Sale", "Purchase", "Profit", "Margin %"] },
  { id: "profit-loss", title: "Profit & Loss Report", category: "sales", description: "P&L summary.", columns: ["Period", "Revenue", "Cost", "Expenses", "Profit", "Margin %"] },
  { id: "overview-report", title: "Overview Report", category: "sales", description: "Business overview.", columns: ["Metric", "Value", "Change", "Trend"] },
  // Call
  { id: "calls-report", title: "Calls Report", category: "call", description: "Logged calls grouped by outcome for the last 90 days.", columns: ["Outcome", "Calls"] },
  { id: "call-history", title: "Call History", category: "call", description: "Latest 200 logged calls.", columns: ["Date", "Agent", "Lead", "Phone", "Outcome", "Duration"] },
  { id: "user-calls", title: "User Calls Report", category: "call", description: "Calls, conversions and talk time per user for the last 90 days.", columns: ["User", "Calls", "Converted", "Minutes"] },
  { id: "daily-calls", title: "Daily Calls Report", category: "call", description: "Calls per day.", columns: ["Date", "Total", "Connected", "Missed", "Avg Duration"] },
  // Booking
  { id: "booking-revenue", title: "Booking Summary", category: "booking", description: "Booking totals grouped by destination, owner and status.", columns: ["Group", "Bookings", "Revenue"] },
  { id: "bookings-month", title: "Bookings per Month", category: "booking", description: "Monthly booking counts.", columns: ["Month", "Bookings", "Pax", "Revenue", "Profit"] },
  { id: "book-user-wise", title: "Book User Wise", category: "booking", description: "Bookings by user.", columns: ["User", "Bookings", "Pax", "Revenue", "Profit"] },
  { id: "upcoming-travel", title: "Upcoming Travel Booked", category: "booking", description: "Upcoming trips.", columns: ["Booking", "Client", "Destination", "Travel Date", "Pax", "Status"] },
  { id: "group-departure-summary", title: "Group Status Summary", category: "booking", description: "Group records grouped by status. Capacity remains visible on each group record.", columns: ["Status", "Groups", "Value"] },
  { id: "group-departure-details", title: "Group Departure Details", category: "booking", description: "Detailed group departure info.", columns: ["Group", "Client", "Pax", "Room", "Payment", "Status"] },
  { id: "tour-date", title: "Tour Date Report", category: "booking", description: "Bookings by tour date.", columns: ["Tour Date", "Bookings", "Pax", "Revenue"] },
  { id: "all-traveller", title: "All Traveller Report", category: "booking", description: "All travellers list.", columns: ["Booking", "Traveller", "Age", "Passport", "Visa"] },
  // Voucher
  { id: "hotel-voucher-report", title: "Hotel Voucher Report", category: "voucher", description: "Hotel vouchers issued.", columns: ["Voucher", "Client", "Hotel", "City", "Dates", "Amount", "Status"] },
  { id: "transport-voucher-report", title: "Transport Voucher Report", category: "voucher", description: "Transport vouchers issued.", columns: ["Voucher", "Client", "Vehicle", "Route", "Dates", "Amount", "Status"] },
  { id: "flight-voucher-report", title: "Flight Voucher Report", category: "voucher", description: "Flight vouchers issued.", columns: ["Voucher", "Client", "Airline", "Route", "Date", "Amount", "Status"] },
  { id: "upcoming-vouchers", title: "Upcoming Vouchers", category: "voucher", description: "Vouchers for upcoming trips.", columns: ["Voucher", "Type", "Client", "Date", "Status"] },
  // Invoice
  { id: "invoice-list-report", title: "Invoice List Report", category: "invoice", description: "All invoices.", columns: ["Invoice", "Client", "Amount", "Paid", "Balance", "Status", "Due Date"] },
  { id: "invoice-receipt", title: "Invoice Receipt Report", category: "invoice", description: "Receipts issued.", columns: ["Receipt", "Invoice", "Client", "Amount", "Date", "Mode"] },
  { id: "b2b-invoice", title: "B2B Invoice Report", category: "invoice", description: "B2B invoices.", columns: ["Invoice", "Company", "Amount", "GST", "Status"] },
  { id: "b2c-invoice", title: "B2C Invoice Report", category: "invoice", description: "B2C invoices.", columns: ["Invoice", "Client", "Amount", "GST", "Status"] },
  { id: "invoice-gst", title: "Invoice GST Report", category: "invoice", description: "GST summary.", columns: ["Invoice", "Client", "Taxable", "CGST", "SGST", "IGST", "Total"] },
  { id: "customer-payment-received", title: "Customer Payment Received", category: "invoice", description: "Payments received from customers.", columns: ["Date", "Client", "Invoice", "Amount", "Mode", "Reference"] },
  { id: "bill-payment-reminder", title: "Bill Payment Reminder", category: "invoice", description: "Overdue payment reminders.", columns: ["Client", "Invoice", "Amount", "Due Date", "Days Overdue"] },
  { id: "cancel-refund", title: "Cancel & Refund Report", category: "invoice", description: "Cancellations and refunds.", columns: ["Booking", "Client", "Reason", "Refund Amount", "Status", "Date"] },
  { id: "combine-billing-cancel", title: "Combine Billing Cancel", category: "invoice", description: "Combined billing cancellations.", columns: ["Invoice", "Client", "Original", "Adjusted", "Status"] },
  { id: "bill-info", title: "Bill Info Report", category: "invoice", description: "Bill details.", columns: ["Bill No", "Client", "Amount", "Date", "Status"] },
  // Customer
  { id: "customer-report", title: "Customers by Status", category: "customer", description: "Customer records grouped by status.", columns: ["Status", "Customers", "Value"] },
  { id: "birthday-report", title: "Birthday Report", category: "customer", description: "Upcoming birthdays.", columns: ["Customer", "Birthday", "Phone", "Email", "Last Contact"] },
  { id: "company-contacts", title: "Company Contacts Report", category: "customer", description: "Contacts per company.", columns: ["Company", "Contact", "Designation", "Phone", "Email"] },
  // Supplier
  { id: "purchase-report", title: "Purchase Report", category: "supplier", description: "Purchase summary.", columns: ["Supplier", "PO", "Amount", "Date", "Status"] },
  { id: "supplier-payment-paid", title: "Supplier Payment Paid", category: "supplier", description: "Payments made to suppliers.", columns: ["Supplier", "Payment", "Amount", "Date", "Mode"] },
  { id: "hotel-rates-report", title: "Hotel Rates Report", category: "supplier", description: "Hotel rate comparison.", columns: ["Hotel", "City", "Room Type", "Rate", "Meal Plan"] },
  // Operations
  { id: "passport-visa", title: "Passport & Visa Report", category: "operations", description: "Passport and visa details saved on visa applications.", columns: ["Traveller", "Passport", "Expiry", "Visa", "Status"] },
  { id: "branch-report", title: "Branch Report", category: "operations", description: "Branch-wise performance.", columns: ["Branch", "Staff", "Leads", "Bookings", "Revenue"] },
  { id: "login-history", title: "Login History", category: "operations", description: "User login activity.", columns: ["User", "IP", "Device", "Login Time", "Status"] },
  { id: "history-report", title: "History Report", category: "operations", description: "System activity history.", columns: ["Date", "User", "Action", "Module", "Details"] },
  { id: "kyc-report", title: "KYC Report", category: "operations", description: "KYC verification status.", columns: ["Client", "Type", "Status", "Verified By", "Date"] },
  // Marketing
  { id: "email-tracking", title: "Email Tracking Report", category: "marketing", description: "Email campaign tracking.", columns: ["Campaign", "Sent", "Opened", "Clicked", "Bounced"] },
  { id: "schedule-sms", title: "Schedule SMS Report", category: "marketing", description: "Scheduled SMS status.", columns: ["Campaign", "Scheduled", "Sent", "Failed", "Status"] },
  // Staff
  { id: "staff-performance", title: "Staff Performance", category: "staff", description: "Staff performance metrics.", columns: ["Staff", "Leads", "Calls", "Converted", "Revenue", "Conversion %"] },
  // Charts
  { id: "charts", title: "Charts", category: "charts", description: "Visual charts and analytics.", columns: ["Metric", "Value", "Change", "Period"] },
  { id: "destination-analysis", title: "Destination Analysis", category: "charts", description: "Destination performance.", columns: ["Destination", "Leads", "Bookings", "Revenue", "Conversion %"] },
];

export function getReportsByCategory(slug: string): ReportDef[] {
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
export const REPORT_API_KEY: Record<string, string> = {
  // Lead
  "lead-status": "leads-by-status",
  "lead-created-by": "leads-by-owner",
  "lead-source": "leads-by-source",
  "lead-destination": "leads-by-destination",
  "lead-followup": "lead-followups",
  "lead-booked": "lead-booked-data",
  "lead-status-change": "lead-status-history",
  "all-leads-history": "all-leads-history-data",
  "lead-months": "leads-by-month",
  "enquiry-type": "leads-by-enquiry-type",
  "lead-traveller": "lead-traveller-data",
  "lead-flight": "lead-flight-data",
  "lead-bill": "lead-bill-data",
  // These detailed breakdowns do not have matching backend datasets yet.
  // Sales
  // Sales and overview read dedicated sales/invoice/expense datasets; P&L reads
  // invoices, supplier payables and expenses.
  "profit-loss": "profit-loss-data",
  // Call
  // Call reports read the tenant's call log through dedicated backend builders.
  "calls-report": "calls-by-outcome",
  "call-history": "call-history-data",
  "user-calls": "user-calls-data",
  // Booking
  "booking-revenue": "bookings",
  "bookings-month": "revenue-by-month",
  "book-user-wise": "revenue-by-owner",
  "upcoming-travel": "upcoming-bookings",
  "group-departure-summary": "group-by-status",
  "group-departure-details": "group-departure-details-data",
  "all-traveller": "all-travellers-data",
  "tour-date": "tour-date-data",
  "combine-lead": "combine-lead-data",
  "daily-calls": "daily-calls-data",
  // Upcoming departures need a date and closed-status filter.
  // Group departure capacity, tour dates and traveller rows need dedicated data builders.
  // Voucher
  // Actual issued vouchers are stored separately from hotel/flight/transfer inventory records.
  // Invoice
  // Invoice lists, receipts and B2B billing need invoice-level datasets.
  // The TCS report is not a GST invoice breakdown; keep GST unimplemented until it has its own query.
  // Customer payment rows need the actual receipt ledger.
  "cancel-refund": "cancellation",
  "invoice-list-report": "invoice-detail-list",
  "invoice-receipt": "invoice-receipts",
  "customer-payment-received": "customer-payment-receipts",
  "invoice-gst": "invoice-gst-details",
  "bill-payment-reminder": "overdue-invoices",
  "b2b-invoice": "b2b-invoices",
  "b2c-invoice": "b2c-invoices",
  // Detailed bill/reminder rows are not returned by the current finance report.
  // Customer
  // Customer lists, birthdays and company contacts need profile-level datasets.
  // Supplier
  // Supplier purchase totals need the purchase ledger.
  // Supplier payment ledger and hotel rate cards need dedicated row datasets.
  // Operations
  // Traveller passport/visa details are not the same as an aggregate visa status report.
  // Branch performance and login history need dedicated source datasets.
  // Audit history and KYC records need dedicated data builders.
  // Marketing
  // Campaign status totals are not open/click tracking or scheduled-SMS delivery rows.
  // Staff
  // Staff conversion and call metrics need user-level activity datasets.
  // Charts
  "charts": "overview-kpis",
  "destination-analysis": "destination",
  "customer-type": "customer-by-type",
  "customer-report": "customer-by-status",
  "birthday-report": "birthday-report-data",
  "company-contacts": "company-contacts-data",
  "contact-wise": "contact-activity-data",
  "purchase-report": "purchase-ledger",
  "supplier-payment-paid": "supplier-payments-paid",
  "hotel-rates-report": "hotel-rates",
  "branch-report": "branch-performance",
  "login-history": "login-history-data",
  "history-report": "audit-history",
  "email-tracking": "email-campaign-tracking",
  "schedule-sms": "sms-campaign-schedule",
  "staff-performance": "staff-performance-data",
  "sales-count": "sales-monthly",
  "salesperson-wise": "staff-performance-data",
  "sale-report": "invoice-detail-list",
  "bill-info": "invoice-detail-list",
  "sale-purchase": "sale-purchase-monthly",
  "overview-report": "overview-kpis",
  "upcoming-vouchers": "vouchers-issued",
  "hotel-voucher-report": "hotel-voucher-data",
  "transport-voucher-report": "transport-voucher-data",
  "flight-voucher-report": "flight-voucher-data",
  "kyc-report": "agent-kyc-data",
  "passport-visa": "passport-visa-data",
  "tag-wise": "tag-usage",
};

/** The backend report key behind a UI report, or undefined when none exists yet. */
export function apiKeyForReport(id: string): string | undefined {
  return REPORT_API_KEY[id];
}

export function getReportById(id: string): ReportDef | undefined {
  return REPORTS.find((r) => r.id === id);
}
