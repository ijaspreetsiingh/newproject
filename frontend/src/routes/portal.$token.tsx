import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Download, Building2, MapPin, Calendar, Receipt, FileText, CreditCard } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api/client";
import { Card, PageHeader, Pill, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/portal/$token")({
  head: () => meta("Customer portal", "Your trip, invoices and documents."),
  component: CustomerPortal,
});

type Invoice = {
  id: string;
  reference: string;
  amount: number;
  paid: number;
  balance: number;
  status: string;
  dueDate: string | null;
  paymentLink: string | null;
};

type Voucher = {
  id: string;
  type: string;
  supplierName: string;
  checkIn: string | null;
  checkOut: string | null;
  reference: string;
  downloadUrl: string;
};

type Portal = {
  id: string;
  reference: string;
  customerName: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  currency: string;
  invoices: Invoice[];
  vouchers: Voucher[];
};

function money(v: number, code: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: code || "INR", maximumFractionDigits: 0 }).format(v);
}

function CustomerPortal() {
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const [paying, setPaying] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["portal", token],
    queryFn: () => api.get<Portal>(`/portal/${encodeURIComponent(token)}`, { auth: false }),
    retry: false,
  });

  const payMutation = useMutation({
    mutationFn: (invoiceId: string) =>
      api.post<{ paymentLink: string | null; message: string | null }>(`/portal/${encodeURIComponent(token)}/pay`, { invoiceId }, { auth: false }),
    onSuccess: (data) => {
      if (data.paymentLink) {
        window.location.href = data.paymentLink;
      } else if (data.message) {
        toast.message(data.message);
      }
      qc.invalidateQueries({ queryKey: ["portal", token] });
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  if (query.isLoading) {
    return <div className="grid min-h-screen place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }
  if (query.isError || !query.data) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Expired</p>
          <h1 className="mt-2 text-2xl font-semibold">This portal link is no longer valid</h1>
          <p className="mt-2 text-sm text-muted-foreground">Ask your travel company for a fresh link.</p>
        </div>
      </div>
    );
  }
  const p = query.data;
  const code = p.currency || "INR";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <Building2 className="h-6 w-6 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">{p.customerName}</p>
          <h1 className="text-2xl font-semibold">Trip {p.reference}</h1>
        </div>
        <Pill tone="gray">{p.status}</Pill>
      </div>

      <Card title="Trip details">
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {p.destination || "—"}</div>
          <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {p.departureDate || "—"}{p.returnDate ? ` → ${p.returnDate}` : ""}</div>
          <div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-muted-foreground" /> Total {money(p.totalAmount, code)}</div>
          <div className="flex items-center gap-2">Paid {money(p.paidAmount, code)}</div>
        </div>
      </Card>

      {p.invoices.length > 0 && (
        <Card title="Invoices" className="mt-4">
          <div className="space-y-3">
            {p.invoices.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{inv.reference}</p>
                  <p className="text-xs text-muted-foreground">Due {inv.dueDate || "—"} · {inv.status}</p>
                </div>
                <div className="text-right text-sm">
                  <p>{money(inv.amount, code)}</p>
                  <p className="text-xs text-muted-foreground">Balance {money(inv.balance, code)}</p>
                </div>
                {inv.balance > 0 && (
                  <button
                    onClick={() => { setPaying(inv.id); payMutation.mutate(inv.id); }}
                    disabled={payMutation.isPending && paying === inv.id}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                  >
                    <CreditCard className="h-3.5 w-3.5" /> {payMutation.isPending && paying === inv.id ? "Opening…" : "Pay now"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {p.vouchers.length > 0 && (
        <Card title="Documents" className="mt-4">
          <div className="space-y-2">
            {p.vouchers.map((v) => (
              <a
                key={v.id}
                href={v.downloadUrl.startsWith("http") ? v.downloadUrl : `${(import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/api\/v1\/?$/, "") || ""}${v.downloadUrl}`}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm hover:bg-muted"
              >
                <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /> {v.reference || v.type}</span>
                <Download className="h-4 w-4" />
              </a>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}