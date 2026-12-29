import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, Empty, Pill, StatusPill, TabBar } from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { ModuleRecordsWorkspace } from "@/features/modules/module-records";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

type RefundRow = {
  id: string;
  reference: string;
  customerName: string;
  bookingReference?: string;
  reason?: string;
  amount: number;
  currency?: string;
  status: string;
  createdAt: string;
};

type KbRow = {
  id: string;
  title: string;
  category: string;
  content: string;
  tags?: string[];
  status: string;
};

type FeedbackRow = {
  id: string;
  customerName: string;
  customerEmail?: string;
  rating?: number;
  category?: string;
  comments?: string;
  tripReference?: string;
  createdAt: string;
};

type SupportTab = "Refunds" | "Knowledge Base" | "Feedback" | "Support Records";

export function SupportWorkspace() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<SupportTab>("Refunds");

  const refundsQuery = useQuery({
    queryKey: ["support", "refunds"],
    queryFn: () => api.get<RefundRow[]>("/ext/support/refunds"),
  });
  const kbQuery = useQuery({
    queryKey: ["support", "kb"],
    queryFn: () => api.get<KbRow[]>("/ext/support/kb"),
  });
  const feedbackQuery = useQuery({
    queryKey: ["support", "feedback"],
    queryFn: () => api.get<FeedbackRow[]>("/ext/support/feedback"),
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["support"] });

  const createRefund = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/ext/support/refunds", payload),
    onSuccess: () => {
      toast.success("Refund request created");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const decideRefund = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" | "escalate" }) =>
      api.post(`/ext/support/refunds/${id}/decision`, { action, note: "" }),
    onSuccess: () => {
      toast.success("Refund decision recorded");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const createKb = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/ext/support/kb", payload),
    onSuccess: () => {
      toast.success("Knowledge base article created");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const updateKb = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/ext/support/kb/${id}`, { status }),
    onSuccess: () => {
      toast.success("Article updated");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const createFeedback = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/ext/support/feedback", payload),
    onSuccess: () => {
      toast.success("Feedback recorded");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const [refundDraft, setRefundDraft] = useState({
    customerName: "",
    customerEmail: "",
    bookingReference: "",
    reason: "",
    refundAmount: "",
    currency: "INR",
  });
  const [kbDraft, setKbDraft] = useState({
    title: "",
    category: "General",
    content: "",
    tags: "",
    status: "Published",
  });
  const [feedbackDraft, setFeedbackDraft] = useState({
    customerName: "",
    customerEmail: "",
    rating: "5",
    category: "Service",
    comments: "",
    tripReference: "",
  });

  const refunds = refundsQuery.data ?? [];
  const kb = kbQuery.data ?? [];
  const feedback = feedbackQuery.data ?? [];

  return (
    <div className="space-y-4">
      <TabBar
        tabs={["Refunds", "Knowledge Base", "Feedback", "Support Records"]}
        value={tab}
        onChange={(next) => setTab(next as SupportTab)}
      />

      {tab === "Refunds" && (
        <div className="space-y-4">
          <Card title="New refund request">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input className={inputCls} placeholder="Customer name *" value={refundDraft.customerName} onChange={(e) => setRefundDraft({ ...refundDraft, customerName: e.target.value })} />
              <input className={inputCls} placeholder="Email" value={refundDraft.customerEmail} onChange={(e) => setRefundDraft({ ...refundDraft, customerEmail: e.target.value })} />
              <input className={inputCls} placeholder="Booking reference" value={refundDraft.bookingReference} onChange={(e) => setRefundDraft({ ...refundDraft, bookingReference: e.target.value })} />
              <input className={inputCls} placeholder="Reason *" value={refundDraft.reason} onChange={(e) => setRefundDraft({ ...refundDraft, reason: e.target.value })} />
              <input className={inputCls} type="number" min={0} placeholder="Refund amount" value={refundDraft.refundAmount} onChange={(e) => setRefundDraft({ ...refundDraft, refundAmount: e.target.value })} />
              <Button
                size="sm"
                disabled={createRefund.isPending}
                onClick={() => {
                  if (!refundDraft.customerName.trim() || !refundDraft.reason.trim()) { toast.error("Customer name and reason are required"); return; }
                  createRefund.mutate(
                    {
                      customerName: refundDraft.customerName,
                      customerEmail: refundDraft.customerEmail || undefined,
                      bookingReference: refundDraft.bookingReference || undefined,
                      reason: refundDraft.reason,
                      refundAmount: Number(refundDraft.refundAmount) || 0,
                      currency: refundDraft.currency,
                    },
                    { onSuccess: () => setRefundDraft({ customerName: "", customerEmail: "", bookingReference: "", reason: "", refundAmount: "", currency: "INR" }) },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Create request
              </Button>
            </div>
          </Card>
          <Card title={`Refund requests (${refunds.length})`} className="[&>div]:p-0">
            {refundsQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading refunds...</p> : null}
            {!refundsQuery.isLoading && refunds.length === 0 ? <Empty text="No refund requests yet." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5">Request</th>
                      <th className="px-4 py-2.5">Customer / booking</th>
                      <th className="px-4 py-2.5">Amount</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refunds.map((r) => (
                      <tr key={r.id} className="border-b last:border-0">
                        <td className="px-4 py-2.5"><p className="font-mono text-xs">{r.reference}</p><p className="text-xs text-muted-foreground">{r.reason || "-"}</p></td>
                        <td className="px-4 py-2.5"><p className="font-medium">{r.customerName}</p><p className="text-xs text-muted-foreground">{r.bookingReference || "-"}</p></td>
                        <td className="px-4 py-2.5">{r.currency || "INR"} {Number(r.amount ?? 0).toLocaleString("en-IN")}</td>
                        <td className="px-4 py-2.5"><StatusPill v={r.status} /></td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {!["Processed", "Rejected"].includes(r.status) ? (
                              <>
                                <Button size="sm" variant="outline" onClick={() => decideRefund.mutate({ id: r.id, action: "approve" })}>Approve</Button>
                                <Button size="sm" variant="ghost" onClick={() => decideRefund.mutate({ id: r.id, action: "escalate" })}>Escalate</Button>
                                <Button size="sm" variant="ghost" onClick={() => decideRefund.mutate({ id: r.id, action: "reject" })}>Reject</Button>
                              </>
                            ) : <span className="text-xs text-muted-foreground">Closed</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "Knowledge Base" && (
        <div className="space-y-4">
          <Card title="New article">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input className={inputCls} placeholder="Title *" value={kbDraft.title} onChange={(e) => setKbDraft({ ...kbDraft, title: e.target.value })} />
              <input className={inputCls} placeholder="Category" value={kbDraft.category} onChange={(e) => setKbDraft({ ...kbDraft, category: e.target.value })} />
              <input className={inputCls + " lg:col-span-2"} placeholder="Tags (comma separated)" value={kbDraft.tags} onChange={(e) => setKbDraft({ ...kbDraft, tags: e.target.value })} />
              <select className={inputCls} value={kbDraft.status} onChange={(e) => setKbDraft({ ...kbDraft, status: e.target.value })}>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
              <Button
                size="sm"
                disabled={createKb.isPending}
                onClick={() => {
                  if (!kbDraft.title.trim() || !kbDraft.content.trim()) { toast.error("Title and content are required"); return; }
                  createKb.mutate(
                    {
                      title: kbDraft.title,
                      category: kbDraft.category || "General",
                      content: kbDraft.content,
                      tags: kbDraft.tags.split(",").map((s) => s.trim()).filter(Boolean),
                      status: kbDraft.status,
                    },
                    { onSuccess: () => setKbDraft({ title: "", category: "General", content: "", tags: "", status: "Published" }) },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Publish article
              </Button>
              <textarea className={inputCls + " min-h-[72px] py-2 lg:col-span-6"} placeholder="Article content *" value={kbDraft.content} onChange={(e) => setKbDraft({ ...kbDraft, content: e.target.value })} />
            </div>
          </Card>
          <div className="grid gap-3 lg:grid-cols-2">
            {kbQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading knowledge base...</p> : null}
            {!kbQuery.isLoading && kb.length === 0 ? <Empty text="No knowledge base articles yet." /> : null}
            {kb.map((a) => (
              <Card key={a.id} title={a.title}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Pill tone="blue">{a.category || "General"}</Pill>
                  <StatusPill v={a.status} />
                  {(a.tags ?? []).map((tag) => <Pill key={tag} tone="gray">{tag}</Pill>)}
                </div>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{a.content}</p>
                <div className="mt-3">
                  <Button size="sm" variant="outline" onClick={() => updateKb.mutate({ id: a.id, status: a.status === "Published" ? "Draft" : "Published" })}>
                    {a.status === "Published" ? "Move to draft" : "Publish"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "Feedback" && (
        <div className="space-y-4">
          <Card title="Record customer feedback">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input className={inputCls} placeholder="Customer name *" value={feedbackDraft.customerName} onChange={(e) => setFeedbackDraft({ ...feedbackDraft, customerName: e.target.value })} />
              <input className={inputCls} placeholder="Email" value={feedbackDraft.customerEmail} onChange={(e) => setFeedbackDraft({ ...feedbackDraft, customerEmail: e.target.value })} />
              <select className={inputCls} value={feedbackDraft.rating} onChange={(e) => setFeedbackDraft({ ...feedbackDraft, rating: e.target.value })}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={String(n)}>{n} star{n > 1 ? "s" : ""}</option>)}
              </select>
              <select className={inputCls} value={feedbackDraft.category} onChange={(e) => setFeedbackDraft({ ...feedbackDraft, category: e.target.value })}>
                {["Service", "Booking experience", "Trip quality", "Value for money", "Support", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input className={inputCls} placeholder="Trip reference" value={feedbackDraft.tripReference} onChange={(e) => setFeedbackDraft({ ...feedbackDraft, tripReference: e.target.value })} />
              <Button
                size="sm"
                disabled={createFeedback.isPending}
                onClick={() => {
                  if (!feedbackDraft.customerName.trim()) { toast.error("Customer name is required"); return; }
                  createFeedback.mutate(
                    {
                      customerName: feedbackDraft.customerName,
                      customerEmail: feedbackDraft.customerEmail || undefined,
                      rating: Number(feedbackDraft.rating) || 5,
                      category: feedbackDraft.category,
                      comments: feedbackDraft.comments,
                      tripReference: feedbackDraft.tripReference || undefined,
                    },
                    { onSuccess: () => setFeedbackDraft({ customerName: "", customerEmail: "", rating: "5", category: "Service", comments: "", tripReference: "" }) },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Save feedback
              </Button>
              <textarea className={inputCls + " min-h-[72px] py-2 lg:col-span-6"} placeholder="Comments" value={feedbackDraft.comments} onChange={(e) => setFeedbackDraft({ ...feedbackDraft, comments: e.target.value })} />
            </div>
          </Card>
          <Card title={`Customer feedback (${feedback.length})`} className="[&>div]:p-0">
            {feedbackQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading feedback...</p> : null}
            {!feedbackQuery.isLoading && feedback.length === 0 ? <Empty text="No customer feedback recorded yet." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5">Customer</th>
                      <th className="px-4 py-2.5">Rating</th>
                      <th className="px-4 py-2.5">Category / trip</th>
                      <th className="px-4 py-2.5">Comments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedback.map((f) => (
                      <tr key={f.id} className="border-b last:border-0">
                        <td className="px-4 py-2.5"><p className="font-medium">{f.customerName}</p><p className="text-xs text-muted-foreground">{f.customerEmail || "-"}</p></td>
                        <td className="px-4 py-2.5"><Pill tone={(f.rating ?? 0) >= 4 ? "green" : "orange"}>{f.rating ?? 0} / 5</Pill></td>
                        <td className="px-4 py-2.5 text-xs"><p>{f.category || "-"}</p><p className="text-muted-foreground">{f.tripReference || "-"}</p></td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">{f.comments || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "Support Records" && <ModuleRecordsWorkspace moduleId="support" embedded />}
    </div>
  );
}
