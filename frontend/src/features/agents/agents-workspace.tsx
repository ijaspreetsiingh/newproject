import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, Empty, Pill, Stat, Stats, StatusPill, TabBar } from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { ModuleRecordsWorkspace } from "@/features/modules/module-records";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

type AgentAccountDto = {
  id: string;
  recordId: string;
  agencyName: string;
  contactName: string;
  creditLimit: number;
  creditUsed: number;
  creditAvailable: number;
  creditUsedPercent: number;
  creditDays: number;
  commissionType: string;
  commissionRate: number;
  kycStatus: string;
  kycNotes: string;
  panNumber: string;
  gstin: string;
  contractFrom: string;
  contractTo: string;
  status: string;
  notes: string;
};

type AgentListItem = {
  recordId: string;
  reference: string;
  name: string;
  city: string;
  recordStatus: string;
  account: AgentAccountDto | null;
  commission: { accrued: number; approved: number; paid: number };
};

type AgentsResponse = {
  items: AgentListItem[];
  totals: {
    agents: number;
    creditExtended: number;
    creditUsed: number;
    commissionOwed: number;
    kycPending: number;
  };
};

type CommissionRow = {
  id: string;
  bookingReference: string;
  description: string;
  saleAmount: number;
  rate: number;
  commissionType: string;
  amount: number;
  currency: string;
  status: string;
  paidOn: string | null;
  createdAt: string;
};

type AgentDetailResponse = {
  agent: { id: string; reference: string; name: string; status: string; email: string; phone: string };
  account: AgentAccountDto;
  commissions: CommissionRow[];
  summary: { accrued: number; approved: number; paid: number };
};

type KycRow = {
  id: string;
  agentId: string;
  documentType: string;
  documentNumber: string;
  fileName: string;
  fileUrl: string;
  status: string;
  notes: string;
};

type SubAgentRow = {
  id: string;
  name: string;
  subAgentName: string;
  subAgentEmail: string;
  subAgentPhone: string;
  commissionShare: number;
  parentAgentId: string;
  status: string;
};

type CreditFacility = {
  configured: boolean;
  agentId?: string;
  agentName?: string;
  limit?: number;
  creditUsed?: number;
  currency?: string;
  terms?: string;
  status?: string;
};

type AgentTab = "Agent Accounts" | "Agent Records";
type AgentSubTab = "Terms & Ledger" | "KYC & Credit" | "Sub-agents";

export function AgentsWorkspace() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<AgentTab>("Agent Accounts");
  const [selectedId, setSelectedId] = useState("");
  const [subTab, setSubTab] = useState<AgentSubTab>("Terms & Ledger");

  const agentsQuery = useQuery({
    queryKey: ["agents", "list"],
    queryFn: () => api.get<AgentsResponse>("/agents"),
  });
  const agents = agentsQuery.data?.items ?? [];
  const totals = agentsQuery.data?.totals;

  const detailQuery = useQuery({
    queryKey: ["agents", selectedId, "detail"],
    queryFn: () => api.get<AgentDetailResponse>(`/agents/${selectedId}`),
    enabled: Boolean(selectedId),
  });
  const kycQuery = useQuery({
    queryKey: ["agents", selectedId, "kyc"],
    queryFn: () => api.get<KycRow[]>(`/ext/agents/${selectedId}/kyc`),
    enabled: Boolean(selectedId) && subTab === "KYC & Credit",
  });
  const creditQuery = useQuery({
    queryKey: ["agents", selectedId, "credit"],
    queryFn: () => api.get<CreditFacility>(`/ext/agents/${selectedId}/credit`),
    enabled: Boolean(selectedId) && subTab === "KYC & Credit",
  });
  const subAgentsQuery = useQuery({
    queryKey: ["agents", selectedId, "sub-agents"],
    queryFn: () => api.get<SubAgentRow[]>(`/ext/agents/${selectedId}/sub-agents`),
    enabled: Boolean(selectedId) && subTab === "Sub-agents",
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["agents"] });
  };

  const saveTerms = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.patch(`/agents/${selectedId}`, payload),
    onSuccess: () => {
      toast.success("Agent terms saved");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const charge = useMutation({
    mutationFn: (payload: { amount: number; bookingReference?: string | undefined }) =>
      api.post(`/agents/${selectedId}/charge`, payload),
    onSuccess: () => {
      toast.success("Amount charged to agent credit");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const settle = useMutation({
    mutationFn: (amount: number) => api.post(`/agents/${selectedId}/settle`, { amount }),
    onSuccess: () => {
      toast.success("Payment recorded");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const createCommission = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post(`/agents/${selectedId}/commissions`, payload),
    onSuccess: () => {
      toast.success("Commission booked");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const updateCommission = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/agents/commissions/${id}`, { status }),
    onSuccess: () => {
      toast.success("Commission updated");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const deleteCommission = useMutation({
    mutationFn: (id: string) => api.delete(`/agents/commissions/${id}`),
    onSuccess: () => {
      toast.success("Commission deleted");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const addKyc = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/ext/agents/kyc", payload),
    onSuccess: () => {
      toast.success("KYC document submitted");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const updateKyc = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/ext/agents/kyc/${id}`, { status }),
    onSuccess: () => {
      toast.success("KYC document updated");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const saveCreditFacility = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/ext/agents/credit", payload),
    onSuccess: () => {
      toast.success("Credit facility saved");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const addSubAgent = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/ext/agents/sub-agents", payload),
    onSuccess: () => {
      toast.success("Sub-agent added");
      void qc.invalidateQueries({ queryKey: ["agents", selectedId, "sub-agents"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const account = detailQuery.data?.account;
  const [terms, setTerms] = useState({
    agencyName: "",
    contactName: "",
    creditLimit: "0",
    creditDays: "0",
    commissionType: "percent",
    commissionRate: "0",
    kycStatus: "pending",
    panNumber: "",
    gstin: "",
    status: "Active",
    notes: "",
  });
  useEffect(() => {
    if (!account) return;
    setTerms({
      agencyName: account.agencyName,
      contactName: account.contactName,
      creditLimit: String(account.creditLimit),
      creditDays: String(account.creditDays),
      commissionType: account.commissionType,
      commissionRate: String(account.commissionRate),
      kycStatus: account.kycStatus,
      panNumber: account.panNumber,
      gstin: account.gstin,
      status: account.status,
      notes: account.notes,
    });
  }, [account]);

  const [chargeDraft, setChargeDraft] = useState({ amount: "", bookingReference: "" });
  const [settleAmount, setSettleAmount] = useState("");
  const [commissionDraft, setCommissionDraft] = useState({
    saleAmount: "",
    rate: "",
    bookingReference: "",
    description: "",
  });
  const [kycDraft, setKycDraft] = useState({
    documentType: "PAN card",
    documentNumber: "",
    fileName: "",
    fileUrl: "",
  });
  const [creditDraft, setCreditDraft] = useState({
    creditLimit: "0",
    creditUsed: "0",
    currency: "INR",
    terms: "Net 30",
    status: "Active",
  });
  useEffect(() => {
    const facility = creditQuery.data;
    if (!facility || !facility.configured) return;
    setCreditDraft({
      creditLimit: String(facility.limit ?? 0),
      creditUsed: String(facility.creditUsed ?? 0),
      currency: facility.currency || "INR",
      terms: facility.terms || "Net 30",
      status: facility.status || "Active",
    });
  }, [creditQuery.data]);
  const [subAgentDraft, setSubAgentDraft] = useState({
    subAgentName: "",
    subAgentEmail: "",
    subAgentPhone: "",
    commissionShare: "10",
  });

  const selectedAgent = agents.find((a) => a.recordId === selectedId);
  const detail = detailQuery.data;

  return (
    <div className="space-y-4">
      <Stats>
        <Stat label="Agents" value={totals?.agents ?? 0} sub="B2B partners" tone="blue" />
        <Stat label="Credit extended" value={`Rs ${(totals?.creditExtended ?? 0).toLocaleString("en-IN")}`} sub={`Rs ${(totals?.creditUsed ?? 0).toLocaleString("en-IN")} used`} tone="violet" />
        <Stat label="Commission owed" value={`Rs ${(totals?.commissionOwed ?? 0).toLocaleString("en-IN")}`} sub="Accrued + approved" tone="orange" />
        <Stat label="KYC pending" value={totals?.kycPending ?? 0} sub="Needs verification" tone={(totals?.kycPending ?? 0) > 0 ? "red" : "green"} />
      </Stats>

      <TabBar tabs={["Agent Accounts", "Agent Records"]} value={tab} onChange={(next) => setTab(next as AgentTab)} />

      {tab === "Agent Accounts" && (
        <>
          <Card title="Agent accounts" className="[&>div]:p-0">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-sm text-muted-foreground">Select an agent to manage credit, commissions, KYC and sub-agents.</p>
              <Button variant="outline" size="sm" onClick={refresh}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
            </div>
            {agentsQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading agents...</p> : null}
            {!agentsQuery.isLoading && agents.length === 0 ? (
              <Empty text="No agent records yet. Create agents in the Agent Records tab first." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5">Agent</th>
                      <th className="px-4 py-2.5">KYC</th>
                      <th className="px-4 py-2.5">Credit limit</th>
                      <th className="px-4 py-2.5">Credit used</th>
                      <th className="px-4 py-2.5">Commission pending</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((agent) => (
                      <tr
                        key={agent.recordId}
                        onClick={() => setSelectedId(agent.recordId)}
                        className={`cursor-pointer border-b last:border-0 hover:bg-muted/30 ${selectedId === agent.recordId ? "bg-primary/5" : ""}`}
                      >
                        <td className="px-4 py-2.5"><p className="font-medium">{agent.name}</p><p className="text-xs text-muted-foreground">{agent.reference} {agent.city ? `- ${agent.city}` : ""}</p></td>
                        <td className="px-4 py-2.5"><StatusPill v={agent.account?.kycStatus ?? "pending"} /></td>
                        <td className="px-4 py-2.5">{agent.account ? `Rs ${agent.account.creditLimit.toLocaleString("en-IN")}` : "-"}</td>
                        <td className="px-4 py-2.5">{agent.account ? `Rs ${agent.account.creditUsed.toLocaleString("en-IN")}` : "-"}</td>
                        <td className="px-4 py-2.5">Rs {(agent.commission.accrued + agent.commission.approved).toLocaleString("en-IN")}</td>
                        <td className="px-4 py-2.5"><StatusPill v={agent.account?.status ?? agent.recordStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {selectedId && (
            <Card title={`Agent: ${selectedAgent?.name ?? "Agent"}`} className="space-y-4">
              {detailQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading agent account...</p> : null}
              {detail ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Pill tone="blue">{detail.agent.reference}</Pill>
                    <StatusPill v={detail.account.status} />
                    <StatusPill v={detail.account.kycStatus} />
                    <span>Credit: Rs {detail.account.creditAvailable.toLocaleString("en-IN")} available of Rs {detail.account.creditLimit.toLocaleString("en-IN")}</span>
                  </div>
                  <TabBar tabs={["Terms & Ledger", "KYC & Credit", "Sub-agents"]} value={subTab} onChange={(next) => setSubTab(next as AgentSubTab)} />

                  {subTab === "Terms & Ledger" && (
                    <div className="space-y-5">
                      <div>
                        <h4 className="mb-2 text-sm font-semibold">Account terms</h4>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <input className={inputCls} placeholder="Agency name" value={terms.agencyName} onChange={(e) => setTerms({ ...terms, agencyName: e.target.value })} />
                          <input className={inputCls} placeholder="Contact name" value={terms.contactName} onChange={(e) => setTerms({ ...terms, contactName: e.target.value })} />
                          <input className={inputCls} type="number" min={0} placeholder="Credit limit" value={terms.creditLimit} onChange={(e) => setTerms({ ...terms, creditLimit: e.target.value })} />
                          <input className={inputCls} type="number" min={0} placeholder="Credit days" value={terms.creditDays} onChange={(e) => setTerms({ ...terms, creditDays: e.target.value })} />
                          <select className={inputCls} value={terms.commissionType} onChange={(e) => setTerms({ ...terms, commissionType: e.target.value })}>
                            <option value="percent">Commission %</option>
                            <option value="fixed">Fixed commission</option>
                          </select>
                          <input className={inputCls} type="number" min={0} placeholder="Commission rate" value={terms.commissionRate} onChange={(e) => setTerms({ ...terms, commissionRate: e.target.value })} />
                          <select className={inputCls} value={terms.kycStatus} onChange={(e) => setTerms({ ...terms, kycStatus: e.target.value })}>
                            {["pending", "submitted", "verified", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <select className={inputCls} value={terms.status} onChange={(e) => setTerms({ ...terms, status: e.target.value })}>
                            {["Active", "Suspended", "Inactive"].map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <input className={inputCls} placeholder="PAN" value={terms.panNumber} onChange={(e) => setTerms({ ...terms, panNumber: e.target.value })} />
                          <input className={inputCls} placeholder="GSTIN" value={terms.gstin} onChange={(e) => setTerms({ ...terms, gstin: e.target.value })} />
                          <input className={inputCls + " lg:col-span-2"} placeholder="Notes" value={terms.notes} onChange={(e) => setTerms({ ...terms, notes: e.target.value })} />
                        </div>
                        <Button
                          size="sm"
                          className="mt-3"
                          disabled={saveTerms.isPending}
                          onClick={() =>
                            saveTerms.mutate({
                              ...terms,
                              creditLimit: Number(terms.creditLimit) || 0,
                              creditDays: Number(terms.creditDays) || 0,
                              commissionRate: Number(terms.commissionRate) || 0,
                            })
                          }
                        >
                          Save terms
                        </Button>
                      </div>

                      <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border p-3">
                          <h4 className="mb-2 text-sm font-semibold">Charge booking to credit</h4>
                          <div className="flex flex-wrap gap-2">
                            <input className={inputCls + " min-w-[120px] flex-1"} type="number" min={0} placeholder="Amount" value={chargeDraft.amount} onChange={(e) => setChargeDraft({ ...chargeDraft, amount: e.target.value })} />
                            <input className={inputCls + " min-w-[140px] flex-1"} placeholder="Booking ref" value={chargeDraft.bookingReference} onChange={(e) => setChargeDraft({ ...chargeDraft, bookingReference: e.target.value })} />
                            <Button
                              size="sm"
                              disabled={charge.isPending}
                              onClick={() => {
                                const amount = Number(chargeDraft.amount);
                                if (!amount || amount <= 0) { toast.error("Enter a valid amount"); return; }
                                charge.mutate({ amount, bookingReference: chargeDraft.bookingReference || undefined }, { onSuccess: () => setChargeDraft({ amount: "", bookingReference: "" }) });
                              }}
                            >
                              Charge
                            </Button>
                          </div>
                        </div>
                        <div className="rounded-xl border p-3">
                          <h4 className="mb-2 text-sm font-semibold">Record agent payment</h4>
                          <div className="flex flex-wrap gap-2">
                            <input className={inputCls + " min-w-[140px] flex-1"} type="number" min={0} placeholder="Amount received" value={settleAmount} onChange={(e) => setSettleAmount(e.target.value)} />
                            <Button
                              size="sm"
                              disabled={settle.isPending}
                              onClick={() => {
                                const amount = Number(settleAmount);
                                if (!amount || amount <= 0) { toast.error("Enter a valid amount"); return; }
                                settle.mutate(amount, { onSuccess: () => setSettleAmount("") });
                              }}
                            >
                              Settle
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="mb-2 text-sm font-semibold">Book commission</h4>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                          <input className={inputCls} type="number" min={0} placeholder="Sale amount" value={commissionDraft.saleAmount} onChange={(e) => setCommissionDraft({ ...commissionDraft, saleAmount: e.target.value })} />
                          <input className={inputCls} type="number" min={0} placeholder={`Rate (${detail.account.commissionType})`} value={commissionDraft.rate} onChange={(e) => setCommissionDraft({ ...commissionDraft, rate: e.target.value })} />
                          <input className={inputCls} placeholder="Booking ref" value={commissionDraft.bookingReference} onChange={(e) => setCommissionDraft({ ...commissionDraft, bookingReference: e.target.value })} />
                          <input className={inputCls} placeholder="Description" value={commissionDraft.description} onChange={(e) => setCommissionDraft({ ...commissionDraft, description: e.target.value })} />
                          <Button
                            size="sm"
                            disabled={createCommission.isPending}
                            onClick={() => {
                              const saleAmount = Number(commissionDraft.saleAmount);
                              if (!saleAmount || saleAmount < 0) { toast.error("Enter a valid sale amount"); return; }
                              createCommission.mutate(
                                {
                                  saleAmount,
                                  ...(commissionDraft.rate !== "" ? { rate: Number(commissionDraft.rate) } : {}),
                                  bookingReference: commissionDraft.bookingReference || undefined,
                                  description: commissionDraft.description || undefined,
                                },
                                { onSuccess: () => setCommissionDraft({ saleAmount: "", rate: "", bookingReference: "", description: "" }) },
                              );
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" /> Book
                          </Button>
                        </div>
                      </div>

                      <div>
                        <h4 className="mb-2 text-sm font-semibold">Commission ledger</h4>
                        {detail.commissions.length === 0 ? (
                          <Empty text="No commissions booked for this agent yet." />
                        ) : (
                          <div className="overflow-x-auto rounded-xl border">
                            <table className="w-full text-left text-sm">
                              <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                                <tr>
                                  <th className="px-3 py-2">Booking / Description</th>
                                  <th className="px-3 py-2">Sale</th>
                                  <th className="px-3 py-2">Rate</th>
                                  <th className="px-3 py-2">Commission</th>
                                  <th className="px-3 py-2">Status</th>
                                  <th className="px-3 py-2" />
                                </tr>
                              </thead>
                              <tbody>
                                {detail.commissions.map((c) => (
                                  <tr key={c.id} className="border-b last:border-0">
                                    <td className="px-3 py-2"><p className="font-medium">{c.bookingReference || "-"}</p><p className="text-xs text-muted-foreground">{c.description || c.createdAt.slice(0, 10)}</p></td>
                                    <td className="px-3 py-2">{c.saleAmount.toLocaleString("en-IN")}</td>
                                    <td className="px-3 py-2">{c.rate}{c.commissionType === "percent" ? "%" : ""}</td>
                                    <td className="px-3 py-2 font-semibold">{c.currency} {c.amount.toLocaleString("en-IN")}</td>
                                    <td className="px-3 py-2"><StatusPill v={c.status} /></td>
                                    <td className="px-3 py-2">
                                      <div className="flex items-center gap-1">
                                        {c.status === "Accrued" && <Button size="sm" variant="outline" onClick={() => updateCommission.mutate({ id: c.id, status: "Approved" })}>Approve</Button>}
                                        {(c.status === "Accrued" || c.status === "Approved") && <Button size="sm" variant="outline" onClick={() => updateCommission.mutate({ id: c.id, status: "Paid" })}>Mark paid</Button>}
                                        {c.status !== "Paid" && c.status !== "Cancelled" && <Button size="sm" variant="ghost" onClick={() => updateCommission.mutate({ id: c.id, status: "Cancelled" })}>Cancel</Button>}
                                        <Button size="sm" variant="ghost" onClick={() => { if (window.confirm("Delete this commission entry?")) deleteCommission.mutate(c.id); }}>
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {subTab === "KYC & Credit" && (
                    <div className="space-y-5">
                      <div>
                        <h4 className="mb-2 text-sm font-semibold">KYC documents</h4>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <select className={inputCls} value={kycDraft.documentType} onChange={(e) => setKycDraft({ ...kycDraft, documentType: e.target.value })}>
                            {["PAN card", "GST certificate", "Business registration", "ID proof", "Address proof", "Bank statement", "Other"].map((d) => <option key={d} value={d}>{d}</option>)}
                          </select>
                          <input className={inputCls} placeholder="Document number" value={kycDraft.documentNumber} onChange={(e) => setKycDraft({ ...kycDraft, documentNumber: e.target.value })} />
                          <input className={inputCls} placeholder="File name" value={kycDraft.fileName} onChange={(e) => setKycDraft({ ...kycDraft, fileName: e.target.value })} />
                          <input className={inputCls} placeholder="File URL" value={kycDraft.fileUrl} onChange={(e) => setKycDraft({ ...kycDraft, fileUrl: e.target.value })} />
                        </div>
                        <Button
                          size="sm"
                          className="mt-3"
                          disabled={addKyc.isPending}
                          onClick={() => {
                            addKyc.mutate(
                              { agentId: selectedId, ...kycDraft },
                              { onSuccess: () => setKycDraft({ documentType: "PAN card", documentNumber: "", fileName: "", fileUrl: "" }) },
                            );
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" /> Submit KYC document
                        </Button>
                        <div className="mt-3 space-y-2">
                          {(kycQuery.data ?? []).map((row) => (
                            <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
                              <div>
                                <p className="font-medium">{row.documentType} {row.documentNumber ? `- ${row.documentNumber}` : ""}</p>
                                <p className="text-xs text-muted-foreground">{row.fileName || row.fileUrl || "No file attached"}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <StatusPill v={row.status} />
                                {row.status !== "Verified" && <Button size="sm" variant="outline" onClick={() => updateKyc.mutate({ id: row.id, status: "Verified" })}>Verify</Button>}
                                {row.status !== "Rejected" && <Button size="sm" variant="ghost" onClick={() => updateKyc.mutate({ id: row.id, status: "Rejected" })}>Reject</Button>}
                              </div>
                            </div>
                          ))}
                          {!kycQuery.isLoading && (kycQuery.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No KYC documents submitted yet.</p> : null}
                        </div>
                      </div>

                      <div className="border-t pt-4">
                        <h4 className="mb-2 text-sm font-semibold">Credit facility record</h4>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                          <input className={inputCls} type="number" min={0} placeholder="Credit limit" value={creditDraft.creditLimit} onChange={(e) => setCreditDraft({ ...creditDraft, creditLimit: e.target.value })} />
                          <input className={inputCls} type="number" min={0} placeholder="Credit used" value={creditDraft.creditUsed} onChange={(e) => setCreditDraft({ ...creditDraft, creditUsed: e.target.value })} />
                          <input className={inputCls} placeholder="Currency" value={creditDraft.currency} onChange={(e) => setCreditDraft({ ...creditDraft, currency: e.target.value })} />
                          <input className={inputCls} placeholder="Terms" value={creditDraft.terms} onChange={(e) => setCreditDraft({ ...creditDraft, terms: e.target.value })} />
                          <select className={inputCls} value={creditDraft.status} onChange={(e) => setCreditDraft({ ...creditDraft, status: e.target.value })}>
                            {["Active", "Frozen", "Revoked"].map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                        <Button
                          size="sm"
                          className="mt-3"
                          disabled={saveCreditFacility.isPending}
                          onClick={() =>
                            saveCreditFacility.mutate({
                              agentId: selectedId,
                              agentName: detail.account.agencyName || detail.agent.name,
                              creditLimit: Number(creditDraft.creditLimit) || 0,
                              creditUsed: Number(creditDraft.creditUsed) || 0,
                              currency: creditDraft.currency,
                              terms: creditDraft.terms,
                              status: creditDraft.status,
                            })
                          }
                        >
                          Save credit facility
                        </Button>
                        {creditQuery.data?.configured ? <p className="mt-2 text-xs text-muted-foreground">A credit facility record already exists for this agent; saving updates it.</p> : null}
                      </div>
                    </div>
                  )}

                  {subTab === "Sub-agents" && (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <input className={inputCls} placeholder="Sub-agent name" value={subAgentDraft.subAgentName} onChange={(e) => setSubAgentDraft({ ...subAgentDraft, subAgentName: e.target.value })} />
                        <input className={inputCls} placeholder="Email" value={subAgentDraft.subAgentEmail} onChange={(e) => setSubAgentDraft({ ...subAgentDraft, subAgentEmail: e.target.value })} />
                        <input className={inputCls} placeholder="Phone" value={subAgentDraft.subAgentPhone} onChange={(e) => setSubAgentDraft({ ...subAgentDraft, subAgentPhone: e.target.value })} />
                        <input className={inputCls} type="number" min={0} max={100} placeholder="Commission share %" value={subAgentDraft.commissionShare} onChange={(e) => setSubAgentDraft({ ...subAgentDraft, commissionShare: e.target.value })} />
                        <Button
                          size="sm"
                          disabled={addSubAgent.isPending}
                          onClick={() => {
                            if (!subAgentDraft.subAgentName.trim()) { toast.error("Sub-agent name is required"); return; }
                            addSubAgent.mutate(
                              {
                                parentAgentId: selectedId,
                                parentAgentName: detail.account.agencyName || detail.agent.name,
                                subAgentName: subAgentDraft.subAgentName,
                                subAgentEmail: subAgentDraft.subAgentEmail || undefined,
                                subAgentPhone: subAgentDraft.subAgentPhone || undefined,
                                commissionShare: Number(subAgentDraft.commissionShare) || 0,
                              },
                              { onSuccess: () => setSubAgentDraft({ subAgentName: "", subAgentEmail: "", subAgentPhone: "", commissionShare: "10" }) },
                            );
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" /> Add sub-agent
                        </Button>
                      </div>
                      {(subAgentsQuery.data ?? []).length === 0 ? (
                        <Empty text="No sub-agents linked to this agent yet." />
                      ) : (
                        <div className="space-y-2">
                          {(subAgentsQuery.data ?? []).map((row) => (
                            <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
                              <div>
                                <p className="font-medium">{row.subAgentName || row.name}</p>
                                <p className="text-xs text-muted-foreground">{row.subAgentEmail || "-"} {row.subAgentPhone ? `- ${row.subAgentPhone}` : ""}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Pill tone="blue">{row.commissionShare}% share</Pill>
                                <StatusPill v={row.status} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </Card>
          )}
        </>
      )}

      {tab === "Agent Records" && <ModuleRecordsWorkspace moduleId="agents" embedded />}
    </div>
  );
}
