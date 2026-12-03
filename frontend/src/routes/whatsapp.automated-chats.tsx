import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronDown,
  Copy,
  GitBranch,
  LoaderCircle,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  useBotFlows,
  useCreateBotFlow,
  useDeleteBotFlow,
  useToggleBotFlow,
  useUpdateBotFlow,
  type BotFlowDto,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, PageHeader, Pill, Stat, Stats, StatusPill, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/whatsapp/automated-chats")({
  head: () =>
    meta("Automated Chats", "Build, test and publish WhatsApp chat flows that qualify leads automatically."),
  component: AutomatedChats,
});

type StepType = "message" | "question" | "handoff" | "tag" | "delay";

type DraftStep = {
  key: string;
  type: StepType;
  text: string;
  optionsText: string;
  tag: string;
  delaySeconds: number;
};

type Draft = {
  id?: string;
  name: string;
  trigger: string;
  channel: "whatsapp" | "instagram" | "webchat";
  isActive: boolean;
  steps: DraftStep[];
};

/** One step returned by `POST /assistant/generate-flow`. */
type AiFlowStep = {
  question: string;
  type: string;
  options?: string[];
};

const STEP_TYPES: Array<{ value: StepType; label: string; hint: string }> = [
  { value: "message", label: "Message", hint: "Send a message and continue" },
  { value: "question", label: "Question", hint: "Wait for the customer's answer" },
  { value: "handoff", label: "Handoff to human", hint: "Stop the bot and alert the team" },
  { value: "tag", label: "Tag lead", hint: "Attach a label to the captured lead" },
  { value: "delay", label: "Delay", hint: "Wait before the next step" },
];

const CHANNELS: Array<{ value: Draft["channel"]; label: string }> = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram DM" },
  { value: "webchat", label: "Website chat" },
];

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function emptyStep(type: StepType = "question"): DraftStep {
  return {
    key: newKey(),
    type,
    text: type === "message" ? "" : "",
    optionsText: "",
    tag: "",
    delaySeconds: 0,
  };
}

function emptyDraft(): Draft {
  return {
    name: "",
    trigger: "",
    channel: "whatsapp",
    isActive: true,
    steps: [
      {
        ...emptyStep("message"),
        text: "Hi! Thanks for reaching out to us. I can help you plan your trip in a minute.",
      },
      {
        ...emptyStep("question"),
        text: "Which destination are you planning to visit?",
      },
      {
        ...emptyStep("question"),
        text: "How many travellers are going?",
      },
      {
        ...emptyStep("question"),
        text: "What is your approximate budget per person?",
      },
      {
        ...emptyStep("handoff"),
        text: "Perfect — a travel expert will continue with you here.",
      },
    ],
  };
}

function draftFromFlow(flow: BotFlowDto): Draft {
  return {
    id: flow.id,
    name: flow.name,
    trigger: flow.trigger,
    channel: (["whatsapp", "instagram", "webchat"].includes(flow.channel)
      ? flow.channel
      : "whatsapp") as Draft["channel"],
    isActive: flow.isActive,
    steps: flow.steps.map((step, index) => ({
      key: step.id || `step-${index + 1}`,
      type: (["message", "question", "handoff", "tag", "delay"].includes(step.type)
        ? step.type
        : "message") as StepType,
      text: step.text ?? "",
      optionsText: (step.options ?? []).join(", "),
      tag: step.tag ?? "",
      delaySeconds: step.delaySeconds ?? 0,
    })),
  };
}

function stepsForApi(draft: Draft): BotFlowDto["steps"] {
  const usable = draft.steps.filter(
    (step) => step.type === "delay" || step.type === "tag" || step.text.trim(),
  );
  return usable.map((step, index) => {
    const options = step.optionsText
      .split(",")
      .map((option) => option.trim())
      .filter(Boolean)
      .slice(0, 10);
    return {
      id: step.key,
      type: step.type,
      ...(step.text.trim() ? { text: step.text.trim() } : {}),
      ...(step.type === "question" && options.length ? { options } : {}),
      ...(step.type === "tag" && step.tag.trim() ? { tag: step.tag.trim() } : {}),
      ...(step.type === "delay" ? { delaySeconds: Math.max(0, step.delaySeconds) } : {}),
      next: index < usable.length - 1 ? usable[index + 1]!.key : null,
      meta: { frontendType: STEP_TYPES.find((item) => item.value === step.type)?.label ?? step.type },
    };
  });
}

function validateDraft(draft: Draft): string | null {
  if (draft.name.trim().length < 2) return "Give the flow a name of at least 2 characters.";
  if (!draft.steps.length) return "Add at least one step.";
  if (draft.isActive && !draft.trigger.trim()) {
    return "Add at least one trigger keyword before activating the flow.";
  }
  for (const [index, step] of draft.steps.entries()) {
    if ((step.type === "message" || step.type === "question") && !step.text.trim()) {
      return `Step ${index + 1} needs text.`;
    }
  }
  return null;
}

type SimMessage = { role: "bot" | "user"; text: string };

type SimState = {
  index: number;
  messages: SimMessage[];
  answers: Array<{ question: string; answer: string }>;
  waiting: boolean;
  done: boolean;
};

function simBody(step: DraftStep): string {
  if (!step.text.trim()) return "";
  if (step.type !== "question") return step.text;
  const options = step.optionsText
    .split(",")
    .map((option) => option.trim())
    .filter(Boolean);
  if (!options.length) return step.text;
  return `${step.text}\n${options.map((option, index) => `${index + 1}. ${option}`).join("\n")}`;
}

/** Client-side preview that mirrors the server's walk through the graph. */
function advanceSim(steps: DraftStep[], start: number, previous: SimState): SimState {
  const messages = [...previous.messages];
  const answers = [...previous.answers];
  let index = start;

  for (let guard = 0; guard < 50; guard += 1) {
    if (index < 0 || index >= steps.length) {
      return { ...previous, index, messages, answers, waiting: false, done: true };
    }
    const step = steps[index]!;
    if (step.type === "message" || step.type === "question") {
      const body = simBody(step);
      if (body) messages.push({ role: "bot", text: body });
      if (step.type === "question") {
        return { ...previous, index, messages, answers, waiting: true, done: false };
      }
      index += 1;
      continue;
    }
    if (step.type === "handoff") {
      if (step.text.trim()) messages.push({ role: "bot", text: step.text });
      messages.push({ role: "bot", text: "Handing this chat to a human agent." });
      return { ...previous, index, messages, answers, waiting: false, done: true };
    }
    if (step.type === "tag") {
      if (step.tag.trim()) answers.push({ question: "Tag", answer: step.tag });
      index += 1;
      continue;
    }
    index += 1;
  }
  return { ...previous, index, messages, answers, waiting: false, done: true };
}

function startSim(steps: DraftStep[]): SimState {
  return advanceSim(steps, 0, { index: 0, messages: [], answers: [], waiting: false, done: false });
}

function AutomatedChats() {
  const flowsQuery = useBotFlows();
  const createFlow = useCreateBotFlow();
  const updateFlow = useUpdateBotFlow();
  const deleteFlow = useDeleteBotFlow();
  const toggleFlow = useToggleBotFlow();

  const flows = flowsQuery.data ?? [];
  const [draft, setDraft] = useState<Draft>(() => emptyDraft());
  const [editing, setEditing] = useState(false);
  const [sim, setSim] = useState<SimState | null>(null);
  const [simInput, setSimInput] = useState("");
  const [simFlowName, setSimFlowName] = useState("Preview");

  const stats = useMemo(() => {
    const active = flows.filter((flow) => flow.isActive).length;
    const runs = flows.reduce((total, flow) => total + flow.runs, 0);
    const replies = flows.reduce((total, flow) => total + (flow.replies ?? 0), 0);
    const replyRate = runs ? Math.round((replies / runs) * 100) : 0;
    return { active, runs, replies, replyRate };
  }, [flows]);

  const busy = createFlow.isPending || updateFlow.isPending;

  const resetDraft = () => {
    setDraft(emptyDraft());
    setEditing(false);
  };

  const loadFlow = (flow: BotFlowDto) => {
    setDraft(draftFromFlow(flow));
    setEditing(true);
    if (typeof document !== "undefined") {
      document.getElementById("flow-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const patchStep = (key: string, patch: Partial<DraftStep>) =>
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step) => (step.key === key ? { ...step, ...patch } : step)),
    }));

  const moveStep = (key: string, direction: -1 | 1) =>
    setDraft((current) => {
      const index = current.steps.findIndex((step) => step.key === key);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.steps.length) return current;
      const steps = [...current.steps];
      const [moved] = steps.splice(index, 1);
      steps.splice(target, 0, moved!);
      return { ...current, steps };
    });

  const removeStep = (key: string) =>
    setDraft((current) => ({
      ...current,
      steps: current.steps.filter((step) => step.key !== key),
    }));

  const save = () => {
    const problem = validateDraft(draft);
    if (problem) {
      toast.error(problem);
      return;
    }
    const input = {
      name: draft.name.trim(),
      channel: draft.channel,
      trigger: draft.trigger
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean)
        .join(", "),
      steps: stepsForApi(draft),
      isActive: draft.isActive,
    };
    const onSuccess = (flow: BotFlowDto) => {
      setDraft(draftFromFlow(flow));
      setEditing(true);
      toast.success(draft.id ? "Flow updated" : "Flow created");
    };
    const onError = (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Could not save the flow");
    if (draft.id) updateFlow.mutate({ id: draft.id, input }, { onSuccess, onError });
    else createFlow.mutate(input, { onSuccess, onError });
  };

  const duplicate = (flow: BotFlowDto) => {
    createFlow.mutate(
      {
        name: `${flow.name} (copy)`,
        channel: flow.channel as Draft["channel"],
        trigger: flow.trigger,
        steps: flow.steps,
        isActive: false,
      },
      {
        onSuccess: () => toast.success("Flow duplicated as a draft"),
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Could not duplicate the flow"),
      },
    );
  };

  const openSimulator = (flow: BotFlowDto) => {
    const next = draftFromFlow(flow);
    setDraft(next);
    setEditing(true);
    setSimFlowName(flow.name);
    setSim(startSim(next.steps));
    setSimInput("");
  };

  const sendSimAnswer = (override?: string) => {
    if (!sim || !sim.waiting) return;
    const step = draft.steps[sim.index];
    if (!step) return;
    const raw = (override ?? simInput).trim();
    if (!raw) return;
    const options = step.optionsText
      .split(",")
      .map((option) => option.trim())
      .filter(Boolean);
    const numeric = Number(raw);
    const answer =
      options.length && Number.isInteger(numeric) && numeric >= 1 && numeric <= options.length
        ? options[numeric - 1]!
        : raw;
    const answers = [...sim.answers, { question: step.text || `Step ${sim.index + 1}`, answer }];
    setSim(
      advanceSim(draft.steps, sim.index + 1, {
        ...sim,
        messages: [...sim.messages, { role: "user", text: answer }],
        answers,
        waiting: false,
      }),
    );
    setSimInput("");
  };

  const useAi = (nodes: AiFlowStep[]) => {
    const steps: DraftStep[] = nodes.map((node) => {
      const type: StepType = node.type === "Action" ? "handoff" : "question";
      return {
        ...emptyStep(type),
        text: node.question,
        optionsText: (node.options ?? []).join(", "),
      };
    });
    setDraft((current) => ({
      ...current,
      steps: steps.length ? steps : current.steps,
    }));
    toast.success("AI draft added to the builder. Review and save it.");
  };

  return (
    <div>
      <PageHeader
        title="Automated Chats"
        subtitle="Design WhatsApp chat flows that qualify and route leads automatically."
        help="A flow is only live when it is active and has a trigger keyword. Every finished conversation creates a real lead with the customer's answers."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={resetDraft}>
              <Plus className="h-4 w-4" /> New flow
            </Button>
            <AIFlowModal onGenerate={useAi} />
          </div>
        }
      />

      <Stats>
        <Stat label="Flows" value={flows.length} icon={<GitBranch className="h-4 w-4" />} tone="violet" />
        <Stat label="Active" value={stats.active} icon={<Zap className="h-4 w-4" />} tone="green" sub={`${flows.length - stats.active} paused or draft`} />
        <Stat label="Conversations started" value={stats.runs.toLocaleString("en-IN")} icon={<MessageSquare className="h-4 w-4" />} tone="blue" />
        <Stat label="Reply rate" value={`${stats.replyRate}%`} icon={<Users className="h-4 w-4" />} tone="orange" sub={`${stats.replies.toLocaleString("en-IN")} replied`} />
      </Stats>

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
            {flowsQuery.error instanceof Error
              ? flowsQuery.error.message
              : "Could not load saved flows."}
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
                Create your first flow, add a trigger keyword such as “trip” or “price”, and every
                matching WhatsApp enquiry will be qualified automatically.
              </p>
            </div>
            <Button size="sm" onClick={resetDraft}>
              <Plus className="h-4 w-4" /> Create your first flow
            </Button>
          </div>
        </Card>
      )}

      {flows.length > 0 && (
        <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {flows.map((flow) => (
            <Card key={flow.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-soft text-violet">
                    <GitBranch className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{flow.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {flow.steps.length} step{flow.steps.length === 1 ? "" : "s"} · {flow.channel}
                    </p>
                  </div>
                </div>
                <StatusPill v={flow.isActive ? "Active" : "Paused"} />
              </div>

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
                  <span className="text-[11px] text-muted-foreground">
                    {flow.isActive ? "Live" : "Paused"}
                  </span>
                </div>
                <Button variant="outline" size="sm" onClick={() => openSimulator(flow)}>
                  <Play className="h-3.5 w-3.5" /> Test
                </Button>
                <Button variant="outline" size="sm" onClick={() => loadFlow(flow)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => duplicate(flow)}>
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
                        The flow stops immediately. Conversations already in progress are kept in
                        the inbox, but no new chat will start it.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() =>
                          deleteFlow.mutate(flow.id, {
                            onSuccess: () => {
                              toast.success("Flow deleted");
                              if (draft.id === flow.id) resetDraft();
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

      <div id="flow-builder" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card
          title={editing ? "Edit flow" : "New flow"}
          actions={
            <div className="flex flex-wrap gap-2">
              {editing && (
                <Button variant="outline" size="sm" onClick={resetDraft}>
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              )}
              <Button size="sm" onClick={save} disabled={busy}>
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {draft.id ? "Save changes" : "Create flow"}
              </Button>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Flow name</span>
              <input
                value={draft.name}
                onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                placeholder="Travel qualification flow"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Trigger keywords
              </span>
              <input
                value={draft.trigger}
                onChange={(event) => setDraft((current) => ({ ...current, trigger: event.target.value }))}
                placeholder="trip, price, enquiry"
                className={inputCls}
              />
              <span className="mt-1 block text-[11px] text-muted-foreground">
                Comma separated. A message containing any keyword starts this flow.
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Channel</span>
              <select
                value={draft.channel}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    channel: event.target.value as Draft["channel"],
                  }))
                }
                className={inputCls}
              >
                {CHANNELS.map((channel) => (
                  <option key={channel.value} value={channel.value}>
                    {channel.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-end gap-3 pb-1">
              <Switch
                checked={draft.isActive}
                onCheckedChange={(checked) => setDraft((current) => ({ ...current, isActive: checked }))}
              />
              <span className="text-sm">
                <span className="block font-medium">{draft.isActive ? "Active" : "Paused"}</span>
                <span className="block text-[11px] text-muted-foreground">
                  Inactive flows keep their steps but never start.
                </span>
              </span>
            </label>
          </div>

          <div className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">Steps</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft((current) => ({ ...current, steps: [...current.steps, emptyStep("question")] }))
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add step
              </Button>
            </div>

            {draft.steps.length === 0 && (
              <p className="rounded-[12px] border border-dashed p-6 text-center text-sm text-muted-foreground">
                No steps yet. Add a message or question to begin.
              </p>
            )}

            {draft.steps.map((step, index) => (
              <div key={step.key} className="rounded-[14px] border border-border/70 bg-muted/20 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                  <select
                    value={step.type}
                    onChange={(event) => patchStep(step.key, { type: event.target.value as StepType })}
                    className="h-8 rounded-[9px] border border-input bg-card px-2 text-xs"
                  >
                    {STEP_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-muted-foreground">
                    {STEP_TYPES.find((type) => type.value === step.type)?.hint}
                  </span>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveStep(step.key, -1)}
                      disabled={index === 0}
                      className="grid h-7 w-7 place-items-center rounded-[8px] border text-muted-foreground disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(step.key, 1)}
                      disabled={index === draft.steps.length - 1}
                      className="grid h-7 w-7 place-items-center rounded-[8px] border text-muted-foreground disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(step.key)}
                      className="grid h-7 w-7 place-items-center rounded-[8px] border text-destructive hover:bg-danger-soft"
                      title="Remove step"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {step.type !== "delay" && step.type !== "tag" && (
                  <textarea
                    value={step.text}
                    onChange={(event) => patchStep(step.key, { text: event.target.value })}
                    rows={2}
                    placeholder={
                      step.type === "question"
                        ? "Ask the customer a question…"
                        : "Message the customer will receive…"
                    }
                    className="mt-2 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  />
                )}

                {step.type === "question" && (
                  <input
                    value={step.optionsText}
                    onChange={(event) => patchStep(step.key, { optionsText: event.target.value })}
                    placeholder="Optional answer choices: Solo, Couple, Family (comma separated)"
                    className={`${inputCls} mt-2`}
                  />
                )}

                {step.type === "tag" && (
                  <input
                    value={step.tag}
                    onChange={(event) => patchStep(step.key, { tag: event.target.value })}
                    placeholder="Tag, for example: Hot lead"
                    className={`${inputCls} mt-2`}
                  />
                )}

                {step.type === "delay" && (
                  <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    Wait
                    <input
                      type="number"
                      min={0}
                      value={step.delaySeconds}
                      onChange={(event) =>
                        patchStep(step.key, { delaySeconds: Number(event.target.value) || 0 })
                      }
                      className="h-8 w-24 rounded-[8px] border border-input bg-card px-2 text-sm"
                    />
                    seconds before the next step.
                  </label>
                )}
              </div>
            ))}
          </div>

          <p className="mt-4 flex items-start gap-2 rounded-[12px] bg-muted/35 px-3 py-2 text-[11px] leading-[1.5] text-muted-foreground">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            When a flow finishes, the answers are saved as a lead (name, destination, travellers,
            budget) and the conversation is linked to it. A lost lead is reopened instead of
            duplicated.
          </p>
        </Card>

        <Card
          title={
            <span className="flex items-center gap-2">
              <Play className="h-4 w-4" /> Test conversation
            </span>
          }
          actions={
            sim ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSim(startSim(draft.steps));
                  setSimInput("");
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart
              </Button>
            ) : null
          }
        >
          {!sim ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-success/10 text-success">
                <Play className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium">Try the flow before it goes live</p>
              <p className="max-w-[260px] text-xs text-muted-foreground">
                The preview follows the same steps the WhatsApp bot will send. No message is sent
                and no lead is created.
              </p>
              <Button size="sm" onClick={() => setSim(startSim(draft.steps))}>
                <Play className="h-3.5 w-3.5" /> Start preview
              </Button>
            </div>
          ) : (
            <div className="flex h-[420px] flex-col">
              <div className="mb-2 flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-full bg-[#25d366]/15 text-[#128c4a]">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{simFlowName}</p>
                    <p className="text-[10px] text-muted-foreground">Preview · no real messages</p>
                  </div>
                </div>
                {sim.done && <Pill tone="green">Complete</Pill>}
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto rounded-[12px] bg-[#e9e2d8]/45 p-2.5 dark:bg-white/[0.03]">
                {sim.messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap rounded-[12px] px-2.5 py-1.5 text-xs leading-[1.45] shadow-sm ${
                        message.role === "user"
                          ? "bg-[#d9fdd3] text-[#111b21]"
                          : "bg-white text-[#111b21]"
                      }`}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
                {sim.done && (
                  <div className="rounded-[10px] bg-white/70 px-2.5 py-2 text-[11px] text-[#54656f]">
                    <p className="flex items-center gap-1 font-semibold text-[#111b21]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#128c4a]" /> Lead captured
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {sim.answers.filter((answer) => answer.question !== "Tag").map((answer) => (
                        <li key={`${answer.question}-${answer.answer}`}>
                          <span className="text-[#667781]">{answer.question}</span> → {answer.answer}
                        </li>
                      ))}
                      {sim.answers.filter((answer) => answer.question === "Tag").length > 0 && (
                        <li>
                          Tags: {sim.answers.filter((answer) => answer.question === "Tag").map((answer) => answer.answer).join(", ")}
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-2 flex gap-1.5">
                <input
                  value={simInput}
                  onChange={(event) => setSimInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      sendSimAnswer();
                    }
                  }}
                  disabled={!sim.waiting || sim.done}
                  placeholder={sim.waiting ? "Type the customer's answer…" : "Flow finished"}
                  className={inputCls}
                />
                <Button
                  size="sm"
                  disabled={!sim.waiting || !simInput.trim()}
                  onClick={() => sendSimAnswer()}
                >
                  Send
                </Button>
              </div>

              {sim.waiting && draft.steps[sim.index]?.optionsText.trim() && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.steps[sim.index]!.optionsText
                    .split(",")
                    .map((option) => option.trim())
                    .filter(Boolean)
                    .map((option, index) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => sendSimAnswer(option)}
                        className="rounded-full border border-[#25d366]/40 bg-[#25d366]/10 px-2.5 py-1 text-[11px] font-medium text-[#128c4a] hover:bg-[#25d366]/20"
                      >
                        {option}
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function AIFlowModal({ onGenerate }: { onGenerate: (nodes: AiFlowStep[]) => void }) {
  const [open, setOpen] = useState(false);
  const [objective, setObjective] = useState(
    "Qualify inbound travel leads by destination, dates and budget, then hand off to an agent",
  );
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<AiFlowStep[]>([]);

  const generate = async () => {
    if (objective.trim().length < 8) {
      toast.error("Describe the flow goal in at least 8 characters");
      return;
    }
    setBusy(true);
    try {
      const response = await api.post<{ steps: AiFlowStep[] }>(
        "/assistant/generate-flow",
        { objective },
      );
      setDraft(response.steps);
      toast.success("AI drafted a flow. Apply it, then review each step.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "AI flow generation failed. Check Settings → AI agent.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Sparkles className="h-4 w-4" /> AI flow builder
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>AI flow builder</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Describe the goal. The AI drafts editable steps; it never publishes a flow by itself.
          </p>
          <textarea
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
            rows={3}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
          />
          <Button variant="outline" className="w-full" disabled={busy} onClick={() => void generate()}>
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? "Generating…" : "Generate flow"}
          </Button>

          {draft.length > 0 && (
            <div className="space-y-2 rounded-[14px] border border-border/70 bg-muted/25 p-3">
              {draft.map((node, index) => (
                <div key={`${node.question}-${index}`} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    {node.question}
                    {node.options?.length ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {node.options.map((option) => (
                          <span
                            key={option}
                            className="rounded-full bg-card px-2 py-0.5 text-[10px] text-muted-foreground ring-1 ring-border"
                          >
                            {option}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <Pill tone="gray">{node.type}</Pill>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    onGenerate(draft);
                    setOpen(false);
                  }}
                >
                  Apply to builder
                </Button>
                <Button variant="outline" size="sm" onClick={() => setDraft([])}>
                  Clear
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
