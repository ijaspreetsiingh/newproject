import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Clock,
  FileText,
  Filter,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useBotFlows, useCreateBotFlow, useToggleBotFlow, useUpdateBotFlow } from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import { demoOnly } from "@/lib/crm-data";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  DataTablePro,
  PageHeader,
  Pill,
  Progress,
  Stat,
  Stats,
  StatusPill,
  meta,
  type Tone,
  type ProCol,
} from "@/components/crm/kit";

export const Route = createFileRoute("/whatsapp/automation")({
  head: () =>
    meta(
      "WhatsApp Automation",
      "Configure incoming-lead, meeting, status and payment-based WhatsApp automations, rule builder and drip sequences.",
    ),
  component: WhatsAppAutomation,
});

type Automation = {
  id: number;
  backendId?: string;
  title: string;
  desc: string;
  trigger: string;
  conditions: string[];
  action: string;
  delay: string;
  lastRun: string;
  runs: number;
  replyRate: number;
  on: boolean;
  icon: "zap" | "clock" | "users" | "file" | "wallet";
  dripSteps?: Step[];
  stopRules?: Record<string, boolean>;
};

const ICONS = { zap: Zap, clock: Clock, users: Users, file: FileText, wallet: Wallet } as const;

const TRIGGERS = [
  "New lead created (any source)",
  "Lead status changes",
  "Meeting scheduled",
  "Quotation sent, no reply in 48h",
  "Invoice payment overdue",
  "Keyword received on WhatsApp",
];
const ACTIONS = [
  "Send WhatsApp template",
  "Start drip sequence",
  "Assign to sales exec",
  "Add tag & notify team",
  "Schedule follow-up task",
];
const STOP_CRITERIA = ["Reply received", "Converted", "Opted out", "Negative sentiment"];
const TEMPLATE_OPTIONS = [
  "diwali_offer_2026",
  "followup_quotation",
  "payment_reminder",
  "kashmir_group_departure",
];

type Step = { id: number; day: string; msg: string };

const SEED_STEPS: Step[] = demoOnly([
  { id: 1, day: "0", msg: "Hi {{name}}, we tried calling you. When is a good time to connect?" },
  { id: 2, day: "1", msg: "Sharing our best {{destination}} packages for you." },
  { id: 3, day: "3", msg: "Any questions about the itinerary? Happy to help!" },
  { id: 4, day: "7", msg: "Limited seats left for {{destination}} — book now and save 10%." },
]);

const SEED_AUTOMATIONS: Automation[] = demoOnly([
  {
    id: 1,
    title: "Incoming Leads",
    desc: "Instantly greet every new incoming lead and start qualification.",
    trigger: "New lead created (any source)",
    conditions: ["Source is any", "Not marked as spam"],
    action: "Send WhatsApp template",
    delay: "Immediately",
    lastRun: "2 min ago",
    runs: 1284,
    replyRate: 46,
    on: true,
    icon: "zap",
  },
  {
    id: 2,
    title: "Meeting-based",
    desc: "Send reminders before and after scheduled meetings and site visits.",
    trigger: "Meeting scheduled",
    conditions: ["Meeting type = Site Visit"],
    action: "Send WhatsApp template",
    delay: "30 min before",
    lastRun: "1 hour ago",
    runs: 342,
    replyRate: 61,
    on: true,
    icon: "clock",
  },
  {
    id: 3,
    title: "Status-based",
    desc: "Automatically follow up when a lead is marked No Answer or Call Back.",
    trigger: "Lead status changes",
    conditions: ["Status = No Answer", "Status = Call Back"],
    action: "Start drip sequence",
    delay: "After 2 hours",
    lastRun: "18 min ago",
    runs: 2210,
    replyRate: 38,
    on: true,
    icon: "users",
  },
  {
    id: 4,
    title: "Abandoned Quotation",
    desc: "Nudge leads who received a quotation but did not respond.",
    trigger: "Quotation sent, no reply in 48h",
    conditions: ["Quotation status = Sent", "No reply received"],
    action: "Start drip sequence",
    delay: "After 48 hours",
    lastRun: "3 hours ago",
    runs: 486,
    replyRate: 29,
    on: false,
    icon: "file",
  },
  {
    id: 5,
    title: "Payment Reminder",
    desc: "Remind clients about outstanding invoices and EMI instalments.",
    trigger: "Invoice payment overdue",
    conditions: ["Invoice status = Pending", "Due date passed"],
    action: "Send WhatsApp template",
    delay: "On due date + 1 day",
    lastRun: "Yesterday",
    runs: 158,
    replyRate: 72,
    on: true,
    icon: "wallet",
  },
]);

type Sequence = {
  id: number;
  name: string;
  trigger: string;
  steps: number;
  active: boolean;
  sent: number;
  replied: number;
  replyRate: number;
};

const SEED_SEQUENCES: Sequence[] = demoOnly([
  { id: 1, name: "30-Day Retargeting", trigger: "No answer / no reply", steps: 6, active: true, sent: 4820, replied: 612, replyRate: 13 },
  { id: 2, name: "Post-Quotation Follow-up", trigger: "Quotation sent", steps: 4, active: true, sent: 1960, replied: 402, replyRate: 21 },
  { id: 3, name: "Win-back (30 days)", trigger: "Lost lead", steps: 5, active: false, sent: 1120, replied: 74, replyRate: 7 },
  { id: 4, name: "Payment Chase Sequence", trigger: "Invoice overdue", steps: 3, active: true, sent: 640, replied: 318, replyRate: 50 },
  { id: 5, name: "Festive Offer Blast", trigger: "Manual start", steps: 2, active: false, sent: 2210, replied: 188, replyRate: 9 },
]);

function WhatsAppAutomation() {
  const flowsQuery = useBotFlows();
  const toggleFlow = useToggleBotFlow();
  const updateFlow = useUpdateBotFlow();
  const createFlow = useCreateBotFlow();
  const auto: Automation[] = (flowsQuery.data ?? []).map((flow) => {
    const step = flow.steps[0];
    const meta = step?.meta ?? {};
    return { id: numericId(flow.id), backendId: flow.id, title: flow.name,
      desc: String(meta["desc"] ?? ""), trigger: flow.trigger || "Keyword received on WhatsApp",
      conditions: Array.isArray(meta["conditions"]) ? meta["conditions"] as string[] : [],
      action: String(meta["action"] ?? step?.text ?? "Send WhatsApp template"),
      delay: String(meta["delay"] ?? "Immediately"), lastRun: flow.runs ? `${flow.runs} recorded runs` : "No recorded runs",
      runs: flow.runs, replyRate: flow.replyRate ?? 0, on: flow.isActive,
      icon: (meta["icon"] === "clock" || meta["icon"] === "users" || meta["icon"] === "file" || meta["icon"] === "wallet" ? meta["icon"] : "zap") as Automation["icon"],
      ...(Array.isArray(meta["dripSteps"]) ? { dripSteps: meta["dripSteps"] as Step[] } : {}),
      ...(typeof meta["stops"] === "object" && meta["stops"] !== null ? { stopRules: meta["stops"] as Record<string, boolean> } : {}) };
  });
  const seqs: Sequence[] = (flowsQuery.data ?? []).map((flow) => ({
    id: numericId(flow.id), name: flow.name, trigger: flow.trigger || "—", steps: flow.steps.length,
    active: flow.isActive, sent: flow.runs, replied: flow.replies ?? 0, replyRate: flow.replyRate ?? 0,
  }));
  const [editingId, setEditingId] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  const activeCount = auto.filter((a) => a.on).length;
  const totalRuns = auto.reduce((n, a) => n + a.runs, 0);
  const avgReply = Math.round(auto.reduce((n, a) => n + a.replyRate, 0) / auto.length);

  const toggle = (id: number, v: boolean) => {
    const flow = flowsQuery.data?.find((item) => numericId(item.id) === id);
    if (!flow || flow.isActive === v) return;
    toggleFlow.mutate(flow.id, { onSuccess: () => toast(v ? "Automation turned ON" : "Automation paused"), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update automation") });
  };

  const persist = (a: Automation, steps: Step[], stops: Record<string, boolean>) => {
    const payload = { name: a.title.trim(), channel: "whatsapp", trigger: a.trigger,
      isActive: a.on, steps: [{ id: "rule", type: "message", text: a.action,
        delaySeconds: Math.max(0, Math.round(Number.parseFloat(a.delay) || 0) * (a.delay.toLowerCase().includes("hour") ? 3600 : a.delay.toLowerCase().includes("day") ? 86400 : 60)),
        meta: { desc: a.desc, conditions: a.conditions, action: a.action, delay: a.delay, icon: a.icon, stops, dripSteps: steps } }] };
    const done = () => { setOpen(false); setEditingId(null); toast.success(`Automation "${a.title}" saved`); };
    const failed = (e: unknown) => toast.error(e instanceof Error ? e.message : "Could not save automation");
    if (a.backendId) updateFlow.mutate({ id: a.backendId, input: payload }, { onSuccess: done, onError: failed });
    else createFlow.mutate(payload, { onSuccess: done, onError: failed });
  };

  const toggleSeq = (id: number, v: boolean) => {
    toggle(id, v);
  };

  const cols: ProCol<Sequence>[] = [
    { key: "name", label: "Sequence", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "trigger", label: "Trigger", render: (r) => <span className="text-xs text-muted-foreground">{r.trigger}</span> },
    { key: "steps", label: "Steps", render: (r) => <Pill tone="blue">{r.steps} steps</Pill> },
    {
      key: "active",
      label: "Active",
      render: (r) => <Switch checked={r.active} onCheckedChange={(v) => toggleSeq(r.id, v)} />,
    },
    { key: "sent", label: "Sent", align: "right", sortValue: (r) => r.sent, render: (r) => r.sent.toLocaleString("en-IN") },
    { key: "replied", label: "Replied", align: "right", sortValue: (r) => r.replied, render: (r) => r.replied.toLocaleString("en-IN") },
    {
      key: "replyRate",
      label: "Reply rate",
      className: "w-40",
      sortValue: (r) => r.replyRate,
      render: (r) => <Progress value={r.replyRate} tone={toneForRate(r.replyRate)} showLabel />,
    },
    {
      key: "act",
      label: "",
      render: (r) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setEditingId(r.id);
            setOpen(true);
          }}
        >
          Open
        </Button>
      ),
    },
  ];

  const current = auto.find((a) => a.id === editingId) ?? (editingId === -1 ? { id: -1, title: "New WhatsApp automation", desc: "", trigger: TRIGGERS[0] ?? "", conditions: [], action: ACTIONS[0] ?? "", delay: "Immediately", lastRun: "No recorded runs", runs: 0, replyRate: 0, on: true, icon: "zap" as const } : null);

  return (
    <div>
      <PageHeader
        title="WhatsApp Automation"
        subtitle={`${activeCount} of ${auto.length} automations active · ${totalRuns.toLocaleString("en-IN")} messages triggered · ${avgReply}% avg reply rate`}
        actions={
          <Button size="sm" onClick={() => { setEditingId(-1); setOpen(true); }}>
            <Plus className="h-4 w-4" />
            New Automation
          </Button>
        }
      />

      <Stats cols={4}>
        <Stat label="Active automations" value={`${activeCount}/${auto.length}`} tone="green" sub="Live on WhatsApp" />
        <Stat label="Messages triggered" value={totalRuns.toLocaleString("en-IN")} sub="This month" />
        <Stat label="Avg reply rate" value={`${avgReply}%`} tone="violet" sub="Across automations" />
        <Stat label="Drip sequences" value={seqs.filter((s) => s.active).length} tone="orange" sub="Currently running" />
      </Stats>

      {flowsQuery.isLoading && <Card><p className="text-sm text-muted-foreground">Loading WhatsApp flows…</p></Card>}
      {flowsQuery.isError && <Card><p className="text-sm text-destructive">{flowsQuery.error instanceof Error ? flowsQuery.error.message : "Could not load automation flows."}</p></Card>}

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {auto.map((a) => {
          const Icon = ICONS[a.icon];
          return (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-info-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{a.title}</h3>
                    <StatusPill v={a.on ? "Active" : "Paused"} />
                  </div>
                </div>
                <Switch checked={a.on} onCheckedChange={(v) => toggle(a.id, v)} />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{a.desc}</p>

              <div className="mt-3 space-y-1.5 rounded-lg bg-muted/50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Zap className="h-3.5 w-3.5 text-primary" />
                  IF: {a.trigger}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Filter className="h-3.5 w-3.5" />
                  {a.conditions.join(" · ")}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" />
                  THEN: {a.action} ({a.delay})
                </p>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border p-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Runs</p>
                  <p className="text-sm font-bold">{a.runs.toLocaleString("en-IN")}</p>
                </div>
                <div className="rounded-lg border p-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Reply</p>
                  <p className="text-sm font-bold">{a.replyRate}%</p>
                </div>
                <div className="rounded-lg border p-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Last run</p>
                  <p className="text-xs font-semibold">{a.lastRun}</p>
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingId(a.id);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit rule
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-5">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Drip Sequences</h2>
        <DataTablePro
          cols={cols}
          rows={seqs}
          getRowId={(r) => r.id}
          label="sequences"
          selectable={false}
          empty="No drip sequences created yet."
          toolbar={<div className="border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">Multi-day follow-up sequences delivered over WhatsApp Business API</div>}
        />
      </div>

      <AutomationDrawer
        key={current?.backendId ?? current?.id ?? "none"}
        automation={current}
        open={open}
        onOpenChange={setOpen}
        onSave={persist}
      />
    </div>
  );
}

function toneForRate(v: number): Tone {
  if (v >= 40) return "green";
  if (v >= 20) return "orange";
  return "red";
}

function AutomationDrawer({
  automation,
  open,
  onOpenChange,
  onSave,
}: {
  automation: Automation | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (a: Automation, steps: Step[], stops: Record<string, boolean>) => void;
}) {
  const [form, setForm] = useState<Automation | null>(automation);
  const [steps, setSteps] = useState<Step[]>(automation?.dripSteps ?? SEED_STEPS);
  const [stops, setStops] = useState<Record<string, boolean>>(automation?.stopRules ?? {
    "Reply received": true,
    Converted: true,
    "Opted out": true,
    "Negative sentiment": false,
  });

  if (!form) return null;

  const addStep = () =>
    setSteps((prev) => [...prev, { id: Math.max(0, ...prev.map((s) => s.id)) + 1, day: "10", msg: "" }]);
  const removeStep = (id: number) => setSteps((prev) => prev.filter((s) => s.id !== id));
  const updateStep = (id: number, patch: Partial<Step>) =>
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const move = (id: number, dir: -1 | 1) =>
    setSteps((prev) => {
      const i = prev.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      const a = next[i];
      const b = next[j];
      if (!a || !b) return prev;
      next[i] = b;
      next[j] = a;
      return next;
    });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Rule Builder — {form.title}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-4">
          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <div className="mb-3 flex items-center gap-2">
              <Pill tone="blue">IF</Pill>
              <h4 className="text-sm font-semibold">Trigger condition</h4>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Trigger</span>
              <select
                value={form.trigger}
                onChange={(e) => setForm({ ...form, trigger: e.target.value })}
                className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
              >
                {TRIGGERS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {form.conditions.map((c) => (
                <Pill key={c} tone="gray">
                  {c}
                </Pill>
              ))}
              <button
                onClick={() => setForm({ ...form, conditions: [...form.conditions, "New condition"] })}
                className="rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
              >
                + Add condition
              </button>
            </div>
          </div>

          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <div className="mb-3 flex items-center gap-2">
              <Pill tone="green">THEN</Pill>
              <h4 className="text-sm font-semibold">Action</h4>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Action</span>
                <select
                  value={form.action}
                  onChange={(e) => setForm({ ...form, action: e.target.value })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
                >
                  {ACTIONS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Template</span>
                <select className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none">
                  {TEMPLATE_OPTIONS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Delay before sending</span>
                <input
                  value={form.delay}
                  onChange={(e) => setForm({ ...form, delay: e.target.value })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                />
              </label>
            </div>
          </div>

          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-sm font-semibold">
                <MessageSquare className="h-4 w-4 text-violet" />
                Drip sequence steps
              </h4>
              <Button variant="outline" size="sm" onClick={addStep}>
                <Plus className="h-3.5 w-3.5" />
                Add Step
              </Button>
            </div>
            <div className="space-y-2">
              {steps.map((s, i) => (
                <div key={s.id} className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div className="flex flex-col">
                    <button
                      onClick={() => move(s.id, -1)}
                      disabled={i === 0}
                      className="grid h-5 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => move(s.id, 1)}
                      disabled={i === steps.length - 1}
                      className="mt-0.5 grid h-5 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                  <input
                    value={s.day}
                    onChange={(e) => updateStep(s.id, { day: e.target.value })}
                    className="h-8 w-14 rounded-[10px] border border-input bg-card px-2 text-xs"
                    title="Day offset"
                  />
                  <input
                    value={s.msg}
                    onChange={(e) => updateStep(s.id, { msg: e.target.value })}
                    placeholder="Message text... use {{name}} {{destination}}"
                    className="h-8 flex-1 rounded-[10px] border border-input bg-card px-2 text-xs"
                  />
                  <button
                    onClick={() => removeStep(s.id)}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md border text-destructive hover:bg-accent"
                    title="Remove step"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <h4 className="mb-3 text-sm font-semibold">Automatic stop criteria</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {STOP_CRITERIA.map((c) => (
                <label key={c} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={stops[c] ?? false}
                    onChange={(e) => setStops((p) => ({ ...p, [c]: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                  {c}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => onSave(form, steps, stops)}>Save Rule</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
