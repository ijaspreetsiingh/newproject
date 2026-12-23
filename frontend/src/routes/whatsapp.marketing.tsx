import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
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
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  History,
  Loader2,
  Mail,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTable,
  Empty,
  FieldInput,
  PageHeader,
  Pill,
  SearchBox,
  Skeleton,
  SkeletonStats,
  SkeletonTable,
  SrNo,
  Stat,
  Stats,
  StatusPill,
  meta,
  type Col,
  type Tone,
} from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { formatDateTime, numericId } from "@/lib/api/adapters";
import {
  useCampaigns,
  useCreateCampaign,
  useCreateMessageTemplate,
  useDeleteCampaign,
  useDeleteMessageTemplate,
  useMessageTemplates,
  useModuleFacets,
  useSendCampaign,
  useUpdateMessageTemplate,
  useWhatsAppAnalytics,
  type CampaignDto,
  type MessageTemplateDto,
} from "@/lib/api/hooks";
import {
  CHANNEL_OPTIONS,
  PREBUILT_TEMPLATES,
  SAMPLE_VARIABLES,
  TEMPLATE_CATEGORIES,
  TEMPLATE_LANGUAGES,
  TEMPLATE_VARIABLES,
  apiChannelFor,
  channelLabel,
  fillTemplate,
  prebuiltTemplatesFor,
  smsSegments,
  templateVariables,
  type CampaignChannel,
  type PrebuiltTemplate,
  type TemplateCategory,
  type TemplateLanguage,
} from "@/lib/campaign-templates";

export const Route = createFileRoute("/whatsapp/marketing")({
  head: () =>
    meta(
      "Campaigns",
      "Send WhatsApp, SMS and Email campaigns with ready-made templates, consent checks and delivery tracking.",
    ),
  component: WhatsAppMarketing,
});

/* ------------------------------------------------------------------ *
 * Shared helpers and types
 * ------------------------------------------------------------------ */

type TemplateStatus = "draft" | "pending" | "approved" | "rejected" | "archived";

type WorkspaceTemplate = {
  id: string;
  channel: CampaignChannel;
  name: string;
  body: string;
  status: TemplateStatus;
  category: TemplateCategory;
  language: TemplateLanguage;
  header: string;
  footer: string;
  subject: string;
};

type CampaignRow = {
  id: number;
  rawId: string;
  raw: CampaignDto;
  name: string;
  status: string;
  recipients: number;
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
  skipped: number;
  opens: number;
  clicks: number;
  time: string;
};

type AudiencePreviewDto = {
  eligible: number;
  skippedNoAddress: number;
  skippedOptedOut: number;
  total: number;
  sample: Array<{ name: string; reference: string; address: string }>;
};

const COLORS = ["var(--chart-1)", "var(--success)", "var(--chart-3)", "var(--chart-4)"];
const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
const textareaCls =
  "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const CHANNEL_ICON: Record<CampaignChannel, LucideIcon> = {
  whatsapp: MessageCircle,
  sms: Smartphone,
  email: Mail,
};

const CATEGORY_LABELS = Object.fromEntries(
  TEMPLATE_CATEGORIES.map((entry) => [entry.value, entry.label]),
) as Record<TemplateCategory, string>;

const LANGUAGE_LABELS = Object.fromEntries(
  TEMPLATE_LANGUAGES.map((entry) => [entry.value, entry.label]),
) as Record<TemplateLanguage, string>;

function normaliseStatus(value: string | undefined): TemplateStatus {
  const lower = (value ?? "").toLowerCase();
  return lower === "pending" ||
    lower === "approved" ||
    lower === "rejected" ||
    lower === "archived"
    ? lower
    : "draft";
}

function normaliseCategory(value: string | undefined): TemplateCategory {
  const lower = (value ?? "").toLowerCase();
  if (TEMPLATE_CATEGORIES.some((entry) => entry.value === lower)) {
    return lower as TemplateCategory;
  }
  if (lower.includes("follow")) return "follow-up";
  if (lower.includes("pay")) return "payment";
  if (lower.includes("remind")) return "reminder";
  if (lower.includes("auth")) return "authentication";
  return "marketing";
}

function normaliseLanguage(value: string | undefined): TemplateLanguage {
  const lower = (value ?? "en").toLowerCase();
  if (lower === "hi" || lower === "hindi") return "hi";
  if (lower === "mr" || lower === "marathi") return "mr";
  if (lower === "ta" || lower === "tamil") return "ta";
  return "en";
}

function apiToWorkspace(template: MessageTemplateDto, channel: CampaignChannel): WorkspaceTemplate {
  let body = template.body ?? "";
  let subject = template.headerText ?? "";
  // Older email templates stored "Subject: ..." at the top of the body.
  if (channel === "email" && !subject) {
    const match = body.match(/^Subject:\s*(.+)\r?\n\r?\n?([\s\S]*)$/i);
    if (match) {
      subject = match[1]!.trim();
      body = match[2]!.trim();
    }
  }
  return {
    id: template.id,
    channel,
    name: template.name,
    body,
    status: normaliseStatus(template.status),
    category: normaliseCategory(template.category),
    language: normaliseLanguage(template.language),
    header: channel === "email" ? subject : (template.headerText ?? ""),
    footer: template.footerText ?? "",
    subject,
  };
}

function statusTone(status: TemplateStatus): Tone {
  if (status === "approved") return "green";
  if (status === "pending") return "orange";
  if (status === "rejected") return "red";
  if (status === "archived") return "gray";
  return "blue";
}

function categoryTone(category: TemplateCategory): Tone {
  if (category === "marketing") return "violet";
  if (category === "utility") return "blue";
  if (category === "authentication") return "gray";
  if (category === "follow-up") return "orange";
  if (category === "payment") return "red";
  return "green";
}

/* ------------------------------------------------------------------ *
 * Previews
 * ------------------------------------------------------------------ */

function MessagePreview({
  channel,
  subject,
  header,
  footer,
  body,
  compact = false,
}: {
  channel: CampaignChannel;
  subject?: string;
  header?: string;
  footer?: string;
  body: string;
  compact?: boolean;
}) {
  const preview = fillTemplate(body);
  if (channel === "email") {
    return (
      <div className="overflow-hidden rounded-[14px] border border-border/70 bg-card text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
          <Mail className="h-3.5 w-3.5" />
          <span className="truncate font-medium text-foreground">{fillTemplate(subject || "(no subject)")}</span>
        </div>
        <div className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words p-3 text-[12px] leading-relaxed text-foreground">
          {preview}
        </div>
        {!compact && (
          <div className="border-t border-border/60 px-3 py-1.5 text-[10px] text-muted-foreground">
            Unsubscribe link automatically added on send.
          </div>
        )}
      </div>
    );
  }
  if (channel === "sms") {
    const segments = smsSegments(fillTemplate(body, SAMPLE_VARIABLES));
    return (
      <div className="rounded-[14px] border border-border/70 bg-muted/30 p-3">
        <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
          <span className="font-medium uppercase tracking-wide">SMS preview</span>
          <span>
            {fillTemplate(body).length} chars · {segments} segment{segments > 1 ? "s" : ""}
          </span>
        </div>
        <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-[12px] leading-relaxed text-foreground">
          {preview}
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-[18px] border border-border/70 bg-success-soft/30">
      <div className="flex items-center gap-2 bg-success px-3 py-2 text-white">
        <div className="grid h-6 w-6 place-items-center rounded-full bg-white/25 text-[9px] font-bold">
          TD
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold">Travel Desk</p>
          <p className="text-[9px] opacity-80">WhatsApp Business</p>
        </div>
      </div>
      <div className="bg-muted/40 p-2.5">
        <div className="rounded-xl rounded-tl-sm bg-card p-2.5 shadow-sm">
          {header && <p className="text-[12px] font-bold text-foreground">{fillTemplate(header)}</p>}
          <p className="mt-1 max-h-44 overflow-y-auto whitespace-pre-wrap break-words text-[12px] leading-relaxed text-foreground">
            {preview}
          </p>
          {footer && <p className="mt-1.5 text-[10px] text-muted-foreground">{footer}</p>}
          <p className="mt-1 text-right text-[9px] text-muted-foreground">11:24 AM</p>
        </div>
      </div>
    </div>
  );
}

function VariableChips({
  body,
  onInsert,
}: {
  body: string;
  onInsert?: (token: string) => void;
}) {
  const vars = templateVariables(body);
  return (
    <div className="flex flex-wrap gap-1">
      {onInsert
        ? TEMPLATE_VARIABLES.map((variable) => (
            <button
              key={variable}
              type="button"
              onClick={() => onInsert(`{{${variable}}}`)}
              className="rounded border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              {`{{${variable}}}`}
            </button>
          ))
        : vars.length === 0
          ? <Pill tone="gray">No variables</Pill>
          : vars.map((variable) => (
              <span
                key={variable}
                className="inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
              >
                {`{{${variable}}}`}
              </span>
            ))}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Campaigns page
 * ------------------------------------------------------------------ */

function WhatsAppMarketing() {
  const campaignsQuery = useCampaigns();
  const analyticsQuery = useWhatsAppAnalytics();
  const [channel, setChannel] = useState<CampaignChannel>("whatsapp");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [wizardSeed, setWizardSeed] = useState<WizardSeed | null>(null);
  const templatesRef = useRef<HTMLDivElement>(null);

  const campaigns = campaignsQuery.data ?? [];

  // Template counts for the selected channel — WhatsApp blocks sending until a
  // template is approved, so this is the first thing a user needs to see.
  const channelTemplates = useMessageTemplates(apiChannelFor(channel));
  const templateCounts = useMemo(() => {
    const list = channelTemplates.data ?? [];
    const by = (status: string) =>
      list.filter((template) => (template.status ?? "").toLowerCase() === status).length;
    return { total: list.length, approved: by("approved"), pending: by("pending") };
  }, [channelTemplates.data]);

  const rows: CampaignRow[] = useMemo(
    () =>
      campaigns
        .filter((campaign) => campaign.channel === channel)
        .map((campaign) => ({
          id: numericId(campaign.id),
          rawId: campaign.id,
          raw: campaign,
          name: campaign.name,
          status: campaign.status,
          recipients: campaign.total,
          sent: campaign.sent,
          delivered: analyticsQuery.data?.campaigns[campaign.id]?.delivered ?? 0,
          read: analyticsQuery.data?.campaigns[campaign.id]?.read ?? 0,
          replied: analyticsQuery.data?.campaigns[campaign.id]?.replied ?? 0,
          failed: analyticsQuery.data?.campaigns[campaign.id]?.failed ?? campaign.failed,
          skipped: campaign.skipped,
          opens: campaign.opens,
          clicks: campaign.clicks,
          time: formatDateTime(campaign.lastSentAt ?? campaign.createdAt),
        })),
    [campaigns, channel, analyticsQuery.data],
  );

  // Headline numbers for the selected channel, summed from the same rows the
  // table shows so the cards and the list can never disagree.
  const stats = useMemo(
    () =>
      rows.reduce(
        (acc, row) => {
          acc.recipients += row.recipients;
          acc.sent += row.sent;
          acc.delivered += row.delivered;
          acc.replied += row.replied;
          acc.opens += row.opens;
          acc.failed += row.failed;
          return acc;
        },
        { recipients: 0, sent: 0, delivered: 0, replied: 0, opens: 0, failed: 0 },
      ),
    [rows],
  );

  const cols: Col<CampaignRow>[] = useMemo(() => {
    const base: Col<CampaignRow>[] = [
      { key: "sr", label: "Sr No", render: SrNo },
      {
        key: "name",
        label: "Campaign",
        render: (row) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.name}</p>
            {row.raw.scheduledFor && row.status === "scheduled" && (
              <p className="text-[11px] text-muted-foreground">
                Scheduled {formatDateTime(row.raw.scheduledFor)}
              </p>
            )}
          </div>
        ),
      },
      { key: "status", label: "Status", render: (row) => <StatusPill v={row.status} /> },
      {
        key: "recipients",
        label: "Recipients",
        render: (row) => row.recipients.toLocaleString("en-IN"),
      },
      { key: "sent", label: "Sent", render: (row) => row.sent.toLocaleString("en-IN") },
    ];
    if (channel === "whatsapp") {
      base.push(
        { key: "delivered", label: "Delivered", render: (row) => row.delivered.toLocaleString("en-IN") },
        { key: "read", label: "Read", render: (row) => row.read.toLocaleString("en-IN") },
        {
          key: "replied",
          label: "Replied",
          render: (row) => (
            <span className="font-semibold text-success">{row.replied.toLocaleString("en-IN")}</span>
          ),
        },
      );
    } else if (channel === "email") {
      base.push(
        { key: "opens", label: "Opens", render: (row) => row.opens.toLocaleString("en-IN") },
        { key: "clicks", label: "Clicks", render: (row) => row.clicks.toLocaleString("en-IN") },
      );
    } else {
      base.push({ key: "skipped", label: "Skipped", render: (row) => row.skipped.toLocaleString("en-IN") });
    }
    base.push(
      {
        key: "failed",
        label: "Failed",
        render: (row) => <span className="text-destructive">{row.failed.toLocaleString("en-IN")}</span>,
      },
      {
        key: "time",
        label: "Timeline",
        render: (row) => <span className="text-xs text-muted-foreground">{row.time}</span>,
      },
      {
        key: "act",
        label: "Actions",
        render: (row) => <CampaignActions row={row} channel={channel} />,
      },
    );
    return base;
  }, [channel]);

  const openWizard = (seed?: Omit<WizardSeed, "key">) => {
    setWizardSeed({ ...(seed ?? {}), key: Date.now() });
    setWizardOpen(true);
  };

  const openTemplateLibrary = () => {
    setTemplatePickerOpen(true);
  };

  const channelInfo = CHANNEL_OPTIONS.find((option) => option.value === channel)!;

  return (
    <div>
      <PageHeader
        title="Campaigns"
        subtitle="Plan, send and track WhatsApp, SMS and Email campaigns — with ready templates, consent checks and live delivery reporting."
        help="Choose a channel, build the audience, write or pick the message, then review and send."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ConsentManager />
            <Button size="sm" onClick={() => openWizard()}>
              <Plus className="h-4 w-4" />
              New {channelInfo.label} Campaign
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Campaign channel">
        {CHANNEL_OPTIONS.map((option) => {
          const Icon = CHANNEL_ICON[option.value];
          const count = campaigns.filter((campaign) => campaign.channel === option.value).length;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={channel === option.value}
              onClick={() => setChannel(option.value)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                channel === option.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {option.label}
              <span
                className={`rounded-full px-1.5 text-[10px] ${
                  channel === option.value ? "bg-primary-foreground/20" : "bg-background/70"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {campaignsQuery.isLoading ? (
        <SkeletonStats count={4} />
      ) : (
        <Stats cols={4}>
          <Stat
            label="Campaigns"
            value={rows.length.toLocaleString("en-IN")}
            icon={<Megaphone className="h-4 w-4" />}
            tone="blue"
            sub={`${channelInfo.label} campaigns`}
          />
          <Stat
            label="Recipients"
            value={stats.recipients.toLocaleString("en-IN")}
            icon={<Users className="h-4 w-4" />}
            tone="violet"
            sub="People targeted"
          />
          <Stat
            label="Sent"
            value={stats.sent.toLocaleString("en-IN")}
            icon={<Send className="h-4 w-4" />}
            tone="green"
            sub="Messages dispatched"
          />
          {channel === "whatsapp" ? (
            <Stat
              label="Replied"
              value={stats.replied.toLocaleString("en-IN")}
              icon={<MessageCircle className="h-4 w-4" />}
              tone="orange"
              sub={`${stats.delivered.toLocaleString("en-IN")} delivered`}
            />
          ) : channel === "email" ? (
            <Stat
              label="Opens"
              value={stats.opens.toLocaleString("en-IN")}
              icon={<Eye className="h-4 w-4" />}
              tone="orange"
              sub="Recipients who opened"
            />
          ) : (
            <Stat
              label="Failed"
              value={stats.failed.toLocaleString("en-IN")}
              icon={<AlertTriangle className="h-4 w-4" />}
              tone="red"
              sub="Could not be delivered"
            />
          )}
        </Stats>
      )}

      <div className="min-w-0">
        {campaignsQuery.isLoading ? (
          <SkeletonTable rows={5} cols={channel === "whatsapp" ? 9 : channel === "email" ? 8 : 7} />
        ) : campaignsQuery.isError ? (
          <Card>
            <p className="text-sm text-destructive">
              {campaignsQuery.error instanceof Error
                ? campaignsQuery.error.message
                : "Could not load campaigns."}
            </p>
          </Card>
        ) : rows.length === 0 ? (
          <Card>
            <Empty
              text={`No ${channelInfo.label} campaigns yet. Start your first one — the wizard walks you through the audience, the message and the send.`}
              action={
                <Button size="sm" onClick={() => openWizard()}>
                  <Plus className="h-4 w-4" />
                  New {channelInfo.label} Campaign
                </Button>
              }
            />
          </Card>
        ) : (
          <DataTable cols={cols} rows={rows} total={rows.length} label="campaigns" />
        )}
      </div>

      <section
        ref={templatesRef}
        className="mt-8 scroll-mt-4 rounded-2xl border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              {channelInfo.label} templates
            </h2>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
              {channel === "whatsapp"
                ? "WhatsApp only sends approved Meta templates. Save a ready-made template, submit it, then mark it approved once Meta confirms."
                : channel === "email"
                  ? "Reusable email templates with a subject and body. {{name}}, {{destination}} and similar variables fill in per recipient at send time."
                  : "Reusable SMS templates. Use one in a campaign or write a fresh message each time."}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={openTemplateLibrary}>
            <Sparkles className="h-4 w-4" />
            Manage templates
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {channelTemplates.isLoading ? (
            <>
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </>
          ) : (
            <>
              <Pill tone="gray">{templateCounts.total} total</Pill>
              {channel === "whatsapp" ? (
                <>
                  <Pill tone="green">{templateCounts.approved} approved</Pill>
                  <Pill tone="orange">{templateCounts.pending} pending</Pill>
                  {templateCounts.approved === 0 && (
                    <span className="inline-flex items-center gap-1 text-[11.5px] text-warning">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      No approved template yet — a WhatsApp campaign can’t be sent without one.
                    </span>
                  )}
                </>
              ) : (
                <Pill tone="green">{templateCounts.total} ready to use</Pill>
              )}
              <Link
                to="/flyers"
                className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                Need a shareable image? Open Flyer Studio
              </Link>
            </>
          )}
        </div>
      </section>

      <Dialog open={templatePickerOpen} onOpenChange={setTemplatePickerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle>{channelInfo.label} templates</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Save ready-made templates, edit your own, and — for WhatsApp — submit them for Meta
            approval. Start a campaign straight from any template.
          </p>
          <TemplateLibrary
            channel={channel}
            onUse={(template) => {
              setTemplatePickerOpen(false);
              openWizard({ template });
            }}
          />
        </DialogContent>
      </Dialog>

      {wizardOpen && wizardSeed && (
        <CampaignWizard
          key={wizardSeed.key}
          open={wizardOpen}
          channel={channel}
          campaigns={campaigns}
          seed={wizardSeed}
          onClose={() => setWizardOpen(false)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Campaign table actions + analytics
 * ------------------------------------------------------------------ */

function CampaignActions({ row, channel }: { row: CampaignRow; channel: CampaignChannel }) {
  const sendCampaign = useSendCampaign();
  const deleteCampaign = useDeleteCampaign();
  const canSend = row.status !== "sending" && row.status !== "sent";

  return (
    <div className="flex items-center gap-1.5">
      <AnalyticsModal row={row} channel={channel} />
      {canSend && (
        <Button
          variant="outline"
          size="sm"
          disabled={sendCampaign.isPending}
          onClick={() =>
            sendCampaign.mutate(row.rawId, {
              onSuccess: () => toast.success("Campaign queued for delivery"),
              onError: (error) =>
                toast.error(error instanceof Error ? error.message : "Could not send campaign"),
            })
          }
        >
          <Send className="h-3.5 w-3.5" />
          Send
        </Button>
      )}
      <Button
        variant="outline"
        size="sm"
        className="text-destructive"
        disabled={deleteCampaign.isPending}
        onClick={() => {
          if (!window.confirm(`Delete campaign "${row.name}"?`)) return;
          deleteCampaign.mutate(row.rawId, {
            onSuccess: () => toast.success("Campaign deleted"),
            onError: (error) =>
              toast.error(error instanceof Error ? error.message : "Could not delete campaign"),
          });
        }}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function AnalyticsModal({ row, channel }: { row: CampaignRow; channel: CampaignChannel }) {
  const [open, setOpen] = useState(false);
  const deliveriesQuery = useQuery({
    queryKey: ["campaigns", row.rawId, "deliveries"],
    queryFn: () =>
      api.get<
        Array<{
          id: string;
          to: string;
          channel: string;
          status: string;
          error: string | null;
          createdAt: string;
          sentAt: string | null;
        }>
      >(`/campaigns/${row.rawId}/deliveries`),
    enabled: open,
  });
  const data =
    channel === "whatsapp"
      ? [
          { n: "Delivered", v: row.delivered },
          { n: "Read", v: row.read },
          { n: "Replied", v: row.replied },
          { n: "Failed", v: row.failed },
        ]
      : channel === "email"
        ? [
            { n: "Sent", v: row.sent },
            { n: "Opens", v: row.opens },
            { n: "Clicks", v: row.clicks },
            { n: "Failed", v: row.failed },
          ]
        : [
            { n: "Sent", v: row.sent },
            { n: "Failed", v: row.failed },
            { n: "Skipped", v: row.skipped },
          ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <BarChart3 className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {row.name} · {channelLabel(channel)} analytics
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="v" nameKey="n" innerRadius={45} outerRadius={80}>
                  {data.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="n" fontSize={10} />
                <YAxis fontSize={10} />
                <Tooltip />
                <Bar dataKey="v" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <div className="rounded-lg bg-muted p-2">
            <p className="text-xs text-muted-foreground">Recipients</p>
            <p className="text-sm font-bold">{row.recipients.toLocaleString("en-IN")}</p>
          </div>
          {data.map((item) => (
            <div key={item.n} className="rounded-lg bg-muted p-2">
              <p className="text-xs text-muted-foreground">{item.n}</p>
              <p className="text-sm font-bold">{Number(item.v).toLocaleString("en-IN")}</p>
            </div>
          ))}
        </div>
        <div className="border-t pt-3">
          <p className="mb-2 text-sm font-semibold">Delivery log</p>
          {deliveriesQuery.isLoading ? (
            <div className="space-y-1.5">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-7 w-full rounded-lg" />
              ))}
            </div>
          ) : deliveriesQuery.isError ? (
            <p className="text-xs text-destructive">Could not load the delivery log.</p>
          ) : (deliveriesQuery.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No deliveries yet. Recipients appear here once the campaign is sent.
            </p>
          ) : (
            <div className="max-h-52 divide-y overflow-y-auto rounded-lg border text-xs">
              {(deliveriesQuery.data ?? []).slice(0, 50).map((delivery) => (
                <div key={delivery.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 p-2">
                  <span className="min-w-32 flex-1 truncate font-medium">{delivery.to}</span>
                  <StatusPill v={delivery.status} />
                  <span className="text-muted-foreground">{formatDateTime(delivery.sentAt ?? delivery.createdAt)}</span>
                  {delivery.error && (
                    <span className="w-full truncate text-destructive">{delivery.error}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * Consent manager
 * ------------------------------------------------------------------ */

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
    mutationFn: (input: Omit<ConsentRecord, "id" | "capturedAt">) =>
      api.put<ConsentRecord>("/comms/consents", input),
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
    saveConsent.mutate(
      {
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        contactName: contactName.trim(),
        source: source.trim() || "Customer provided consent",
        ...permissions,
      },
      {
        onSuccess: () => {
          toast.success("Contact permissions saved.");
          setContactName("");
          setContactEmail("");
          setContactPhone("");
          setPermissions({ email: false, whatsapp: false, sms: false, calls: false });
        },
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Could not save permissions."),
      },
    );
  };
  const toggle = (key: keyof typeof permissions, value: boolean) =>
    setPermissions((current) => ({ ...current, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <ShieldCheck className="h-4 w-4" />
          Contact permissions
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Contact permissions</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Record what the customer agreed to receive. WhatsApp and SMS campaigns send only to
          contacts with that channel explicitly enabled; Email always includes an unsubscribe link.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <FieldInput f={{ label: "Customer name", value: contactName, onChange: setContactName }} />
          <FieldInput
            f={{
              label: "Email (consent record key)",
              type: "email",
              required: true,
              value: contactEmail,
              onChange: setContactEmail,
            }}
          />
          <FieldInput f={{ label: "Phone", value: contactPhone, onChange: setContactPhone }} />
          <FieldInput
            f={{
              label: "Consent source",
              value: source,
              onChange: setSource,
              placeholder: "Website form, signed form, etc.",
            }}
          />
        </div>
        <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
          {(
            [
              ["email", "Email"],
              ["whatsapp", "WhatsApp"],
              ["sms", "SMS"],
              ["calls", "Calls"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={permissions[key]}
                onChange={(event) => toggle(key, event.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Agreed to {label}
            </label>
          ))}
        </div>
        <div className="flex justify-end">
          <Button onClick={save} disabled={saveConsent.isPending}>
            {saveConsent.isPending ? "Saving…" : "Save permissions"}
          </Button>
        </div>
        <div className="border-t pt-3">
          <p className="mb-2 text-sm font-semibold">Saved contacts</p>
          {query.isLoading ? (
            <div className="space-y-1.5">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full rounded-lg" />
              ))}
            </div>
          ) : query.isError ? (
            <p className="text-xs text-destructive">Could not load consent records.</p>
          ) : (query.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No permission records yet.</p>
          ) : (
            <div className="max-h-52 divide-y overflow-y-auto rounded-lg border">
              {(query.data ?? []).map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-2 text-xs">
                  <span className="min-w-32 flex-1 font-medium">
                    {item.contactName || item.contactEmail}
                    <span className="block font-normal text-muted-foreground">{item.contactEmail}</span>
                  </span>
                  <span className={item.whatsapp ? "text-success" : "text-muted-foreground"}>
                    WA {item.whatsapp ? "yes" : "no"}
                  </span>
                  <span className={item.sms ? "text-success" : "text-muted-foreground"}>
                    SMS {item.sms ? "yes" : "no"}
                  </span>
                  <span className="text-muted-foreground">{item.source}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * Template library (prebuilt + workspace templates + editor)
 * ------------------------------------------------------------------ */

function TemplateLibrary({
  channel,
  onUse,
}: {
  channel: CampaignChannel;
  onUse: (template: { id: string; name: string; body: string; subject: string }) => void;
}) {
  const apiChannel = apiChannelFor(channel);
  const templatesQuery = useMessageTemplates(apiChannel);
  const createTemplate = useCreateMessageTemplate();
  const updateTemplate = useUpdateMessageTemplate();
  const deleteTemplate = useDeleteMessageTemplate();

  const workspaceTemplates = useMemo(
    () => (templatesQuery.data ?? []).map((template) => apiToWorkspace(template, channel)),
    [templatesQuery.data, channel],
  );
  const prebuilt = useMemo(() => prebuiltTemplatesFor(channel), [channel]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [editor, setEditor] = useState<{
    open: boolean;
    editing: WorkspaceTemplate | null;
    prefill?: PrebuiltTemplate | null;
  }>({ open: false, editing: null });

  const savedPrebuiltMap = useMemo(() => {
    const map = new Map<string, WorkspaceTemplate>();
    for (const item of prebuilt) {
      const saved = workspaceTemplates.find(
        (template) => template.name.trim().toLowerCase() === item.name.trim().toLowerCase(),
      );
      if (saved) map.set(item.id, saved);
    }
    return map;
  }, [prebuilt, workspaceTemplates]);

  const rows = useMemo(
    () =>
      workspaceTemplates.filter((template) => {
        if (cat !== "All" && template.category !== cat) return false;
        return (
          template.name + template.body + template.subject + template.header
        )
          .toLowerCase()
          .includes(q.toLowerCase());
      }),
    [workspaceTemplates, cat, q],
  );

  const categoryCount = (value: string) =>
    value === "All"
      ? workspaceTemplates.length
      : workspaceTemplates.filter((template) => template.category === value).length;

  const prebuiltPayload = (item: PrebuiltTemplate) => ({
    channel: apiChannel,
    name: item.name,
    body: item.body,
    status: channel === "whatsapp" ? "draft" : "approved",
    category: item.category,
    language: item.language,
    headerText: item.subject ?? item.header ?? "",
    footerText: item.footer ?? "",
    variables: templateVariables(item.body),
  });

  const savePrebuilt = async (item: PrebuiltTemplate): Promise<MessageTemplateDto | null> => {
    setSavingId(item.id);
    try {
      const created = await createTemplate.mutateAsync(prebuiltPayload(item));
      toast.success(
        channel === "whatsapp"
          ? `"${item.name}" saved as a draft. Submit it for approval next.`
          : `"${item.name}" saved to your workspace templates.`,
      );
      return created;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save template");
      return null;
    } finally {
      setSavingId(null);
    }
  };

  const usePrebuilt = async (item: PrebuiltTemplate) => {
    const existing = savedPrebuiltMap.get(item.id);
    if (channel === "whatsapp") {
      if (!existing) {
        await savePrebuilt(item);
        return;
      }
      if (existing.status !== "approved") {
        toast.info(
          `"${existing.name}" is still ${existing.status}. Submit it for approval, mark it approved after Meta confirms, then use it in a campaign.`,
        );
        return;
      }
      onUse({ id: existing.id, name: existing.name, body: existing.body, subject: "" });
      return;
    }
    if (existing) {
      onUse({
        id: existing.id,
        name: existing.name,
        body: existing.body,
        subject: existing.subject || item.subject || "",
      });
      return;
    }
    const created = await savePrebuilt(item);
    if (!created) return;
    onUse({
      id: created.id,
      name: created.name,
      body: created.body,
      subject: created.headerText || item.subject || "",
    });
  };

  const openNew = () => {
    setEditor({
      open: true,
      editing: {
        id: "",
        channel,
        name: "",
        body: channel === "email" ? "Hi {{name}},\n\n" : "Hi {{name}}, ",
        status: channel === "whatsapp" ? "draft" : "approved",
        category: "marketing",
        language: "en",
        header: "",
        footer: channel === "whatsapp" ? "Reply STOP to opt out" : "",
        subject: "",
      },
    });
  };

  const openEdit = (template: WorkspaceTemplate) => {
    setEditor({ open: true, editing: { ...template } });
  };

  const duplicate = async (template: WorkspaceTemplate) => {
    try {
      await createTemplate.mutateAsync({
        channel: apiChannel,
        name: `${template.name} copy`,
        body: template.body,
        status: channel === "whatsapp" ? "draft" : "approved",
        category: template.category,
        language: template.language,
        headerText: channel === "email" ? template.subject : template.header,
        footerText: template.footer,
        variables: templateVariables(template.body),
      });
      toast.success("Template duplicated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not duplicate template");
    }
  };

  const remove = async (template: WorkspaceTemplate) => {
    if (!window.confirm(`Delete template "${template.name}"?`)) return;
    try {
      await deleteTemplate.mutateAsync(template.id);
      toast.success("Template deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete template");
    }
  };

  const submitForApproval = async (template: WorkspaceTemplate) => {
    try {
      await updateTemplate.mutateAsync({
        id: template.id,
        input: { channel: apiChannel, status: "pending" },
      });
      toast.success(`"${template.name}" submitted for WhatsApp approval`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit template");
    }
  };

  const markApproved = async (template: WorkspaceTemplate) => {
    if (
      !window.confirm(
        `Has Meta approved "${template.name}"? Only mark it approved after Meta confirms — campaigns can only send approved templates.`,
      )
    ) {
      return;
    }
    try {
      await updateTemplate.mutateAsync({
        id: template.id,
        input: { channel: apiChannel, status: "approved" },
      });
      toast.success(`"${template.name}" approved — ready to use in a campaign`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not approve template");
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em]">
            {channelLabel(channel)} Templates
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {channel === "whatsapp"
              ? "An approved Meta template is required for WhatsApp campaigns. Save a ready-made template, submit it, then mark it approved once Meta confirms."
              : channel === "email"
                ? "Ready-made email templates with a subject and body. Variables like {{name}} are replaced with each lead's details at send time."
                : "Ready-made SMS templates — use one in a campaign or write your own."}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={openNew}>
          <Plus className="h-4 w-4" />
          New {channelLabel(channel)} Template
        </Button>
      </div>

      {/* Prebuilt library */}
      <div className="mb-6">
        <div className="mb-2 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold">Ready-made travel templates</p>
          <Pill tone="violet">{prebuilt.length}</Pill>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {prebuilt.map((item) => {
            const saved = savedPrebuiltMap.get(item.id);
            const busy = savingId === item.id;
            const useDisabled = busy;
            return (
              <div
                key={item.id}
                className="flex flex-col rounded-[18px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{item.description}</p>
                  </div>
                  <Pill tone={categoryTone(item.category)}>{CATEGORY_LABELS[item.category]}</Pill>
                </div>
                <div className="mt-3 flex-1">
                  <MessagePreview
                    channel={channel}
                    {...(item.subject ? { subject: item.subject } : {})}
                    {...(item.header ? { header: item.header } : {})}
                    {...(item.footer ? { footer: item.footer } : {})}
                    body={item.body}
                    compact
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3">
                  <Button size="sm" disabled={useDisabled} onClick={() => void usePrebuilt(item)}>
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {channel === "whatsapp" && (!saved || saved.status !== "approved")
                      ? "Save & prepare"
                      : "Use in campaign"}
                  </Button>
                  {saved ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                      {channel === "whatsapp" ? ` · ${saved.status}` : ""}
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void savePrebuilt(item)}
                    >
                      Save to workspace
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workspace templates */}
      <div className="mb-2 flex items-center gap-2">
        <p className="text-sm font-semibold">Workspace templates</p>
        <Pill tone="gray">{workspaceTemplates.length}</Pill>
        {channel === "whatsapp" && (
          <span className="text-[11px] text-muted-foreground">
            {workspaceTemplates.filter((template) => template.status === "approved").length} approved ·{" "}
            {workspaceTemplates.filter((template) => template.status === "pending").length} pending
          </span>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <SearchBox placeholder="Search templates..." value={q} onChange={setQ} />
        <div className="flex flex-wrap gap-1">
          {["All", ...TEMPLATE_CATEGORIES.map((entry) => entry.value)].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCat(value)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                cat === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {value === "All" ? "All" : CATEGORY_LABELS[value as TemplateCategory]}
              <span
                className={`rounded-full px-1 text-[10px] ${
                  cat === value ? "bg-primary-foreground/20" : "bg-muted"
                }`}
              >
                {categoryCount(value)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {templatesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-[18px] border border-border/70 bg-card p-3.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : templatesQuery.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load templates:{" "}
          {templatesQuery.error instanceof Error ? templatesQuery.error.message : "Please try again."}
        </p>
      ) : rows.length === 0 ? (
        <Empty
          text={
            workspaceTemplates.length === 0
              ? "No workspace templates yet. Save a ready-made template above or create a new one."
              : "No template matches this filter."
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {rows.map((template) => {
            const vars = templateVariables(template.body);
            const blocked = channel === "whatsapp" && template.status !== "approved";
            return (
              <div
                key={template.id}
                className="flex flex-col rounded-[18px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{template.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {LANGUAGE_LABELS[template.language]} · {CATEGORY_LABELS[template.category]}
                    </p>
                  </div>
                  <StatusPill v={template.status.charAt(0).toUpperCase() + template.status.slice(1)} />
                </div>

                <div className="mt-3 flex-1">
                  <MessagePreview
                    channel={channel}
                    subject={template.subject}
                    header={template.header}
                    footer={template.footer}
                    body={template.body}
                    compact
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  <Pill tone={categoryTone(template.category)}>{CATEGORY_LABELS[template.category]}</Pill>
                  {vars.length === 0 ? (
                    <Pill tone="gray">No variables</Pill>
                  ) : (
                    vars.map((variable) => (
                      <span
                        key={variable}
                        className="inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                      >
                        {`{{${variable}}}`}
                      </span>
                    ))
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3">
                  <Button
                    size="sm"
                    disabled={blocked}
                    title={
                      blocked
                        ? "Approve this template first (Submit → Meta approval → Mark approved)"
                        : "Use this template in a new campaign"
                    }
                    onClick={() =>
                      onUse({
                        id: template.id,
                        name: template.name,
                        body: template.body,
                        subject: template.subject,
                      })
                    }
                  >
                    <Send className="h-3.5 w-3.5" /> Use
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEdit(template)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void duplicate(template)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  {channel === "whatsapp" && template.status !== "approved" && template.status !== "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void submitForApproval(template)}
                    >
                      Submit
                    </Button>
                  )}
                  {channel === "whatsapp" && template.status === "pending" && (
                    <Button size="sm" variant="outline" onClick={() => void markApproved(template)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark approved
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto text-destructive"
                    onClick={() => void remove(template)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {blocked && (
                  <p className="mt-2 text-[10.5px] text-muted-foreground">
                    {template.status === "pending"
                      ? "Waiting on Meta approval — mark it approved once confirmed."
                      : template.status === "draft"
                        ? "Draft — submit it, then mark approved after Meta confirms."
                        : "This template can't be used in a campaign until it is approved."}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <TemplateEditorSheet
        key={`${editor.open}:${editor.editing?.id ?? "new"}:${editor.editing?.name ?? ""}:${editor.editing?.body ?? ""}`}
        channel={channel}
        open={editor.open}
        editing={editor.editing}
        onOpenChange={(open) => setEditor((current) => ({ ...current, open }))}
      />
    </div>
  );
}

function TemplateEditorSheet({
  channel,
  open,
  editing,
  onOpenChange,
}: {
  channel: CampaignChannel;
  open: boolean;
  editing: WorkspaceTemplate | null;
  onOpenChange: (open: boolean) => void;
}) {
  const apiChannel = apiChannelFor(channel);
  const createTemplate = useCreateMessageTemplate();
  const updateTemplate = useUpdateMessageTemplate();
  const [draft, setDraft] = useState<WorkspaceTemplate | null>(editing);

  const isNew = !draft?.id;

  const persist = async (statusOverride?: "pending") => {
    if (!draft) return;
    if (!draft.name.trim()) {
      toast.error("Template name is required");
      return;
    }
    if (!draft.body.trim()) {
      toast.error("Message text is required");
      return;
    }
    if (channel === "email" && !draft.subject.trim()) {
      toast.error("Email subject is required");
      return;
    }
    const payload = {
      channel: apiChannel,
      name: draft.name.trim(),
      body: draft.body,
      category: draft.category,
      language: draft.language,
      headerText: channel === "email" ? draft.subject.trim() : draft.header.trim(),
      footerText: channel === "email" ? "" : draft.footer.trim(),
      variables: templateVariables(draft.body),
      ...(isNew
        ? { status: statusOverride ?? (channel === "whatsapp" ? "draft" : "approved") }
        : statusOverride
          ? { status: statusOverride }
          : {}),
    };
    try {
      if (isNew) await createTemplate.mutateAsync(payload);
      else await updateTemplate.mutateAsync({ id: draft.id, input: payload });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save template");
      return;
    }
    onOpenChange(false);
    toast.success(
      statusOverride === "pending"
        ? `"${draft.name}" submitted for WhatsApp approval`
        : channel === "whatsapp"
          ? `"${draft.name}" saved. It can be used in a campaign once approved.`
          : `"${draft.name}" saved`,
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>
            {isNew ? `New ${channelLabel(channel)} Template` : `Edit ${channelLabel(channel)} Template`}
          </SheetTitle>
        </SheetHeader>
        {draft && (
          <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_300px]">
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Template name <span className="text-destructive">*</span>
                  </span>
                  <input
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    placeholder="e.g. winter_goa_offer"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">Category</span>
                  <select
                    value={draft.category}
                    onChange={(event) =>
                      setDraft({ ...draft, category: event.target.value as TemplateCategory })
                    }
                    className={inputCls}
                  >
                    {TEMPLATE_CATEGORIES.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">Language</span>
                  <select
                    value={draft.language}
                    onChange={(event) =>
                      setDraft({ ...draft, language: event.target.value as TemplateLanguage })
                    }
                    className={inputCls}
                  >
                    {TEMPLATE_LANGUAGES.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </label>
                {channel === "email" && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Email subject <span className="text-destructive">*</span>
                    </span>
                    <input
                      value={draft.subject}
                      onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
                      placeholder="e.g. Your {{destination}} quotation is ready"
                      className={inputCls}
                    />
                  </label>
                )}
                {channel === "whatsapp" && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Header (optional)
                    </span>
                    <input
                      value={draft.header}
                      onChange={(event) => setDraft({ ...draft, header: event.target.value })}
                      placeholder="e.g. Festive Offer"
                      className={inputCls}
                    />
                  </label>
                )}
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  {channelLabel(channel)} message <span className="text-destructive">*</span> — use{" "}
                  {"{{variables}}"}
                </span>
                <textarea
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                  rows={7}
                  maxLength={channel === "sms" ? 1600 : 4000}
                  className={textareaCls}
                />
                {channel === "sms" && (
                  <span className="mt-1 block text-right text-[11px] text-muted-foreground">
                    {draft.body.length} chars · {smsSegments(draft.body)} segment
                    {smsSegments(draft.body) > 1 ? "s" : ""}
                  </span>
                )}
              </label>

              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                  Insert variable
                </p>
                <VariableChips
                  body={draft.body}
                  onInsert={(token) => setDraft({ ...draft, body: `${draft.body}${token}` })}
                />
              </div>

              {channel === "whatsapp" && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Footer (optional)
                  </span>
                  <input
                    value={draft.footer}
                    onChange={(event) => setDraft({ ...draft, footer: event.target.value })}
                    className={inputCls}
                  />
                </label>
              )}

              {channel === "whatsapp" && (
                <p className="rounded-lg bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                  A WhatsApp campaign requires a Meta-approved template. After saving,{" "}
                  <strong>Submit</strong> it, then press <strong>Mark approved</strong> once Meta
                  Business Manager confirms. Editing an approved template sends it back for review.
                </p>
              )}
            </div>

            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Eye className="h-3.5 w-3.5" /> LIVE PREVIEW (sample values)
              </p>
              <MessagePreview
                channel={channel}
                subject={draft.subject}
                header={draft.header}
                footer={draft.footer}
                body={draft.body}
              />
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Variables detected
                </p>
                <div className="mt-2">
                  <VariableChips body={draft.body} />
                </div>
              </div>
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3 text-[11px] text-muted-foreground">
                <p className="font-semibold text-foreground">Sample values</p>
                <p className="mt-1">
                  {Object.entries(SAMPLE_VARIABLES)
                    .slice(0, 5)
                    .map(([key, value]) => `${key} = ${value}`)
                    .join(" · ")}
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {channel === "whatsapp" && draft && draft.status !== "approved" && (
            <Button variant="outline" onClick={() => void persist("pending")}>
              <Send className="h-4 w-4" />
              Save &amp; submit for approval
            </Button>
          )}
          <Button onClick={() => void persist()}>
            Save Template
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ *
 * Campaign wizard
 * ------------------------------------------------------------------ */

type WizardSeed = {
  key: number;
  template?: { id: string; name: string; body: string; subject: string };
  body?: string;
  subject?: string;
};

const STEPS = ["Campaign", "Audience", "Message", "Review & Send"] as const;
type WizardMode = "Select Leads" | "Upload File" | "Past Campaigns";

function CampaignWizard({
  open,
  onClose,
  channel,
  campaigns,
  seed,
}: {
  open: boolean;
  onClose: () => void;
  channel: CampaignChannel;
  campaigns: CampaignDto[];
  seed: WizardSeed;
}) {
  const apiChannel = apiChannelFor(channel);
  const label = channelLabel(channel);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<WizardMode>("Select Leads");
  const [name, setName] = useState(
    seed.template ? `${seed.template.name} Campaign` : "",
  );
  const [audienceModule, setAudienceModule] = useState<"leads" | "customers">("leads");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [uploadFile, setUploadFile] = useState("");
  const [uploadRecordIds, setUploadRecordIds] = useState<string[]>([]);
  const [selectedPastId, setSelectedPastId] = useState("");
  const [templateId, setTemplateId] = useState(seed.template?.id ?? "");
  const [subject, setSubject] = useState(seed.template?.subject ?? seed.subject ?? "");
  const [body, setBody] = useState(seed.template?.body ?? seed.body ?? "");
  const [schedule, setSchedule] = useState("Send now");
  const [sendDate, setSendDate] = useState("");
  const [sendTime, setSendTime] = useState("10:00");
  const [fallback, setFallback] = useState("off");
  const [testingEmail, setTestingEmail] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const templatesQuery = useMessageTemplates(apiChannel);
  const workspaceTemplates = useMemo(
    () => (templatesQuery.data ?? []).map((template) => apiToWorkspace(template, channel)),
    [templatesQuery.data, channel],
  );
  const usableTemplates =
    channel === "whatsapp"
      ? workspaceTemplates.filter((template) => template.status === "approved")
      : workspaceTemplates;
  const selectedTemplate =
    workspaceTemplates.find(
      (template) =>
        template.id === templateId && (channel !== "whatsapp" || template.status === "approved"),
    ) ?? null;
  const blockedTemplateCount =
    channel === "whatsapp" ? workspaceTemplates.length - usableTemplates.length : 0;

  const facets = useModuleFacets(audienceModule);
  const statusEntries = useMemo(
    () =>
      Object.entries(facets.data?.statusCounts ?? {}).sort(
        (left, right) => right[1] - left[1],
      ),
    [facets.data],
  );
  const totalRecords = statusEntries.reduce((sum, [, count]) => sum + count, 0);

  const pastCampaign =
    campaigns.find((campaign) => campaign.channel === channel && campaign.id === selectedPastId) ??
    null;

  const audience =
    mode === "Select Leads"
      ? { audienceModule, statuses: selectedStatuses, recordIds: [] as string[] }
      : mode === "Upload File"
        ? { audienceModule: "leads", statuses: [] as string[], recordIds: uploadRecordIds }
        : {
            audienceModule: pastCampaign?.audienceModule ?? "leads",
            statuses: pastCampaign?.statuses ?? [],
            recordIds: pastCampaign?.recordIds ?? [],
          };

  const previewQuery = useQuery({
    queryKey: [
      "campaigns",
      "audience-preview",
      channel,
      audience.audienceModule,
      audience.statuses.join("|"),
      audience.recordIds.join("|"),
    ],
    queryFn: () =>
      api.post<AudiencePreviewDto>("/campaigns/audience/preview", {
        channel,
        audienceModule: audience.audienceModule,
        statuses: audience.statuses,
        recordIds: audience.recordIds,
      }),
    enabled: open && step === 3,
  });

  const createCampaign = useCreateCampaign();
  const sendCampaign = useSendCampaign();

  const toggleStatus = (status: string) => {
    setSelectedStatuses((current) => {
      if (current.length === 0) return [status];
      if (current.includes(status)) {
        const next = current.filter((item) => item !== status);
        return next.length === 0 ? [] : next;
      }
      return [...current, status];
    });
  };

  const insertBodyToken = (token: string) => setBody((current) => `${current}${token}`);

  /**
   * Moves to the next step only when the current one is complete, so nobody
   * reaches "Send" with an unnamed campaign, an empty audience or no message.
   */
  const goNext = () => {
    if (step === 0 && !name.trim()) {
      toast.error("Give the campaign a name to continue.");
      return;
    }
    if (step === 1) {
      if (mode === "Upload File" && uploadRecordIds.length === 0) {
        toast.error("Upload and import a recipient file to continue.");
        return;
      }
      if (mode === "Past Campaigns" && !pastCampaign) {
        toast.error("Select a previous campaign to reuse its audience.");
        return;
      }
    }
    if (step === 2) {
      if (channel === "whatsapp" && !selectedTemplate) {
        toast.error("Choose an approved WhatsApp template to continue.");
        return;
      }
      if (channel === "email" && (!subject.trim() || !body.trim())) {
        toast.error("Add the email subject and message to continue.");
        return;
      }
      if (channel === "sms" && !body.trim()) {
        toast.error("Write the SMS message to continue.");
        return;
      }
    }
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const sendTestEmail = async () => {
    if (!subject.trim() || !body.trim()) {
      toast.error("Add the email subject and message before sending a test.");
      return;
    }
    setTestingEmail(true);
    try {
      await api.post("/campaigns/test-email", { subject: subject.trim(), body });
      toast.success("Test email sent to your inbox.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send test email");
    } finally {
      setTestingEmail(false);
    }
  };

  const submitCampaign = async () => {
    if (!name.trim()) {
      toast.error("Campaign name is required");
      setStep(0);
      return;
    }
    if (mode === "Upload File" && uploadRecordIds.length === 0) {
      toast.error("Upload and import a recipient CSV/XLSX first");
      setStep(1);
      return;
    }
    if (mode === "Past Campaigns") {
      if (!pastCampaign) {
        toast.error("Select a previous campaign audience to reuse");
        setStep(1);
        return;
      }
    }
    if (channel === "whatsapp") {
      if (!selectedTemplate) {
        toast.error("Choose an approved WhatsApp template before sending.");
        setStep(2);
        return;
      }
    } else if (channel === "email") {
      if (!subject.trim()) {
        toast.error("Email subject is required");
        setStep(2);
        return;
      }
      if (!body.trim()) {
        toast.error("Write the email message before continuing.");
        setStep(2);
        return;
      }
    } else if (!body.trim()) {
      toast.error("Write the SMS message before continuing.");
      setStep(2);
      return;
    }

    let scheduledFor: string | null = null;
    if (schedule === "Schedule for later") {
      const parsed = new Date(`${sendDate}T${sendTime}:00`);
      if (!sendDate || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        toast.error("Choose a future send date and time.");
        setStep(3);
        return;
      }
      scheduledFor = parsed.toISOString();
    }

    let campaign: CampaignDto;
    try {
      campaign = await createCampaign.mutateAsync({
        name: name.trim(),
        channel,
        subject: channel === "email" ? subject.trim() : "",
        body: channel === "whatsapp" ? selectedTemplate!.body : body,
        audienceModule: audience.audienceModule,
        statuses: audience.statuses,
        recordIds: audience.recordIds,
        scheduledFor,
        fallbackSms: channel === "whatsapp" && fallback === "on",
        ...(channel === "whatsapp" && selectedTemplate?.name
          ? { templateName: selectedTemplate.name }
          : {}),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create campaign");
      return;
    }

    let preview: AudiencePreviewDto;
    try {
      preview = await api.get<AudiencePreviewDto>(`/campaigns/${campaign.id}/audience`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not verify campaign audience. Draft saved; sending was stopped.",
      );
      return;
    }

    if (scheduledFor) {
      toast.success(
        `Scheduled for ${preview.eligible} recipients${
          preview.skippedNoAddress + preview.skippedOptedOut
            ? ` · ${preview.skippedNoAddress + preview.skippedOptedOut} excluded`
            : ""
        }`,
      );
      onClose();
      return;
    }
    if (preview.eligible === 0) {
      toast.error(
        `No eligible recipients. ${preview.skippedNoAddress} have no address; ${preview.skippedOptedOut} lack consent or opted out. Draft saved.`,
      );
      return;
    }
    toast(`Send to ${preview.eligible} eligible recipients? (${preview.skippedNoAddress + preview.skippedOptedOut} excluded)`, {
      action: {
        label: "Send now",
        onClick: () => {
          sendCampaign.mutate(campaign.id, {
            onSuccess: () => {
              toast.success(
                channel === "email"
                  ? "Email campaign queued — unsubscribe link auto-added"
                  : channel === "whatsapp" && fallback === "on"
                    ? "WhatsApp campaign queued with SMS fallback"
                    : "Campaign queued for delivery",
              );
              onClose();
            },
            onError: (error) =>
              toast.error(
                error instanceof Error
                  ? error.message
                  : `Campaign created, but sending failed. Check ${label} provider setup.`,
              ),
          });
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => {
          toast.info("Campaign draft saved. Nothing was sent.");
          onClose();
        },
      },
      duration: 12000,
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(value) => (!value ? onClose() : undefined)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New {label} Campaign</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          {STEPS.map((stepLabel, index) => (
            <div key={stepLabel} className="flex flex-1 items-center gap-2">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  index <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {index + 1}
              </span>
              <span
                className={`hidden text-xs font-medium sm:block ${
                  index <= step ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {stepLabel}
              </span>
              {index < STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 ${index < step ? "bg-primary" : "bg-muted"}`} />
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
                  required: true,
                  placeholder:
                    channel === "whatsapp"
                      ? "e.g. December Goa Offer"
                      : channel === "email"
                        ? "e.g. January Bali Newsletter"
                        : "e.g. Festive SMS Blast",
                  value: name,
                  onChange: setName,
                }}
              />
              <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground sm:col-span-1">
                <p className="font-semibold text-foreground">{label} campaign</p>
                <p className="mt-1">{CHANNEL_OPTIONS.find((option) => option.value === channel)?.description}</p>
                <p className="mt-1">
                  The sender is configured in <a className="font-medium text-primary underline" href="/integrations">Integrations</a>.
                </p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { n: "Upload File", icon: Upload },
                    { n: "Select Leads", icon: Users },
                    { n: "Past Campaigns", icon: History },
                  ] as Array<{ n: WizardMode; icon: LucideIcon }>
                ).map((item) => (
                  <button
                    key={item.n}
                    type="button"
                    onClick={() => setMode(item.n)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
                      mode === item.n
                        ? "border-primary bg-primary text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.n}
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
                          for (let index = 0; index < bytes.length; index += 0x8000) {
                            binary += String.fromCharCode(
                              ...bytes.subarray(index, index + 0x8000),
                            );
                          }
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
                            `${result.created} recipients imported${
                              result.skipped ? `; ${result.skipped} skipped` : ""
                            }`,
                          );
                        } catch (error) {
                          toast.error(
                            error instanceof Error ? error.message : "Could not import recipients",
                          );
                        }
                      })();
                      event.target.value = "";
                    }}
                  />
                </label>
              )}

              {mode === "Select Leads" && (
                <div className="space-y-3 rounded-[16px] border border-border/70 bg-muted/25 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">
                        Audience module
                      </span>
                      <select
                        value={audienceModule}
                        onChange={(event) => {
                          setAudienceModule(event.target.value as "leads" | "customers");
                          setSelectedStatuses([]);
                        }}
                        className={inputCls}
                      >
                        <option value="leads">Leads &amp; enquiries</option>
                        <option value="customers">Customers</option>
                      </select>
                    </label>
                    <div className="self-end text-xs text-muted-foreground">
                      {channel === "email"
                        ? "Unsubscribed contacts are skipped; every email gets an unsubscribe link automatically."
                        : "Only opted-in contacts are messaged; contacts without consent or who opted out are skipped."}
                    </div>
                  </div>

                  {facets.isLoading ? (
                    <p className="text-xs text-muted-foreground">Loading statuses…</p>
                  ) : statusEntries.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      This module has no records yet. Add leads first or upload a file.
                    </p>
                  ) : (
                    <div>
                      <p className="text-sm font-medium">Choose statuses for this campaign</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Leave all statuses unselected to target all {totalRecords.toLocaleString("en-IN")} records.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <label className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={selectedStatuses.length === 0}
                            onChange={() => setSelectedStatuses([])}
                          />
                          All statuses: {totalRecords.toLocaleString("en-IN")}
                        </label>
                        {statusEntries.map(([status, count]) => (
                          <label
                            key={status}
                            className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={selectedStatuses.includes(status)}
                              onChange={() => toggleStatus(status)}
                            />
                            {status}: {count.toLocaleString("en-IN")}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {mode === "Past Campaigns" && (
                <div className="divide-y rounded-xl border">
                  {campaigns.filter((campaign) => campaign.channel === channel).length === 0 ? (
                    <p className="p-4 text-xs text-muted-foreground">
                      No past campaign on this channel yet.
                    </p>
                  ) : (
                    campaigns
                      .filter((campaign) => campaign.channel === channel)
                      .map((campaign) => (
                        <label key={campaign.id} className="flex items-center gap-3 p-3 text-sm">
                          <input
                            type="radio"
                            name="past-campaign"
                            checked={selectedPastId === campaign.id}
                            onChange={() => setSelectedPastId(campaign.id)}
                            className="h-4 w-4 accent-primary"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{campaign.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {campaign.audienceModule} · {campaign.total.toLocaleString("en-IN")} recipients
                            </span>
                          </span>
                          <StatusPill v={campaign.status} />
                        </label>
                      ))
                  )}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {channel === "whatsapp" ? (
                  usableTemplates.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground sm:col-span-2">
                      {templatesQuery.isLoading ? (
                        "Loading saved WhatsApp templates…"
                      ) : (
                        <div className="space-y-2">
                          <p>
                            No approved WhatsApp template yet. A WhatsApp campaign cannot be sent
                            without one — save a template, submit it for review, and{" "}
                            <strong>Mark approved</strong> once Meta approves it.
                            {blockedTemplateCount > 0 &&
                              ` (${blockedTemplateCount} template${blockedTemplateCount > 1 ? "s" : ""} still awaiting approval.)`}
                          </p>
                          <Button size="sm" variant="outline" onClick={() => setPickerOpen(true)}>
                            Open template library
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <FieldInput
                        f={{
                          label: "Approved WhatsApp template",
                          type: "select",
                          required: true,
                          options: [
                            "Choose an approved template",
                            ...usableTemplates.map((template) => template.name),
                          ],
                          value: selectedTemplate?.name ?? "Choose an approved template",
                          onChange: (value) => {
                            const picked = usableTemplates.find(
                              (template) => template.name === value,
                            );
                            setTemplateId(picked?.id ?? "");
                            setBody(picked?.body ?? "");
                          },
                        }}
                      />
                      {blockedTemplateCount > 0 && (
                        <p className="self-end text-[11px] text-muted-foreground">
                          {blockedTemplateCount} template{blockedTemplateCount > 1 ? "s" : ""} are
                          still draft or pending approval.
                        </p>
                      )}
                    </>
                  )
                ) : (
                  <FieldInput
                    f={{
                      label: channel === "email" ? "Saved email template (optional)" : "Saved SMS template (optional)",
                      type: "select",
                      options: [
                        "Write a new message",
                        ...usableTemplates.map((template) => template.name),
                      ],
                      value: selectedTemplate?.name ?? "Write a new message",
                      onChange: (value) => {
                        const picked = usableTemplates.find(
                          (template) => template.name === value,
                        );
                        setTemplateId(picked?.id ?? "");
                        if (picked) {
                          setBody(picked.body);
                          if (channel === "email") setSubject(picked.subject);
                        }
                      },
                    }}
                  />
                )}

                {channel === "email" && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Email subject <span className="text-destructive">*</span>
                    </span>
                    <input
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      placeholder="e.g. {{destination}} festive offer — {{price}}"
                      className={inputCls}
                    />
                  </label>
                )}

                {channel !== "whatsapp" && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      {channel === "email" ? "Email message" : "SMS message"}{" "}
                      <span className="text-destructive">*</span>
                    </span>
                    <textarea
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      rows={channel === "email" ? 8 : 4}
                      maxLength={channel === "sms" ? 1600 : 4000}
                      placeholder="Use {{name}}, {{destination}}, {{price}}, {{dates}}…"
                      className={textareaCls}
                    />
                    {channel === "sms" && (
                      <span className="mt-1 block text-right text-[11px] text-muted-foreground">
                        {body.length} chars · {smsSegments(fillTemplate(body))} segment
                        {smsSegments(fillTemplate(body)) > 1 ? "s" : ""}
                      </span>
                    )}
                  </label>
                )}

                {channel !== "whatsapp" && (
                  <div className="sm:col-span-2">
                    <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                      Insert variable
                    </p>
                    <VariableChips body={body} onInsert={insertBodyToken} />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    Preview with sample values
                  </p>
                  <MessagePreview
                    channel={channel}
                    {...(channel === "email" && subject ? { subject } : {})}
                    {...(selectedTemplate?.header ? { header: selectedTemplate.header } : {})}
                    {...(selectedTemplate?.footer ? { footer: selectedTemplate.footer } : {})}
                    body={channel === "whatsapp" ? selectedTemplate?.body ?? "" : body}
                  />
                  {channel === "email" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      disabled={testingEmail}
                      onClick={() => void sendTestEmail()}
                    >
                      {testingEmail ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Mail className="h-3.5 w-3.5" />
                      )}
                      Send test email to me
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <p className="text-xs font-semibold text-foreground">Review before you send</p>
                <dl className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
                  <div className="flex gap-1.5">
                    <dt className="text-muted-foreground">Campaign:</dt>
                    <dd className="font-medium text-foreground">{name.trim() || "—"}</dd>
                  </div>
                  <div className="flex gap-1.5">
                    <dt className="text-muted-foreground">Channel:</dt>
                    <dd className="font-medium text-foreground">{label}</dd>
                  </div>
                  <div className="flex gap-1.5 sm:col-span-2">
                    <dt className="shrink-0 text-muted-foreground">Message:</dt>
                    <dd className="min-w-0 flex-1 truncate font-medium text-foreground">
                      {channel === "whatsapp"
                        ? selectedTemplate?.name ?? "No template selected"
                        : body.trim()
                          ? channel === "email"
                            ? `${subject.trim()} — ${body.trim()}`
                            : body.trim()
                          : "No message written"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FieldInput
                  f={{
                    label: "Schedule",
                    type: "select",
                    options: ["Send now", "Schedule for later"],
                    value: schedule,
                    onChange: setSchedule,
                  }}
                />
                {channel === "whatsapp" && (
                  <FieldInput
                    f={{
                      label: "Fallback to SMS if not read in 24h",
                      type: "checkbox",
                      value: fallback,
                      onChange: setFallback,
                    }}
                  />
                )}
                {schedule === "Schedule for later" && (
                  <>
                    <FieldInput
                      f={{
                        label: "Send Date",
                        type: "date",
                        required: true,
                        value: sendDate,
                        onChange: setSendDate,
                      }}
                    />
                    <FieldInput
                      f={{
                        label: "Send Time",
                        type: "text",
                        required: true,
                        placeholder: "10:00",
                        value: sendTime,
                        onChange: setSendTime,
                      }}
                    />
                  </>
                )}
              </div>

              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <p className="text-xs font-semibold text-foreground">Audience check (live)</p>
                {previewQuery.isLoading ? (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking eligible recipients…
                  </p>
                ) : previewQuery.isError ? (
                  <p className="mt-1 text-xs text-destructive">
                    {previewQuery.error instanceof Error
                      ? previewQuery.error.message
                      : "Could not preview audience."}
                  </p>
                ) : previewQuery.data ? (
                  <>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                      <Pill tone="green">{previewQuery.data.eligible} eligible</Pill>
                      <Pill tone="orange">{previewQuery.data.skippedOptedOut} no consent / opted out</Pill>
                      <Pill tone="gray">{previewQuery.data.skippedNoAddress} no address</Pill>
                      <Pill tone="blue">{previewQuery.data.total} total records</Pill>
                    </div>
                    {previewQuery.data.sample.length > 0 && (
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Sample:{" "}
                        {previewQuery.data.sample
                          .slice(0, 4)
                          .map((member) => `${member.name || member.reference} (${member.address})`)
                          .join(", ")}
                      </p>
                    )}
                    {previewQuery.data.eligible === 0 && (
                      <p className="mt-2 text-[11px] font-medium text-destructive">
                        No eligible recipients yet — check the audience or consent before sending.
                      </p>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-between gap-2 pt-2">
          <Button
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((current) => Math.max(0, current - 1))}
          >
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={goNext}>Next</Button>
          ) : (
            <Button
              onClick={() => void submitCampaign()}
              disabled={createCampaign.isPending || sendCampaign.isPending}
            >
              {createCampaign.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {schedule === "Schedule for later" ? "Schedule Campaign" : "Create Campaign"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{label} templates</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Pick a template to use in this campaign. For WhatsApp, only Meta-approved templates can be
            sent — save and submit a template, then mark it approved once Meta confirms it.
          </p>
          <TemplateLibrary
            channel={channel}
            onUse={(template) => {
              setTemplateId(template.id);
              setBody(template.body);
              if (channel === "email") setSubject(template.subject);
              setPickerOpen(false);
              toast.success(`"${template.name}" applied to this campaign.`);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
