import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Download, Building2, MapPin, Calendar, Receipt } from "lucide-react";

import { api } from "@/lib/api/client";
import { Card, PageHeader, Pill, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/quote/$token")({
  head: () => meta("Shared quotation", "A quotation shared by your travel company."),
  component: SharedQuote,
});

type SharedQuote = {
  organization: { name: string; supportEmail: string; address: string; gstin: string };
  reference: string;
  customer: string;
  destination: string;
  amount: number;
  currency: string;
  date: string;
  notes: string;
  status: string;
  items: string;
  dayPlan: string;
  validUntil: string;
  pdfUrl: string;
};

function SharedQuote() {
  const { token } = Route.useParams();
  const query = useQuery({
    queryKey: ["public-quote", token],
    queryFn: () => api.get<SharedQuote>(`/public/quote/${encodeURIComponent(token)}`, { auth: false }),
    retry: false,
  });

  if (query.isLoading) {
    return <div className="grid min-h-screen place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }
  if (query.isError || !query.data) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">404</p>
          <h1 className="mt-2 text-2xl font-semibold">This quotation is no longer available</h1>
          <p className="mt-2 text-sm text-muted-foreground">The link may have expired. Ask your travel desk for a new one.</p>
        </div>
      </div>
    );
  }
  const q = query.data;
  const money = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: q.currency || "INR", maximumFractionDigits: 0 }).format(v);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <Building2 className="h-6 w-6 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">{q.organization.name}</p>
          <h1 className="text-2xl font-semibold">Quotation {q.reference}</h1>
        </div>
        <Pill tone="gray">{q.status}</Pill>
      </div>

      <Card title="Trip details">
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {q.destination || "—"}</div>
          <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {q.date || "—"}</div>
          <div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-muted-foreground" /> {money(q.amount)}</div>
          {q.validUntil && <div className="flex items-center gap-2">Valid until {q.validUntil}</div>}
        </div>
        {q.customer && <p className="mt-3 text-sm text-muted-foreground">Prepared for {q.customer}</p>}
      </Card>

      {q.items && (
        <Card title="Items" className="mt-4">
          <pre className="whitespace-pre-wrap text-sm">{q.items}</pre>
        </Card>
      )}
      {q.dayPlan && (
        <Card title="Day-wise plan" className="mt-4">
          <pre className="whitespace-pre-wrap text-sm">{q.dayPlan}</pre>
        </Card>
      )}
      {q.notes && (
        <Card title="Notes" className="mt-4">
          <p className="text-sm whitespace-pre-wrap">{q.notes}</p>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <a href={q.pdfUrl.startsWith("http") ? q.pdfUrl : `${(import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/api\/v1\/?$/, "") || ""}${q.pdfUrl}`} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          <Download className="h-4 w-4" /> Download PDF
        </a>
        {q.organization.supportEmail && (
          <a href={`mailto:${q.organization.supportEmail}`} className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted">
            Contact {q.organization.name}
          </a>
        )}
      </div>
    </div>
  );
}