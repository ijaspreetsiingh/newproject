import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Download,
  Building2,
  MapPin,
  Calendar,
  Receipt,
  CheckCircle2,
  XCircle,
  MessageSquare,
  AlertTriangle,
  Star,
} from "lucide-react";

import { api } from "@/lib/api/client";
import { useRespondPublicQuote } from "@/lib/api/hooks";
import type { QuoteOptionDto, QuotePricedLineDto } from "@/lib/api/types";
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
  expired: boolean;
  pdfUrl: string;
  lineItems: QuotePricedLineDto[] | null;
  options: QuoteOptionDto[];
  totals: {
    taxable: number;
    gst: number;
    cgst: number;
    sgst: number;
    igst: number;
    tcs: number;
    total: number;
  } | null;
  acceptedOptionId: string | null;
  acceptedAt: string | null;
  customerDecisionNote: string;
  customerDecision?: {
    decision?: string;
    optionName?: string | null;
    comment?: string;
    at?: string;
  } | null;
  customerComments?: Array<{ comment: string; at: string }>;
  canRespond: boolean;
};

function lineWarnings(line: QuotePricedLineDto): string[] {
  if (line.warnings?.length) return line.warnings;
  const metaWarnings = line.meta?.["warnings"];
  return Array.isArray(metaWarnings) ? metaWarnings.map(String) : [];
}

function SharedQuote() {
  const { token } = Route.useParams();
  const queryClient = useQueryClient();
  const respond = useRespondPublicQuote();
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [comment, setComment] = useState("");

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
  const money = (v: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: q.currency || "INR",
      maximumFractionDigits: 0,
    }).format(v);

  const options = q.options ?? [];
  const chosenOption =
    options.find((o) => o.id === selectedOptionId) ??
    options.find((o) => o.id === q.acceptedOptionId) ??
    options.find((o) => o.isRecommended) ??
    null;
  const lines = chosenOption
    ? chosenOption.lines.filter((l) => l.kind === "item")
    : (q.lineItems ?? []).filter((l) => l.kind === "item");
  const activeTotal = chosenOption ? chosenOption.total : (q.totals?.total ?? q.amount);
  const acceptedOption = options.find((o) => o.id === q.acceptedOptionId);

  const submit = async (decision: "accept" | "decline" | "comment") => {
    if (decision !== "comment" && options.length > 1 && !chosenOption) {
      toast.error("Choose one of the quoted options first");
      return;
    }
    if (decision === "comment" && !comment.trim()) {
      toast.error("Write a comment before sending");
      return;
    }
    if (decision === "accept" && !window.confirm(`Accept this quotation for ${money(activeTotal)}?`)) {
      return;
    }
    try {
      const result = await respond.mutateAsync({
        token,
        decision,
        optionId: chosenOption?.id ?? null,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      toast.success(
        decision === "accept"
          ? `Quotation accepted${result.optionName ? ` (${result.optionName})` : ""}`
          : decision === "decline"
            ? "Quotation declined"
            : "Comment sent to the travel desk",
      );
      setComment("");
      await queryClient.invalidateQueries({ queryKey: ["public-quote", token] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your response");
    }
  };

  const pdfHref = q.pdfUrl.startsWith("http")
    ? q.pdfUrl
    : `${(import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/api\/v1\/?$/, "") || ""}${q.pdfUrl}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <Building2 className="h-6 w-6 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">{q.organization.name}</p>
          <h1 className="text-2xl font-semibold">Quotation {q.reference}</h1>
        </div>
        <Pill tone={q.status === "Accepted" ? "green" : q.status === "Declined" || q.status === "Rejected" ? "red" : "gray"}>
          {q.status}
        </Pill>
      </div>

      <Card title="Trip details">
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {q.destination || "—"}</div>
          <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {q.date || "—"}</div>
          <div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-muted-foreground" /> {money(activeTotal)}</div>
          {q.validUntil && <div className="flex items-center gap-2">Valid until {q.validUntil}</div>}
        </div>
        {q.customer && <p className="mt-3 text-sm text-muted-foreground">Prepared for {q.customer}</p>}
      </Card>

      {q.status === "Accepted" && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              Accepted{acceptedOption ? ` — ${acceptedOption.name}` : ""}
            </p>
            {(q.acceptedAt || q.customerDecisionNote) && (
              <p className="mt-1 text-emerald-800">
                {q.acceptedAt ? new Date(q.acceptedAt).toLocaleString("en-IN") : ""}
                {q.customerDecisionNote ? ` · ${q.customerDecisionNote}` : ""}
              </p>
            )}
          </div>
        </div>
      )}
      {(q.status === "Declined" || q.status === "Rejected") && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Declined</p>
            {q.customerDecisionNote && <p className="mt-1 text-red-800">{q.customerDecisionNote}</p>}
          </div>
        </div>
      )}
      {q.expired && q.canRespond && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>This quotation has passed its validity date. Ask the travel desk for a revised quote.</p>
        </div>
      )}

      {options.length > 0 && (
        <Card title="Choose an option" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {options.map((option) => {
              const selected = chosenOption?.id === option.id;
              const isAccepted = q.acceptedOptionId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedOptionId(option.id)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{option.name}</span>
                    {option.isRecommended && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        <Star className="h-3 w-3" /> Recommended
                      </span>
                    )}
                  </div>
                  {option.description && <p className="mt-1 text-xs text-muted-foreground">{option.description}</p>}
                  <p className="mt-2 text-lg font-bold">{money(option.total)}</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {option.lines.filter((l) => l.kind === "item").map((line, index) => (
                      <li key={index}>{line.quantity > 1 ? `${line.quantity} × ` : ""}{line.description}</li>
                    ))}
                  </ul>
                  {isAccepted && (
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accepted
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {lines.length > 0 && (
        <Card title={chosenOption ? `Line items — ${chosenOption.name}` : "Line items"} className="mt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Description</th>
                  <th className="py-2 pr-3 text-right font-semibold">Qty</th>
                  <th className="py-2 pr-3 text-right font-semibold">Rate</th>
                  <th className="py-2 pr-3 text-right font-semibold">GST</th>
                  <th className="py-2 pr-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => {
                  const warnings = lineWarnings(line);
                  return (
                    <tr key={index} className="border-t align-top">
                      <td className="py-2 pr-3">
                        <p>{line.description}</p>
                        {warnings.length > 0 && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-700">
                            <AlertTriangle className="h-3 w-3" /> {warnings.join("; ")}
                          </p>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right">{line.quantity}</td>
                      <td className="py-2 pr-3 text-right">{money(line.rate)}</td>
                      <td className="py-2 pr-3 text-right">{line.taxRate}%</td>
                      <td className="py-2 pr-3 text-right font-medium">
                        {money(line.totalAmount ?? line.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {chosenOption ? (
            <div className="mt-3 space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Taxable value</span><span>{money(chosenOption.taxableTotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">GST</span><span>{money(chosenOption.gstTotal)}</span></div>
              {chosenOption.tcsTotal > 0 && (
                <div className="flex justify-between"><span className="text-muted-foreground">TCS</span><span>{money(chosenOption.tcsTotal)}</span></div>
              )}
              <div className="flex justify-between border-t pt-1 text-base font-bold"><span>Total</span><span>{money(chosenOption.total)}</span></div>
            </div>
          ) : q.totals ? (
            <div className="mt-3 space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Taxable value</span><span>{money(q.totals.taxable)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">GST</span><span>{money(q.totals.gst)}</span></div>
              {q.totals.tcs > 0 && (
                <div className="flex justify-between"><span className="text-muted-foreground">TCS</span><span>{money(q.totals.tcs)}</span></div>
              )}
              <div className="flex justify-between border-t pt-1 text-base font-bold"><span>Total</span><span>{money(q.totals.total)}</span></div>
            </div>
          ) : null}
        </Card>
      )}

      {lines.length === 0 && q.items && (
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

      {q.canRespond && (
        <Card title="Your response" className="mt-4">
          <label className="text-sm font-medium" htmlFor="quote-comment">Message for the travel desk (optional)</label>
          <textarea
            id="quote-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Ask a question, request a change, or add a note with your decision…"
            className="mt-2 min-h-[90px] w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={respond.isPending || q.expired}
              onClick={() => void submit("accept")}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> Accept quotation
            </button>
            <button
              type="button"
              disabled={respond.isPending || q.expired}
              onClick={() => void submit("decline")}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" /> Decline
            </button>
            <button
              type="button"
              disabled={respond.isPending || !comment.trim()}
              onClick={() => void submit("comment")}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              <MessageSquare className="h-4 w-4" /> Send message
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Accepting locks the price and exchange rate for this quotation.
          </p>
        </Card>
      )}

      {(q.customerComments ?? []).length > 0 && (
        <Card title="Messages" className="mt-4">
          <div className="space-y-2">
            {(q.customerComments ?? []).map((entry, index) => (
              <div key={index} className="rounded-lg border bg-muted/20 p-3 text-sm">
                <p>{entry.comment}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {entry.at ? new Date(entry.at).toLocaleString("en-IN") : ""}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <a href={pdfHref} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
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
