import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, Copy, GitBranch, Pencil, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useBotFlows, useCreateBotFlow, useDeleteBotFlow, useUpdateBotFlow } from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";
import { demoOnly } from "@/lib/crm-data";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, FormDrawer, PageHeader, Pill, StatusPill, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/whatsapp/automated-chats")({
  head: () =>
    meta("Automated Chats", "Build no-code WhatsApp chat flows that qualify leads automatically."),
  component: AutomatedChats,
});

type Node = { id: number; question: string; type: string };
type Flow = { id: number; backendId?: string; name: string; trigger: string; status: string; leads: number };

const ANSWER_TYPES = [
  "Single choice",
  "Multiple choice",
  "Text",
  "Number input",
  "Date range",
  "Action",
];

const SEED_NODES: Node[] = demoOnly([
  { id: 1, question: "Solo / Couple / Group?", type: "Single choice" },
  { id: 2, question: "Adults / Children?", type: "Number input" },
  { id: 3, question: "Destination?", type: "Text" },
  { id: 4, question: "Trip Dates?", type: "Date range" },
  { id: 5, question: "Budget?", type: "Number input" },
  { id: 6, question: "Send Auto Itinerary", type: "Action" },
]);

const AI_FLOW: Node[] = demoOnly([
  { id: 1, question: "Which destination are you dreaming of?", type: "Text" },
  { id: 2, question: "How many travellers?", type: "Number input" },
  { id: 3, question: "Preferred travel month?", type: "Single choice" },
  { id: 4, question: "What is your budget per person?", type: "Number input" },
  { id: 5, question: "Send personalised itinerary", type: "Action" },
]);

const SEED_FLOWS: Flow[] = demoOnly([
  {
    id: 1,
    name: "Travel Qualification Flow",
    trigger: "New WhatsApp lead",
    status: "Active",
    leads: 1284,
  },
  {
    id: 2,
    name: "Destination Interest Picker",
    trigger: "Keyword: 'trip'",
    status: "Active",
    leads: 642,
  },
  {
    id: 3,
    name: "Budget Qualifier",
    trigger: "After destination selected",
    status: "Draft",
    leads: 318,
  },
  {
    id: 4,
    name: "Post-Booking Support",
    trigger: "Booking confirmed",
    status: "Paused",
    leads: 97,
  },
]);

function AutomatedChats() {
  const flowsQuery = useBotFlows();
  const createFlowMutation = useCreateBotFlow();
  const updateFlowMutation = useUpdateBotFlow();
  const deleteFlowMutation = useDeleteBotFlow();
  const flows: Flow[] = (flowsQuery.data ?? []).map((flow) => ({ id: numericId(flow.id), backendId: flow.id, name: flow.name, trigger: flow.trigger, status: flow.isActive ? "Active" : "Paused", leads: flow.runs }));
  const [nodes, setNodes] = useState<Node[]>(SEED_NODES);
  const [flowName, setFlowName] = useState("Travel Qualification Flow");
  const [flowTrigger, setFlowTrigger] = useState("New WhatsApp lead");
  const [editingFlowId, setEditingFlowId] = useState<string | undefined>(undefined);

  const addStep = () => {
    setNodes((prev) => [
      ...prev,
      { id: (prev[prev.length - 1]?.id ?? 0) + 1, question: "New question", type: "Text" },
    ]);
    toast.success("Step added to flow");
  };
  const removeNode = (id: number) => setNodes((prev) => prev.filter((n) => n.id !== id));
  const updateNode = (id: number, patch: Partial<Node>) =>
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));

  const duplicateFlow = (f: Flow) => {
    if (!f.backendId) return;
    const source = flowsQuery.data?.find((flow) => flow.id === f.backendId);
    if (!source) return;
    createFlowMutation.mutate({ name: `${f.name} (Copy)`, channel: source.channel, trigger: source.trigger, steps: source.steps, isActive: false }, { onSuccess: () => toast.success("Flow duplicated"), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not duplicate flow") });
  };
  const removeFlow = (f: Flow) => {
    if (!f.backendId) return;
    deleteFlowMutation.mutate(f.backendId, { onSuccess: () => toast.success(`Flow "${f.name}" deleted`), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete flow") });
  };
  const saveCanvas = () => {
    const steps = nodes.map((node, index) => ({ id: String(node.id), type: node.type === "Action" ? "handoff" as const : node.type === "Single choice" || node.type === "Multiple choice" ? "question" as const : "message" as const, text: node.question, next: nodes[index + 1] ? String(nodes[index + 1]?.id) : null, meta: { frontendType: node.type } }));
    const input = { name: flowName.trim() || "Untitled WhatsApp flow", channel: "whatsapp", trigger: flowTrigger, steps, isActive: true };
    const onSuccess = () => toast.success("Flow saved to backend");
    const onError = (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save flow");
    if (editingFlowId) updateFlowMutation.mutate({ id: editingFlowId, input }, { onSuccess, onError });
    else createFlowMutation.mutate(input, { onSuccess, onError });
  };

  return (
    <div>
      <PageHeader
        title="Automated Chats"
        subtitle="Design WhatsApp chat flows that qualify and route leads automatically."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {flows.map((f) => (
          <Card key={f.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet">
                  <GitBranch className="h-4 w-4" />
                </div>
                <p className="text-sm font-semibold">{f.name}</p>
              </div>
              <StatusPill v={f.status} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{f.trigger}</p>
            <div className="mt-2">
          <Pill tone="blue">{f.leads.toLocaleString("en-IN")} recorded runs</Pill>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <FlowEditModal f={f} onSave={(name, trigger, status) => { if (f.backendId) updateFlowMutation.mutate({ id: f.backendId, input: { name, trigger, isActive: status === "Active" } }, { onSuccess: () => toast.success("Flow updated"), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update flow") }); }} onOpen={() => { setEditingFlowId(f.backendId); setFlowName(f.name); setFlowTrigger(f.trigger); const source = flowsQuery.data?.find((flow) => flow.id === f.backendId); if (source) setNodes(source.steps.map((step) => ({ id: Number(step.id) || numericId(step.id), question: step.text ?? "", type: String(step.meta?.["frontendType"] ?? (step.type === "question" ? "Text" : "Action")) }))); }} />
              <Button variant="outline" size="sm" onClick={() => duplicateFlow(f)}>
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() => removeFlow(f)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card
          title="Visual Flow Builder Canvas"
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={addStep}>
                <Plus className="h-4 w-4" />
                Add Step
              </Button>
              <AIFlowModal onGenerate={(generated) => setNodes(generated)} />
              <Button size="sm" onClick={saveCanvas} disabled={createFlowMutation.isPending || updateFlowMutation.isPending}>
                <Save className="h-4 w-4" />
                Save Flow
              </Button>
            </div>
          }
        >
          <div className="flex flex-col items-center rounded-xl border border-dashed bg-muted/30 p-6">
            {nodes.length === 0 && (
              <p className="py-8 text-sm text-muted-foreground">No steps yet. Click "Add Step".</p>
            )}
            {nodes.map((n, i) => (
              <div key={n.id} className="flex w-full flex-col items-center">
                <div className="w-full max-w-xs rounded-[18px] border border-border/80 bg-card p-3 text-center shadow-card">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-primary">
                    Step {i + 1} · {n.type}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">{n.question}</p>
                </div>
                {i < nodes.length - 1 && (
                  <div className="flex flex-col items-center py-1">
                    <div className="h-6 w-0.5 bg-border" />
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title="Flow Steps">
          <div className="mb-3 grid gap-2">
            <input value={flowName} onChange={(e) => setFlowName(e.target.value)} className="h-8 rounded-[10px] border border-input bg-card px-2 text-xs" aria-label="Flow name" />
            <input value={flowTrigger} onChange={(e) => setFlowTrigger(e.target.value)} className="h-8 rounded-[10px] border border-input bg-card px-2 text-xs" aria-label="Flow trigger" />
          </div>
          <div className="space-y-2">
            {nodes.map((n, i) => (
              <div key={n.id} className="rounded-lg border p-2">
                <div className="mb-1 flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <input
                    value={n.question}
                    onChange={(e) => updateNode(n.id, { question: e.target.value })}
                    className="h-7 flex-1 rounded-md border bg-card px-2 text-xs"
                  />
                  <button
                    onClick={() => removeNode(n.id)}
                    className="grid h-6 w-6 place-items-center rounded-md border text-destructive hover:bg-accent"
                    title="Remove step"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <select
                  value={n.type}
                  onChange={(e) => updateNode(n.id, { type: e.target.value })}
                  className="h-7 w-full rounded-md border bg-card px-2 text-xs"
                >
                  {ANSWER_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {flowsQuery.isLoading && <p className="mt-3 text-xs text-muted-foreground">Loading saved flows…</p>}
      {flowsQuery.isError && <p className="mt-3 text-xs text-destructive">{flowsQuery.error instanceof Error ? flowsQuery.error.message : "Could not load saved flows."}</p>}
    </div>
  );
}

function FlowEditModal({ f, onSave, onOpen }: { f: Flow; onSave: (name: string, trigger: string, status: string) => void; onOpen: () => void }) {
  return (
    <FormDrawer
      title="Edit Flow"
      submit="Save Flow"
      sections={[
        {
          title: "Flow Details",
          fields: [
            { label: "Flow Name", value: f.name },
            { label: "Trigger", value: f.trigger },
            {
              label: "Status",
              type: "select",
              options: ["Active", "Draft", "Paused"],
              value: f.status,
            },
          ],
        },
      ]}
      onSubmit={(values) => onSave(values["Flow Name"] ?? f.name, values["Trigger"] ?? f.trigger, values["Status"] ?? f.status)}
      trigger={
        <Button variant="outline" size="sm" onClick={onOpen}>
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
      }
    />
  );
}

function AIFlowModal({ onGenerate }: { onGenerate: (nodes: Node[]) => void }) {
  const [open, setOpen] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [objective, setObjective] = useState("Qualify inbound travel leads by destination, dates and budget");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Node[]>([]);
  const generate = async () => {
    if (objective.trim().length < 8) { toast.error("Describe the flow goal in at least 8 characters"); return; }
    setBusy(true);
    try {
      const response = await api.post<{ steps: Array<{ question: string; type: string }> }>("/assistant/generate-flow", { objective });
      const flow = response.steps.map((step, index) => ({ id: index + 1, question: step.question, type: step.type }));
      setDraft(flow); setGenerated(true); onGenerate(flow); toast.success("AI generated an editable flow from your request");
    } catch (error) { toast.error(error instanceof Error ? error.message : "AI flow generation failed. Check assistant provider configuration."); }
    finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Sparkles className="h-4 w-4" />
          AI Flow Builder
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>AI Flow Builder</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Describe your goal and let AI draft a qualification flow you can edit.
          </p>
          <input
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
            className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
          />
          <Button
            variant="outline"
            className="w-full"
            disabled={busy}
            onClick={() => void generate()}
          >
            <Sparkles className="h-4 w-4" />
            {busy ? "Generating…" : "Generate Flow"}
          </Button>
          {generated && (
            <div className="space-y-2 rounded-[14px] border border-border/70 bg-muted/25 p-3">
              {draft.map((n, i) => (
                <div key={n.id} className="flex items-center gap-2 text-sm">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="flex-1">{n.question}</span>
                  <Pill tone="gray">{n.type}</Pill>
                </div>
              ))}
              <Button size="sm" className="mt-1 w-full" onClick={() => setOpen(false)}>
                Apply Flow
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
