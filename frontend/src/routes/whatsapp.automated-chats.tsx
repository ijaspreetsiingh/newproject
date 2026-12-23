import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Bot,
  Copy,
  GitBranch,
  LoaderCircle,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  useBotFlows,
  useCreateBotFlow,
  useDeleteBotFlow,
  useToggleBotFlow,
  type BotFlowDto,
} from "@/lib/api/hooks";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, PageHeader, Pill, Stat, Stats, StatusPill, meta } from "@/components/crm/kit";
import { FlowBuilder } from "@/components/whatsapp/flow-builder";
import { FLOW_TEMPLATES, NODE_DEFS, type FlowTemplate } from "@/lib/bot-flow-graph";

export const Route = createFileRoute("/whatsapp/automated-chats")({
  head: () =>
    meta("Automated Chats", "Build, test and publish WhatsApp chat flows that qualify leads automatically."),
  component: AutomatedChats,
});

function AutomatedChats() {
  const flowsQuery = useBotFlows();
  const createFlow = useCreateBotFlow();
  const deleteFlow = useDeleteBotFlow();
  const toggleFlow = useToggleBotFlow();

  const flows = flowsQuery.data ?? [];
  const [view, setView] = useState<"list" | "builder">("list");
  const [editingFlow, setEditingFlow] = useState<BotFlowDto | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<FlowTemplate | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [templateCategory, setTemplateCategory] = useState("All");
  const [tutorialsOpen, setTutorialsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const templateCategories = useMemo(
    () => ["All", ...Array.from(new Set(FLOW_TEMPLATES.map((template) => template.category)))],
    [],
  );
  const visibleTemplates = useMemo(
    () =>
      FLOW_TEMPLATES.filter(
        (template) => templateCategory === "All" || template.category === templateCategory,
      ),
    [templateCategory],
  );

  const stats = useMemo(() => {
    const active = flows.filter((flow) => flow.isActive).length;
    const runs = flows.reduce((total, flow) => total + flow.runs, 0);
    const replies = flows.reduce((total, flow) => total + (flow.replies ?? 0), 0);
    const replyRate = runs ? Math.round((replies / runs) * 100) : 0;
    return { active, runs, replies, replyRate };
  }, [flows]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return flows;
    return flows.filter((flow) => {
      const haystack = [flow.name, flow.description ?? "", flow.trigger, ...(flow.triggers ?? [])]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [flows, search]);

  const openBuilderForFlow = (flow: BotFlowDto) => {
    setEditingFlow(flow);
    setSelectedTemplate(null);
    setView("builder");
  };

  const openBuilderForTemplate = (template: FlowTemplate | null) => {
    setEditingFlow(null);
    setSelectedTemplate(template);
    setCreateOpen(false);
    setView("builder");
  };

  const backToList = () => {
    setView("list");
    setEditingFlow(null);
    setSelectedTemplate(null);
  };

  const duplicate = (flow: BotFlowDto) => {
    createFlow.mutate(
      {
        name: `${flow.name} (copy)`,
        description: flow.description ?? "",
        channel: "whatsapp",
        trigger: flow.trigger,
        triggers: flow.triggers,
        graph: flow.graph,
        steps: flow.steps,
        isActive: false,
      },
      {
        onSuccess: (saved) => {
          toast.success("Flow duplicated as a draft");
          openBuilderForFlow(saved);
        },
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Could not duplicate the flow"),
      },
    );
  };

  if (view === "builder") {
    return (
      <div className="mx-auto w-full max-w-[1600px]">
        <FlowBuilder
          flow={editingFlow}
          template={selectedTemplate}
          onBack={backToList}
          onSaved={(saved) => setEditingFlow(saved)}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Automated Chats"
        subtitle="Build, test and publish WhatsApp chat flows that qualify leads automatically."
        help="A flow is only live when it is active and has a trigger keyword. Every finished conversation creates a real lead with the customer's answers and tags. Replies go through your connected WhatsApp number, and when an agent replies in Inbox the bot stops for that chat."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setTutorialsOpen(true)}>
              <Play className="h-4 w-4" /> Tutorials
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> New flow
            </Button>
          </div>
        }
      />

      <Stats>
        <Stat label="Flows" value={flows.length} icon={<GitBranch className="h-4 w-4" />} tone="violet" />
        <Stat label="Active" value={stats.active} icon={<Zap className="h-4 w-4" />} tone="green" sub={`${flows.length - stats.active} paused or draft`} />
        <Stat label="Conversations started" value={stats.runs.toLocaleString("en-IN")} icon={<MessageSquare className="h-4 w-4" />} tone="blue" />
        <Stat label="Reply rate" value={`${stats.replyRate}%`} icon={<Users className="h-4 w-4" />} tone="orange" sub={`${stats.replies.toLocaleString("en-IN")} replied`} />
      </Stats>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search flows by name, trigger or keyword…"
            className="h-9 w-full rounded-[10px] border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
          />
        </div>
      </div>

      {flowsQuery.isLoading && (
        <Card className="mb-5">
          <p className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading saved flows…
          </p>
        </Card>
      )}

      {flowsQuery.isError && (
        <Card className="mb-5">
          <p className="flex items-center gap-2 p-5 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {flowsQuery.error instanceof Error ? flowsQuery.error.message : "Could not load saved flows."}
          </p>
        </Card>
      )}

      {!flowsQuery.isLoading && !flowsQuery.isError && flows.length === 0 && (
        <Card className="mb-5">
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-soft text-violet">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold">No chat flows yet</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Create your first flow from a template, add a trigger keyword such as “trip” or “price”, and every
                matching WhatsApp enquiry will be qualified automatically.
              </p>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Create your first flow
            </Button>
          </div>
        </Card>
      )}

      {!flowsQuery.isLoading && !flowsQuery.isError && flows.length > 0 && filtered.length === 0 && (
        <Card className="mb-5">
          <p className="p-5 text-sm text-muted-foreground">No flows match “{search}”.</p>
        </Card>
      )}

      {filtered.length > 0 && (
        <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((flow) => (
            <Card key={flow.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-soft text-violet">
                    <GitBranch className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{flow.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {flow.steps.length} step{flow.steps.length === 1 ? "" : "s"} · WhatsApp
                    </p>
                  </div>
                </div>
                <StatusPill v={flow.isActive ? "Active" : "Paused"} />
              </div>

              {flow.description && (
                <p className="mt-2 line-clamp-2 text-[11px] text-muted-foreground">{flow.description}</p>
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {flow.triggers.length ? (
                  flow.triggers.slice(0, 4).map((trigger) => (
                    <Pill key={trigger} tone="blue">
                      “{trigger}”
                    </Pill>
                  ))
                ) : (
                  <Pill tone="orange">No trigger keyword</Pill>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-[12px] bg-muted/35 p-2.5 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Starts</p>
                  <p className="text-sm font-semibold">{flow.runs.toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Replies</p>
                  <p className="text-sm font-semibold">{(flow.replies ?? 0).toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Reply rate</p>
                  <p className="text-sm font-semibold">{flow.replyRate ?? 0}%</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="mr-auto flex items-center gap-2">
                  <Switch
                    checked={flow.isActive}
                    disabled={toggleFlow.isPending}
                    onCheckedChange={() =>
                      toggleFlow.mutate(flow.id, {
                        onSuccess: (updated) =>
                          toast.success(updated.isActive ? "Flow activated" : "Flow paused"),
                        onError: (error) =>
                          toast.error(error instanceof Error ? error.message : "Could not update the flow"),
                      })
                    }
                    aria-label={flow.isActive ? "Pause flow" : "Activate flow"}
                  />
                  <span className="text-[11px] text-muted-foreground">{flow.isActive ? "Live" : "Paused"}</span>
                </div>
                <Button variant="outline" size="sm" onClick={() => openBuilderForFlow(flow)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => duplicate(flow)} disabled={createFlow.isPending}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete “{flow.name}”?</AlertDialogTitle>
                      <AlertDialogDescription>
                        The flow stops immediately. Conversations already in progress are kept in the inbox, but no
                        new chat will start it.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() =>
                          deleteFlow.mutate(flow.id, {
                            onSuccess: () => {
                              toast.success("Flow deleted");
                              if (editingFlow?.id === flow.id) backToList();
                            },
                            onError: (error) =>
                              toast.error(error instanceof Error ? error.message : "Could not delete the flow"),
                          })
                        }
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create flow dialog with templates */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Ready-to-use chat flow templates</DialogTitle>
          </DialogHeader>
          <p className="-mt-2 text-xs text-muted-foreground">
            Start with a common WhatsApp chat flow, then review and tailor its messages and steps before switching it
            live.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {templateCategories.map((entry) => (
              <button
                key={entry}
                type="button"
                onClick={() => setTemplateCategory(entry)}
                className={
                  templateCategory === entry
                    ? "rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                    : "rounded-full border px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                {entry}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleTemplates.map((template) => {
              const graph = template.build();
              return (
                <div
                  key={template.id}
                  className="flex flex-col rounded-[16px] border border-border/70 bg-muted/20 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{template.name}</p>
                    <Pill tone="violet">{template.category}</Pill>
                  </div>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">
                    {template.description}
                  </p>
                  <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    WhatsApp · {graph.nodes.length} steps
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {graph.nodes.map((node) => (
                      <span
                        key={node.id}
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${NODE_DEFS[node.type].color}`}
                      >
                        {NODE_DEFS[node.type].label}
                      </span>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => openBuilderForTemplate(template)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Install template
                  </Button>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Tutorials dialog */}
      <Dialog open={tutorialsOpen} onOpenChange={setTutorialsOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>How automated chats work</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">Trigger:</span> set keywords in the Start step. A
                customer message containing any keyword starts the flow.
              </li>
              <li>
                <span className="font-medium text-foreground">Quick replies:</span> up to 3 buttons. Each button
                routes to its own branch.
              </li>
              <li>
                <span className="font-medium text-foreground">List menu:</span> up to 10 rows for budgets, cities
                or plans.
              </li>
              <li>
                <span className="font-medium text-foreground">Question:</span> validates the answer (name, phone,
                email, number, date) and saves it to the lead.
              </li>
              <li>
                <span className="font-medium text-foreground">Tag / Handoff / Delay:</span> label the lead, pause
                the bot for a human agent, or wait before the next step.
              </li>
              <li>
                <span className="font-medium text-foreground">Test:</span> use the Test button to preview the
                conversation without sending real messages.
              </li>
              <li>
                <span className="font-medium text-foreground">Save:</span> flows compile on the server, so a broken
                graph cannot be saved. Activate only when ready.
              </li>
            </ol>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
