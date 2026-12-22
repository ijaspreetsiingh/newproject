/**
 * Sample business records are demo furniture, not data.
 *
 * Only a disposable demo workspace sets VITE_DEMO_SEED_DATA=true. Every real
 * deployment (and every production build) gets empty lists here, so an empty
 * workspace shows its real empty state instead of invented customers, staff or
 * invoices that someone could mistake for live records.
 */
export const DEMO_SEED_ENABLED = import.meta.env["VITE_DEMO_SEED_DATA"] === "true";

/** Keeps the demo rows in a demo build, and returns none anywhere else. */
export const demoOnly = <T,>(rows: T[]): T[] => (DEMO_SEED_ENABLED ? rows : []);

export const SOURCES = ["Meta Ads", "Google Ads", "Justdial", "MakeMyTrip", "Booking.com", "Yatra", "Website", "WhatsApp", "GMB", "Leads API", "Manual Upload", "Referral", "Sulekha"];
export const STATUSES = ["New", "Call Back", "No Answer", "Interested", "Not Interested", "Quotation Sent", "Follow Up", "Converted", "Busy", "Switched Off"];
export const STAGES = ["Hot", "Warm", "Cold"] as const;
/*
 * Demo teammate names. Real workspaces must list their own members from the
 * API by id; this only gives the demo build something to show in the seeded
 * assignment/leader controls. Empty in production on purpose.
 */
export const STAFF: string[] = demoOnly([
  "BD Admin 3",
  "Rahul Sharma",
  "Priya Verma",
  "Amit Kumar",
  "Neha Singh",
  "Vikas Gupta",
  "Pooja Mehta",
  "Rohit Yadav",
  "Sneha Kapoor",
  "Arjun Malhotra",
  "Kavita Joshi",
  "Manish Tiwari",
  "Anjali Rao",
  "Deepak Chauhan",
  "Ritu Saxena",
  "Suresh Nair",
  "Meera Pillai",
  "Karan Bhatia",
  "Tanya Arora",
]);
const FIRST = ["Tushar", "Aman", "Riya", "Sahil", "Nikita", "Harsh", "Simran", "Varun", "Ishita", "Gaurav", "Megha", "Kunal", "Ayesha", "Rajat", "Divya", "Mohit", "Shruti", "Yash", "Komal", "Abhishek", "Pooja", "Vikas", "Sneha", "Arjun", "Kavita", "Deepak", "Ritu", "Suresh", "Meera", "Karan", "Priya", "Amit", "Neha", "Rohit", "Anjali", "Manish"];
const LAST = ["Mohan", "Khanna", "Sethi", "Bansal", "Chopra", "Agarwal", "Dutta", "Jain", "Grover", "Sood", "Mittal", "Ahuja", "Bhalla", "Kohli", "Rana", "Sharma", "Verma", "Kumar", "Singh", "Gupta", "Mehta", "Yadav", "Kapoor", "Malhotra", "Joshi", "Tiwari", "Rao", "Chauhan", "Saxena", "Nair"];
export const DESTS = ["Manali", "Goa", "Kashmir", "Kerala", "Dubai", "Bali", "Thailand", "Ladakh", "Shimla", "Andaman", "Singapore", "Rajasthan"];

const pick = <T,>(a: readonly T[], i: number) => a[i % a.length] as T;

export type Lead = {
  id: number;
  /** Backend cuid — set on rows that came from (or were saved to) the API. */
  recordId?: string;
  /** Human reference from the backend, e.g. LD-2401. */
  reference?: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  status: string;
  stage: (typeof STAGES)[number];
  assigned: string;
  created: string;
  dest: string;
  pax: number;
  budget: number;
  updatedAt?: string;
  notes?: string;
  detail?: string;
  /** Lead score 0-100 from the workflow scoring service */
  score?: number;
};

/** The full demo row set; the exported lists below are empty outside a demo build. */
const DEMO_LEADS: Lead[] = Array.from({ length: 80 }, (_, i) => {
  const name = i === 0 ? "Tushar Mohan" : `${pick(FIRST, i * 7 + 3)} ${pick(LAST, i * 3 + 1)}`;
  const day = String(1 + (i % 28)).padStart(2, "0");
  const mon = i < 28 ? "Nov" : i < 56 ? "Oct" : "Sep";
  return {
    id: 10899 - i,
    name,
    phone: `+91 9${String(812345670 + i * 7919).slice(0, 9)}`,
    email: `${name.toLowerCase().replace(/ /g, ".")}@gmail.com`,
    source: i === 0 ? "WhatsApp" : pick(["Meta Ads", "Leads API", "WhatsApp", "Google Ads", "Website", "Justdial", "GMB", "Referral", "MakeMyTrip", "Yatra"], i),
    status: pick(STATUSES, i * 3),
    stage: pick(["Warm", "Cold", "Warm", "Hot", "Cold"] as const, i),
    assigned: i % 9 === 4 ? "Unassigned" : pick(STAFF, i),
    created: `${day} ${mon} 2026, ${String(9 + (i % 10)).padStart(2, "0")}:${String((i * 13) % 60).padStart(2, "0")} AM`,
    dest: pick(DESTS, i),
    pax: (i % 5) + 1,
    budget: 25000 + (i % 10) * 12000,
  };
});

export const LEADS: Lead[] = demoOnly(DEMO_LEADS);

/* ---------- Follow-ups seed data ---------- */
const FU_TITLES = [
  "Call for deal confirmation",
  "Finalize meeting time",
  "Follow up: Tushar",
  "Send revised quotation",
  "Confirm hotel booking",
  "Payment reminder",
  "Share Manali itinerary",
  "Callback — Goa package inquiry",
  "WhatsApp brochure follow-up",
  "Email Dubai quotation",
  "Confirm cab transfer",
  "Collect passport copies",
  "Share visa documents list",
  "Send group tour details",
];

export const FOLLOWUPS = demoOnly(Array.from({ length: 50 }, (_, i) => {
  const state = pick(["Overdue", "Upcoming", "Completed", "Completed", "Due Today"], i);
  const day = state === "Overdue" ? String(15 + (i % 7)).padStart(2, "0") : state === "Due Today" ? "23" : String(24 + (i % 6)).padStart(2, "0");
  return {
    id: i + 1,
    title: pick(FU_TITLES, i),
    lead: DEMO_LEADS[i % DEMO_LEADS.length]!.name,
    phone: DEMO_LEADS[i % DEMO_LEADS.length]!.phone,
    dest: DEMO_LEADS[i % DEMO_LEADS.length]!.dest,
    due: `${day} Nov 2026, ${pick(["10:00 AM", "11:30 AM", "02:30 PM", "03:20 PM", "04:15 PM", "06:00 PM", "07:30 PM"], i)}`,
    assigned: pick(STAFF, i + 2),
    state,
    priority: pick(["High", "Medium", "Low"], i + (state === "Overdue" ? 0 : 1)) as "High" | "Medium" | "Low",
    type: pick(["Call", "WhatsApp", "Meeting", "Email"], i) as "Call" | "WhatsApp" | "Meeting" | "Email",
    budget: 35000 + (i % 10) * 10000,
    pax: (i % 4) + 1,
    notes: pick(["Client asked for revised Manali quote", "Wants 3N/4D Goa with flights", "Comparing Dubai vs Bali", "Family of 4, needs Innova"], i),
    outcome: state === "Completed" ? "Connected" : "—",
  };
}));

/* ---------- Meetings seed data ---------- */
const M_SUBJECTS = [
  "Manali package discussion",
  "Goa itinerary review",
  "Kashmir group quotation",
  "Dubai visa & package call",
  "Kerala houseboat options",
  "Bali honeymoon package",
  "Site visit — office",
  "Final price negotiation",
  "Payment & documents collection",
  "Ladakh road trip briefing",
  "Thailand group departure",
  "Rajasthan heritage circuit",
];

export const MEETINGS = demoOnly(Array.from({ length: 20 }, (_, i) => {
  const status = pick(["Scheduled", "Completed", "Cancelled", "No-show", "Scheduled"], i);
  const day = status === "Scheduled" ? String(23 + (i % 7)).padStart(2, "0") : String(10 + (i % 12)).padStart(2, "0");
  return {
    id: i + 1,
    subject: pick(M_SUBJECTS, i),
    lead: DEMO_LEADS[i % DEMO_LEADS.length]!.name,
    phone: DEMO_LEADS[i % DEMO_LEADS.length]!.phone,
    dest: DEMO_LEADS[i % DEMO_LEADS.length]!.dest,
    at: `${day} Nov 2026, ${pick(["10:00 AM", "11:30 AM", "02:30 PM", "03:20 PM", "04:15 PM", "06:30 PM", "08:40 PM"], i)}`,
    status,
    mode: pick(["Office", "Video", "Client Place"], i),
    host: pick(STAFF, i + 1),
    duration: pick([30, 45, 60, 90], i),
    attendees: pick(["Client, Spouse", "Client, Friend", "Client only", "Client, Spouse, Kid"], i),
    agenda: pick(["Discuss 3N/4D package, hotel options & pricing", "Review itinerary and inclusions", "Group of 12 pax, negotiate per-head price", "Explain visa process and timeline"], i),
    notes: status === "Completed" ? "Client agreed on package, advance expected this week." : "",
    outcome: status === "Completed" ? "Converted to quotation" : status === "No-show" ? "Client did not join" : "—",
    created: `${String(5 + (i % 10)).padStart(2, "0")} Nov 2026`,
  };
}));

/* ---------- Cold data ---------- */
export const COLD = demoOnly(Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  name: `${pick(FIRST, i + 5)} ${pick(LAST, i + 2)}`,
  phone: `+91 98${String(10000000 + i * 45677).slice(0, 8)}`,
  source: pick(["Manual Upload", "Justdial", "Sulekha", "Dialpad", "Yatra", "MakeMyTrip"], i),
  assigned: pick(STAFF, i + 2),
  status: pick(["Not Called", "Called", "No Answer", "Interested", "Not Interested"], i),
  notes: pick(["Wants Goa package", "Call after 6 PM", "—", "Asked for brochure", "Budget 50k", "Interested in Dubai", "Wants group tour"], i),
})));

/* ---------- Autodialer campaigns ---------- */
export const CAMPAIGNS = demoOnly([
  { id: 1, name: "November Manali Push", type: "CRM LEADS", progress: 312, total: 500, staff: "Rahul Sharma, Priya Verma, Amit Kumar, Neha Singh", by: "BD Admin 3", status: "Paused" },
  { id: 2, name: "Cold Data — Justdial Batch", type: "COLD DATA", progress: 287, total: 287, staff: "Vikas Gupta", by: "BD Admin 3", status: "Completed" },
  { id: 3, name: "Goa Winter Leads", type: "CRM LEADS", progress: 0, total: 240, staff: "Pooja Mehta, Rohit Yadav", by: "BD Admin 3", status: "Draft" },
  { id: 4, name: "No Answer Retry", type: "CRM LEADS", progress: 120, total: 120, staff: "Sneha Kapoor", by: "Rahul Sharma", status: "Completed" },
  { id: 5, name: "Kashmir Winter Blast", type: "CRM LEADS", progress: 180, total: 400, staff: "Arjun Malhotra, Kavita Joshi", by: "BD Admin 3", status: "Running" },
  { id: 6, name: "Dubai December Push", type: "COLD DATA", progress: 0, total: 180, staff: "Manish Tiwari", by: "BD Admin 3", status: "Draft" },
]);

/* ---------- WhatsApp campaigns ---------- */
export const WA_CAMPAIGNS = demoOnly([
  { id: 1, name: "No Answer Retargeting", status: "Completed", recipients: 2226, sent: 2226, delivered: 2104, read: 1488, replied: 212, failed: 122, by: "BD Admin 3", time: "04 Nov 2026" },
  { id: 2, name: "Diwali Dubai Offer", status: "Completed", recipients: 1450, sent: 1450, delivered: 1390, read: 980, replied: 96, failed: 60, by: "BD Admin 3", time: "28 Oct 2026" },
  { id: 3, name: "Kashmir Winter Special", status: "Scheduled", recipients: 800, sent: 0, delivered: 0, read: 0, replied: 0, failed: 0, by: "Priya Verma", time: "10 Nov 2026" },
  { id: 4, name: "Goa December Blast", status: "Completed", recipients: 1980, sent: 1980, delivered: 1912, read: 1340, replied: 178, failed: 68, by: "BD Admin 3", time: "01 Nov 2026" },
  { id: 5, name: "Manali Family Packages", status: "Draft", recipients: 600, sent: 0, delivered: 0, read: 0, replied: 0, failed: 0, by: "Amit Kumar", time: "—" },
]);

/* ---------- Invoices ---------- */
export const INVOICES = demoOnly([
  { no: "INV-0012", date: "10 Nov 2026", due: "17 Nov 2026", subject: "Manali Honeymoon Package — 6D", client: "Tushar Mohan", amount: 148500, by: "BD Admin 3", status: "Pending" },
  { no: "INV-0011", date: "08 Nov 2026", due: "15 Nov 2026", subject: "Goa Beach Getaway — 4D", client: "Aman Khanna", amount: 92000, by: "Rahul Sharma", status: "Paid" },
  { no: "INV-0010", date: "06 Nov 2026", due: "13 Nov 2026", subject: "Kashmir Winter Escape — 7D", client: "Riya Sethi", amount: 185000, by: "BD Admin 3", status: "Overdue" },
  { no: "INV-0009", date: "04 Nov 2026", due: "11 Nov 2026", subject: "Kerala Backwater Tour — 5D", client: "Sahil Bansal", amount: 112000, by: "Priya Verma", status: "Paid" },
  { no: "INV-0008", date: "02 Nov 2026", due: "09 Nov 2026", subject: "Dubai City Break — 5D", client: "Nikita Chopra", amount: 220000, by: "BD Admin 3", status: "Pending" },
  { no: "INV-0007", date: "01 Nov 2026", due: "08 Nov 2026", subject: "Bali Island Hopper — 6D", client: "Harsh Agarwal", amount: 165000, by: "Amit Kumar", status: "Paid" },
  { no: "INV-0006", date: "30 Oct 2026", due: "06 Nov 2026", subject: "Thailand Phuket & Bangkok — 6D", client: "Simran Dutta", amount: 142000, by: "BD Admin 3", status: "Overdue" },
  { no: "INV-0005", date: "28 Oct 2026", due: "04 Nov 2026", subject: "Ladakh Road Trip — 8D", client: "Varun Jain", amount: 196000, by: "BD Admin 3", status: "Paid" },
  { no: "INV-0004", date: "25 Oct 2026", due: "01 Nov 2026", subject: "Shimla Family Break — 4D", client: "Ishita Grover", amount: 68000, by: "Rahul Sharma", status: "Paid" },
  { no: "INV-0003", date: "22 Oct 2026", due: "29 Oct 2026", subject: "Andaman Islands Escape — 6D", client: "Gaurav Sood", amount: 178000, by: "BD Admin 3", status: "Pending" },
  { no: "INV-0002", date: "20 Oct 2026", due: "27 Oct 2026", subject: "Singapore Family Fun — 5D", client: "Megha Mittal", amount: 230000, by: "Priya Verma", status: "Paid" },
  { no: "INV-0001", date: "18 Oct 2026", due: "25 Oct 2026", subject: "Rajasthan Heritage Trail — 7D", client: "Kunal Ahuja", amount: 134000, by: "BD Admin 3", status: "Paid" },
]);

/* ---------- Utility ---------- */
export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
