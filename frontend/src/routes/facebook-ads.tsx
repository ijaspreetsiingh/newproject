import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Eye,
  Facebook,
  MousePointerClick,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { demoOnly, inr } from "@/lib/crm-data";
import { useAllModuleRecords, useCreateRecord, useDeleteRecord, useUpdateRecord } from "@/lib/api/hooks";
import { extraNumber, numericId } from "@/lib/api/adapters";
import type { RecordDto } from "@/lib/api/types";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  meta,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  type ProCol,
} from "@/components/crm/kit";

export const Route = createFileRoute("/facebook-ads")({
  head: () => meta("Facebook Ads", "Manage Facebook & Instagram ad campaigns and lead forms."),
  component: FacebookAds,
});

type AdStatus = "Active" | "Paused" | "Draft" | "Completed";
type AdObjective = "Lead Generation" | "Traffic" | "Conversions" | "Awareness";

type AdCampaign = {
  id: number;
  recordId?: string;
  name: string;
  objective: AdObjective;
  status: AdStatus;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  ctr: number;
  cpl: number;
  startDate: string;
  endDate: string;
  form: string;
  metaCampaignId?: string;
};

const CAMPAIGNS: AdCampaign[] = demoOnly([
  { id: 1, name: "Manali Winter Push", objective: "Lead Generation", status: "Active", budget: 15000, spend: 8200, impressions: 45000, clicks: 1200, leads: 85, ctr: 2.67, cpl: 96.5, startDate: "2026-11-01", endDate: "2026-11-30", form: "Manali Enquiry Form" },
  { id: 2, name: "Goa Honeymoon Blast", objective: "Lead Generation", status: "Active", budget: 20000, spend: 12400, impressions: 62000, clicks: 1850, leads: 120, ctr: 2.98, cpl: 103.3, startDate: "2026-11-05", endDate: "2026-12-05", form: "Goa Honeymoon Form" },
  { id: 3, name: "Dubai Luxury Leads", objective: "Conversions", status: "Paused", budget: 25000, spend: 9800, impressions: 31000, clicks: 620, leads: 28, ctr: 2.0, cpl: 350.0, startDate: "2026-10-20", endDate: "2026-11-20", form: "Dubai Package Form" },
  { id: 4, name: "Kashmir Winter Special", objective: "Awareness", status: "Completed", budget: 10000, spend: 10000, impressions: 88000, clicks: 2400, leads: 65, ctr: 2.73, cpl: 153.8, startDate: "2026-10-01", endDate: "2026-10-31", form: "Kashmir Enquiry Form" },
  { id: 5, name: "Thailand Group Tour", objective: "Traffic", status: "Draft", budget: 18000, spend: 0, impressions: 0, clicks: 0, leads: 0, ctr: 0, cpl: 0, startDate: "2026-12-01", endDate: "2026-12-31", form: "Thailand Group Form" },
]);

const OBJECTIVES: AdObjective[] = ["Lead Generation", "Traffic", "Conversions", "Awareness"];
const STATUSES: AdStatus[] = ["Active", "Paused", "Draft", "Completed"];

function emptyCampaign(): AdCampaign {
  return { id: 0, name: "", objective: "Lead Generation", status: "Draft", budget: 0, spend: 0, impressions: 0, clicks: 0, leads: 0, ctr: 0, cpl: 0, startDate: "", endDate: "", form: "" };
}

function FacebookAds() {
  const [tab, setTab] = useState<"Campaigns" | "Create Ad" | "Ad Details" | "Social Posts">("Campaigns");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const campaignsQuery = useAllModuleRecords("campaigns");
  const createCampaign = useCreateRecord("campaigns");
  const updateCampaign = useUpdateRecord("campaigns");
  const deleteCampaign = useDeleteRecord("campaigns");
  const metaConfigQuery = useQuery({ queryKey: ["integrations", "meta-ads-config"], queryFn: () => api.get<{ configured: boolean; adAccountId: string; hasToken: boolean }>("/integrations/meta-ads/config") });
  const [metaDialog, setMetaDialog] = useState(false);
  const [postBusy, setPostBusy] = useState(false);
  const [fbPageId, setFbPageId] = useState("");
  const [fbMessage, setFbMessage] = useState("");
  const [fbLinkUrl, setFbLinkUrl] = useState("");
  const [igUserId, setIgUserId] = useState("");
  const [igCaption, setIgCaption] = useState("");
  const [igImageUrl, setIgImageUrl] = useState("");
  const [metaAccountId, setMetaAccountId] = useState("");
  const [metaToken, setMetaToken] = useState("");
  const [metaBusy, setMetaBusy] = useState(false);
  const rows: AdCampaign[] = (campaignsQuery.data?.items ?? []).map((r: RecordDto) => {
    const extra = r.extra ?? {};
    const objective = String(extra["objective"] ?? "Lead Generation") as AdObjective;
    const spend = extraNumber(r, "spend");
    const impressions = extraNumber(r, "impressions");
    const clicks = extraNumber(r, "clicks");
    const leads = extraNumber(r, "leads");
    return { id: numericId(r.id), recordId: r.id, name: r.name, objective,
      status: (r.status === "Active" ? "Active" : r.status === "Paused" ? "Paused" : r.status === "Completed" ? "Completed" : "Draft"),
      budget: r.amount, spend, impressions, clicks, leads,
      ctr: impressions ? Math.round((clicks / impressions) * 10000) / 100 : 0,
      cpl: leads ? Math.round((spend / leads) * 100) / 100 : 0,
      startDate: String(extra["startDate"] ?? ""), endDate: String(extra["endDate"] ?? ""), form: String(extra["form"] ?? ""), ...(typeof extra["metaCampaignId"] === "string" ? { metaCampaignId: extra["metaCampaignId"] } : {}) };
  });
  const [selected, setSelected] = useState<AdCampaign | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<AdCampaign>(emptyCampaign());
  const [editing, setEditing] = useState<AdCampaign | null>(null);

  const filtered = rows.filter((c) => {
    if (statusFilter !== "All statuses" && c.status !== statusFilter) return false;
    if (search && !`${c.name} ${c.objective} ${c.form}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: rows.length,
    active: rows.filter((c) => c.status === "Active").length,
    spend: rows.reduce((s, c) => s + c.spend, 0),
    leads: rows.reduce((s, c) => s + c.leads, 0),
    impressions: rows.reduce((s, c) => s + c.impressions, 0),
  };

  const save = async () => {
    if (!draft.name.trim()) { toast.error("Campaign name is required"); return; }
    const metaConfigured = Boolean(metaConfigQuery.data?.configured);
    // If Meta is connected, create the campaign on Meta (real) first.
    let metaCampaignId: string | undefined;
    if (!editing && metaConfigured) {
      try {
        const response = await api.post<{ campaignId: string; adSetId: string; adId: string | null; recordId: string; message: string }>("/integrations/meta-ads/campaigns/create", {
          name: draft.name.trim(),
          objective: draft.objective === "Lead Generation" ? "LEAD_GENERATION" : draft.objective === "Traffic" ? "TRAFFIC" : draft.objective === "Conversions" ? "CONVERSIONS" : "AWARENESS",
          dailyBudget: draft.budget,
          startDate: draft.startDate,
          endDate: draft.endDate,
          linkUrl: "",
          message: draft.name.trim(),
        });
        metaCampaignId = response.campaignId;
        toast.success(response.message || "Campaign created on Meta");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Meta campaign creation failed");
        return;
      }
    }
    const input = { name: draft.name.trim(), status: draft.status, amount: draft.budget,
      detail: draft.objective, date: draft.startDate, extra: { objective: draft.objective, spend: draft.spend,
        impressions: draft.impressions, clicks: draft.clicks, leads: draft.leads, startDate: draft.startDate,
        endDate: draft.endDate, form: draft.form, ...(metaCampaignId ? { metaCampaignId, metaCreated: true } : {}) } };
    if (editing) {
      if (!editing.recordId) return;
      updateCampaign.mutate({ id: editing.recordId, input }, { onSuccess: () => toast.success(`Campaign "${draft.name}" updated`), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update campaign") });
    } else {
      // If Meta created it, the backend already saved the record; just refetch.
      if (metaCampaignId) {
        await campaignsQuery.refetch();
      } else {
        createCampaign.mutate(input, { onSuccess: () => toast.success(`Campaign "${draft.name}" created locally`), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create campaign") });
      }
    }
    setCreating(false); setEditing(null); setDraft(emptyCampaign()); setTab("Campaigns");
  };

  const openCreate = () => { setEditing(null); setDraft(emptyCampaign()); setCreating(true); setTab("Create Ad"); };
  const openEdit = (c: AdCampaign) => { setEditing(c); setDraft({ ...c }); setCreating(true); setTab("Create Ad"); };
  const remove = (c: AdCampaign) => { if (!c.recordId) return; deleteCampaign.mutate(c.recordId, { onSuccess: () => { if (selected?.id === c.id) setSelected(null); toast.success(`Campaign "${c.name}" deleted`); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete campaign") }); };

  const saveMetaConfig = async () => {
    if (!metaAccountId.trim()) { toast.error("Enter the Meta ad account ID"); return; }
    setMetaBusy(true);
    try { await api.put("/integrations/meta-ads/config", { adAccountId: metaAccountId.trim(), ...(metaToken.trim() ? { accessToken: metaToken.trim() } : {}) }); await metaConfigQuery.refetch(); setMetaToken(""); toast.success("Meta Ads account connected securely"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not connect Meta Ads"); }
    finally { setMetaBusy(false); }
  };

  const syncMetaCampaigns = async () => {
    setMetaBusy(true);
    try {
      const response = await api.post<{ syncedAt: string; campaigns: Array<{ id: string; name: string; status: AdStatus; objective: AdObjective; budget: number; spend: number; impressions: number; clicks: number; leads: number; startDate: string; endDate: string }> }>("/integrations/meta-ads/sync", {});
      for (const remote of response.campaigns) {
        const current = rows.find((row) => row.metaCampaignId === remote.id);
        const input = { name: remote.name, status: remote.status, amount: remote.budget, source: "Meta Ads", detail: remote.objective, date: remote.startDate, extra: { objective: remote.objective, spend: remote.spend, impressions: remote.impressions, clicks: remote.clicks, leads: remote.leads, startDate: remote.startDate, endDate: remote.endDate, metaCampaignId: remote.id, metaSyncedAt: response.syncedAt } };
        if (current?.recordId) await updateCampaign.mutateAsync({ id: current.recordId, input }); else await createCampaign.mutateAsync(input);
      }
      await campaignsQuery.refetch(); toast.success(`${response.campaigns.length} Meta campaigns synced with live Insights metrics`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Meta campaign sync failed. Check token permissions and account ID."); }
    finally { setMetaBusy(false); }
  };

  const cols: ProCol<AdCampaign>[] = [
    { key: "name", label: "Campaign", render: (c) => (
      <div>
        <button onClick={(e) => { e.stopPropagation(); setSelected(c); setTab("Ad Details"); }} className="font-medium text-primary hover:underline">{c.name}</button>
        <p className="text-xs text-muted-foreground">{c.objective} · {c.form}</p>
      </div>
    ), sortValue: (c) => c.name },
    { key: "status", label: "Status", render: (c) => <StatusPill v={c.status} />, sortValue: (c) => c.status },
    { key: "budget", label: "Budget", render: (c) => <span className="text-sm">{inr(c.budget)}</span>, sortValue: (c) => c.budget, align: "right" },
    { key: "spend", label: "Spend", render: (c) => <span className="text-sm">{inr(c.spend)}</span>, sortValue: (c) => c.spend, align: "right" },
    { key: "impressions", label: "Impressions", render: (c) => <span className="text-sm">{c.impressions.toLocaleString("en-IN")}</span>, sortValue: (c) => c.impressions, align: "right" },
    { key: "clicks", label: "Clicks", render: (c) => <span className="text-sm">{c.clicks}</span>, sortValue: (c) => c.clicks, align: "right" },
    { key: "leads", label: "Leads", render: (c) => <span className="text-sm font-semibold">{c.leads}</span>, sortValue: (c) => c.leads, align: "right" },
    { key: "ctr", label: "CTR", render: (c) => <span className="text-sm">{c.ctr}%</span>, sortValue: (c) => c.ctr, align: "right" },
    { key: "cpl", label: "CPL", render: (c) => <span className="text-sm">{inr(c.cpl)}</span>, sortValue: (c) => c.cpl, align: "right" },
    { key: "actions", label: "Actions", render: (c) => (
      <div className="flex items-center gap-1">
        <Button size="sm" variant="ghost" onClick={() => openEdit(c)}><Facebook className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={() => remove(c)}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Facebook Ads" subtitle={`${rows.length} campaigns · ${stats.active} active · ${stats.leads} leads · ${inr(stats.spend)} spend`}
        actions={<div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => { setMetaAccountId(metaConfigQuery.data?.adAccountId ?? ""); setMetaDialog(true); }}><Facebook className="h-4 w-4" />Meta Account</Button><Button size="sm" variant="outline" disabled={!metaConfigQuery.data?.configured || metaBusy} onClick={() => void syncMetaCampaigns()}><Search className="h-4 w-4" />{metaBusy ? "Syncing…" : "Sync from Meta"}</Button><Button size="sm" onClick={openCreate}><Plus className="h-4 w-4" />New Campaign</Button></div>} />

      <Dialog open={metaDialog} onOpenChange={setMetaDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Connect Meta Ads</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Use a Meta access token with ads_read permission and your ad account ID. The token is write-only and stays on the backend.</p>
            <label className="block text-xs font-medium">Ad account ID<input value={metaAccountId} onChange={(e) => setMetaAccountId(e.target.value)} placeholder="act_1234567890 or 1234567890" className={inputCls + " mt-1"} /></label>
            <label className="block text-xs font-medium">Access token<input type="password" value={metaToken} onChange={(e) => setMetaToken(e.target.value)} placeholder={metaConfigQuery.data?.hasToken ? "Saved token (leave blank to keep)" : "Meta system user or user access token"} className={inputCls + " mt-1"} /></label>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setMetaDialog(false)}>Close</Button><Button disabled={metaBusy} onClick={() => void saveMetaConfig()}>{metaBusy ? "Saving…" : "Save Meta Connection"}</Button></div>
            <p className="text-xs text-muted-foreground">Live metrics come from Meta Marketing API Insights and require ads_read permission.</p>
          </div>
        </DialogContent>
      </Dialog>

      <Stats>
        <Stat label="Campaigns" value={stats.total} sub="All" icon={<Facebook className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="Running" icon={<Facebook className="h-5 w-5" />} tone="green" />
        <Stat label="Total Spend" value={inr(stats.spend)} sub="This month" icon={<BarChart3 className="h-5 w-5" />} tone="violet" />
        <Stat label="Leads Generated" value={stats.leads} sub="From ads" icon={<Users className="h-5 w-5" />} tone="orange" />
      </Stats>

      <TabBar tabs={["Campaigns", "Create Ad", "Ad Details", "Social Posts"]} value={tab} onChange={(v) => setTab(v as typeof tab)} />

      {campaignsQuery.isLoading && <Card><p className="text-sm text-muted-foreground">Loading campaign data…</p></Card>}
      {campaignsQuery.isError && <Card><p className="text-sm text-destructive">{campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load campaigns."}</p></Card>}

      {tab === "Campaigns" && (
        <>
          <FilterBar right={<NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", ...STATUSES]} placeholder="Status" />}>
            <SearchBox placeholder="Search campaigns…" value={search} onChange={setSearch} />
          </FilterBar>
          <DataTablePro<AdCampaign> cols={cols} rows={filtered} getRowId={(c) => c.id} selectable={false} onRowClick={(c) => { setSelected(c); setTab("Ad Details"); }} label="campaigns" total={filtered.length} empty="No campaigns found." />
        </>
      )}

      {tab === "Create Ad" && (
        <Card title={editing ? `Edit Campaign — ${editing.name}` : "Create Facebook Ad Campaign"}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Campaign Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Manali Winter Push" /></Field>
            <Field label="Objective"><NativeSelect value={draft.objective} onChange={(v) => setDraft({ ...draft, objective: v as AdObjective })} options={OBJECTIVES} /></Field>
            <Field label="Budget (₹)"><input type="number" className={inputCls} value={draft.budget} onChange={(e) => setDraft({ ...draft, budget: Number(e.target.value) })} /></Field>
            <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as AdStatus })} options={STATUSES} /></Field>
            <Field label="Start Date"><input type="date" className={inputCls} value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} /></Field>
            <Field label="End Date"><input type="date" className={inputCls} value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} /></Field>
            <Field label="Lead Form"><input className={inputCls} value={draft.form} onChange={(e) => setDraft({ ...draft, form: e.target.value })} placeholder="Manali Enquiry Form" /></Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => { setCreating(false); setEditing(null); setDraft(emptyCampaign()); setTab("Campaigns"); }}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save Changes" : "Create Campaign"}</Button>
          </div>
        </Card>
      )}

      {tab === "Ad Details" && selected && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Campaign Details">
            <DescriptionList items={[
              { label: "Name", value: selected.name },
              { label: "Objective", value: selected.objective },
              { label: "Status", value: selected.status },
              { label: "Budget", value: inr(selected.budget) },
              { label: "Spend", value: inr(selected.spend) },
              { label: "Start Date", value: selected.startDate },
              { label: "End Date", value: selected.endDate },
              { label: "Lead Form", value: selected.form },
            ]} cols={2} />
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>Edit</Button>
              <Button size="sm" variant="outline" onClick={() => remove(selected)}>Delete</Button>
            </div>
          </Card>
          <Card title="Performance Metrics">
            <Stats cols={2}>
              <Stat label="Impressions" value={selected.impressions.toLocaleString("en-IN")} sub="Total views" icon={<Eye className="h-5 w-5" />} tone="blue" />
              <Stat label="Clicks" value={selected.clicks} sub="Link clicks" icon={<MousePointerClick className="h-5 w-5" />} tone="green" />
              <Stat label="Leads" value={selected.leads} sub="Form submissions" icon={<Users className="h-5 w-5" />} tone="violet" />
              <Stat label="CTR" value={`${selected.ctr}%`} sub="Click-through rate" icon={<BarChart3 className="h-5 w-5" />} tone="orange" />
            </Stats>
          </Card>
        </div>
      )}

      {tab === "Ad Details" && !selected && (
        <Card><p className="text-sm text-muted-foreground">Select a campaign to view details.</p></Card>
      )}

      {tab === "Social Posts" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Post to Facebook Page">
            <div className="space-y-3">
              <Field label="Page ID"><input className={inputCls} value={fbPageId} onChange={(e) => setFbPageId(e.target.value)} placeholder="Facebook Page ID" /></Field>
              <Field label="Message"><textarea className={inputCls} rows={4} value={fbMessage} onChange={(e) => setFbMessage(e.target.value)} placeholder="What do you want to post?" /></Field>
              <Field label="Link (optional)"><input className={inputCls} value={fbLinkUrl} onChange={(e) => setFbLinkUrl(e.target.value)} placeholder="https://..." /></Field>
              <Button size="sm" disabled={postBusy || !fbMessage.trim()} onClick={async () => {
                setPostBusy(true);
                try { const r = await api.post<{ postId: string; message: string }>("/integrations/meta-ads/facebook-post", { pageId: fbPageId.trim(), message: fbMessage.trim(), linkUrl: fbLinkUrl.trim() || undefined }); toast.success(r.message || "Posted to Facebook"); setFbMessage(""); } catch (e) { toast.error(e instanceof Error ? e.message : "Facebook post failed"); } finally { setPostBusy(false); }
              }}>Post to Facebook</Button>
            </div>
          </Card>
          <Card title="Post to Instagram">
            <div className="space-y-3">
              <Field label="Instagram Business Account ID"><input className={inputCls} value={igUserId} onChange={(e) => setIgUserId(e.target.value)} placeholder="IG user ID" /></Field>
              <Field label="Image URL (required)"><input className={inputCls} value={igImageUrl} onChange={(e) => setIgImageUrl(e.target.value)} placeholder="https://.../image.jpg" /></Field>
              <Field label="Caption"><textarea className={inputCls} rows={4} value={igCaption} onChange={(e) => setIgCaption(e.target.value)} placeholder="Caption text" /></Field>
              <Button size="sm" disabled={postBusy || !igCaption.trim() || !igImageUrl.trim()} onClick={async () => {
                setPostBusy(true);
                try { const r = await api.post<{ mediaId: string; message: string }>("/integrations/meta-ads/instagram-post", { igUserId: igUserId.trim(), caption: igCaption.trim(), imageUrl: igImageUrl.trim() }); toast.success(r.message || "Posted to Instagram"); setIgCaption(""); } catch (e) { toast.error(e instanceof Error ? e.message : "Instagram post failed"); } finally { setPostBusy(false); }
              }}>Post to Instagram</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

const inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
