import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Copy,
  GitBranch,
  History,
  LayoutTemplate,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings2,
  Sparkles,
  Split,
  Trash2,
  Workflow as WorkflowIcon,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  ACTION_DEFS,
  CONDITION_DEFS,
  SCOPE_NODE_ID,
  TRIGGER_DEFS,
  TRIGGER_MODULE,
  WORKFLOW_TEMPLATES,
  defaultConfig,
  graphSummary,
  nodeDef,
  readWorkflowScope,
  withWorkflowScope,
  workflowScopeLabel,
  type NodeConfig,
  type NodeDef,
  type RunResult,
  type WorkflowEdge,
  type WorkflowGraph,
  type WorkflowNode,
  type WorkflowNodeType,
  type WorkflowScope,
  type WorkflowScopeKind,
} from "@/lib/automation";
import { api } from "@/lib/api/client";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  useCreateWorkflow,
  useDeleteWorkflow,
  useDiscardWorkflowRun,
  useRetryWorkflowRun,
  useRunWorkflow,
  useUpdateWorkflow,
  useWorkflowRuns,
  useWorkflowRunsFor,
  useWorkflows,
  useModuleStatuses,
  usePersistentValue,
  type WorkflowDto,
  type WorkflowInput,
  type WorkflowRunDto,
} from "@/lib/api/hooks";
import { formatDateTime } from "@/lib/api/adapters";
import type { LeadForm } from "@/lib/forms";
import {
  Card,
  ConfirmDialog,
  DataTablePro,
  Empty,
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

export const Route = createFileRoute("/workflows")({
  head: () =>
    meta(
      "Workflows & Automation",
      "Design lead-to-cash automations on a visual canvas: new leads, quotations, WhatsApp, email, payments and AI-assisted follow-ups.",
    ),
  component: WorkflowsPage,
});

const MODULES = [
  { id: "leads", label: "Leads" },
  { id: "meetings", label: "Meetings" },
  { id: "quotations", label: "Quotations" },
  { id: "bookings", label: "Bookings" },
  { id: "finance", label: "Invoices & payments" },
  { id: "tasks", label: "Tasks" },
  { id: "customers", label: "Customers" },
  { id: "companies", label: "Companies" },
  { id: "packages", label: "Packages" },
  { id: "visa", label: "Visa & insurance" },
  { id: "suppliers", label: "Suppliers" },
  { id: "support", label: "Support tickets" },
  { id: "vouchers", label: "Vouchers" },
  { id: "hotels", label: "Hotels" },
  { id: "flights", label: "Flights" },
  { id: "groups", label: "Groups" },
  { id: "operations", label: "Trip operations" },
  { id: "itineraries", label: "Itineraries" },
  { id: "agents", label: "B2B agents" },
  { id: "deadlines", label: "Deadlines" },
  { id: "campaigns", label: "Marketing campaigns" },
];

const TABS = ["Workflows", "Run history", "AI copilot"];

const LEAD_SCOPE_OPTIONS: { label: string; kind: WorkflowScopeKind }[] = [
  { label: "All leads", kind: "all" },
  { label: "Manual entry only", kind: "manual" },
  { label: "Imported leads only", kind: "import" },
  { label: "Specific form", kind: "form" },
  { label: "Lead source", kind: "source" },
  { label: "Lead status", kind: "status" },
];

const OTHER_SCOPE_OPTIONS: { label: string; kind: WorkflowScopeKind }[] = [
  { label: "All records", kind: "all" },
  { label: "Source", kind: "source" },
  { label: "Status", kind: "status" },
];

/** Backend status values. The leads screen has friendly aliases, but an
 * automation compares the value stored on the record, so only these match. */
const LEAD_STATUSES = ["New", "Contacted", "Qualified", "Quoted", "Won", "Lost"];

const LEAD_SOURCES = [
  "Website",
  "WhatsApp",
  "Facebook",
  "Instagram",
  "Google Ads",
  "Justdial",
  "IndiaMART",
  "MakeMyTrip",
  "Booking.com",
  "Yatra",
  "Referral",
  "Walk-in",
  "Import",
];

function parseGraph(raw: string | null | undefined): WorkflowGraph | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { nodes?: unknown; edges?: unknown };
    if (!Array.isArray(parsed.nodes) || parsed.nodes.length === 0) return null;
    return {
      nodes: parsed.nodes as WorkflowNode[],
      edges: Array.isArray(parsed.edges) ? (parsed.edges as WorkflowEdge[]) : [],
    };
  } catch {
    return null;
  }
}

function emptyGraph(): WorkflowGraph {
  return {
    nodes: [
      {
        id: "n1",
        type: "trigger",
        kind: "lead_created",
        label: "New lead created",
        x: 80,
        y: 160,
      },
    ],
    edges: [],
  };
}

function moduleLabel(id: string): string {
  return MODULES.find((entry) => entry.id === id)?.label ?? id;
}

const TYPE_STYLE: Record<WorkflowNodeType, { chip: string; ring: string; dot: string; icon: typeof Zap }> = {
  trigger: { chip: "bg-info-soft text-primary", ring: "border-primary/40", dot: "bg-primary", icon: Zap },
  condition: { chip: "bg-warning-soft text-warning", ring: "border-warning/40", dot: "bg-warning", icon: Split },
  action: { chip: "bg-success-soft text-success", ring: "border-success/40", dot: "bg-success", icon: Play },
};

function NodeIcon({ type, className }: { type: WorkflowNodeType; className?: string }) {
  const Icon = TYPE_STYLE[type].icon;
  return <Icon className={className ?? "h-4 w-4"} />;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function WorkflowsPage() {
  const [tab, setTab] = useState("Workflows");
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("All modules");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editing, setEditing] = useState<WorkflowDto | "new" | null>(null);
  const [detail, setDetail] = useState<WorkflowDto | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [runResult, setRunResult] = useState<{ workflow: string; result: RunResult } | null>(null);

  const workflowsQuery = useWorkflows();
  const runsQuery = useWorkflowRuns({ pageSize: 40 });
  const createWorkflow = useCreateWorkflow();
  const updateWorkflow = useUpdateWorkflow();
  const deleteWorkflow = useDeleteWorkflow();
  const runWorkflow = useRunWorkflow();

  const workflows = useMemo(() => workflowsQuery.data ?? [], [workflowsQuery.data]);

  const filtered = useMemo(() => {
    return workflows.filter((workflow) => {
      if (search.trim() && !workflow.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
      if (moduleFilter !== "All modules" && moduleLabel(workflow.moduleId) !== moduleFilter) return false;
      if (statusFilter === "Active" && workflow.status !== "Active") return false;
      if (statusFilter === "Paused" && workflow.status !== "Paused") return false;
      return true;
    });
  }, [workflows, search, moduleFilter, statusFilter]);

  const activeCount = workflows.filter((workflow) => workflow.status === "Active").length;
  const totalRuns = workflows.reduce((sum, workflow) => sum + workflow.runCount, 0);
  const recentRuns = runsQuery.data?.items ?? [];
  const failedRuns = recentRuns.filter((run) => run.status === "failed" || run.status === "dead").length;
  const successRuns = recentRuns.filter((run) => run.status === "success").length;
  const successRate = recentRuns.length ? Math.round((successRuns / recentRuns.length) * 100) : 100;

  const toggleStatus = (workflow: WorkflowDto) => {
    const next = workflow.status === "Active" ? "Paused" : "Active";
    updateWorkflow.mutate(
      { id: workflow.id, input: { status: next } },
      {
        onSuccess: () => toast.success(`"${workflow.name}" ${next === "Active" ? "resumed" : "paused"}`),
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update the automation"),
      },
    );
  };

  const runNow = (workflow: WorkflowDto, dryRun: boolean) => {
    runWorkflow.mutate(
      { id: workflow.id, dryRun },
      {
        onSuccess: (result) => {
          setRunResult({ workflow: workflow.name, result: result as unknown as RunResult });
          toast.success(dryRun ? "Test finished — nothing was changed" : `Automation finished: ${result.status}`);
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not run this automation"),
      },
    );
  };

  const remove = (workflow: WorkflowDto) => {
    deleteWorkflow.mutate(workflow.id, {
      onSuccess: () => toast.success("Automation deleted"),
      onError: (error) => toast.error(error instanceof Error ? error.message : "Could not delete the automation"),
    });
  };

  const duplicate = (workflow: WorkflowDto) => {
    createWorkflow.mutate(
      {
        name: `${workflow.name} (copy)`,
        moduleId: workflow.moduleId,
        trigger: workflow.trigger,
        condition: workflow.condition,
        action: workflow.action,
        graph: workflow.graph,
        status: "Paused",
      },
      {
        onSuccess: (saved) => {
          toast.success("Automation duplicated as paused");
          setEditing(saved);
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not duplicate the automation"),
      },
    );
  };

  const useTemplate = (templateId: string) => {
    const template = WORKFLOW_TEMPLATES.find((entry) => entry.id === templateId);
    if (!template) return;
    const input: WorkflowInput = {
      name: template.name,
      moduleId: template.moduleId,
      trigger: template.trigger,
      condition: template.condition,
      action: template.action,
      graph: JSON.stringify(template.graph),
      // A template can message real customers. Install it paused so it can
      // never send anything until a person reviews the copy and turns it on.
      status: "Paused",
    };
    createWorkflow.mutate(input, {
      onSuccess: (workflow) => {
        setTemplatesOpen(false);
        setEditing(workflow);
        toast.success("Template installed as paused — review the copy, then set it Active");
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : "Could not install the template"),
    });
  };

  if (editing) {
    return (
      <WorkflowEditor
        key={editing === "new" ? "new" : editing.id}
        workflow={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Workflows & Automation"
        subtitle="Every lead, quotation, WhatsApp, email and payment step in one visual canvas — build it once and let the desk run itself."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setTemplatesOpen(true)}>
              <LayoutTemplate className="h-4 w-4" />
              Templates
            </Button>
            <Button size="sm" onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" />
              New workflow
            </Button>
          </>
        }
      />

      <Stats cols={4}>
        <Stat label="Automations" value={workflows.length} tone="blue" sub={`${activeCount} active`} icon={<WorkflowIcon className="h-4 w-4" />} />
        <Stat label="Total runs" value={totalRuns.toLocaleString("en-IN")} tone="violet" sub="Since go-live" icon={<Play className="h-4 w-4" />} />
        <Stat label="Recent success" value={`${successRate}%`} tone="green" sub={`${recentRuns.length} recent runs`} icon={<CheckCircle2 className="h-4 w-4" />} />
        <Stat label="Needs attention" value={failedRuns} tone={failedRuns ? "red" : "gray"} sub="Failed or dead-lettered" icon={<XCircle className="h-4 w-4" />} />
      </Stats>

      <TabBar tabs={TABS} value={tab} onChange={setTab} />

      {tab === "Workflows" && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <SearchBox placeholder="Search automations…" value={search} onChange={setSearch} />
            <NativeSelect value={moduleFilter} onChange={setModuleFilter} options={["All modules", ...MODULES.map((entry) => entry.label)]} />
            <div className="flex gap-1">
              {["All", "Active", "Paused"].map((option) => (
                <button
                  key={option}
                  onClick={() => setStatusFilter(option)}
                  className={
                    statusFilter === option
                      ? "rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                      : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                  }
                >
                  {option}
                </button>
              ))}
            </div>
            <span className="ml-auto text-xs text-muted-foreground">{filtered.length} shown</span>
          </div>

          {workflowsQuery.isLoading && (
            <Card>
              <p className="text-sm text-muted-foreground">Loading automations…</p>
            </Card>
          )}
          {workflowsQuery.isError && (
            <Card>
              <p className="text-sm text-destructive">
                {workflowsQuery.error instanceof Error ? workflowsQuery.error.message : "Could not load automations."}
              </p>
            </Card>
          )}

          {!workflowsQuery.isLoading && !workflowsQuery.isError && filtered.length === 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Empty text="No automations match this filter. Start from a template to see how a full lead journey looks." />
              <Card title="What a good automation does">
                <ol className="space-y-2 text-sm text-muted-foreground">
                  <li><strong className="text-foreground">Trigger</strong> — a new lead, a status change, a payment or a manual run.</li>
                  <li><strong className="text-foreground">Conditions</strong> — only continue for the right source, status or amount.</li>
                  <li><strong className="text-foreground">Actions</strong> — WhatsApp, email, task, owner, alert or webhook.</li>
                  <li><strong className="text-foreground">History</strong> — every run is logged; failures can be retried.</li>
                </ol>
              </Card>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {filtered.map((workflow) => {
              const graph = parseGraph(workflow.graph);
              return (
                <Card key={workflow.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-soft text-violet">
                        <GitBranch className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" title={workflow.name}>{workflow.name}</p>
                        <p className="text-[11px] text-muted-foreground">{moduleLabel(workflow.moduleId)} module</p>
                      </div>
                    </div>
                    <StatusPill v={workflow.status} />
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Zap className="h-3.5 w-3.5 text-primary" />
                    Trigger: {workflow.trigger}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {graph?.nodes.length ?? 0} step{(graph?.nodes.length ?? 0) === 1 ? "" : "s"} · {graph?.edges.length ?? 0} connection{(graph?.edges.length ?? 0) === 1 ? "" : "s"}
                  </p>
                  <div className="mt-3 rounded-[12px] bg-muted/35 p-2.5">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">This automation applies to</p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {workflow.condition && workflow.condition !== "All records" ? workflow.condition : "All records"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {workflow.condition && workflow.condition !== "All records"
                        ? "Only matching records run this automation."
                        : "Every record in this module can run this automation. Add a scope to keep it away from forms, imports or other sources."}
                    </p>
                  </div>


                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-lg border p-2">
                      <p className="text-[10px] uppercase text-muted-foreground">Runs</p>
                      <p className="text-sm font-bold">{workflow.runCount.toLocaleString("en-IN")}</p>
                    </div>
                    <div className="rounded-lg border p-2">
                      <p className="text-[10px] uppercase text-muted-foreground">Last run</p>
                      <p className="text-[11px] font-semibold">{workflow.lastRunAt ? formatDateTime(workflow.lastRunAt) : "Never"}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div className="mr-auto flex items-center gap-2">
                      <Switch checked={workflow.status === "Active"} onCheckedChange={() => toggleStatus(workflow)} />
                      <span className="text-[11px] text-muted-foreground">{workflow.status === "Active" ? "Live" : "Paused"}</span>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setEditing(workflow)}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => duplicate(workflow)} disabled={createWorkflow.isPending}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => runNow(workflow, true)} disabled={runWorkflow.isPending}>
                      <Play className="h-3.5 w-3.5" /> Test
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          title="Delete automation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      }
                      title={`Delete "${workflow.name}"?`}
                      description="Its entire run history will be removed too. This cannot be undone."
                      confirmLabel="Delete"
                      onConfirm={() => remove(workflow)}
                    />
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <Card title="Leads, end to end" className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {["Form / WhatsApp lead", "Greet & qualify", "Assign owner", "Quotation", "Follow-up", "Invoice", "Payment"].map((step, index, list) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="rounded-full bg-muted px-2.5 py-1 font-medium text-foreground">{step}</span>
                    {index < list.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Any of these steps can be an automation trigger. A workstation that runs lead-created, quotation-sent,
                payment-received and overdue-invoice automations covers the whole journey without anyone remembering to
                send the next message.
              </p>
            </Card>
            <Card title="How runs happen">
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex gap-2"><CircleDot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Fires live when a lead, status or payment changes.</li>
                <li className="flex gap-2"><CircleDot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> <span><strong className="text-foreground">Test</strong> is a dry run — it shows what would happen and changes nothing.</span></li>
                <li className="flex gap-2"><CircleDot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Failures are retried automatically, then dead-lettered for a person to fix.</li>
              </ul>
            </Card>
          </div>
        </>
      )}

      {tab === "Run history" && <RunHistoryTab />}

      {tab === "AI copilot" && <CopilotTab />}

      <TemplatesDialog open={templatesOpen} onOpenChange={setTemplatesOpen} onUse={useTemplate} busy={createWorkflow.isPending} />

      <Sheet open={Boolean(detail)} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {detail && <WorkflowDetail workflow={detail} onRun={(dryRun) => runNow(detail, dryRun)} busy={runWorkflow.isPending} />}
        </SheetContent>
      </Sheet>

      <Dialog open={Boolean(runResult)} onOpenChange={(open) => !open && setRunResult(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{runResult?.result.dryRun ? "Test result" : "Run result"} — {runResult?.workflow}</DialogTitle>
          </DialogHeader>
          {runResult && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <StatusPill v={runResult.result.status} />
                <span className="text-xs text-muted-foreground">{runResult.result.dryRun ? "Dry run — nothing was changed" : "Live run"}</span>
              </div>
              {runResult.result.status === "scheduled" && runResult.result.scheduledFor && (
                <p className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-muted-foreground">
                  Paused — the remaining steps resume automatically at {formatDateTime(runResult.result.scheduledFor)}.
                </p>
              )}
              {(runResult.result.nodes ?? []).map((node) => (
                <div key={node.id} className="rounded-lg border p-2.5">
                  <div className="flex items-center gap-2">
                    {node.status === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                    {node.status === "skipped" && <Pause className="h-3.5 w-3.5 text-warning" />}
                    {node.status === "failed" && <XCircle className="h-3.5 w-3.5 text-destructive" />}
                    <span className="text-xs font-semibold">{node.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{node.detail}</p>
                </div>
              ))}
              {(!runResult.result.nodes || runResult.result.nodes.length === 0) && (
                <p className="text-sm text-muted-foreground">{runResult.result.log}</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

function TemplatesDialog({
  open,
  onOpenChange,
  onUse,
  busy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUse: (id: string) => void;
  busy: boolean;
}) {
  const [category, setCategory] = useState("All");
  const categories = ["All", "Leads", "Quotations", "Payments", "Bookings", "Meetings"];
  const templates = WORKFLOW_TEMPLATES.filter((template) => category === "All" || template.category === category);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Ready-to-use workflow templates</DialogTitle>
        </DialogHeader>
        <p className="-mt-2 text-xs text-muted-foreground">Start with a common travel-agency workflow, then review and tailor its messages, timing and ownership before switching it live.</p>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((entry) => (
            <button
              key={entry}
              onClick={() => setCategory(entry)}
              className={
                category === entry
                  ? "rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                  : "rounded-full border px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
              }
            >
              {entry}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {templates.map((template) => (
            <div key={template.id} className="flex flex-col rounded-[16px] border border-border/70 bg-muted/20 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold">{template.name}</p>
                <Pill tone="violet">{template.category}</Pill>
              </div>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">{template.description}</p>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{moduleLabel(template.moduleId)} · {template.graph.nodes.length} steps</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {template.graph.nodes.map((node) => (
                  <span key={node.id} className={`rounded-full px-1.5 py-0.5 text-[10px] ${TYPE_STYLE[node.type].chip}`}>
                    {node.label}
                  </span>
                ))}
              </div>
              <Button size="sm" className="mt-3 w-full" disabled={busy} onClick={() => onUse(template.id)}>
                <Plus className="h-3.5 w-3.5" />
                Install template
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Detail                                                              */
/* ------------------------------------------------------------------ */

function WorkflowDetail({ workflow, onRun, busy }: { workflow: WorkflowDto; onRun: (dryRun: boolean) => void; busy: boolean }) {
  const graph = parseGraph(workflow.graph);
  const runs = useWorkflowRunsFor(workflow.id);

  return (
    <div className="space-y-4">
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-violet" />
          {workflow.name}
        </SheetTitle>
      </SheetHeader>

      <div className="flex flex-wrap items-center gap-2">
        <StatusPill v={workflow.status} />
        <Pill tone="gray">{moduleLabel(workflow.moduleId)}</Pill>
        <Pill tone="blue">{workflow.runCount} runs</Pill>
        <span className="text-xs text-muted-foreground">{workflow.lastRunAt ? `Last run ${formatDateTime(workflow.lastRunAt)}` : "Never run"}</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={() => onRun(true)} disabled={busy}>
          <Play className="h-3.5 w-3.5" />
          Test (dry run)
        </Button>
        <Button variant="outline" size="sm" onClick={() => onRun(false)} disabled={busy}>
          <RefreshCw className="h-3.5 w-3.5" />
          Run now
        </Button>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">What happens</p>
        <div className="space-y-2">
          {graph?.nodes.map((node, index) => {
            const config = node.config ?? {};
            const entries = Object.entries(config).filter(([, value]) => String(value).trim() !== "");
            return (
              <div key={node.id} className="rounded-lg border p-2.5">
                <div className="flex items-center gap-2">
                  <span className={`grid h-6 w-6 place-items-center rounded-full ${TYPE_STYLE[node.type].chip}`}>
                    <NodeIcon type={node.type} className="h-3 w-3" />
                  </span>
                  <span className="text-xs font-semibold">{node.label}</span>
                  <span className="ml-auto text-[10px] uppercase text-muted-foreground">{node.type}</span>
                </div>
                {node.kind !== node.label && <p className="mt-1 text-[11px] text-muted-foreground">{node.kind}</p>}
                {entries.map(([key, value]) => (
                  <p key={key} className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">{key}:</span> {String(value)}
                  </p>
                ))}
                {index < (graph?.nodes.length ?? 0) - 1 && (
                  <div className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
                    <ArrowRight className="h-3 w-3" /> next step
                  </div>
                )}
              </div>
            );
          })}
          {!graph && <p className="text-xs text-muted-foreground">{workflow.action}</p>}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recent runs</p>
        {runs.isLoading && <p className="text-xs text-muted-foreground">Loading history…</p>}
        {runs.data && runs.data.length === 0 && <p className="text-xs text-muted-foreground">No runs yet.</p>}
        <div className="space-y-1.5">
          {(runs.data ?? []).slice(0, 10).map((run) => (
            <div key={run.id} className="flex items-start gap-2 rounded-lg border p-2">
              <StatusPill v={run.status} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] text-foreground" title={run.log}>{run.log || run.trigger}</p>
                <p className="text-[10px] text-muted-foreground">{formatDateTime(run.startedAt)} · attempt {run.attempts}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Run history                                                         */
/* ------------------------------------------------------------------ */

function RunHistoryTab() {
  const runsQuery = useWorkflowRuns({ pageSize: 50 });
  const retry = useRetryWorkflowRun();
  const discard = useDiscardWorkflowRun();
  const runs = runsQuery.data?.items ?? [];

  const cols: ProCol<WorkflowRunDto>[] = [
    {
      key: "workflow",
      label: "Automation",
      render: (run) => <span className="font-medium">{run.workflow}</span>,
    },
    { key: "status", label: "Status", render: (run) => <StatusPill v={run.status} /> },
    {
      key: "trigger",
      label: "Trigger",
      render: (run) => <span className="text-xs text-muted-foreground">{run.trigger || "—"}</span>,
    },
    {
      key: "log",
      label: "What happened",
      render: (run) => <span className="block max-w-[420px] truncate text-xs text-muted-foreground" title={run.log}>{run.log || "—"}</span>,
    },
    { key: "attempts", label: "Attempts", align: "center", render: (run) => run.attempts },
    {
      key: "startedAt",
      label: "Started",
      render: (run) =>
        run.status === "scheduled" && run.scheduledFor ? (
          <span className="text-xs text-warning">Resumes {formatDateTime(run.scheduledFor)}</span>
        ) : (
          <span className="text-xs">{formatDateTime(run.startedAt)}</span>
        ),
    },
    {
      key: "actions",
      label: "",
      render: (run) =>
        run.status === "failed" || run.status === "dead" ? (
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={retry.isPending}
              onClick={() =>
                retry.mutate(run.id, {
                  onSuccess: () => toast.success("Run retried"),
                  onError: (error) => toast.error(error instanceof Error ? error.message : "Retry failed"),
                })
              }
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={discard.isPending}
              onClick={() =>
                discard.mutate(run.id, {
                  onSuccess: () => toast.success("Run discarded"),
                  onError: (error) => toast.error(error instanceof Error ? error.message : "Could not discard"),
                })
              }
            >
              Discard
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <History className="h-4 w-4 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          Every live and manual run is recorded. Failed runs retry automatically; dead-lettered runs wait for a person.
        </p>
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => void runsQuery.refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>
      {runsQuery.isError && (
        <Card>
          <p className="text-sm text-destructive">
            {runsQuery.error instanceof Error ? runsQuery.error.message : "Could not load run history."}
          </p>
        </Card>
      )}
      <DataTablePro
        cols={cols}
        rows={runs}
        getRowId={(run) => run.id}
        selectable={false}
        label="runs"
        empty={runsQuery.isLoading ? "Loading run history…" : "No automation has run yet. Test one from the Workflows tab."}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AI copilot                                                          */
/* ------------------------------------------------------------------ */

type ChatMessage = { role: "user" | "assistant"; content: string };

function CopilotTab() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setMessages((current) => [...current, { role: "user", content: message }]);
    setInput("");
    setBusy(true);
    try {
      const response = await api.post<{ reply: { content: string }; live: boolean }>("/assistant/chat", {
        message,
        conversationId: "automation-copilot",
      });
      setMessages((current) => [...current, { role: "assistant", content: response.reply.content }]);
      if (!response.live) toast("Answered from workspace rules — connect an AI provider for live drafting.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The AI assistant is not available right now");
      setMessages((current) => [
        ...current,
        { role: "assistant", content: "I could not reach the assistant. Check the AI provider in Settings → Integrations." },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const suggestions = [
    "Which leads should get a follow-up WhatsApp today?",
    "Draft a quotation follow-up message for a Bali enquiry",
    "What happens to a new website lead in my automations?",
    "Which payments are overdue and what should I do next?",
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card title="AI copilot" actions={<Pill tone="violet"><Sparkles className="mr-1 h-3 w-3" />Live workspace</Pill>}>
        <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 && (
            <div className="rounded-[14px] border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
              Ask about a lead, a quotation or what an automation will do. The copilot reads your live workspace and drafts
              the next message, call script or follow-up plan. It never sends anything without you.
            </div>
          )}
          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={
                message.role === "user"
                  ? "ml-auto max-w-[85%] rounded-[14px] rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground"
                  : "max-w-[90%] whitespace-pre-wrap rounded-[14px] rounded-bl-sm border bg-card px-3 py-2 text-sm text-foreground"
              }
            >
              {message.content}
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking with your live leads…
            </div>
          )}
        </div>
        <form
          className="mt-3 flex items-end gap-2 border-t pt-3"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={2}
            placeholder="Ask the copilot…"
            className="min-h-[44px] flex-1 resize-none rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
          />
          <Button type="submit" size="sm" disabled={busy || !input.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Ask
          </Button>
        </form>
      </Card>
      <Card title="Try asking">
        <div className="space-y-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => void send(suggestion)}
              className="w-full rounded-[10px] border border-border/70 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-[12px] bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
          AI drafting is used inside the workflow editor too: open any WhatsApp or email step and press
          <span className="font-semibold text-foreground"> Draft with AI</span>. The copy is editable before you save.
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* React Flow node for workflows                                       */
/* ------------------------------------------------------------------ */

function WfFlowNode({ data, selected }: { data: { node: WorkflowNode }; selected?: boolean }) {
  const node = data.node;
  const style = TYPE_STYLE[node.type];
  const Icon = style.icon;
  return (
    <div
      className={`group relative w-[224px] cursor-grab rounded-[14px] border-2 bg-card p-2.5 shadow-card transition-all active:cursor-grabbing ${
        selected ? style.ring : "border-border/70"
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span className={`grid h-6 w-6 place-items-center rounded-md ${style.chip}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{node.type}</span>
        {node.id !== SCOPE_NODE_ID && node.type !== "trigger" && (
          <span className="ml-auto text-[9px] text-muted-foreground">{node.kind}</span>
        )}
      </div>
      <p className="mt-1.5 text-[12.5px] font-semibold leading-snug text-foreground">
        {node.id === SCOPE_NODE_ID ? `Applies to — ${node.label.replace("Applies to — ", "")}` : node.label}
      </p>
      <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">
        {node.id === SCOPE_NODE_ID
          ? "Scope filter for this automation"
          : node.type === "trigger"
            ? Number(node.config?.["delayAmount"] ?? 0) > 0
              ? `Starts after ${node.config?.["delayAmount"]} ${node.config?.["delayUnit"] ?? "minutes"}`
              : "Starts the automation"
            : String(
                node.config?.["body"] ??
                  node.config?.["message"] ??
                  node.config?.["title"] ??
                  node.config?.["value"] ??
                  node.config?.["url"] ??
                  nodeDef(node.type, node.kind)?.description ??
                  "",
              )}
      </p>
      {node.type !== "trigger" && (
        <button
          type="button"
          title="Remove step"
          onClick={(event) => {
            event.stopPropagation();
            (data as any).removeNode?.(node.id);
          }}
          className="absolute -top-3 right-2 grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-destructive shadow-sm hover:bg-destructive/10"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
      {node.type !== "trigger" && (
        <span className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-card bg-muted-foreground" />
      )}
      <Handle type="source" position={Position.Right} id="default" style={{ width: 11, height: 11, border: "2px solid #fff", background: "hsl(var(--primary))" }} />
      {node.type !== "trigger" && (
        <Handle type="target" position={Position.Left} id="default" style={{ width: 11, height: 11, border: "2px solid #fff", background: "#94a3b8" }} />
      )}
    </div>
  );
}

const wfNodeTypes = {
  trigger: WfFlowNode,
  condition: WfFlowNode,
  action: WfFlowNode,
} as any;

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

function WorkflowEditor({ workflow, onClose }: { workflow: WorkflowDto | null; onClose: () => void }) {
  const [currentId, setCurrentId] = useState<string | null>(workflow?.id ?? null);
  const [name, setName] = useState(workflow?.name ?? "New automation");
  const [moduleId, setModuleId] = useState(workflow?.moduleId ?? "leads");
  // A brand-new automation starts paused: saving half-built steps must not
  // start messaging customers. Existing workflows keep their saved status.
  const [status, setStatus] = useState<"Active" | "Paused">(workflow?.status === "Paused" || !workflow ? "Paused" : "Active");
  const [graph, setGraph] = useState<WorkflowGraph>(() => parseGraph(workflow?.graph) ?? emptyGraph());
  const [scope, setScope] = useState<WorkflowScope>(() => readWorkflowScope(parseGraph(workflow?.graph)));
  const [selectedId, setSelectedId] = useState<string>(() => (parseGraph(workflow?.graph) ?? emptyGraph()).nodes[0]?.id ?? "n1");
  const [forms] = usePersistentValue<LeadForm[]>("/forms", "forms", []);
  const [paletteType, setPaletteType] = useState<WorkflowNodeType>("action");
  const [showLibrary, setShowLibrary] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  // React Flow measures each node after mount and reports the size through
  // onNodesChange. Controlled nodes must keep those measurements, otherwise
  // the MiniMap (and edge routing) treats every node as 0×0 and renders nothing.
  const [nodeSizes, setNodeSizes] = useState<Record<string, { width: number; height: number }>>({});

  const createWorkflow = useCreateWorkflow();
  const updateWorkflow = useUpdateWorkflow();
  const runWorkflow = useRunWorkflow();

  const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;
  const defs = paletteType === "trigger" ? TRIGGER_DEFS : paletteType === "condition" ? CONDITION_DEFS : ACTION_DEFS;
  const triggerNode = graph.nodes.find((node) => node.type === "trigger");
  const saving = createWorkflow.isPending || updateWorkflow.isPending;
  const scopeOptions = moduleId === "leads" ? LEAD_SCOPE_OPTIONS : OTHER_SCOPE_OPTIONS;
  // Older saves stored the slug; newer ones store the immutable id.
  const scopeForm = forms.find((form) => form.id === scope.value || form.slug === scope.value);
  const statusesQuery = useModuleStatuses();
  const moduleStatuses = statusesQuery.data?.modules.find((entry) => entry.id === moduleId)?.statuses ?? [];
  const statusOptions = moduleStatuses.length > 0 ? moduleStatuses : LEAD_STATUSES;

  const changeScope = (kind: WorkflowScopeKind) => {
    if (kind === "form" && forms.length === 0) {
      toast.error("No form exists yet — create one in Form Builder first");
      return;
    }
    const value =
      kind === "form"
        ? forms[0]?.id ?? ""
        : kind === "status"
          ? scope.kind === "status" && scope.value
            ? scope.value
            : statusOptions[0] ?? "New"
          : kind === "source"
            ? scope.kind === "source"
              ? scope.value
              : "Website"
            : "";
    const next: WorkflowScope = { kind, value };
    setScope(next);
    setGraph((current) => withWorkflowScope(current, next));
  };

  const changeScopeValue = (value: string) => {
    const next: WorkflowScope = { ...scope, value };
    setScope(next);
    setGraph((current) => withWorkflowScope(current, next));
  };

  const updateNode = (id: string, patch: Partial<WorkflowNode>) => {
    setGraph((current) => ({
      ...current,
      nodes: current.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
    }));
  };

  const setConfig = (id: string, key: string, value: string) => {
    setGraph((current) => ({
      ...current,
      nodes: current.nodes.map((node) => {
        if (node.id !== id) return node;
        const config: NodeConfig = { ...(node.config ?? {}) };
        if (value.trim() === "") delete config[key];
        else config[key] = value;
        return { ...node, config };
      }),
    }));
  };

  const addNode = (def: NodeDef) => {
    if (def.type === "trigger" && triggerNode) {
      toast.error("An automation has one trigger. Delete the current trigger first.");
      return;
    }
    const id = `n_${Date.now().toString(36)}`;
    const previous = graph.nodes.find((entry) => entry.id === selectedId) ?? graph.nodes[graph.nodes.length - 1];
    const node: WorkflowNode = {
      id,
      type: def.type,
      kind: def.kind,
      label: def.label,
      config: defaultConfig(def),
      x: previous ? previous.x + 300 : 120,
      y: previous?.y ?? 160,
    };
    // A module-specific trigger switches the workspace module with it, so the
    // saved automation fires against the records it is watching.
    const required = def.type === "trigger" ? TRIGGER_MODULE[def.kind] : undefined;
    if (required && required !== moduleId) {
      setModuleId(required);
      if (required !== "leads" && (scope.kind === "manual" || scope.kind === "import" || scope.kind === "form")) {
        const nextScope: WorkflowScope = { kind: "all", value: "" };
        setScope(nextScope);
        setGraph((current) => {
          const scoped = withWorkflowScope({ ...current, nodes: [...current.nodes, node] }, nextScope);
          const source = current.nodes.some((entry) => entry.id === SCOPE_NODE_ID) ? SCOPE_NODE_ID : previous?.id;
          return source ? { ...scoped, edges: [...scoped.edges, { from: source, to: node.id }] } : scoped;
        });
        setSelectedId(id);
        return;
      }
    }
    setGraph((current) => {
      const source = previous?.id;
      const edges = source && node.type !== "trigger"
        ? [...current.edges, { from: source, to: node.id }]
        : current.edges;
      return { ...current, nodes: [...current.nodes, node], edges };
    });
    setSelectedId(id);
  };

  const removeNode = useCallback((id: string) => {
    if (id === SCOPE_NODE_ID) {
      // Removing the scope must reconnect the trigger to the steps the scope
      // used to lead to, otherwise the whole automation silently stops.
      const next: WorkflowScope = { kind: "all", value: "" };
      setScope(next);
      setGraph((current) => withWorkflowScope(current, next));
      return;
    }
    setGraph((current) => {
      const nextNodes = current.nodes.filter((node) => node.id !== id);
      const nextEdges = current.edges.filter((edge) => edge.from !== id && edge.to !== id);
      setSelectedId((prev) => (prev === id ? (nextNodes[0]?.id ?? "") : prev));
      return { nodes: nextNodes, edges: nextEdges };
    });
  }, []);

  const draftWithAi = async () => {
    if (!selected) return;
    setAiBusy(true);
    try {
      const response = await api.post<{ reply: { content: string }; live: boolean }>("/assistant/chat", {
        message:
          `You are writing copy for an automation step in a travel agency CRM. Step: "${selected.label}" (${selected.kind}). ` +
          `Write a short, warm, professional ${selected.kind === "send_email" ? "email body" : "WhatsApp message"}. ` +
          `Use placeholders like {{name}} and {{destination}} where useful, no markdown, under 90 words.`,
        conversationId: "workflow-copy",
      });
      setConfig(selected.id, "body", response.reply.content);
      toast.success(response.live ? "AI drafted the message" : "Drafted from workspace rules — review before saving");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "AI drafting is unavailable right now");
    } finally {
      setAiBusy(false);
    }
  };

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    if (connection.source === connection.target) return;
    const target = graph.nodes.find((node) => node.id === connection.target);
    if (!target || target.type === "trigger") {
      toast.error("A trigger cannot receive a connection.");
      return;
    }
    const from =
      connection.source === triggerNode?.id && graph.nodes.some((node) => node.id === SCOPE_NODE_ID)
        ? SCOPE_NODE_ID
        : connection.source;
    if (graph.edges.some((edge) => edge.from === from && edge.to === connection.target)) return;
    setGraph((current) => ({ ...current, edges: [...current.edges, { from, to: connection.target! }] }));
  }, [graph, triggerNode]);

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    const dimensionChanges = changes.filter(
      (change): change is Extract<NodeChange, { type: "dimensions" }> =>
        change.type === "dimensions" && Boolean(change.dimensions),
    );
    if (dimensionChanges.length) {
      setNodeSizes((current) => {
        let changed = false;
        const next = { ...current };
        for (const change of dimensionChanges) {
          const dimensions = change.dimensions;
          if (!dimensions) continue;
          const previous = next[change.id];
          if (!previous || previous.width !== dimensions.width || previous.height !== dimensions.height) {
            next[change.id] = { width: dimensions.width, height: dimensions.height };
            changed = true;
          }
        }
        return changed ? next : current;
      });
    }
    setGraph((current) => {
      let nodes = current.nodes;
      let changed = false;
      const next = nodes.map((node) => ({ ...node }));
      for (const change of changes) {
        if (change.type === "position" && change.position) {
          const found = next.find((node) => node.id === change.id);
          if (found) {
            found.x = change.position.x;
            found.y = change.position.y;
            changed = true;
          }
        }
      }
      return changed ? { ...current, nodes: next } : current;
    });
  }, []);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setGraph((current) => {
      let edges = current.edges;
      let changed = false;
      for (const change of changes) {
        if (change.type === "remove") {
          edges = edges.filter((edge) => `${edge.from}->${edge.to}` !== change.id);
          changed = true;
        }
      }
      return changed ? { ...current, edges } : current;
    });
  }, []);

  const rfNodes = useMemo(
    () =>
      graph.nodes.map((node) => ({
        id: node.id,
        type: node.type,
        position: { x: node.x, y: node.y },
        data: { node, removeNode },
        selected: selectedId === node.id,
        measured: nodeSizes[node.id],
      })),
    [graph.nodes, selectedId, removeNode, nodeSizes],
  );

  const rfEdges = useMemo(
    () =>
      graph.edges.map((edge) => ({
        id: `${edge.from}->${edge.to}`,
        source: edge.from,
        target: edge.to,
        type: "smoothstep",
        animated: true,
        style: { stroke: "#14b8a6", strokeWidth: 2.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#14b8a6", width: 18, height: 18 },
      })),
    [graph.edges],
  );

  const save = (thenTest: boolean) => {
    if (!triggerNode) {
      toast.error("Add a trigger before saving");
      return;
    }
    const requiredModule = TRIGGER_MODULE[triggerNode.kind];
    if (requiredModule && requiredModule !== moduleId) {
      toast.error(
        `Trigger "${triggerNode.label}" only fires on ${moduleLabel(requiredModule)}. Set the module to ${moduleLabel(requiredModule)} or pick another trigger.`,
      );
      return;
    }
    if (name.trim().length < 2) {
      toast.error("Give the automation a name");
      return;
    }
    const actionNode = graph.nodes.find((node) => node.type === "action");
    if (!actionNode) {
      toast.error("Add at least one action step — a trigger alone does nothing");
      return;
    }
    // Every non-trigger step must be reachable from the trigger, otherwise it
    // is dead code that never runs.
    const reachable = new Set<string>();
    const queue: string[] = [triggerNode.id];
    while (queue.length) {
      const id = queue.shift()!;
      if (reachable.has(id)) continue;
      reachable.add(id);
      for (const edge of graph.edges) {
        if (edge.from === id && !reachable.has(edge.to)) queue.push(edge.to);
      }
    }
    const unreachable = graph.nodes.filter((node) => node.id !== triggerNode.id && !reachable.has(node.id));
    if (unreachable.length) {
      toast.error(
        `These steps are not connected to the trigger: ${unreachable
          .slice(0, 3)
          .map((node) => node.label || node.id)
          .join(", ")}${unreachable.length > 3 ? "…" : ""}. Connect them or delete them before saving.`,
      );
      return;
    }
    const scopeLabel = workflowScopeLabel(scope, scopeForm?.name);
    // Rewrite the saved scope label now that form names are loaded, so the
    // canvas and the automation card do not keep a stale "selected form".
    const savedGraph = {
      ...graph,
      nodes: graph.nodes.map((node) =>
        node.id === SCOPE_NODE_ID ? { ...node, label: `Applies to — ${scopeLabel}` } : node,
      ),
    };
    const input: WorkflowInput = {
      name: name.trim(),
      moduleId,
      trigger: triggerNode.label || triggerNode.kind,
      condition:
        scope.kind === "all"
          ? graph.nodes.find((node) => node.type === "condition" && node.id !== SCOPE_NODE_ID)?.label ?? "All records"
          : scopeLabel,
      action: actionNode.label,
      graph: JSON.stringify(savedGraph),
      status,
    };
    const onSuccess = (saved: WorkflowDto) => {
      toast.success(
        status === "Active"
          ? "Automation saved — it is live for new events"
          : "Automation saved as paused — switch it to Active when ready",
      );
      setCurrentId(saved.id);
      if (thenTest) {
        runWorkflow.mutate(
          { id: saved.id, dryRun: true },
          {
            onSuccess: (response) => setResult(response as unknown as RunResult),
            onError: (error) => toast.error(error instanceof Error ? error.message : "Could not test the automation"),
          },
        );
      }
    };
    const onError = (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save the automation");
    if (currentId) updateWorkflow.mutate({ id: currentId, input }, { onSuccess, onError });
    else createWorkflow.mutate(input, { onSuccess, onError });
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="outline" size="sm" onClick={onClose} aria-label="Back to workflows"><ArrowLeft className="h-4 w-4" /></Button>
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Automation / Workflow editor</p><input aria-label="Workflow name" value={name} onChange={(event) => setName(event.target.value)} className="mt-0.5 h-7 w-full min-w-[220px] border-0 bg-transparent p-0 text-lg font-semibold tracking-tight outline-none focus:ring-0" /></div>
          <span className={`hidden rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${status === "Active" ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{status === "Active" ? "Live" : "Draft · paused"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => save(true)} disabled={saving || runWorkflow.isPending}><Play className="h-4 w-4" />Test workflow</Button>
          <Button size="sm" onClick={() => save(false)} disabled={saving}><Save className="h-4 w-4" />{saving ? "Saving…" : "Save changes"}</Button>
        </div>
      </div>

      <div className="mb-3 grid gap-3 rounded-xl border border-border/70 bg-card px-3 py-2.5 sm:grid-cols-[minmax(150px,0.8fr)_minmax(150px,0.8fr)_minmax(180px,1.2fr)_auto] sm:items-end">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Record type</span>
          <NativeSelect
            className="h-9 w-full"
            value={moduleLabel(moduleId)}
            onChange={(label) => {
              const nextModule = MODULES.find((entry) => entry.label === label)?.id ?? "leads";
              const required = triggerNode ? TRIGGER_MODULE[triggerNode.kind] : undefined;
              if (required && required !== nextModule) {
                toast.error(
                  `The selected trigger only fires on ${moduleLabel(required)}. Change the trigger before switching the module.`,
                );
                return;
              }
              setModuleId(nextModule);
              if (nextModule !== "leads" && (scope.kind === "manual" || scope.kind === "import" || scope.kind === "form")) {
                const next: WorkflowScope = { kind: "all", value: "" };
                setScope(next);
                setGraph((current) => withWorkflowScope(current, next));
              }
            }}
            options={MODULES.map((entry) => entry.label)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Publishing status</span>
          <NativeSelect className="h-9 w-full" value={status} onChange={(value) => setStatus(value === "Paused" ? "Paused" : "Active")} options={["Active", "Paused"]} />
        </label>
        <div className="flex items-end">
          <div className="w-full rounded-xl bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{graph.nodes.length} steps</span><span> · {graph.edges.length} connections</span>
            <p className="mt-0.5 truncate">{triggerNode ? `Starts when ${triggerNode.label.toLowerCase()}` : "Add a trigger to define when this workflow starts."}</p>
          </div>
        </div>
        <div className="grid gap-3 border-l border-border/60 pl-3 sm:col-span-4 sm:grid-cols-[minmax(190px,0.75fr)_minmax(220px,1.25fr)] sm:items-end">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">This automation applies to</span>
            <NativeSelect
              className="h-9 w-full"
              value={scopeOptions.find((option) => option.kind === scope.kind)?.label ?? scopeOptions[0]?.label ?? "All"}
              onChange={(label) => changeScope(scopeOptions.find((option) => option.label === label)?.kind ?? "all")}
              options={scopeOptions.map((option) => option.label)}
            />
          </label>
          {scope.kind === "form" && (
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Which form</span>
              <select
                value={scope.value}
                onChange={(event) => changeScopeValue(event.target.value)}
                className="h-9 w-full rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
              >
                {forms.length === 0 && <option value="">No forms yet — build one first</option>}
                {forms.map((form) => (
                  <option key={form.id} value={form.id}>
                    {form.name} ({form.published ? "live" : "draft"})
                  </option>
                ))}
              </select>
            </label>
          )}
          {scope.kind === "source" && (
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Lead source</span>
              <input
                list="workflow-lead-sources"
                value={scope.value}
                onChange={(event) => changeScopeValue(event.target.value)}
                placeholder="Website, WhatsApp, Google Ads…"
                className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
              />
              <datalist id="workflow-lead-sources">
                {LEAD_SOURCES.map((source) => (
                  <option key={source} value={source} />
                ))}
              </datalist>
            </label>
          )}
          {scope.kind === "status" && (
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Status</span>
              <NativeSelect className="h-9 w-full" value={scope.value} onChange={changeScopeValue} options={statusOptions} />
            </label>
          )}
          {(scope.kind === "all" || scope.kind === "manual" || scope.kind === "import") && (
            <p className="self-end text-[11px] leading-relaxed text-muted-foreground">
              {scope.kind === "manual" && "Only leads typed into the CRM (or added from a call / walk-in) will run this automation. Form, import and API leads are ignored."}
              {scope.kind === "import" && "Only leads created by a CSV / spreadsheet import will run this automation. Manual and form leads are ignored."}
              {scope.kind === "all" && "Every record in this module can run this automation. Add a scope to keep it away from forms, imports or other sources."}
            </p>
          )}
        </div>
      </div>

      <div className="relative min-h-[min(78vh,900px)]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-3 py-2">
          <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><WorkflowIcon className="h-4 w-4" /></span><div><p className="text-sm font-semibold">Workflow canvas</p><p className="text-[11px] text-muted-foreground">Build and connect steps · drag nodes to arrange</p></div></div>
          <div className="flex items-center gap-2">
            <span className="mr-1 hidden text-xs text-muted-foreground sm:inline">{graph.nodes.length} steps · {graph.edges.length} connections</span>
            <Button variant={showLibrary ? "secondary" : "outline"} size="sm" onClick={() => setShowLibrary((open) => !open)}><Plus className="h-4 w-4" />Add step</Button>
            <Button variant={showSettings ? "secondary" : "outline"} size="sm" onClick={() => setShowSettings((open) => !open)}><Settings2 className="h-4 w-4" />Settings</Button>
          </div>
        </div>
        <div className="relative h-[min(78vh,900px)] min-h-[560px] overflow-hidden rounded-2xl border border-border/70 bg-[#111318] shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <ReactFlowProvider>
            <ReactFlow
              nodes={rfNodes as any}
              edges={rfEdges as any}
              onNodesChange={onNodesChange as any}
              onEdgesChange={onEdgesChange as any}
              onConnect={onConnect as any}
              onNodeClick={(_, node) => { setSelectedId(node.id); setShowSettings(true); }}
              nodeTypes={wfNodeTypes}
              fitView
              minZoom={0.35}
              maxZoom={1.6}
              proOptions={{ hideAttribution: true }}
              className="bg-[#111318]"
            >
              <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#30343d" />
              <Controls showInteractive={false} />
              <MiniMap
                position="bottom-right"
                pannable
                zoomable
                nodeColor={(node) => node.type === "trigger" ? "#3b82f6" : node.type === "condition" ? "#f59e0b" : "#22c55e"}
                nodeStrokeWidth={2}
                maskColor="rgba(148,163,184,0.16)"
                className="!overflow-hidden !rounded-xl !border !border-border !bg-card !shadow-sm"
                style={{ width: 150, height: 92 }}
              />
            </ReactFlow>
          </ReactFlowProvider>
          {!showLibrary && graph.nodes.length === 1 && <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#1b1e24]/95 px-4 py-2 text-xs text-slate-300 shadow-lg">Add a condition or action to continue your automation</div>}
          {showLibrary && <Card title={<span>Step library <span className="ml-1 text-xs font-normal text-muted-foreground">Build your flow</span></span>} className="absolute bottom-3 left-3 top-3 z-10 flex w-[min(300px,calc(100%-24px))] flex-col shadow-2xl">
          <div className="mb-3 inline-flex w-full rounded-full bg-muted/70 p-0.5">
            {(["trigger", "condition", "action"] as WorkflowNodeType[]).map((type) => (
              <button
                key={type}
                onClick={() => setPaletteType(type)}
                className={
                  paletteType === type
                    ? "flex-1 rounded-full bg-card px-2 py-1.5 text-[11px] font-semibold capitalize text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.10)]"
                    : "flex-1 rounded-full px-2 py-1.5 text-[11px] capitalize text-muted-foreground"
                }
              >
                {type}s
              </button>
            ))}
          </div>
          <div className="max-h-[calc(78vh-150px)] space-y-2 overflow-y-auto pr-1">
            {defs.map((def) => (
              <button
                key={`${def.type}-${def.kind}`}
                onClick={() => addNode(def)}
                className="w-full rounded-xl border border-border/70 bg-background/50 p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`grid h-5 w-5 place-items-center rounded ${TYPE_STYLE[def.type].chip}`}>
                    <NodeIcon type={def.type} className="h-3 w-3" />
                  </span>
                  <span className="text-[12px] font-medium">{def.label}</span>
                </div>
                <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{def.description}</p>
              </button>
            ))}
          </div>
          </Card>}
          {showSettings && <Card title={<span>Step settings <span className="ml-1 text-xs font-normal text-muted-foreground">Configure selected step</span></span>} className="absolute bottom-3 right-3 top-3 z-10 w-[min(340px,calc(100%-24px))] overflow-y-auto shadow-2xl">
          {!selected && <p className="text-sm text-muted-foreground">Select a step on the canvas to edit it.</p>}
          {selected && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className={`grid h-7 w-7 place-items-center rounded-md ${TYPE_STYLE[selected.type].chip}`}>
                  <NodeIcon type={selected.type} className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-xs font-semibold">{nodeDef(selected.type, selected.kind)?.label ?? selected.kind}</p>
                  <p className="text-[10px] capitalize text-muted-foreground">{selected.type}</p>
                </div>
              </div>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Step name</span>
                <input
                  value={selected.label}
                  onChange={(event) => updateNode(selected.id, { label: event.target.value })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
              {selected.type === "trigger" && selected.kind === "meeting_scheduled" && (
                <div className="rounded-[10px] border border-border/70 bg-muted/20 p-2.5">
                  <span className="mb-1.5 block text-[11px] font-medium text-muted-foreground">Send before the meeting</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={String(selected.config?.["beforeAmount"] ?? "")}
                      onChange={(event) => setConfig(selected.id, "beforeAmount", event.target.value)}
                      placeholder="30"
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                    />
                    <NativeSelect
                      className="w-full"
                      value={String(selected.config?.["beforeUnit"] ?? "minutes")}
                      onChange={(value) => setConfig(selected.id, "beforeUnit", value)}
                      options={["minutes", "hours", "days"]}
                    />
                  </div>
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    Timed from the meeting date and time. Leave the amount at 0 to run as soon as the meeting is booked.
                  </span>
                </div>
              )}
              {selected.type === "trigger" && selected.kind !== "meeting_scheduled" && (
                <div className="rounded-[10px] border border-border/70 bg-muted/20 p-2.5">
                  <span className="mb-1.5 block text-[11px] font-medium text-muted-foreground">Wait before running</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={String(selected.config?.["delayAmount"] ?? "")}
                      onChange={(event) => setConfig(selected.id, "delayAmount", event.target.value)}
                      placeholder="0"
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                    />
                    <NativeSelect
                      className="w-full"
                      value={String(selected.config?.["delayUnit"] ?? "minutes")}
                      onChange={(value) => setConfig(selected.id, "delayUnit", value)}
                      options={["minutes", "hours", "days"]}
                    />
                  </div>
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    Leave 0 to run immediately. The run is scheduled and the graph is snapshotted when it fires.
                  </span>
                </div>
              )}
              {(nodeDef(selected.type, selected.kind)?.fields ?? []).map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1 block text-[11px] font-medium text-muted-foreground">{field.label}</span>
                  {field.type === "textarea" ? (
                    <textarea
                      rows={5}
                      value={String(selected.config?.[field.key] ?? "")}
                      onChange={(event) => setConfig(selected.id, field.key, event.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                    />
                  ) : field.type === "select" ? (
                    <NativeSelect
                      className="w-full"
                      value={String(selected.config?.[field.key] ?? field.options?.[0] ?? "")}
                      onChange={(value) => setConfig(selected.id, field.key, value)}
                      options={field.options ?? []}
                    />
                  ) : (
                    <input
                      type={field.type === "number" ? "number" : "text"}
                      value={String(selected.config?.[field.key] ?? "")}
                      onChange={(event) => setConfig(selected.id, field.key, event.target.value)}
                      placeholder={field.placeholder}
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                    />
                  )}
                  {field.help && <span className="mt-0.5 block text-[10px] text-muted-foreground">{field.help}</span>}
                </label>
              ))}

              {(selected.kind === "send_whatsapp" || selected.kind === "send_email") && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => void draftWithAi()} disabled={aiBusy}>
                  {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Draft with AI
                </Button>
              )}

              <div className="rounded-[10px] bg-muted/40 p-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
                {nodeDef(selected.type, selected.kind)?.description}
              </div>

              {selected.type !== "trigger" && (
                <Button variant="outline" size="sm" className="w-full text-destructive" onClick={() => removeNode(selected.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove this step
                </Button>
              )}
            </div>
          )}
          </Card>}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">Connect a step’s output dot to the next step. Use the controls to zoom, fit the graph, or inspect the full flow map.</p>
      </div>

      {result && (
        <Card title={result.dryRun ? "Last test result" : "Last run"} className="mt-4">
          <div className="mb-2 flex items-center gap-2">
            <StatusPill v={result.status} />
            <span className="text-xs text-muted-foreground">{result.dryRun ? "Dry run — nothing was changed" : "Live run"}</span>
            <button className="ml-auto text-xs text-muted-foreground hover:text-foreground" onClick={() => setResult(null)}>
              Dismiss
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(result.nodes ?? []).map((node) => (
              <div key={node.id} className="rounded-lg border p-2.5">
                <div className="flex items-center gap-2">
                  {node.status === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                  {node.status === "skipped" && <Pause className="h-3.5 w-3.5 text-warning" />}
                  {node.status === "failed" && <XCircle className="h-3.5 w-3.5 text-destructive" />}
                  <span className="text-xs font-semibold">{node.label}</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{node.detail}</p>
              </div>
            ))}
          </div>
          {result.status === "scheduled" && result.scheduledFor && (
            <p className="mt-2 rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-muted-foreground">
              Paused — the remaining steps resume automatically at {formatDateTime(result.scheduledFor)}.
            </p>
          )}
          {(result.nodes ?? []).length === 0 && <p className="text-xs text-muted-foreground">{result.log}</p>}
        </Card>
      )}
    </div>
  );
}
