import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  FileText,
  LifeBuoy,
  Mail,
  Map,
  Receipt,
  Rocket,
  Search as SearchIcon,
  Settings,
  Ticket,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Breadcrumbs, Card, PageHeader, SearchBox, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/help")({
  head: () =>
    meta(
      "Help Center",
      "Guides, walkthroughs and a glossary for every part of the travl.js CRM — leads, itineraries, vouchers, invoices and reports.",
    ),
  component: HelpCenter,
});

type Article = { title: string; body: string };
type Topic = { name: string; icon: typeof Users; summary: string; articles: Article[] };

const TOPICS: Topic[] = [
  {
    name: "Getting started",
    icon: Rocket,
    summary: "Set up your workspace and get your first trip out the door.",
    articles: [
      { title: "Run the setup wizard", body: "Open Setup wizard from Setup while onboarding is incomplete (it hides once setup is done) or from the dashboard banner to add your agency profile, logo, currency and financial year. Everything else builds on these defaults." },
      { title: "My Profile and Help Center", body: "Open the user avatar at the top-right for My Profile (name, phone, language, theme) and Help Center (this guide). Use Sign Out to leave." },
      { title: "Invite your team", body: "Go to Setup → Team Members to add staff, then assign roles. Reports and permissions follow the role you pick." },
      { title: "Add your first lead", body: "Open Leads → New lead. Capture the traveller, destination and travel dates; the follow-up reminder is created automatically." },
    ],
  },
  {
    name: "Leads & Sales",
    icon: Users,
    summary: "Capture, qualify and convert enquiries.",
    articles: [
      { title: "Work the follow-up queue", body: "Follow Ups shows every lead due today, overdue or upcoming. Marking a call logs it to the lead timeline." },
      { title: "Move a lead through stages", body: "Drag the stage chip on a lead, or use the stage tabs on the Leads list. Converted leads become bookings." },
      { title: "Log a call outcome", body: "Use AutoDialer or the contact card to record Connected / No answer / Busy, with notes and a next-action date." },
    ],
  },
  {
    name: "Itineraries & Quotations",
    icon: Map,
    summary: "Build day-wise plans and price them up.",
    articles: [
      { title: "Create a day-wise itinerary", body: "Open Itineraries → New, add days, then add activities, hotels, transfers and meals per day. Day totals roll up automatically." },
      { title: "Share an itinerary", body: "Use Share to send a branded link. The customer sees a clean day-by-day plan with no CRM chrome." },
      { title: "Turn a plan into a quotation", body: "From the itinerary, choose Create quotation. Line items, taxes and margins carry across; send it for approval in one click." },
    ],
  },
  {
    name: "Bookings & Vouchers",
    icon: Ticket,
    summary: "Confirm travel and issue service vouchers.",
    articles: [
      { title: "Issue a voucher", body: "Open Vouchers → New, pick the service type (hotel, flight ticket, transfer, activity), attach the booking and issue it." },
      { title: "Send a voucher to the supplier", body: "Issue & send emails the voucher to the supplier with the PDF attached. The status moves to Sent once delivered." },
      { title: "Record a payment", body: "Use Record payment on the voucher to log amount, date, mode and reference. The balance updates instantly." },
      { title: "Cancel a voucher", body: "Cancelling asks for a reason, keeps the audit trail and stops any further edits on that voucher." },
    ],
  },
  {
    name: "Invoices & Payments",
    icon: Receipt,
    summary: "Bill customers and track what is outstanding.",
    articles: [
      { title: "Raise a GST invoice", body: "Invoices → New uses your invoice settings (prefix, GSTIN, tax rates). GST is split into CGST/SGST or IGST based on state." },
      { title: "Record customer payments", body: "Log part-payments against an invoice. The Outstanding column and ledger update as you go." },
      { title: "Download a PDF", body: "Every invoice, quotation and voucher has a Download PDF action using your branding and invoice numbering." },
    ],
  },
  {
    name: "Suppliers & Operations",
    icon: Building2,
    summary: "Manage vendors, rate cards and live trips.",
    articles: [
      { title: "Add a supplier", body: "Open Suppliers → Directory → New supplier to store contact details, payment terms and rates. Purchase orders, contracts, settlements and ledger live in the same Suppliers workspace." },
      { title: "Track a purchase order", body: "Raise a PO against a supplier from their panel; it moves through Draft → Sent → Confirmed → Fulfilled." },
      { title: "Settle a supplier", body: "Record supplier payments in Settlements to keep the supplier ledger and outstanding balances accurate." },
      { title: "Watch live operations", body: "Live Operations shows in-progress trips with traveller counts, pickups and any open alerts." },
    ],
  },
  {
    name: "Reports & Analytics",
    icon: FileText,
    summary: "Understand pipeline, revenue and team performance.",
    articles: [
      { title: "Read the reports hub", body: "Reports → Overview summarises sales, calls and bookings. Drill into Lead, Sales, Call, Booking, Voucher, Invoice and Staff reports." },
      { title: "Export a report", body: "Every report has an Export action that downloads the current filtered view as CSV." },
      { title: "Build a chart", body: "Charts & Analytics lets you pick a metric and a period to compare trends across months." },
    ],
  },
  {
    name: "Settings & Team",
    icon: Settings,
    summary: "Configure branding, taxes, notifications and access.",
    articles: [
      { title: "Brand the workspace", body: "Company Profile (Setup → Company Profile) sets name, logo, GSTIN, currency and financial year. Changes save automatically." },
      { title: "Tune notifications", body: "Settings → Notification Settings controls which events email you, plus a free-text recipients list per event." },
      { title: "Set role labels", body: "Rename roles to match how your agency talks about them — the new labels appear across the app." },
    ],
  },
];

const GLOSSARY: Article[] = [
  { title: "GST", body: "Goods and Services Tax. Travel invoices are typically taxed at 5% (without input credit) or 18% (with input credit); the rate is set in invoice settings." },
  { title: "PAX", body: "Passengers — the number of travellers on a booking. Rates are often quoted per PAX or for the whole group." },
  { title: "Margin", body: "Selling price minus supplier cost. Shown per line item and as a total so you can see profit before quoting." },
  { title: "Voucher", body: "The document a traveller or supplier presents for a service (hotel, transfer, activity) once it has been paid or confirmed." },
  { title: "Itinerary", body: "A day-by-day plan of a trip: activities, hotels, transfers and meals, each with its own costing." },
  { title: "Quotation", body: "A priced proposal sent to the customer before booking. Accepting it creates the booking." },
  { title: "Follow-up", body: "A scheduled touch-point with a lead or customer so nothing goes cold. Overdue follow-ups show in red." },
  { title: "Ledger", body: "A running record of charges and payments for a supplier or customer, ending in the outstanding balance." },
];

function matches(article: Article, query: string) {
  return !query || `${article.title} ${article.body}`.toLowerCase().includes(query);
}

function HelpCenter() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("All");
  const trimmed = query.trim().toLowerCase();

  const topics = useMemo(() => {
    const scoped = active === "All" ? TOPICS : TOPICS.filter((t) => t.name === active);
    return scoped
      .map((t) => ({ ...t, articles: t.articles.filter((a) => matches(a, trimmed)) }))
      .filter((t) => t.articles.length > 0);
  }, [trimmed, active]);

  const glossary = useMemo(
    () => GLOSSARY.filter((g) => matches(g, trimmed)),
    [trimmed],
  );

  const empty = topics.length === 0 && glossary.length === 0;

  return (
    <>
      <Breadcrumbs items={[{ label: "Admin & Setup" }, { label: "Help Center" }]} />
      <PageHeader
        title="Help Center"
        subtitle="Short, practical guides for every corner of the CRM. Search or browse by topic below."
        help="Type a keyword, pick a topic, or scroll the glossary. Still stuck? The chatbot in the bottom-right answers questions instantly."
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="mailto:support@travl.js">
              <Mail className="h-4 w-4" />
              Email support
            </a>
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          placeholder="Search guides — try 'voucher', 'GST' or 'itinerary'"
          value={query}
          onChange={setQuery}
        />
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        {["All", ...TOPICS.map((t) => t.name)].map((name) => (
          <button
            key={name}
            onClick={() => setActive(name)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              active === name
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {name}
          </button>
        ))}
      </div>

      {empty ? (
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <SearchIcon className="h-8 w-8 text-muted-foreground opacity-60" />
            <p className="text-sm font-medium text-foreground">No guides match “{query}”.</p>
            <p className="max-w-md text-xs text-muted-foreground">
              Try a different keyword, or email support and we will point you the right way.
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {topics.map((topic) => {
            const Icon = topic.icon;
            return (
              <Card
                key={topic.name}
                title={
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    {topic.name}
                  </span>
                }
              >
                <p className="mb-3 text-xs text-muted-foreground">{topic.summary}</p>
                <div className="space-y-3">
                  {topic.articles.map((a) => (
                    <div key={a.title} className="rounded-[14px] border border-border/80 p-3">
                      <p className="text-[13px] font-semibold text-foreground">{a.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{a.body}</p>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}

          {glossary.length > 0 && (
            <Card
              title={
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  Travel jargon glossary
                </span>
              }
            >
              <p className="mb-3 text-xs text-muted-foreground">
                Quick definitions for the terms you will see across the CRM.
              </p>
              <dl className="space-y-3">
                {glossary.map((g) => (
                  <div key={g.title} className="rounded-[14px] border border-border/80 p-3">
                    <dt className="text-[13px] font-semibold text-foreground">{g.title}</dt>
                    <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{g.body}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
        </div>
      )}

      <div className="mt-6 flex items-center gap-2 rounded-[16px] border border-border/70 bg-card px-4 py-3 text-xs text-muted-foreground">
        <LifeBuoy className="h-4 w-4 text-primary" />
        Tip: press <kbd className="mx-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">?</kbd> anywhere to open the keyboard shortcuts sheet.
      </div>
    </>
  );
}
