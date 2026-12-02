/**
 * Contacts & Companies — seed data.
 * Realistic Indian travel-agency CRM records: companies, the contacts that
 * belong to them, a tag cloud and a communication timeline per contact.
 */
import { demoOnly } from "@/lib/crm-data";

export const SOURCES = ["Manual", "Website", "WhatsApp", "Meta Ads", "Google Ads", "Referral", "Justdial", "MakeMyTrip", "GMB", "LinkedIn"];
export const INDUSTRIES = ["IT / Software", "Manufacturing", "Healthcare", "Finance", "Retail", "Travel & Tourism", "Education", "Consulting", "Other"];

import type { Contact, Company, Tag, Activity, OutstandingInvoice } from "./types";

export const TAGS: Tag[] = [
  { id: 1, name: "VIP", tone: "violet", usage: 3 },
  { id: 2, name: "Corporate", tone: "blue", usage: 7 },
  { id: 3, name: "Honeymoon", tone: "orange", usage: 2 },
  { id: 4, name: "Family", tone: "green", usage: 4 },
  { id: 5, name: "Group", tone: "blue", usage: 5 },
  { id: 6, name: "Repeat", tone: "green", usage: 4 },
  { id: 7, name: "Referral", tone: "gray", usage: 3 },
  { id: 8, name: "High Budget", tone: "violet", usage: 3 },
  { id: 9, name: "Prospect", tone: "orange", usage: 3 },
  { id: 10, name: "Partner", tone: "blue", usage: 1 },
];

export const TAG_NAMES = TAGS.map((t) => t.name);

const SEED_COMPANIES: Company[] = [
  { id: 1, name: "Acme Corp", industry: "Manufacturing", gstin: "07AABCA1234A1Z5", pan: "AABCA1234A", website: "www.acme.com", phone: "+91 22 4000 1111", email: "travel@acme.com", billingAddress: "12, Industrial Area, Andheri East", city: "Mumbai", state: "Maharashtra", country: "India", pincode: "400001", size: "201-1000", status: "Active", accountManager: "Rahul Sharma", contacts: 4, openLeads: 2, bookings: 6, revenue: 1250000, outstanding: 180000, tags: ["Corporate", "High Budget"], notes: "Monthly consolidated invoice. Prefers 4-star hotels.", travelPolicy: "Economy class for < 4 hrs, business for > 4 hrs. Hotel cap ₹8,000/night.", costCentres: ["Sales", "Engineering", "HR"], gstApplicable: true, paymentTerms: "Net 30" },
  { id: 2, name: "Globex Industries", industry: "IT / Software", gstin: "29AABCG5678B1Z2", pan: "AABCG5678B", website: "www.globex.com", phone: "+91 80 4100 2222", email: "admin@globex.com", billingAddress: "Tech Park, Whitefield", city: "Bengaluru", state: "Karnataka", country: "India", pincode: "560066", size: "1000+", status: "Active", accountManager: "Priya Verma", contacts: 3, openLeads: 1, bookings: 3, revenue: 780000, outstanding: 0, tags: ["Corporate", "Group"], notes: "Quarterly team offsites.", travelPolicy: "Any class with approval. Hotel cap ₹6,000/night.", costCentres: ["Engineering", "Marketing"], gstApplicable: true, paymentTerms: "Net 15" },
  { id: 3, name: "Initech Solutions", industry: "Consulting", gstin: "27AABCI9012C1Z9", pan: "AABCI9012C", website: "www.initech.com", phone: "+91 20 4200 3333", email: "travel@initech.com", billingAddress: "Baner Road, Baner", city: "Pune", state: "Maharashtra", country: "India", pincode: "411045", size: "51-200", status: "Active", accountManager: "Amit Kumar", contacts: 2, openLeads: 1, bookings: 2, revenue: 420000, outstanding: 95000, tags: ["Corporate"], notes: "Needs visa handling for Dubai trips.", travelPolicy: "Economy only. Hotel cap ₹5,000/night.", costCentres: ["Consulting", "Admin"], gstApplicable: true, paymentTerms: "Net 30" },
  { id: 4, name: "Umbrella Group", industry: "Healthcare", gstin: "36AABCU3456D1Z1", pan: "AABCU3456D", website: "www.umbrella.com", phone: "+91 40 4300 4444", email: "ops@umbrella.com", billingAddress: "Hi-Tech City, Madhapur", city: "Hyderabad", state: "Telangana", country: "India", pincode: "500081", size: "1000+", status: "Prospect", accountManager: "BD Admin 3", contacts: 2, openLeads: 1, bookings: 0, revenue: 0, outstanding: 0, tags: ["Prospect"], notes: "Exploring Kerala group tour.", travelPolicy: "TBD", costCentres: [], gstApplicable: true, paymentTerms: "Advance" },
  { id: 5, name: "Stark Enterprises", industry: "Manufacturing", gstin: "03AABCS6789E1Z8", pan: "AABCS6789E", website: "www.stark.com", phone: "+91 172 4400 5555", email: "travel@stark.com", billingAddress: "Industrial Estate, Phase 1", city: "Chandigarh", state: "Punjab", country: "India", pincode: "160002", size: "201-1000", status: "Active", accountManager: "Neha Singh", contacts: 3, openLeads: 2, bookings: 4, revenue: 690000, outstanding: 120000, tags: ["Corporate", "Group"], notes: "Monthly staff incentive trips.", travelPolicy: "Economy class. Hotel cap ₹7,000/night.", costCentres: ["Operations", "Sales"], gstApplicable: true, paymentTerms: "Net 30" },
  { id: 6, name: "Wayne Travels", industry: "Travel & Tourism", gstin: "24AABCW0123F1Z4", pan: "AABCW0123F", website: "www.waynetravels.com", phone: "+91 79 4500 6666", email: "info@waynetravels.com", billingAddress: "CG Road, Navrangpura", city: "Ahmedabad", state: "Gujarat", country: "India", pincode: "380009", size: "11-50", status: "Active", accountManager: "BD Admin 3", contacts: 2, openLeads: 0, bookings: 6, revenue: 980000, outstanding: 45000, tags: ["Partner", "Repeat"], notes: "B2B partner; commission 8%.", travelPolicy: "Flexible", costCentres: ["Partner"], gstApplicable: true, paymentTerms: "Net 15" },
  { id: 7, name: "Soylent Co.", industry: "Retail", gstin: "08AABCS4567G1Z7", pan: "AABCS4567G", website: "www.soylent.com", phone: "+91 141 4600 7777", email: "admin@soylent.com", billingAddress: "MI Road", city: "Jaipur", state: "Rajasthan", country: "India", pincode: "302001", size: "51-200", status: "Prospect", accountManager: "Amit Kumar", contacts: 1, openLeads: 1, bookings: 0, revenue: 0, outstanding: 0, tags: ["Prospect"], notes: "Asked for Goa honeymoon quote.", travelPolicy: "TBD", costCentres: [], gstApplicable: false, paymentTerms: "Advance" },
];

/* Demo fixture only: empty in a real workspace. */
export const COMPANIES: Company[] = demoOnly(SEED_COMPANIES);

const SEED_CONTACTS: Contact[] = [
  { id: 1, name: "Tushar Mohan", phone: "+91 98765 43210", email: "tushar.mohan@gmail.com", companyId: 1, company: "Acme Corp", designation: "Director", city: "Delhi", country: "India", tags: ["VIP", "Repeat"], source: "Referral", status: "Active", preferred: "WhatsApp", birthday: "1988-04-12", anniversary: "2015-11-02", lastContact: "2026-11-20", notes: "Prefers premium hotels and window seats.", leads: 6, bookings: 4, revenue: 485000, gstin: "" },
  { id: 2, name: "Rahul Sharma", phone: "+91 98123 45678", email: "rahul.sharma@acme.com", companyId: 1, company: "Acme Corp", designation: "Procurement Head", city: "Mumbai", country: "India", tags: ["Corporate", "High Budget"], source: "Google Ads", status: "Active", preferred: "Email", birthday: "1985-07-19", anniversary: "", lastContact: "2026-11-18", notes: "Needs GST invoice + monthly consolidated billing.", leads: 3, bookings: 2, revenue: 320000, gstin: "07AABCA1234A1Z5" },
  { id: 3, name: "Priya Verma", phone: "+91 99887 76655", email: "priya.verma@globex.com", companyId: 2, company: "Globex Industries", designation: "HR Manager", city: "Bengaluru", country: "India", tags: ["Corporate", "Group"], source: "Website", status: "Active", preferred: "Call", birthday: "1990-02-03", anniversary: "", lastContact: "2026-11-15", notes: "Group tours for employees twice a year.", leads: 2, bookings: 1, revenue: 180000, gstin: "" },
  { id: 4, name: "Amit Kumar", phone: "+91 91234 56789", email: "amit.kumar@initech.com", companyId: 3, company: "Initech Solutions", designation: "CEO", city: "Pune", country: "India", tags: ["VIP", "High Budget"], source: "Referral", status: "Active", preferred: "WhatsApp", birthday: "1979-09-27", anniversary: "2005-03-14", lastContact: "2026-11-12", notes: "Luxury honeymoon packages.", leads: 4, bookings: 3, revenue: 610000, gstin: "" },
  { id: 5, name: "Neha Singh", phone: "+91 90123 45678", email: "neha.singh@umbrella.com", companyId: 4, company: "Umbrella Group", designation: "Admin", city: "Hyderabad", country: "India", tags: ["Family"], source: "Meta Ads", status: "Prospect", preferred: "WhatsApp", birthday: "1993-12-01", anniversary: "", lastContact: "2026-11-08", notes: "Interested in Kerala houseboat.", leads: 1, bookings: 0, revenue: 0, gstin: "" },
  { id: 6, name: "Vikas Gupta", phone: "+91 98765 12345", email: "vikas.gupta@stark.com", companyId: 5, company: "Stark Enterprises", designation: "Travel Desk", city: "Chandigarh", country: "India", tags: ["Corporate", "Group"], source: "Justdial", status: "Active", preferred: "Email", birthday: "1987-06-16", anniversary: "", lastContact: "2026-11-05", notes: "Monthly staff incentive trips.", leads: 5, bookings: 4, revenue: 540000, gstin: "" },
  { id: 7, name: "Pooja Mehta", phone: "+91 97654 32109", email: "pooja.mehta@wayne.com", companyId: 6, company: "Wayne Travels", designation: "Owner", city: "Ahmedabad", country: "India", tags: ["VIP", "Repeat"], source: "Referral", status: "Active", preferred: "Call", birthday: "1982-01-21", anniversary: "2008-08-08", lastContact: "2026-10-30", notes: "Prefers direct flights only.", leads: 7, bookings: 6, revenue: 890000, gstin: "" },
  { id: 8, name: "Rohit Yadav", phone: "+91 96543 21098", email: "rohit.yadav@soylent.com", companyId: 7, company: "Soylent Co.", designation: "Manager", city: "Jaipur", country: "India", tags: ["Honeymoon"], source: "Website", status: "Prospect", preferred: "WhatsApp", birthday: "1991-05-10", anniversary: "", lastContact: "2026-10-25", notes: "Asked for Goa honeymoon quote.", leads: 2, bookings: 0, revenue: 0, gstin: "" },
  { id: 9, name: "Sneha Kapoor", phone: "+91 95432 10987", email: "sneha.kapoor@gmail.com", companyId: 0, company: "—", designation: "Individual", city: "Delhi", country: "India", tags: ["Honeymoon"], source: "WhatsApp", status: "Active", preferred: "WhatsApp", birthday: "1994-03-08", anniversary: "", lastContact: "2026-10-22", notes: "Wants Bali 6N/7D.", leads: 1, bookings: 1, revenue: 145000, gstin: "" },
  { id: 10, name: "Arjun Malhotra", phone: "+91 94321 09876", email: "arjun.malhotra@gmail.com", companyId: 0, company: "—", designation: "Individual", city: "Chandigarh", country: "India", tags: ["Family"], source: "Manual", status: "Inactive", preferred: "Call", birthday: "1980-10-15", anniversary: "2009-02-14", lastContact: "2026-09-14", notes: "No response after 3 calls.", leads: 1, bookings: 0, revenue: 0, gstin: "" },
  { id: 11, name: "Kavita Joshi", phone: "+91 93210 98765", email: "kavita.joshi@acme.com", companyId: 1, company: "Acme Corp", designation: "EA to CEO", city: "Mumbai", country: "India", tags: ["Corporate"], source: "Referral", status: "Active", preferred: "Email", birthday: "1989-08-22", anniversary: "", lastContact: "2026-11-19", notes: "Coordinates all Acme travel.", leads: 2, bookings: 2, revenue: 210000, gstin: "" },
  { id: 12, name: "Manish Tiwari", phone: "+91 92109 87654", email: "manish.tiwari@stark.com", companyId: 5, company: "Stark Enterprises", designation: "HR", city: "Chandigarh", country: "India", tags: ["Group"], source: "Google Ads", status: "Prospect", preferred: "WhatsApp", birthday: "1992-11-30", anniversary: "", lastContact: "2026-11-01", notes: "Pending Goa group quote.", leads: 1, bookings: 0, revenue: 0, gstin: "" },
  { id: 13, name: "Deepak Chauhan", phone: "+91 98876 54321", email: "deepak.chauhan@globex.com", companyId: 2, company: "Globex Industries", designation: "Tech Lead", city: "Bengaluru", country: "India", tags: ["Corporate", "Group"], source: "Website", status: "Active", preferred: "Email", birthday: "1986-04-09", anniversary: "2012-12-05", lastContact: "2026-11-10", notes: "Offsite for 30 engineers.", leads: 2, bookings: 1, revenue: 260000, gstin: "" },
  { id: 14, name: "Anjali Rao", phone: "+91 90011 22334", email: "anjali.rao@umbrella.com", companyId: 4, company: "Umbrella Group", designation: "HR Head", city: "Hyderabad", country: "India", tags: ["Corporate"], source: "LinkedIn", status: "Prospect", preferred: "Call", birthday: "1988-06-18", anniversary: "", lastContact: "2026-10-28", notes: "Evaluating vendor for annual offsite.", leads: 1, bookings: 0, revenue: 0, gstin: "" },
  { id: 15, name: "Karan Bhatia", phone: "+91 97700 11223", email: "karan.bhatia@wayne.com", companyId: 6, company: "Wayne Travels", designation: "Operations", city: "Ahmedabad", country: "India", tags: ["Partner", "Repeat"], source: "Referral", status: "Active", preferred: "WhatsApp", birthday: "1990-12-05", anniversary: "", lastContact: "2026-11-03", notes: "Handles Wayne sub-bookings.", leads: 3, bookings: 2, revenue: 320000, gstin: "" },
];

/* Demo fixture only: empty in a real workspace. */
export const CONTACTS: Contact[] = demoOnly(SEED_CONTACTS);

const SEED_ACTIVITIES: Activity[] = [
  { id: 1, contactId: 1, type: "WhatsApp", title: "Shared Manali itinerary", description: "Sent 5N/6D Manali package details via WhatsApp.", date: "2026-11-20", time: "11:30 AM", by: "BD Admin 3", outcome: "Awaiting confirmation" },
  { id: 2, contactId: 1, type: "Call", title: "Follow-up call", description: "Called to confirm travel dates. Client prefers mid-December.", date: "2026-11-18", time: "04:15 PM", by: "BD Admin 3", outcome: "Interested" },
  { id: 3, contactId: 1, type: "Email", title: "Sent revised quotation", description: "Emailed revised quote QT-0028 with hotel upgrade.", date: "2026-11-15", time: "10:00 AM", by: "Rahul Sharma", outcome: "Opened" },
  { id: 4, contactId: 1, type: "Meeting", title: "Office meeting — package discussion", description: "Discussed 5N/6D package, hotel options & pricing.", date: "2026-11-10", time: "02:30 PM", by: "BD Admin 3", outcome: "Converted to quotation" },
  { id: 5, contactId: 1, type: "Note", title: "Birthday reminder set", description: "Birthday 12 Apr — annual wishes scheduled.", date: "2026-11-01", time: "09:00 AM", by: "BD Admin 3", outcome: "—" },
  { id: 6, contactId: 2, type: "Email", title: "Monthly consolidated invoice", description: "Sent consolidated invoice for Oct bookings.", date: "2026-11-18", time: "01:00 PM", by: "BD Admin 3", outcome: "Pending payment" },
  { id: 7, contactId: 2, type: "Call", title: "GST billing query", description: "Client asked about GST breakdown on consolidated bill.", date: "2026-11-12", time: "03:20 PM", by: "Rahul Sharma", outcome: "Resolved" },
  { id: 8, contactId: 3, type: "WhatsApp", title: "Group tour brochure", description: "Sent group tour options for 30 pax.", date: "2026-11-15", time: "05:00 PM", by: "Priya Verma", outcome: "Awaiting response" },
  { id: 9, contactId: 4, type: "Call", title: "Dubai luxury package call", description: "Discussed 5N/6D Dubai luxury package.", date: "2026-11-12", time: "06:30 PM", by: "Amit Kumar", outcome: "Interested" },
  { id: 10, contactId: 4, type: "Email", title: "Visa checklist sent", description: "Emailed Dubai visa document checklist.", date: "2026-11-08", time: "11:00 AM", by: "Amit Kumar", outcome: "Documents pending" },
  { id: 11, contactId: 7, type: "WhatsApp", title: "Direct flight options", description: "Shared direct flight options for Goa trip.", date: "2026-10-30", time: "02:00 PM", by: "BD Admin 3", outcome: "Confirmed" },
  { id: 12, contactId: 9, type: "WhatsApp", title: "Bali package inquiry", description: "Client inquired about Bali 6N/7D honeymoon.", date: "2026-10-22", time: "04:45 PM", by: "Neha Singh", outcome: "Quotation sent" },
  { id: 13, contactId: 6, type: "Email", title: "Staff incentive trip quote", description: "Sent quote for 20-pax Manali incentive trip.", date: "2026-11-05", time: "10:30 AM", by: "Neha Singh", outcome: "Negotiating" },
  { id: 14, contactId: 11, type: "Call", title: "Acme travel coordination", description: "Coordinated all Acme travel for November.", date: "2026-11-19", time: "12:00 PM", by: "Rahul Sharma", outcome: "Booked" },
  { id: 15, contactId: 13, type: "WhatsApp", title: "Offsite planning", description: "Discussed 30-engineer offsite in Goa.", date: "2026-11-10", time: "03:00 PM", by: "Priya Verma", outcome: "Site visit planned" },
];

/* Demo fixture only: empty in a real workspace. */
export const ACTIVITIES: Activity[] = demoOnly(SEED_ACTIVITIES);

const SEED_OUTSTANDING_INVOICES: OutstandingInvoice[] = [
  { id: 1, companyId: 1, invoiceNo: "INV-0010", amount: 95000, date: "2026-10-15", dueDate: "2026-11-14", daysOverdue: 9, bucket: "1-30" },
  { id: 2, companyId: 1, invoiceNo: "INV-0013", amount: 85000, date: "2026-11-01", dueDate: "2026-12-01", daysOverdue: 0, bucket: "Current" },
  { id: 3, companyId: 3, invoiceNo: "INV-0011", amount: 95000, date: "2026-10-20", dueDate: "2026-11-19", daysOverdue: 4, bucket: "1-30" },
  { id: 4, companyId: 5, invoiceNo: "INV-0014", amount: 70000, date: "2026-10-25", dueDate: "2026-11-24", daysOverdue: 0, bucket: "Current" },
  { id: 5, companyId: 5, invoiceNo: "INV-0009", amount: 50000, date: "2026-09-20", dueDate: "2026-10-20", daysOverdue: 34, bucket: "31-60" },
  { id: 6, companyId: 6, invoiceNo: "INV-0012", amount: 45000, date: "2026-10-28", dueDate: "2026-11-12", daysOverdue: 11, bucket: "1-30" },
  { id: 7, companyId: 1, invoiceNo: "INV-0007", amount: 60000, date: "2026-08-15", dueDate: "2026-09-14", daysOverdue: 70, bucket: "60+" },
];

/* Demo fixture only: empty in a real workspace. */
export const OUTSTANDING_INVOICES: OutstandingInvoice[] = demoOnly(SEED_OUTSTANDING_INVOICES);
