import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Download, Building2, MapPin, Calendar, Users } from "lucide-react";

import { api } from "@/lib/api/client";
import { Card, Pill, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/itinerary/$token")({
  head: () => meta("Shared itinerary", "An itinerary shared by your travel company."),
  component: SharedItinerary,
});

type SharedItinerary = {
  organization: { name: string; supportEmail: string; address: string; gstin: string; phone?: string };
  reference: string;
  customer: string;
  destination: string;
  startDate: string;
  endDate: string;
  duration: string;
  pax: number;
  price: number;
  currency: string;
  days: Array<{ title?: string; desc?: string; hotel?: string; meals?: string; transport?: string; activities?: string }>;
  inclusions: string[];
  exclusions: string[];
  pdfUrl: string;
};

function SharedItinerary() {
  const { token } = Route.useParams();
  const query = useQuery({
    queryKey: ["public-itinerary", token],
    queryFn: () => api.get<SharedItinerary>(`/public/itinerary/${encodeURIComponent(token)}`, { auth: false }),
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
          <h1 className="mt-2 text-2xl font-semibold">This itinerary is no longer available</h1>
          <p className="mt-2 text-sm text-muted-foreground">The link may have expired. Ask your travel desk for a new one.</p>
        </div>
      </div>
    );
  }
  const it = query.data;
  const money = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: it.currency || "INR", maximumFractionDigits: 0 }).format(v);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <Building2 className="h-6 w-6 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">{it.organization.name}</p>
          <h1 className="text-2xl font-semibold">Itinerary {it.reference}</h1>
        </div>
        <Pill tone="gray">{it.customer}</Pill>
      </div>

      <Card title="Trip details">
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {it.destination || "—"}</div>
          <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {it.startDate} – {it.endDate}</div>
          <div className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" /> {it.pax} traveller(s)</div>
          <div className="flex items-center gap-2">Duration: {it.duration || "—"}</div>
          <div className="flex items-center gap-2">Price: {money(it.price)}</div>
        </div>
      </Card>

      {Array.isArray(it.days) && it.days.length > 0 && (
        <Card title="Day-wise plan" className="mt-4">
          <div className="space-y-3">
            {it.days.map((d, i) => (
              <div key={i} className="rounded-[10px] border border-border/50 p-3">
                <p className="font-semibold">Day {i + 1}: {d.title || "Travel plan"}</p>
                {d.desc && <p className="mt-1 text-sm text-muted-foreground">{d.desc}</p>}
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {d.hotel && <span>Stay: {d.hotel}</span>}
                  {d.meals && <span>Meals: {d.meals}</span>}
                  {d.transport && <span>Transport: {d.transport}</span>}
                </div>
                {d.activities && <p className="mt-2 text-sm">{d.activities}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {Array.isArray(it.inclusions) && it.inclusions.length > 0 && (
        <Card title="Inclusions" className="mt-4">
          <ul className="list-disc pl-5 text-sm space-y-1">
            {it.inclusions.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <a href={it.pdfUrl.startsWith("http") ? it.pdfUrl : `${(import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/api\/v1\/?$/, "") || ""}${it.pdfUrl}`} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          <Download className="h-4 w-4" /> Download PDF
        </a>
        {it.organization.supportEmail && (
          <a href={`mailto:${it.organization.supportEmail}`} className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted">
            Contact {it.organization.name}
          </a>
        )}
      </div>
    </div>
  );
}
