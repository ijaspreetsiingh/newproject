import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, History, Megaphone, Plus, ShieldCheck, Upload, Users } from "lucide-react";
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
  FieldInput,
  PageHeader,
  Pill,
  StatusPill,
  SrNo,
  meta,
  type Col,
} from "@/components/crm/kit";
import { WA_CAMPAIGNS } from "@/lib/crm-data";
import {
  useCampaigns,
  useCreateCampaign,
  useMessageTemplates,
  useModuleFacets,
  useSendCampaign,
  useWhatsAppAnalytics,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { formatDateTime, numericId } from "@/lib/api/adapters";

export const Route = createFileRoute("/whatsapp/marketing")({
  head: () =>
    meta(
      "WhatsApp & SMS Campaigns",
      "Create consent-aware WhatsApp and SMS campaigns and track delivery.",
    ),
  component: WhatsAppMarketing,
});

type WaCampaign = {
  id: number;
  name: string;
  status: string;
  recipients: number;
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
  by: string;
  time: string;
};

const COLORS = ["var(--chart-1)", "var(--success)", "var(--chart-3)", "var(--chart-4)"];
function WhatsAppMarketing() {
  const campaignsQuery = useCampaigns();
  const analyticsQuery = useWhatsAppAnalytics();
  const [channel, setChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const rows: WaCampaign[] = (campaignsQuery.data ?? [])
    .filter((c) => c.channel === channel)
    .map((c) => ({
      id: numericId(c.id),
      name: c.name,
      status: c.status,
      recipients: c.total,
      sent: c.sent,
      delivered: analyticsQuery.data?.campaigns[c.id]?.delivered ?? 0,
      read: analyticsQuery.data?.campaigns[c.id]?.read ?? 0,
      replied: analyticsQuery.data?.campaigns[c.id]?.replied ?? 0,
      failed: analyticsQuery.data?.campaigns[c.id]?.failed ?? c.failed,
      by: "—",
      time: formatDateTime(c.lastSentAt ?? c.createdAt),
    }));

  const cols: Col<WaCampaign>[] = [
    { key: "sr", label: "Sr No", render: SrNo },
    {
      key: "name",
      label: "Campaign Name",
      render: (r) => <span className="font-medium">{r.name}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    { key: "recipients", label: "Recipients", render: (r) => r.recipients.toLocaleString("en-IN") },
    { key: "sent", label: "Sent", render: (r) => r.sent.toLocaleString("en-IN") },
    ...(channel === "whatsapp" ? [
      { key: "delivered", label: "Delivered", render: (r: WaCampaign) => r.delivered.toLocaleString("en-IN") },
      { key: "read", label: "Read", render: (r: WaCampaign) => r.read.toLocaleString("en-IN") },
      {
      key: "replied",
      label: "Replied",
      render: (r) => (
        <span className="font-semibold text-success">{r.replied.toLocaleString("en-IN")}</span>
      ),
      },
    ] as Col<WaCampaign>[] : []),
    {
      key: "failed",
      label: "Failed",
      render: (r) => <span className="text-destructive">{r.failed.toLocaleString("en-IN")}</span>,
    },
    {
      key: "time",
      label: "Timeline",
      render: (r) => <span className="text-xs text-muted-foreground">{r.time}</span>,
    },
    ...(channel === "whatsapp" ? [{ key: "act", label: "Actions", render: (r: WaCampaign) => <AnalyticsModal c={r} /> } as Col<WaCampaign>] : []),
  ];

  return (
    <div>
      <PageHeader
        title="Campaigns"
        subtitle="Send WhatsApp and SMS campaigns, then track delivery."
        actions={<ConsentManager />}
      />

      <div className="mb-4 flex gap-2" role="tablist" aria-label="Campaign channel">
        {(["whatsapp", "sms"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={channel === value}
            onClick={() => setChannel(value)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${channel === value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
            {value === "whatsapp" ? "WhatsApp" : "SMS"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {campaignsQuery.isLoading ? (
            <Card>
              <p className="text-sm text-muted-foreground">Loading WhatsApp campaigns…</p>
            </Card>
          ) : campaignsQuery.isError ? (
            <Card>
              <p className="text-sm text-destructive">
                {campaignsQuery.error instanceof Error
                  ? campaignsQuery.error.message
                  : "Could not load campaigns."}
              </p>
            </Card>
          ) : (
            <DataTable cols={cols} rows={rows} total={rows.length} label="campaigns" />
          )}
        </div>

        <div className="rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          {channel === "whatsapp" && <>
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-success-soft text-success">
              <Megaphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold tracking-[-0.01em]">Daily Messaging Usage</p>
              <p className="text-[11.5px] text-muted-foreground">
                {analyticsQuery.isLoading
                  ? "Loading provider usage…"
                  : `${(analyticsQuery.data?.usedToday ?? 0).toLocaleString("en-IN")} messages sent today${analyticsQuery.data?.limit ? ` · ${analyticsQuery.data.remaining?.toLocaleString("en-IN")} remaining of ${analyticsQuery.data.limit.toLocaleString("en-IN")}` : " · Daily cap is managed by Meta and is not exposed by this account API"}`}
              </p>
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-success"
              style={{
                width: `${Math.min(100, analyticsQuery.data?.limit ? (analyticsQuery.data.usedToday / analyticsQuery.data.limit) * 100 : 0)}%`,
              }}
            />
          </div>
          </>}
          <div className="mt-4">
            <CampaignWizard campaigns={campaignsQuery.data ?? []} channel={channel} />
          </div>
        </div>
      </div>
    </div>
  );
}

type ConsentRecord = {
  id: string;
  contactEmail: string;
  contactPhone: string;
  contactName: string;
  email: boolean;
  whatsapp: boolean;
  sms: boolean;
  calls: boolean;
  source: string;
  capturedAt: string;
};

function ConsentManager() {
  const [open, setOpen] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [source, setSource] = useState("Customer provided consent");
  const [permissions, setPermissions] = useState({ email: false, whatsapp: false, sms: false, calls: false });
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["comms", "consents"],
    queryFn: () => api.get<ConsentRecord[]>("/comms/consents"),
    enabled: open,
  });
  const saveConsent = useMutation({
    mutationFn: (input: Omit<ConsentRecord, "id" | "capturedAt">) => api.put<ConsentRecord>("/comms/consents", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comms", "consents"] }),
  });
  const save = () => {
    if (!contactEmail.trim() || !contactEmail.includes("@")) {
      toast.error("Enter the customer's email; consent records are matched by email.");
      return;
    }
    if ((permissions.whatsapp || permissions.sms) && !contactPhone.trim()) {
      toast.error("Add a phone number for WhatsApp or SMS permission.");
      return;
    }
    saveConsent.mutate({
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      contactName: contactName.trim(),
      source: source.trim() || "Customer provided consent",
      ...permissions,
    }, {
      onSuccess: () => {
        toast.success("Contact permissions saved.");
        setContactName(""); setContactEmail(""); setContactPhone("");
        setPermissions({ email: false, whatsapp: false, sms: false, calls: false });
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save permissions."),
    });
  };
  const toggle = (key: keyof typeof permissions, value: boolean) => setPermissions((current) => ({ ...current, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><ShieldCheck className="h-4 w-4" />Contact permissions</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Contact permissions</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Record what the customer agreed to receive. WhatsApp and SMS campaigns send only to contacts with that channel explicitly enabled.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <FieldInput f={{ label: "Customer name", value: contactName, onChange: setContactName }} />
          <FieldInput f={{ label: "Email (consent record key)", type: "email", required: true, value: contactEmail, onChange: setContactEmail }} />
          <FieldInput f={{ label: "Phone", value: contactPhone, onChange: setContactPhone }} />
          <FieldInput f={{ label: "Consent source", value: source, onChange: setSource, placeholder: "Website form, signed form, etc." }} />
        </div>
        <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
          {([
            ["email", "Email"], ["whatsapp", "WhatsApp"], ["sms", "SMS"], ["calls", "Calls"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={permissions[key]} onChange={(event) => toggle(key, event.target.checked)} className="h-4 w-4 accent-primary" />
              Agreed to {label}
            </label>
          ))}
        </div>
        <div className="flex justify-end"><Button onClick={save} disabled={saveConsent.isPending}>{saveConsent.isPending ? "Saving…" : "Save permissions"}</Button></div>
        <div className="border-t pt-3">
          <p className="mb-2 text-sm font-semibold">Saved contacts</p>
          {query.isLoading ? <p className="text-xs text-muted-foreground">Loading…</p> : query.isError ? <p className="text-xs text-destructive">Could not load consent records.</p> : (query.data ?? []).length === 0 ? <p className="text-xs text-muted-foreground">No permission records yet.</p> : (
            <div className="max-h-52 divide-y overflow-y-auto rounded-lg border">
              {(query.data ?? []).map((item) => <div key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-2 text-xs">
                <span className="min-w-32 flex-1 font-medium">{item.contactName || item.contactEmail}<span className="block font-normal text-muted-foreground">{item.contactEmail}</span></span>
                <span className={item.whatsapp ? "text-success" : "text-muted-foreground"}>WA {item.whatsapp ? "✓" : "—"}</span>
                <span className={item.sms ? "text-success" : "text-muted-foreground"}>SMS {item.sms ? "✓" : "—"}</span>
                <span className="text-muted-foreground">{item.source}</span>
              </div>)}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AnalyticsModal({ c }: { c: WaCampaign }) {
  const data = [
    { n: "Delivered", v: c.delivered },
    { n: "Read", v: c.read },
    { n: "Replied", v: c.replied },
    { n: "Failed", v: c.failed },
  ];
  const funnel = [
    { n: "Sent", v: c.sent },
    { n: "Delivered", v: c.delivered },
    { n: "Read", v: c.read },
    { n: "Replied", v: c.replied },
  ];
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <BarChart3 className="h-3.5 w-3.5" />
          Analytics
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{c.name} — Analytics</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="v" nameKey="n" innerRadius={45} outerRadius={80}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={funnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="n" fontSize={10} />
                <YAxis fontSize={10} />
                <Tooltip />
                <Bar dataKey="v" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            ["Delivered", c.delivered],
            ["Read", c.read],
            ["Replied", c.replied],
            ["Failed", c.failed],
          ].map(([l, v]) => (
            <div key={String(l)} className="rounded-lg bg-muted p-2">
              <p className="text-xs text-muted-foreground">{l}</p>
              <p className="text-sm font-bold">{Number(v).toLocaleString("en-IN")}</p>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const STEPS = ["Campaign", "Recipients", "Message & Schedule"];

function CampaignWizard({
  campaigns,
  channel,
}: {
  channel: "whatsapp" | "sms";
  campaigns: Array<{
    id: string;
    name: string;
    total: number;
    channel: string;
    audienceModule: string;
    statuses: string[];
    recordIds: string[];
  }>;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState("Select Leads");
  const [name, setName] = useState("");
  const [smsBody, setSmsBody] = useState("");
  const [smsTemplateId, setSmsTemplateId] = useState("");
  const [template, setTemplate] = useState("Choose a template");
  const [schedule, setSchedule] = useState("Send now");
  const [sendDate, setSendDate] = useState("");
  const [sendTime, setSendTime] = useState("10:00");
  const [fallback, setFallback] = useState("off");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(["No Answer"]);
  const [uploadFile, setUploadFile] = useState("");
  const [uploadRecordIds, setUploadRecordIds] = useState<string[]>([]);
  const [selectedPastIds, setSelectedPastIds] = useState<string[]>([]);
  const leadFacets = useModuleFacets("leads");
  const templatesQuery = useMessageTemplates(channel === "whatsapp" ? "WhatsApp" : "SMS");
  const createCampaign = useCreateCampaign();
  const sendCampaign = useSendCampaign();

  const close = () => {
    setOpen(false);
    setStep(0);
  };

  const submitCampaign = () => {
    if (channel === "sms" && !smsBody.trim()) {
      toast.error("Write the SMS message before continuing.");
      setStep(2);
      return;
    }
    if (mode === "Upload File" && uploadRecordIds.length === 0) {
      toast.error("Upload and import a recipient CSV/XLSX first");
      return;
    }
    if (!name.trim()) {
      toast.error("Campaign name is required");
      setStep(0);
      return;
    }
    const selectedTemplate = (templatesQuery.data ?? []).find((t) => t.name === template);
    if (channel === "whatsapp" && !selectedTemplate) {
      toast.error("Choose a saved WhatsApp template before sending.");
      setStep(2);
      return;
    }
    let scheduledFor: string | null = null;
    if (schedule === "Schedule for later") {
      const parsed = new Date(`${sendDate}T${sendTime}:00`);
      if (!sendDate || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        toast.error("Choose a future send date and time.");
        setStep(2);
        return;
      }
      scheduledFor = parsed.toISOString();
    }
    const selectedPast = campaigns.filter((campaign) => selectedPastIds.includes(campaign.id));
    if (mode === "Past Campaigns" && selectedPast.length === 0) {
      toast.error("Select at least one previous campaign audience");
      setStep(1);
      return;
    }
    if (
      mode === "Past Campaigns" &&
      new Set(selectedPast.map((campaign) => campaign.audienceModule)).size > 1
    ) {
      toast.error("Previous campaigns must use the same CRM audience module");
      setStep(1);
      return;
    }
    const audienceModule =
      mode === "Past Campaigns" ? (selectedPast[0]?.audienceModule ?? "leads") : "leads";
    const statuses =
      mode === "Select Leads"
        ? selectedStatuses
        : mode === "Past Campaigns"
          ? [...new Set(selectedPast.flatMap((campaign) => campaign.statuses))]
          : [];
    const recordIds =
      mode === "Upload File"
        ? uploadRecordIds
        : mode === "Past Campaigns"
          ? [...new Set(selectedPast.flatMap((campaign) => campaign.recordIds))]
          : [];
    createCampaign.mutate(
      {
        name: name.trim(),
        channel,
        subject: "",
        body: channel === "whatsapp" ? selectedTemplate!.body : smsBody,
        audienceModule,
        statuses,
        recordIds,
        scheduledFor,
        fallbackSms: channel === "whatsapp" && fallback === "on",
        ...(channel === "whatsapp" && selectedTemplate?.name ? { templateName: selectedTemplate.name } : {}),
      },
      {
        onSuccess: async (campaign) => {
          let audience: { eligible: number; skippedNoAddress: number; skippedOptedOut: number; total: number };
          try {
            audience = await api.get<{ eligible: number; skippedNoAddress: number; skippedOptedOut: number; total: number }>(`/campaigns/${campaign.id}/audience`);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not verify campaign audience. Draft saved; sending was stopped.");
            return;
          }
          if (scheduledFor) {
            toast.success(`Scheduled for ${audience.eligible} opted-in recipients${audience.skippedNoAddress || audience.skippedOptedOut ? ` · ${audience.skippedNoAddress + audience.skippedOptedOut} excluded` : ""}`);
            close();
            return;
          }
          if (audience.eligible === 0) {
            toast.error(`No eligible opted-in recipients. ${audience.skippedNoAddress} have no address; ${audience.skippedOptedOut} lack consent or opted out. Draft saved.`);
            return;
          }
          // Show send confirmation in the toast instead of a blocking window.confirm
          toast(`Send to ${audience.eligible} opted-in recipients? (${audience.skippedNoAddress + audience.skippedOptedOut} excluded)`, {
            action: {
              label: "Send now",
              onClick: () => {
                sendCampaign.mutate(campaign.id, {
                  onSuccess: () => {
                    toast.success(
                      fallback === "on"
                        ? "Campaign queued with SMS fallback. SMS consent and provider setup are required for fallback delivery."
                        : "Campaign queued for delivery",
                    );
                    close();
                  },
                  onError: (error) =>
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : `Campaign created, but sending failed. Check ${channel === "whatsapp" ? "WhatsApp" : "SMS"} provider setup.`,
                    ),
                });
              },
            },
            cancel: {
              label: "Cancel",
              onClick: () => {
                toast.info("Campaign draft saved. Nothing was sent.");
                close();
              },
            },
            duration: 10000,
          });
        },
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Could not create campaign"),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" />
          New {channel === "whatsapp" ? "WhatsApp" : "SMS"} Campaign
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New {channel === "whatsapp" ? "WhatsApp" : "SMS"} Campaign</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {i + 1}
              </span>
              <span
                className={`hidden text-xs font-medium sm:block ${i <= step ? "text-foreground" : "text-muted-foreground"}`}
              >
                {s}
              </span>
              {i < STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 ${i < step ? "bg-primary" : "bg-muted"}`} />
              )}
            </div>
          ))}
        </div>

        <div className="space-y-4">
          {step === 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldInput
                f={{
                  label: "Campaign Name",
                  placeholder: "e.g. December Goa Offer",
                  value: name,
                  onChange: setName,
                }}
              />
              <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                Uses the sender configured under Integrations. Delivery requires an active {channel === "whatsapp" ? "WhatsApp" : "SMS"} provider.
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { n: "Upload File", icon: Upload },
                  { n: "Select Leads", icon: Users },
                  { n: "Past Campaigns", icon: History },
                ].map((m) => (
                  <button
                    key={m.n}
                    onClick={() => setMode(m.n)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${mode === m.n ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                  >
                    <m.icon className="h-4 w-4" />
                    {m.n}
                  </button>
                ))}
              </div>

              {mode === "Upload File" && (
                <label className="grid w-full cursor-pointer place-items-center rounded-xl border border-dashed bg-card py-10 text-sm text-muted-foreground hover:bg-accent/40">
                  <Upload className="mb-2 h-6 w-6" />
                  <span>Click to upload a CSV / XLSX file of recipients</span>
                  {uploadFile && (
                    <span className="mt-2 text-xs text-foreground">
                      {uploadFile} · {uploadRecordIds.length} imported contacts
                    </span>
                  )}
                  <input
                    className="sr-only"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      setUploadFile(file.name);
                      setUploadRecordIds([]);
                      void (async () => {
                        try {
                          const bytes = new Uint8Array(await file.arrayBuffer());
                          let binary = "";
                          for (let i = 0; i < bytes.length; i += 0x8000)
                            binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
                          const csv = file.name.toLowerCase().endsWith(".csv");
                          const result = await api.post<{
                            recordIds: string[];
                            created: number;
                            skipped: number;
                          }>("/workspace/leads/import", {
                            filename: file.name,
                            ...(csv
                              ? { csv: new TextDecoder().decode(bytes) }
                              : { base64: btoa(binary) }),
                          });
                          setUploadRecordIds(result.recordIds);
                          toast.success(
                            `${result.created} recipients imported${result.skipped ? `; ${result.skipped} skipped` : ""}`,
                          );
                        } catch (error) {
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Could not import recipients",
                          );
                        }
                      })();
                      event.target.value = "";
                    }}
                  />
                </label>
              )}

              {mode === "Select Leads" && (
                <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                  <p className="text-sm font-medium">Choose lead statuses for this campaign</p>
                  <p className="mt-1 text-xs text-muted-foreground">Only opted-in contacts are included. Missing channel consent, missing phone numbers and recorded opt-outs are skipped.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(["No Answer", "Call Back", "Interested"] as const).map((status) => (
                      <label key={status} className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs">
                        <input type="checkbox" checked={selectedStatuses.includes(status)} onChange={(event) => setSelectedStatuses((current) => event.target.checked ? [...current, status] : current.filter((item) => item !== status))} />
                        {status}: {leadFacets.data?.statusCounts[status]?.toLocaleString("en-IN") ?? "—"}
                      </label>
                    ))}
                    <label className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs">
                      <input type="checkbox" checked={selectedStatuses.length === 0} onChange={(event) => setSelectedStatuses(event.target.checked ? [] : ["No Answer"])} />
                      All statuses
                    </label>
                  </div>
                </div>
              )}

              {mode === "Past Campaigns" && (
                <div className="divide-y rounded-xl border">
                  {campaigns
                    .filter((c) => c.channel === channel)
                    .map((c) => (
                      <label key={c.id} className="flex items-center gap-3 p-3 text-sm">
                        <input
                          type="checkbox"
                          checked={selectedPastIds.includes(c.id)}
                          onChange={(event) =>
                            setSelectedPastIds((ids) =>
                              event.target.checked
                                ? [...ids, c.id]
                                : ids.filter((id) => id !== c.id),
                            )
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="flex-1 font-medium">{c.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {c.total.toLocaleString("en-IN")} recipients
                        </span>
                      </label>
                    ))}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {channel === "whatsapp" ? (
                templatesQuery.data?.length ? (
                  <FieldInput f={{ label: "Template", type: "select", options: ["Choose a template", ...templatesQuery.data.map((t) => t.name)], value: template, onChange: setTemplate }} />
                ) : (
                  <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground sm:col-span-2">
                    {templatesQuery.isLoading ? "Loading saved WhatsApp templates…" : <>Create and get a WhatsApp template approved before starting this campaign. <a className="font-medium text-primary underline" href="/whatsapp/templates">Open Message Templates</a></>}
                  </p>
                )
              ) : (
                <>
                  <FieldInput f={{ label: "Saved SMS template (optional)", type: "select", options: ["Write a new message", ...(templatesQuery.data ?? []).map((t) => t.name)], value: (templatesQuery.data ?? []).find((t) => t.id === smsTemplateId)?.name ?? "Write a new message", onChange: (name) => { const saved = (templatesQuery.data ?? []).find((item) => item.name === name); setSmsTemplateId(saved?.id ?? ""); setSmsBody(saved?.body ?? ""); } }} />
                  <FieldInput f={{ label: "SMS message", type: "textarea", full: true, placeholder: "Use {{name}} and {{destination}} to personalize it.", value: smsBody, onChange: (value) => { setSmsTemplateId(""); setSmsBody(value); } }} />
                  <p className="text-xs text-muted-foreground sm:col-span-2">Message length and segment charges depend on the provider. Check your provider before sending a large campaign.</p>
                </>
              )}
              <FieldInput
                f={{
                  label: "Schedule",
                  type: "select",
                  options: ["Send now", "Schedule for later"],
                  value: schedule,
                  onChange: setSchedule,
                }}
              />
              {schedule === "Schedule for later" && <>
                <FieldInput f={{ label: "Send Date", type: "date", required: true, value: sendDate, onChange: setSendDate }} />
                <FieldInput f={{ label: "Send Time", type: "text", required: true, placeholder: "10:00", value: sendTime, onChange: setSendTime }} />
              </>}
              {channel === "whatsapp" && <FieldInput
                f={{
                  label: "Fallback to SMS if not read in 24h",
                  type: "checkbox",
                  value: fallback,
                  onChange: setFallback,
                }}
              />}
            </div>
          )}
        </div>

        <div className="flex justify-between gap-2 pt-2">
          <Button
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>Next</Button>
          ) : (
            <Button
              onClick={submitCampaign}
              disabled={createCampaign.isPending || sendCampaign.isPending}
            >
              Create Campaign
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
