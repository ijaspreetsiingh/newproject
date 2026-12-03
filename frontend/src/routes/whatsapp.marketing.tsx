import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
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
import { BarChart3, History, Megaphone, Plus, Upload, Users } from "lucide-react";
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
      "WhatsApp Marketing",
      "Broadcast WhatsApp campaigns to leads, track delivery, reads, replies and failures.",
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
const TEMPLATES = [
  "diwali_offer_2026",
  "no_answer_retargeting",
  "kashmir_winter_special",
  "followup_quotation",
];

function WhatsAppMarketing() {
  const campaignsQuery = useCampaigns();
  const analyticsQuery = useWhatsAppAnalytics();
  const rows: WaCampaign[] = (campaignsQuery.data ?? [])
    .filter((c) => c.channel === "whatsapp")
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
    { key: "delivered", label: "Delivered", render: (r) => r.delivered.toLocaleString("en-IN") },
    { key: "read", label: "Read", render: (r) => r.read.toLocaleString("en-IN") },
    {
      key: "replied",
      label: "Replied",
      render: (r) => (
        <span className="font-semibold text-success">{r.replied.toLocaleString("en-IN")}</span>
      ),
    },
    {
      key: "failed",
      label: "Failed",
      render: (r) => <span className="text-destructive">{r.failed.toLocaleString("en-IN")}</span>,
    },
    { key: "by", label: "Created By" },
    {
      key: "time",
      label: "Timeline",
      render: (r) => <span className="text-xs text-muted-foreground">{r.time}</span>,
    },
    { key: "act", label: "Actions", render: (r) => <AnalyticsModal c={r} /> },
  ];

  return (
    <div>
      <PageHeader
        title="WhatsApp Marketing"
        subtitle="Broadcast campaigns and track engagement at scale."
      />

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
          <div className="mt-4">
            <CampaignWizard campaigns={campaignsQuery.data ?? []} />
          </div>
        </div>
      </div>
    </div>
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

const STEPS = ["Basic Details", "Recipients", "Template & Schedule"];

function CampaignWizard({
  campaigns,
}: {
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
  const [description, setDescription] = useState("");
  const [template, setTemplate] = useState(TEMPLATES[0] ?? "");
  const [schedule, setSchedule] = useState("Send now");
  const [sendDate, setSendDate] = useState("");
  const [sendTime, setSendTime] = useState("10:00");
  const [fallback, setFallback] = useState("off");
  const [uploadFile, setUploadFile] = useState("");
  const [uploadRecordIds, setUploadRecordIds] = useState<string[]>([]);
  const [selectedPastIds, setSelectedPastIds] = useState<string[]>([]);
  const leadFacets = useModuleFacets("leads");
  const templatesQuery = useMessageTemplates("WhatsApp");
  const createCampaign = useCreateCampaign();
  const sendCampaign = useSendCampaign();

  const close = () => {
    setOpen(false);
    setStep(0);
  };

  const submitCampaign = () => {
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
    if (!selectedTemplate) {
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
        ? ["No Answer"]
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
        channel: "whatsapp",
        subject: "",
        body: selectedTemplate.body || description,
        audienceModule,
        statuses,
        recordIds,
        scheduledFor,
        fallbackSms: fallback === "on",
      },
      {
        onSuccess: (campaign) => {
          if (scheduledFor) {
            toast.success("Campaign scheduled");
            close();
            return;
          }
          sendCampaign.mutate(campaign.id, {
            onSuccess: () => {
              toast.success(
                fallback === "on"
                  ? "Campaign queued with SMS fallback; SMS consent and provider configuration are enforced by the backend."
                  : "Campaign queued for delivery",
              );
              close();
            },
            onError: (error) =>
              toast.error(
                error instanceof Error
                  ? error.message
                  : "Campaign created, but sending failed. Check WhatsApp provider setup.",
              ),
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
          New Campaign
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New WhatsApp Campaign</DialogTitle>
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
              <FieldInput
                f={{
                  label: "Sender Number",
                  type: "select",
                  options: ["+91 98111 22001", "+91 98111 22002"],
                }}
              />
              <FieldInput
                f={{
                  label: "Description",
                  type: "textarea",
                  full: true,
                  placeholder: "Internal note about this campaign",
                  value: description,
                  onChange: setDescription,
                }}
              />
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
                            `${result.created} WhatsApp recipients imported${result.skipped ? `; ${result.skipped} skipped` : ""}`,
                          );
                        } catch (error) {
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Could not import WhatsApp recipients",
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
                  <p className="text-sm font-medium">
                    {leadFacets.data?.statusCounts["No Answer"]?.toLocaleString("en-IN") ?? "—"} "No
                    Answer" leads available
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    These leads did not pick up and are eligible for a WhatsApp retargeting bulk
                    send.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Pill tone="orange">
                      No Answer:{" "}
                      {leadFacets.data?.statusCounts["No Answer"]?.toLocaleString("en-IN") ?? "—"}
                    </Pill>
                    <Pill tone="blue">
                      Call Back:{" "}
                      {leadFacets.data?.statusCounts["Call Back"]?.toLocaleString("en-IN") ?? "—"}
                    </Pill>
                    <Pill tone="green">
                      Interested:{" "}
                      {leadFacets.data?.statusCounts["Interested"]?.toLocaleString("en-IN") ?? "—"}
                    </Pill>
                  </div>
                </div>
              )}

              {mode === "Past Campaigns" && (
                <div className="divide-y rounded-xl border">
                  {campaigns
                    .filter((c) => c.channel === "whatsapp")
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
              <FieldInput
                f={{
                  label: "Template",
                  type: "select",
                  options: templatesQuery.data?.map((t) => t.name) ?? TEMPLATES,
                  value: template,
                  onChange: setTemplate,
                }}
              />
              <FieldInput
                f={{
                  label: "Schedule",
                  type: "select",
                  options: ["Send now", "Schedule for later"],
                  value: schedule,
                  onChange: setSchedule,
                }}
              />
              <FieldInput
                f={{ label: "Send Date", type: "date", value: sendDate, onChange: setSendDate }}
              />
              <FieldInput
                f={{ label: "Send Time", type: "text", value: sendTime, onChange: setSendTime }}
              />
              <FieldInput
                f={{
                  label: "Fallback to SMS if not read in 24h",
                  type: "checkbox",
                  value: fallback,
                  onChange: setFallback,
                }}
              />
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
