import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, Pause, PhoneCall, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Card,
  DataTable,
  Empty,
  FormDrawer,
  PageHeader,
  Pill,
  StatusPill,
  Toolbar,
  meta,
  type Col,
} from "@/components/crm/kit";
import { useCreateDialerCampaign, useDialerCampaigns, useDialerLive, useMembers, useUpdateDialerCampaign } from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";

export const Route = createFileRoute("/autodialer")({
  head: () =>
    meta(
      "AutoDialer",
      "Run outbound dialing campaigns across CRM leads and cold data with live monitoring.",
    ),
  component: AutoDialer,
});

type CampaignRow = { id: number; apiId: string; name: string; type: string; total: number; progress: number; connected: number; pending: number; staff: string; by: string; status: string };

function StatsDialog({ campaign }: { campaign: CampaignRow }) {
  const [open, setOpen] = useState(false);
  const live = useDialerLive(open ? campaign.apiId : undefined);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          title="View Stats"
          className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <BarChart3 className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Campaign Stats — {campaign.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          {(live.data?.agents ?? []).map(({ agent, total, done }) => {
            const s = agent;
            const pct = total ? Math.round((done / total) * 100) : 0;
            return (
              <div key={s} className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{s}</span>
                  <span className="text-muted-foreground">
                    {done}/{total} · {pct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
          {!live.isLoading && !live.data?.agents.length && <p className="text-sm text-muted-foreground">No call outcomes recorded yet.</p>}
          {live.isError && <p className="text-sm text-destructive">Could not load live agent stats.</p>}
        </div>
        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LiveCampaign({ campaign }: { campaign: CampaignRow }) {
  const live = useDialerLive(campaign.apiId);
  return <div>
    <div className="mb-2 flex items-center justify-between gap-2">
      <p className="text-sm font-semibold">{campaign.name}</p>
      <div className="flex items-center gap-2"><StatusPill v="Running" /><CallNext campaign={campaign} /></div>
    </div>
    <div className="space-y-2">
      {(live.data?.agents ?? []).map((agent) => <div key={agent.agent} className="flex flex-wrap items-center gap-3 rounded-lg border p-2.5 text-sm">
        <span className="w-28 font-medium">{agent.agent}</span><span className="text-muted-foreground">{agent.done}/{agent.total} completed</span>
        <span className="ml-auto text-xs text-muted-foreground">{agent.connected} connected</span>
      </div>)}
      {!live.isLoading && !live.data?.agents.length && <p className="text-xs text-muted-foreground">No calls assigned yet.</p>}
      {live.isError && <p className="text-xs text-destructive">Live agent stats are unavailable.</p>}
    </div>
  </div>;
}

function CallNext({ campaign }: { campaign: CampaignRow }) {
  const [contact, setContact] = useState<{ id: string; name: string; phone: string; destination: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();
  const next = async () => {
    try {
      const result = await api.get<{ contact: typeof contact; remaining: number }>(`/dialer/${campaign.apiId}/next`);
      if (!result.contact) { toast("No pending numbers remain in this campaign."); return; }
      setContact(result.contact);
      setOpen(true);
      if (typeof window !== "undefined") window.location.href = `tel:${result.contact.phone.replace(/[^+\d*#]/g, "")}`;
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not get next dialer contact"); }
  };
  const finish = async (status: "connected" | "no-answer" | "busy" | "callback" | "not-interested" | "done") => {
    if (!contact) return;
    try {
      await api.post(`/dialer/${campaign.apiId}/contacts/${contact.id}/outcome`, { status, outcome: status.replaceAll("-", " "), notes });
      toast.success(`Call outcome saved for ${contact.name}`); setOpen(false); setContact(null); setNotes("");
      await queryClient.invalidateQueries({ queryKey: ["dialer"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save call outcome"); }
  };
  return <>
    <Button size="sm" onClick={() => void next()}><PhoneCall className="h-3.5 w-3.5" />Call Next</Button>
    <Dialog open={open} onOpenChange={(value) => { if (!value) setOpen(false); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Call outcome · {contact?.name}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{contact?.phone}{contact?.destination ? ` · ${contact.destination}` : ""}. Your device phone app was opened; save the result after the call.</p>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call notes (optional)" className="min-h-20 w-full rounded-[10px] border border-input bg-card p-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" />
        <div className="grid grid-cols-2 gap-2">{([["connected", "Connected"], ["no-answer", "No answer"], ["busy", "Busy"], ["callback", "Callback"], ["not-interested", "Not interested"], ["done", "Done"]] as const).map(([value, label]) => <Button key={value} variant="outline" onClick={() => void finish(value)}>{label}</Button>)}</div>
      </DialogContent>
    </Dialog>
  </>;
}

function AutoDialer() {
  const campaignsQuery = useDialerCampaigns();
  const membersQuery = useMembers({ active: true });
  const availableMembers = (membersQuery.data ?? []).filter((member) => member.active);
  const createCampaign = useCreateDialerCampaign();
  const updateCampaign = useUpdateDialerCampaign();
  const apiRows: CampaignRow[] = (campaignsQuery.data?.items ?? []).map((c) => ({
    id: numericId(c.id), apiId: c.id, name: c.name, type: c.sourceModule === "cold-data" ? "COLD DATA" : "CRM LEADS",
    total: c.total, progress: c.done, connected: c.connected, pending: c.pending, staff: c.assignedTo, by: c.by, status: c.status,
  }));
  const [by, setBy] = useState("All creators");
  const [type, setType] = useState("All types");
  const [status, setStatus] = useState("All statuses");

  const creators = Array.from(new Set(apiRows.map((c) => c.by).filter(Boolean)));
  const effective = (c: CampaignRow) => c.status;

  const toggle = (c: CampaignRow) => {
    const cur = effective(c);
    const next = cur === "Running" ? "Paused" : "Running";
    updateCampaign.mutate({ id: c.apiId, input: { status: next as "Running" | "Paused" } }, {
      onSuccess: () => toast.success(next === "Running" ? `Started "${c.name}"` : `Paused "${c.name}"`),
      onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update dialer campaign"),
    });
  };

  const rows = apiRows.filter((c) => by === "All creators" || c.by === by)
    .filter((c) => type === "All types" || c.type === type)
    .filter((c) => status === "All statuses" || effective(c) === status);

  const running = apiRows.filter((c) => effective(c) === "Running");

  const cols: Col<CampaignRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_, i) => <span className="text-muted-foreground">{i + 1}</span>,
    },
    {
      key: "name",
      label: "Campaign Name",
      render: (c) => <span className="font-medium">{c.name}</span>,
    },
    {
      key: "type",
      label: "Type",
      render: (c) => <Pill tone={c.type === "COLD DATA" ? "blue" : "violet"}>{c.type}</Pill>,
    },
    {
      key: "prog",
      label: "Progress",
      render: (c) => {
        const pct = Math.round((c.progress / c.total) * 100);
        return (
          <div className="w-40">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                {c.progress}/{c.total}
              </span>
              <span>{pct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: "staff",
      label: "Assigned Staff",
      render: (c) => <span className="text-xs">{c.staff}</span>,
    },
    { key: "by", label: "Created By", render: (c) => c.by },
    { key: "status", label: "Status", render: (c) => <StatusPill v={effective(c)} /> },
    {
      key: "act",
      label: "Actions",
      render: (c) => {
        const st = effective(c);
        return (
          <div className="flex items-center gap-1">
            <StatsDialog campaign={c} />
            <Button size="sm" variant="outline" onClick={() => toggle(c)}>
              {st === "Running" ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {st === "Completed" ? "Restart" : "Start"}
                </>
              )}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="AutoDialer"
        subtitle="Manage a click-to-call queue, save call outcomes and review backend campaign stats. Automatic carrier dialing requires a configured telephony provider."
      />
      <Card title="Live Monitoring" className="mb-4">
        {running.length === 0 ? (
          <Empty text="No campaign is currently running. Start a campaign to monitor dialing live." />
        ) : (
          <div className="space-y-4">
          {running.map((c) => <LiveCampaign key={c.id} campaign={c} />)}
          </div>
        )}
      </Card>
      <Toolbar>
        <FormDrawer
          title="Create Campaign"
          submit="Create Campaign"
          trigger={
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Create Campaign
            </Button>
          }
          sections={[
            {
              title: "Campaign",
              fields: [
                { label: "Campaign Name" },
                { label: "Data Type", type: "select", options: ["CRM LEADS", "COLD DATA"] },
                {
                  label: "Source",
                  type: "select",
                  options: ["All leads", "No answer leads", "Fresh leads", "Cold import"],
                },
                { label: "Assigned Staff", type: "select", options: availableMembers.map((member) => member.name) },
                { label: "Total Contacts", type: "number" },
                { label: "Start Time", type: "datetime-local" },
                { label: "Status", type: "select", options: ["Draft", "Paused"] },
              ],
            },
          ]}
          onSubmit={(values) => {
            const sourceModule = values["Data Type"] === "COLD DATA" ? "cold-data" : "leads";
            const source = values["Source"];
            const filter: Record<string, unknown> = {};
            if (source === "No answer leads") filter["status"] = "No Answer";
            if (source === "Fresh leads") filter["status"] = "New";
            const limit = Number(values["Total Contacts"] || 200);
            if (!values["Campaign Name"]?.trim()) { toast.error("Campaign name is required"); return; }
            if (values["Start Time"]) { toast.error("Scheduled start time is not supported by the dialer API yet. Clear it to create a draft campaign."); return; }
            const assignedMember = availableMembers.find((member) => member.name === values["Assigned Staff"]);
            createCampaign.mutate({ name: values["Campaign Name"].trim(), sourceModule, filter, ...(assignedMember ? { assignedTo: assignedMember.id } : {}), limit }, {
              onSuccess: (campaign) => {
                if (values["Status"] === "Paused") updateCampaign.mutate({ id: campaign.id, input: { status: "Paused" } });
                toast.success(`Created ${campaign.total} contact dialer campaign`);
              },
              onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create dialer campaign"),
            });
          }}
        />
        <select
          value={by}
          onChange={(e) => setBy(e.target.value)}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          {["All creators", ...creators].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          {["All types", "CRM LEADS", "COLD DATA"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          {["All statuses", "Draft", "Running", "Paused", "Completed"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </Toolbar>
      {campaignsQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading dialer campaigns…</p> : campaignsQuery.isError ? <p className="p-4 text-sm text-destructive">{campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load dialer campaigns."}</p> : <DataTable cols={cols} rows={rows} total={rows.length} label="campaigns" />}
    </div>
  );
}
