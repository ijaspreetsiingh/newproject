import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  addEdge,
  Background,
  BackgroundVariant,
  ConnectionLineType,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Connection,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  FileText,
  GitBranch,
  HelpCircle,
  List,
  LoaderCircle,
  MessageSquare,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Tag,
  Trash2,
  Type,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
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
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api/client";
import {
  useCreateBotFlow,
  useUpdateBotFlow,
  type BotFlowDto,
} from "@/lib/api/hooks";
import {
  ADD_STEP_ORDER,
  CONDITION_OPERATOR_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  FIELD_LABELS,
  LEAD_FIELD_OPTIONS,
  NODE_DEFS,
  VALIDATION_OPTIONS,
  answerPreview,
  compileGraph,
  graphFromFlow,
  graphKeywords,
  makeEdge,
  makeNode,
  newId,
  optionValue,
  previewLeadSummary,
  startPreview,
  validateFlowForSave,
  type BotGraph,
  type BotGraphEdge,
  type BotGraphNode,
  type BotNodeData,
  type BotNodeType,
  type BotOption,
  type FlowDocumentType,
  type FlowTemplate,
  type PreviewAnswer,
  type SimState,
} from "@/lib/bot-flow-graph";

/* ------------------------------------------------------------------ *
 * Builder context (node components edit the graph through this)
 * ------------------------------------------------------------------ */

type BuilderContextValue = {
  updateNodeData: (id: string, patch: Partial<BotNodeData>) => void;
  removeNode: (id: string) => void;
  duplicateNode: (id: string) => void;
  removeOption: (id: string, optionIndex: number) => void;
};

const BuilderContext = createContext<BuilderContextValue | null>(null);
function useBuilder(): BuilderContextValue {
  const context = useContext(BuilderContext);
  if (!context) throw new Error("Flow builder context is missing");
  return context;
}

/* ------------------------------------------------------------------ *
 * Shared node UI
 * ------------------------------------------------------------------ */

const bubbleCls =
  "nodrag nowheel w-full resize-none rounded-xl bg-emerald-50/90 px-3 py-2.5 text-[12.5px] leading-[1.55] text-slate-800 outline-none ring-1 ring-emerald-200/80 transition-shadow placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-50 dark:ring-emerald-500/20 dark:placeholder:text-emerald-200/40";
const fieldCls =
  "nodrag h-7 w-full rounded-md border border-input bg-card px-2 text-[11px] text-foreground outline-none transition-shadow focus:border-violet-400 focus:ring-2 focus:ring-violet-400/15";
const tinyLabelCls = "mb-1 block text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground";

const sourceHandleStyle: CSSProperties = {
  width: 11,
  height: 11,
  border: "2px solid #fff",
  background: "#8b5cf6",
  boxShadow: "0 0 0 1px rgba(139,92,246,0.45)",
};
const targetHandleStyle: CSSProperties = {
  width: 11,
  height: 11,
  border: "2px solid #fff",
  background: "#38bdf8",
  boxShadow: "0 0 0 1px rgba(56,189,248,0.4)",
};

function BubbleTextarea({
  value,
  onChange,
  placeholder,
  minRows = 2,
  maxLength = 1000,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  minRows?: number;
  maxLength?: number;
}) {
  const lines = value.split("\n").length;
  const rows = Math.min(8, Math.max(minRows, Math.ceil(value.length / 32) + lines - 1));
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      rows={rows}
      maxLength={maxLength}
      placeholder={placeholder}
      className={bubbleCls}
    />
  );
}

function FieldSelect({
  value,
  onChange,
  allowNone = false,
}: {
  value: string;
  onChange: (next: string) => void;
  allowNone?: boolean;
}) {
  const groups = Array.from(new Set(LEAD_FIELD_OPTIONS.map((option) => option.group)));
  const known = LEAD_FIELD_OPTIONS.some((option) => option.value === value);
  return (
    <select
      className={fieldCls}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {allowNone && <option value="">Do not save</option>}
      {value && !known && <option value={value}>{value}</option>}
      {groups.map((group) => (
        <optgroup key={group} label={group}>
          {LEAD_FIELD_OPTIONS.filter((option) => option.group === group).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function NodeShell({
  node,
  icon: Icon,
  children,
}: {
  node: BotGraphNode;
  icon: LucideIcon;
  children: ReactNode;
}) {
  const def = NODE_DEFS[node.type];
  const { removeNode, duplicateNode } = useBuilder();
  const selected = Boolean(node.selected);
  return (
    <div
      className={`group relative w-[318px] rounded-2xl border bg-card shadow-[0_14px_34px_-20px_rgba(15,23,42,0.45)] transition-all ${
        selected ? "border-violet-400 ring-2 ring-violet-200/70 dark:ring-violet-500/25" : "border-border/80"
      }`}
    >
      <div className="flex items-center gap-2.5 px-3.5 pb-2 pt-3">
        <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${def.color}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight">{def.label}</p>
          <p className="truncate text-[10.5px] text-muted-foreground">{def.subtitle}</p>
        </div>
        <span
          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide ${def.color}`}
        >
          {def.badge}
        </span>
      </div>
      {node.type !== "trigger" && (
        <div
          className={`nodrag absolute -top-3 right-2 flex gap-1 transition-opacity ${
            selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <button
            type="button"
            title="Duplicate step"
            onClick={(event) => {
              event.stopPropagation();
              duplicateNode(node.id);
            }}
            className="grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm hover:text-foreground"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            type="button"
            title="Delete step"
            onClick={(event) => {
              event.stopPropagation();
              removeNode(node.id);
            }}
            className="grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-destructive shadow-sm hover:bg-destructive/10"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}
      <div className="space-y-2.5 px-3.5 pb-3.5">{children}</div>
    </div>
  );
}

function TriggerNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  const keywords = String(data.keywords ?? "");
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "trigger", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={Zap}
      >
        <div>
          <span className={tinyLabelCls}>Trigger keywords</span>
          <input
            value={keywords}
            onChange={(event) => updateNodeData(id, { keywords: event.target.value })}
            placeholder="trip, travel, price, enquiry"
            className="nodrag h-8 w-full rounded-lg border border-input bg-card px-2.5 text-[12px] outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/15"
          />
          <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
            Comma separated. When a customer sends any keyword, this flow starts. Use 2+ characters.
          </p>
        </div>
        <div className="rounded-lg bg-muted/40 px-2.5 py-2 text-[9.5px] leading-relaxed text-muted-foreground">
          Placeholders: {"{{lead.name}}"} {"{{trip.destination}}"} {"{{trip.startDate}}"}{" "}
          {"{{trip.endDate}}"} {"{{trip.pax}}"} {"{{trip.budget}}"}
        </div>
      </NodeShell>
      <Handle type="source" position={Position.Right} id="default" style={sourceHandleStyle} />
    </div>
  );
}

function QuickRepliesNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData, removeOption } = useBuilder();
  const options = Array.isArray(data.options) ? data.options : [];
  const updateOption = (index: number, patch: Partial<BotOption>) => {
    updateNodeData(id, {
      options: options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...patch } : option,
      ),
    });
  };
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "quick_replies", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={MessageSquare}
      >
        <BubbleTextarea
          value={String(data.text ?? "")}
          onChange={(text) => updateNodeData(id, { text })}
          placeholder="Are you Travelling? Choose an option"
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className={tinyLabelCls}>Button actions ({options.length}/3)</span>
            <button
              type="button"
              disabled={options.length >= 3}
              onClick={() =>
                updateNodeData(id, { options: [...options, { label: "", value: "" }] })
              }
              className="nodrag inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-violet-600 hover:bg-violet-50 disabled:opacity-40 dark:text-violet-300 dark:hover:bg-violet-500/10"
            >
              <Plus className="h-3 w-3" /> Add button
            </button>
          </div>
          {options.length === 0 && (
            <p className="rounded-lg border border-dashed px-2 py-2 text-center text-[10px] text-muted-foreground">
              Add at least one button.
            </p>
          )}
          <div className="space-y-1.5">
            {options.map((option, index) => (
              <div
                key={index}
                className="relative rounded-lg border border-border/70 bg-muted/25 p-2"
              >
                <div className="flex items-center gap-1.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                    <MessageSquare className="h-2.5 w-2.5" />
                  </span>
                  <input
                    value={option.label}
                    maxLength={20}
                    onChange={(event) => updateOption(index, { label: event.target.value })}
                    placeholder={`Button ${index + 1} label (max 20)`}
                    className="nodrag h-7 min-w-0 flex-1 rounded-md border border-input bg-card px-2 text-[11px] font-medium outline-none focus:border-violet-400"
                  />
                  <button
                    type="button"
                    title="Remove button"
                    onClick={() => removeOption(id, index)}
                    className="nodrag grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1.5 pl-6">
                  <span className="text-[10px] font-bold text-violet-500">#</span>
                  <input
                    value={option.value}
                    maxLength={60}
                    onChange={(event) => updateOption(index, { value: event.target.value })}
                    placeholder={`keyword: ${optionValue(option.label) === "option" ? "solo" : optionValue(option.label)}`}
                    className="nodrag h-6 min-w-0 flex-1 rounded border border-input/70 bg-card px-2 text-[10px] text-muted-foreground outline-none focus:border-violet-400 focus:text-foreground"
                  />
                </div>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`opt-${index}`}
                  style={{ ...sourceHandleStyle, right: -17, top: "50%" }}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <span className={tinyLabelCls}>Saves to Lead (optional)</span>
          <FieldSelect
            value={String(data.field ?? "")}
            onChange={(field) => updateNodeData(id, { field })}
            allowNone
          />
        </div>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
    </div>
  );
}

function ListMenuNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData, removeOption } = useBuilder();
  const options = Array.isArray(data.options) ? data.options : [];
  const updateOption = (index: number, patch: Partial<BotOption>) => {
    updateNodeData(id, {
      options: options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...patch } : option,
      ),
    });
  };
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "list_menu", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={List}
      >
        <BubbleTextarea
          value={String(data.text ?? "")}
          onChange={(text) => updateNodeData(id, { text })}
          placeholder="{{lead.name}}, aapka budget kya hai?"
          minRows={3}
        />
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-2.5 py-2 ring-1 ring-emerald-200/70 dark:bg-emerald-500/10 dark:ring-emerald-500/20">
          <List className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
          <input
            value={String(data.buttonText ?? "Select one")}
            maxLength={20}
            onChange={(event) => updateNodeData(id, { buttonText: event.target.value })}
            placeholder="Select one"
            className="nodrag h-7 min-w-0 flex-1 rounded-md border border-emerald-200/80 bg-white/70 px-2 text-[11px] font-medium text-emerald-800 outline-none focus:border-emerald-400 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-100"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className={tinyLabelCls}>Menu options ({options.length}/10)</span>
            <button
              type="button"
              disabled={options.length >= 10}
              onClick={() =>
                updateNodeData(id, { options: [...options, { label: "", value: "" }] })
              }
              className="nodrag inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-violet-600 hover:bg-violet-50 disabled:opacity-40 dark:text-violet-300 dark:hover:bg-violet-500/10"
            >
              <Plus className="h-3 w-3" /> Add option
            </button>
          </div>
          {options.length === 0 && (
            <p className="rounded-lg border border-dashed px-2 py-2 text-center text-[10px] text-muted-foreground">
              Add at least one list option.
            </p>
          )}
          <div className="space-y-1.5">
            {options.map((option, index) => (
              <div
                key={index}
                className="relative rounded-lg border border-border/70 bg-muted/25 p-2"
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
                  <input
                    value={option.label}
                    maxLength={24}
                    onChange={(event) => updateOption(index, { label: event.target.value })}
                    placeholder={`Option ${index + 1} (max 24)`}
                    className="nodrag h-7 min-w-0 flex-1 rounded-md border border-input bg-card px-2 text-[11px] font-medium outline-none focus:border-violet-400"
                  />
                  <button
                    type="button"
                    title="Remove option"
                    onClick={() => removeOption(id, index)}
                    className="nodrag grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1.5 pl-3.5">
                  <span className="text-[10px] font-bold text-violet-500">#</span>
                  <input
                    value={option.value}
                    maxLength={60}
                    onChange={(event) => updateOption(index, { value: event.target.value })}
                    placeholder={`keyword: ${optionValue(option.label) === "option" ? "50000" : optionValue(option.label)}`}
                    className="nodrag h-6 min-w-0 flex-1 rounded border border-input/70 bg-card px-2 text-[10px] text-muted-foreground outline-none focus:border-violet-400 focus:text-foreground"
                  />
                </div>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`opt-${index}`}
                  style={{ ...sourceHandleStyle, right: -17, top: "50%" }}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <span className={tinyLabelCls}>Saves to Lead (optional)</span>
          <FieldSelect
            value={String(data.field ?? "")}
            onChange={(field) => updateNodeData(id, { field })}
            allowNone
          />
        </div>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
    </div>
  );
}

function QuestionNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "question", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={HelpCircle}
      >
        <BubbleTextarea
          value={String(data.text ?? "")}
          onChange={(text) => updateNodeData(id, { text })}
          placeholder="Ask a question, e.g. Which destination do you want to visit?"
        />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className={tinyLabelCls}>Saves to Lead</span>
            <FieldSelect
              value={String(data.field ?? "")}
              onChange={(field) => updateNodeData(id, { field })}
              allowNone
            />
          </div>
          <div>
            <span className={tinyLabelCls}>Validation</span>
            <select
              value={String(data.validation ?? "text")}
              onChange={(event) => updateNodeData(id, { validation: event.target.value })}
              className={fieldCls}
            >
              {VALIDATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
      <Handle type="source" position={Position.Right} id="default" style={sourceHandleStyle} />
    </div>
  );
}

function MessageNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "message", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={Type}
      >
        <BubbleTextarea
          value={String(data.text ?? "")}
          onChange={(text) => updateNodeData(id, { text })}
          placeholder="{{lead.name}}, aapki saari requirements note kar li gayi hai."
          minRows={3}
        />
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
      <Handle type="source" position={Position.Right} id="default" style={sourceHandleStyle} />
    </div>
  );
}

function ConditionNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  const operator = String(data.operator ?? "equals");
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "condition", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={GitBranch}
      >
        <div>
          <span className={tinyLabelCls}>Lead field / answer</span>
          <FieldSelect
            value={String(data.field ?? "")}
            onChange={(field) => updateNodeData(id, { field })}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className={tinyLabelCls}>Check</span>
            <select
              value={operator}
              onChange={(event) => updateNodeData(id, { operator: event.target.value as any })}
              className={fieldCls}
            >
              {CONDITION_OPERATOR_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {operator !== "exists" && (
            <div>
              <span className={tinyLabelCls}>Value</span>
              <input
                value={String(data.value ?? "")}
                onChange={(event) => updateNodeData(id, { value: event.target.value })}
                placeholder="e.g. 100000"
                className={fieldCls}
              />
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          {(
            [
              { key: "true", label: "Yes — condition is true", color: "text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300" },
              { key: "false", label: "No — condition is false", color: "text-rose-700 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-300" },
            ] as const
          ).map((branch) => (
            <div
              key={branch.key}
              className={`relative flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[10.5px] font-semibold ${branch.color}`}
            >
              {branch.label}
              <Handle
                type="source"
                position={Position.Right}
                id={branch.key}
                style={{ ...sourceHandleStyle, right: -20, top: "50%" }}
              />
            </div>
          ))}
        </div>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
    </div>
  );
}

function TagNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "tag", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={Tag}
      >
        <div>
          <span className={tinyLabelCls}>Tag name</span>
          <input
            value={String(data.tag ?? "")}
            maxLength={60}
            onChange={(event) => updateNodeData(id, { tag: event.target.value })}
            placeholder="Hot lead"
            className="nodrag h-8 w-full rounded-lg border border-input bg-card px-2.5 text-[12px] outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/15"
          />
          <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
            Saved as a real tag on the lead record when the flow reaches this step.
          </p>
        </div>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
      <Handle type="source" position={Position.Right} id="default" style={sourceHandleStyle} />
    </div>
  );
}

function DelayNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  const seconds = Math.max(0, Number(data.delaySeconds ?? 60));
  const factorFor = (unit: string) =>
    unit === "days" ? 86400 : unit === "hours" ? 3600 : unit === "minutes" ? 60 : 1;
  const unit =
    seconds > 0 && seconds % 86400 === 0
      ? "days"
      : seconds > 0 && seconds % 3600 === 0
        ? "hours"
        : seconds > 0 && seconds % 60 === 0
          ? "minutes"
          : "seconds";
  const amount = seconds / factorFor(unit);
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "delay", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={Clock}
      >
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <span className={tinyLabelCls}>Wait for</span>
            <input
              type="number"
              min={1}
              step="any"
              value={Number.isFinite(amount) && amount > 0 ? amount : 1}
              onChange={(event) => {
                const value = Math.max(1, Number(event.target.value) || 0);
                updateNodeData(id, { delaySeconds: Math.round(value * factorFor(unit)) });
              }}
              className={fieldCls}
            />
          </div>
          <div className="flex-1">
            <span className={tinyLabelCls}>Unit</span>
            <select
              value={unit}
              onChange={(event) => {
                const nextUnit = event.target.value;
                updateNodeData(id, {
                  delaySeconds: Math.max(1, Math.round(amount * factorFor(nextUnit))),
                });
              }}
              className={fieldCls}
            >
              <option value="seconds">Seconds</option>
              <option value="minutes">Minutes</option>
              <option value="hours">Hours</option>
              <option value="days">Days</option>
            </select>
          </div>
        </div>
        <p className="text-[10px] leading-snug text-muted-foreground">
          The chat pauses and resumes automatically. Replies during the wait do not skip the delay.
        </p>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
      <Handle type="source" position={Position.Right} id="default" style={sourceHandleStyle} />
    </div>
  );
}

function DocumentNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  const documentType = String(data.documentType ?? "quotation");
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "document", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={FileText}
      >
        <div>
          <span className={tinyLabelCls}>Document to generate</span>
          <select
            value={documentType}
            onChange={(event) =>
              updateNodeData(id, { documentType: event.target.value as FlowDocumentType })
            }
            className={fieldCls}
          >
            {DOCUMENT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className={tinyLabelCls}>WhatsApp caption (optional)</span>
          <BubbleTextarea
            value={String(data.text ?? "")}
            onChange={(text) => updateNodeData(id, { text })}
            placeholder="Namaste {{lead.name}}, aapka document attach hai."
          />
        </div>
        <p className="rounded-lg bg-teal-50 px-2.5 py-2 text-[10px] leading-snug text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
          Creates the record from captured answers and lead details, generates the branded PDF and sends it as a WhatsApp document.
        </p>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
      <Handle type="source" position={Position.Right} id="default" style={sourceHandleStyle} />
    </div>
  );
}

function HandoffNode({ id, data, selected }: NodeProps<BotGraphNode>) {
  const { updateNodeData } = useBuilder();
  return (
    <div className="relative">
      <NodeShell
        node={{ id, type: "handoff", position: { x: 0, y: 0 }, data, selected: Boolean(selected) }}
        icon={UserRound}
      >
        <BubbleTextarea
          value={String(data.text ?? "")}
          onChange={(text) => updateNodeData(id, { text })}
          placeholder="A travel expert will continue with you here."
        />
        <p className="rounded-lg bg-orange-50 px-2.5 py-2 text-[10px] leading-snug text-orange-700 dark:bg-orange-500/10 dark:text-orange-300">
          Stops the bot, notifies the team, saves the lead and hands this chat to a human agent.
        </p>
      </NodeShell>
      <Handle type="target" position={Position.Left} style={targetHandleStyle} />
    </div>
  );
}

const nodeTypes = {
  trigger: TriggerNode,
  quick_replies: QuickRepliesNode,
  list_menu: ListMenuNode,
  question: QuestionNode,
  message: MessageNode,
  condition: ConditionNode,
  tag: TagNode,
  delay: DelayNode,
  document: DocumentNode,
  handoff: HandoffNode,
} as unknown as NodeTypes;

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function graphFromCanvas(nodes: BotGraphNode[], edges: BotGraphEdge[]): BotGraph {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      type: node.type,
      position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
      data: node.data,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? "default",
    })),
  };
}

function serializeState(
  name: string,
  description: string,
  isActive: boolean,
  graph: BotGraph,
): string {
  return JSON.stringify({ name, description, isActive, graph });
}

function hasFreeOutput(
  node: BotGraphNode,
  edges: BotGraphEdge[],
): { handle: string; label: string } | null {
  if (
    node.type === "message" ||
    node.type === "question" ||
    node.type === "tag" ||
    node.type === "delay" ||
    node.type === "document"
  ) {
    return edges.some((edge) => edge.source === node.id && (edge.sourceHandle ?? "default") === "default")
      ? null
      : { handle: "default", label: "next step" };
  }
  if (node.type === "quick_replies" || node.type === "list_menu") {
    const options = Array.isArray(node.data.options) ? node.data.options : [];
    for (let index = 0; index < options.length; index += 1) {
      if (!edges.some((edge) => edge.source === node.id && edge.sourceHandle === `opt-${index}`)) {
        return {
          handle: `opt-${index}`,
          label: options[index]?.label || `option ${index + 1}`,
        };
      }
    }
    return null;
  }
  if (node.type === "condition") {
    for (const key of ["true", "false"] as const) {
      if (!edges.some((edge) => edge.source === node.id && edge.sourceHandle === key)) {
        return { handle: key, label: key === "true" ? "Yes" : "No" };
      }
    }
    return null;
  }
  return null;
}

/** Guesses a lead field from an AI-generated question. */
function guessField(question: string): { field: string; validation: string } {
  const text = question.toLowerCase();
  if (/\bname\b/.test(text)) return { field: "name", validation: "name" };
  if (/e-?mail/.test(text)) return { field: "email", validation: "email" };
  if (/phone|whatsapp number|mobile|contact number/.test(text)) return { field: "phone", validation: "phone" };
  if (/budget|price|spend|cost/.test(text)) return { field: "budget", validation: "amount" };
  if (/adult/.test(text)) return { field: "adults", validation: "number" };
  if (/child|kid/.test(text)) return { field: "children", validation: "number" };
  if (/\bpax\b|travell?er|people|how many|group size/.test(text)) return { field: "pax", validation: "number" };
  if (/start date|departure|travel date|when|which date|kab/.test(text)) return { field: "tripStartDate", validation: "date" };
  if (/end date|return|kab tak/.test(text)) return { field: "tripEndDate", validation: "date" };
  if (/destination|where|city|place|kaunsi|kahan/.test(text)) return { field: "destination", validation: "text" };
  return { field: "notes", validation: "text" };
}

type AiFlowStep = { question: string; type: string; options?: string[] };

/* ------------------------------------------------------------------ *
 * Builder
 * ------------------------------------------------------------------ */

export type FlowBuilderProps = {
  flow?: BotFlowDto | null;
  template?: FlowTemplate | null;
  onBack: () => void;
  onSaved?: (flow: BotFlowDto) => void;
};

export function FlowBuilder(props: FlowBuilderProps) {
  return (
    <ReactFlowProvider>
      <FlowBuilderInner {...props} />
    </ReactFlowProvider>
  );
}

function FlowBuilderInner({ flow, template, onBack, onSaved }: FlowBuilderProps) {
  const createFlow = useCreateBotFlow();
  const updateFlow = useUpdateBotFlow();

  const [initial] = useState(() => {
    if (flow) {
      return {
        id: flow.id,
        name: flow.name,
        description: flow.description ?? "",
        isActive: flow.isActive,
        graph: graphFromFlow(flow),
      };
    }
    if (template) {
      return {
        id: undefined as string | undefined,
        name: template.flowName,
        description: template.flowDescription,
        isActive: false,
        graph: template.build(),
      };
    }
    return {
      id: undefined as string | undefined,
      name: "New Chat Flow",
      description: "",
      isActive: false,
      graph: { nodes: [makeNode("trigger", { x: 80, y: 220 }, { keywords: "" }, "start")], edges: [] },
    };
  });

  const [flowId, setFlowId] = useState<string | undefined>(initial.id);
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [isActive, setIsActive] = useState(initial.isActive);
  const [nodes, setNodes, onNodesChange] = useNodesState<BotGraphNode>(initial.graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<BotGraphEdge>(initial.graph.edges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    serializeState(initial.name, initial.description, initial.isActive, initial.graph),
  );
  const [confirmBack, setConfirmBack] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [sim, setSim] = useState<SimState | null>(null);
  const [previewInput, setPreviewInput] = useState("");
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiObjective, setAiObjective] = useState(
    "Qualify inbound travel leads by destination, dates and budget, then hand off to an agent",
  );
  const [aiBusy, setAiBusy] = useState(false);
  const [aiDraft, setAiDraft] = useState<AiFlowStep[]>([]);

  const graph = useMemo(() => graphFromCanvas(nodes, edges), [nodes, edges]);
  const currentNode = useMemo(() => serializeState(name, description, isActive, graph), [name, description, isActive, graph]);
  const dirty = currentNode !== savedSnapshot;
  const busy = createFlow.isPending || updateFlow.isPending;

  const updateNodeData = useCallback(
    (id: string, patch: Partial<BotNodeData>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === id ? { ...node, data: { ...node.data, ...patch } } : node,
        ),
      );
    },
    [setNodes],
  );

  const removeNode = useCallback(
    (id: string) => {
      setNodes((current) => {
        const target = current.find((node) => node.id === id);
        if (!target || target.type === "trigger") return current;
        return current.filter((node) => node.id !== id);
      });
      setEdges((current) => current.filter((edge) => edge.source !== id && edge.target !== id));
      setSelectedNodeId((current) => (current === id ? null : current));
    },
    [setEdges, setNodes],
  );

  const duplicateNode = useCallback(
    (id: string) => {
      let newIdValue: string | null = null;
      setNodes((current) => {
        const source = current.find((node) => node.id === id);
        if (!source || source.type === "trigger") return current;
        const data = {
          ...source.data,
          ...(Array.isArray(source.data.options)
            ? { options: source.data.options.map((option) => ({ ...option })) }
            : {}),
        } as BotNodeData;
        const copy = makeNode(
          source.type,
          { x: source.position.x + 44, y: source.position.y + 54 },
          data,
        );
        newIdValue = copy.id;
        return [...current, copy];
      });
      setEdges((current) => {
        const source = nodes.find((node) => node.id === id);
        if (!source) return current;
        return current;
      });
      if (newIdValue) setSelectedNodeId(newIdValue);
    },
    [nodes, setNodes, setEdges],
  );

  const removeOption = useCallback(
    (id: string, optionIndex: number) => {
      setNodes((current) =>
        current.map((node) => {
          if (node.id !== id) return node;
          const options = Array.isArray(node.data.options) ? node.data.options : [];
          return { ...node, data: { ...node.data, options: options.filter((_, index) => index !== optionIndex) } };
        }),
      );
      setEdges((current) =>
        current
          .filter((edge) => !(edge.source === id && edge.sourceHandle === `opt-${optionIndex}`))
          .map((edge) => {
            if (edge.source !== id) return edge;
            const match = /^opt-(\d+)$/.exec(edge.sourceHandle ?? "");
            if (!match) return edge;
            const index = Number(match[1]);
            if (index <= optionIndex) return edge;
            const nextHandle = `opt-${index - 1}`;
            return {
              ...edge,
              id: `${edge.source}::${nextHandle}::${edge.target}`,
              sourceHandle: nextHandle,
            };
          }),
      );
    },
    [setEdges, setNodes],
  );

  const builderContext = useMemo<BuilderContextValue>(
    () => ({ updateNodeData, removeNode, duplicateNode, removeOption }),
    [updateNodeData, removeNode, duplicateNode, removeOption],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) {
        toast.error("A step cannot connect to itself.");
        return;
      }
      const target = nodes.find((node) => node.id === connection.target);
      if (!target || target.type === "trigger") {
        toast.error("The Start step cannot receive a connection.");
        return;
      }
      const sourceHandle = connection.sourceHandle ?? "default";
      const source = nodes.find((node) => node.id === connection.source);
      if (
        source &&
        (source.type === "handoff" ||
          (source.type === "condition" && !["true", "false"].includes(sourceHandle)))
      ) {
        toast.error("Choose a valid output for this step.");
        return;
      }
      setEdges((current) => {
        const cleaned = current.filter(
          (edge) =>
            !(edge.source === connection.source && (edge.sourceHandle ?? "default") === sourceHandle),
        );
        return addEdge(
          {
            ...connection,
            id: `${connection.source}::${sourceHandle}::${connection.target}`,
            type: "default",
          },
          cleaned,
        );
      });
    },
    [nodes, setEdges],
  );

  const addStep = useCallback(
    (type: BotNodeType) => {
      const selected = nodes.find((node) => node.id === selectedNodeId);
      let sourceId: string | null = null;
      let handle = "default";
      let sourceFree: { handle: string; label: string } | null = null;

      if (selected) {
        sourceFree = hasFreeOutput(selected, edges);
        if (selected.type === "trigger") {
          const triggerTaken = edges.some(
            (edge) => edge.source === selected.id && (edge.sourceHandle ?? "default") === "default",
          );
          if (!triggerTaken) {
            sourceId = selected.id;
            handle = "default";
          }
        } else if (sourceFree) {
          sourceId = selected.id;
          handle = sourceFree.handle;
        }
      }

      // On a fresh canvas (only Start), connect automatically to the first step.
      if (!sourceId && nodes.length === 1 && nodes[0]!.type === "trigger") {
        if (!edges.some((edge) => edge.source === nodes[0]!.id)) {
          sourceId = nodes[0]!.id;
          handle = "default";
        }
      }

      const position = selected
        ? { x: selected.position.x + 390, y: selected.position.y + (handle === "opt-1" || handle === "false" ? 230 : handle === "opt-2" ? 420 : 0) }
        : {
            x: nodes.reduce((max, node) => Math.max(max, node.position.x), 0) + 390,
            y: 140 + ((nodes.length * 37) % 180),
          };
      const node = makeNode(type, position);
      setNodes((current) => [...current, node]);
      if (sourceId) {
        setEdges((current) =>
          addEdge(
            {
              id: `${sourceId}::${handle}::${node.id}`,
              source: sourceId,
              target: node.id,
              sourceHandle: handle,
              type: "default",
            },
            current,
          ),
        );
      }
      setSelectedNodeId(node.id);
      const selectedName = selected
        ? NODE_DEFS[selected.type].label
        : nodes.length === 1
          ? "Start"
          : "";
      if (sourceId && selectedName && sourceFree?.label) {
        toast.success(`Connected from ${selectedName} → ${sourceFree.label}`);
      }
    },
    [edges, nodes, selectedNodeId, setEdges, setNodes],
  );

  const save = () => {
    const currentGraph = graphFromCanvas(nodes, edges);
    const problem = validateFlowForSave({ name, graph: currentGraph, isActive });
    if (problem) {
      toast.error(problem);
      return;
    }
    const compiled = compileGraph(currentGraph);
    if (compiled.error || compiled.steps.length === 0) {
      toast.error(compiled.error ?? "Add at least one step before saving the flow.");
      return;
    }
    const input = {
      name: name.trim(),
      description: description.trim(),
      channel: "whatsapp",
      trigger: graphKeywords(currentGraph).join(", "),
      graph: currentGraph,
      steps: compiled.steps,
      isActive,
    };
    const onSuccess = (saved: BotFlowDto) => {
      setFlowId(saved.id);
      setSavedSnapshot(
        serializeState(name.trim(), description.trim(), isActive, graphFromFlow(saved)),
      );
      toast.success(flowId ? "Flow saved" : "Flow created");
      onSaved?.(saved);
    };
    const onError = (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Could not save the flow");
    if (flowId) updateFlow.mutate({ id: flowId, input }, { onSuccess, onError });
    else createFlow.mutate(input, { onSuccess, onError });
  };

  const openPreview = () => {
    const currentGraph = graphFromCanvas(nodes, edges);
    const compiled = compileGraph(currentGraph);
    if (compiled.error || compiled.steps.length === 0) {
      toast.error(compiled.error ?? "Add at least one step before testing.");
      return;
    }
    setPreviewError(null);
    setPreviewInput("");
    setSim(
      startPreview(compiled.steps, {
        name: "Rahul Sharma",
        phone: "+91 98123 45678",
        email: "rahul@example.com",
      }),
    );
    setPreviewOpen(true);
  };

  const restartPreview = () => {
    const compiled = compileGraph(graphFromCanvas(nodes, edges));
    if (compiled.error) {
      setPreviewError(compiled.error);
      return;
    }
    setPreviewError(null);
    setPreviewInput("");
    setSim(
      startPreview(compiled.steps, {
        name: "Rahul Sharma",
        phone: "+91 98123 45678",
        email: "rahul@example.com",
      }),
    );
  };

  const submitPreviewAnswer = (value: string | number) => {
    if (!sim || !sim.waiting) return;
    setSim(answerPreview(sim, value));
    setPreviewInput("");
  };

  const applyAiDraft = (steps: AiFlowStep[]) => {
    const usable = steps.filter((step) => step.question?.trim());
    if (!usable.length) {
      toast.error("AI returned no usable steps.");
      return;
    }
    const existingTrigger =
      nodes.find((node) => node.type === "trigger") ??
      makeNode("trigger", { x: 40, y: 220 }, { keywords: "" }, "start");
    const created: BotGraphNode[] = usable.map((step, index) => {
      const question = step.question.trim();
      const options = (step.options ?? []).map((option) => option.trim()).filter(Boolean);
      const isAction = step.type.toLowerCase() === "action";
      const type: BotNodeType = isAction ? "handoff" : options.length >= 1 && options.length <= 3 ? "quick_replies" : options.length > 3 && options.length <= 10 ? "list_menu" : "question";
      const data: Partial<BotNodeData> = { text: question };
      if (type === "quick_replies" || type === "list_menu") {
        data.options = options.map((label) => ({ label, value: optionValue(label) }));
        data.field = "notes";
      } else if (type === "question") {
        const guess = guessField(question);
        data.field = guess.field;
        data.validation = guess.validation;
      }
      return makeNode(
        type,
        { x: 420 + (index % 4) * 380, y: 120 + Math.floor(index / 4) * 360 },
        data,
      );
    });
    const nextEdges: BotGraphEdge[] = [];
    nextEdges.push(makeEdge(existingTrigger.id, created[0]!.id));
    created.forEach((node, index) => {
      const next = created[index + 1];
      if (!next) return;
      if (node.type === "quick_replies" || node.type === "list_menu") {
        const options = Array.isArray(node.data.options) ? node.data.options : [];
        options.forEach((_, optionIndex) => {
          nextEdges.push(makeEdge(node.id, next.id, `opt-${optionIndex}`));
        });
      } else if (node.type === "handoff") {
        // End of branch.
      } else {
        nextEdges.push(makeEdge(node.id, next.id));
      }
    });
    setNodes([existingTrigger, ...created]);
    setEdges(nextEdges);
    setSelectedNodeId(null);
    setAiDraft([]);
    setAiOpen(false);
    toast.success("AI draft added to canvas. Review the steps, then test and save.");
  };

  const generateAi = async () => {
    if (aiObjective.trim().length < 8) {
      toast.error("Describe the flow goal in at least 8 characters");
      return;
    }
    setAiBusy(true);
    try {
      const response = await api.post<{ steps: AiFlowStep[] }>("/assistant/generate-flow", {
        objective: aiObjective,
      });
      setAiDraft(Array.isArray(response.steps) ? response.steps : []);
      toast.success("AI drafted a flow. Preview it, then apply to the canvas.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "AI flow generation failed. Check Settings → AI agent.",
      );
    } finally {
      setAiBusy(false);
    }
  };

  const styledEdges = useMemo(
    () =>
      edges.map((edge) => ({
        ...edge,
        type: "smoothstep",
        animated: true,
        style: { stroke: "#14b8a6", strokeWidth: 2.5, strokeDasharray: "7 5" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#14b8a6", width: 15, height: 15 },
      })),
    [edges],
  );

  const minimapColor = (node: BotGraphNode) => {
    switch (node.type) {
      case "trigger":
        return "#10b981";
      case "quick_replies":
      case "list_menu":
        return "#8b5cf6";
      case "question":
      case "message":
        return "#0ea5e9";
      case "condition":
        return "#f59e0b";
      case "tag":
        return "#ec4899";
      case "handoff":
        return "#f97316";
      case "document":
        return "#14b8a6";
      default:
        return "#94a3b8";
    }
  };

  const waitingOptions =
    sim?.waiting && sim.waiting.kind !== "question" ? sim.waiting.options : [];

  return (
    <BuilderContext.Provider value={builderContext}>
      <div className="flex h-[calc(100vh-132px)] min-h-[620px] flex-col overflow-hidden rounded-2xl border border-border bg-muted/20 shadow-sm">
        {/* Top bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2.5">
          <button
            type="button"
            onClick={() => (dirty ? setConfirmBack(true) : onBack())}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Back to all flows"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={120}
              placeholder="Flow name"
              className="h-8 w-[210px] min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-[15px] font-semibold outline-none hover:border-border focus:border-violet-400 focus:bg-card"
            />
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
              placeholder="Short description shown on the flow card…"
              className="hidden h-8 min-w-[160px] flex-1 rounded-lg border border-transparent bg-transparent px-2 text-[11px] text-muted-foreground outline-none hover:border-border focus:border-violet-400 focus:bg-card lg:block"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/30 px-2.5 py-1.5">
              <Switch checked={isActive} onCheckedChange={setIsActive} aria-label="Flow active" />
              <span className="text-[11px] font-medium">{isActive ? "Active" : "Draft"}</span>
            </div>
            <Button variant="outline" size="sm" onClick={openPreview}>
              <Play className="h-3.5 w-3.5" /> Test
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAiOpen(true)}>
              <Sparkles className="h-3.5 w-3.5" /> AI Flow Builder
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-3.5 w-3.5" /> Add Step <ChevronDown className="h-3 w-3 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Add a step to the canvas</DropdownMenuLabel>
                {ADD_STEP_ORDER.map((type) => (
                  <DropdownMenuItem
                    key={type}
                    onSelect={() => addStep(type)}
                    className="flex items-start gap-2 py-2"
                  >
                    <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md ${NODE_DEFS[type].color}`}>
                      {type === "quick_replies" ? (
                        <MessageSquare className="h-3.5 w-3.5" />
                      ) : type === "list_menu" ? (
                        <List className="h-3.5 w-3.5" />
                      ) : type === "question" ? (
                        <HelpCircle className="h-3.5 w-3.5" />
                      ) : type === "condition" ? (
                        <GitBranch className="h-3.5 w-3.5" />
                      ) : type === "tag" ? (
                        <Tag className="h-3.5 w-3.5" />
                      ) : type === "delay" ? (
                        <Clock className="h-3.5 w-3.5" />
                      ) : type === "document" ? (
                        <FileText className="h-3.5 w-3.5" />
                      ) : type === "handoff" ? (
                        <UserRound className="h-3.5 w-3.5" />
                      ) : (
                        <Type className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12px] font-semibold">{NODE_DEFS[type].label}</span>
                      <span className="block text-[10px] leading-snug text-muted-foreground">{NODE_DEFS[type].hint}</span>
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" onClick={save} disabled={busy} className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100">
              {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Flow
            </Button>
          </div>
        </div>

        {/* Canvas */}
        <div className="relative min-h-0 flex-1">
          <ReactFlow<BotGraphNode, BotGraphEdge>
            nodes={nodes}
            edges={styledEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            defaultEdgeOptions={{ type: "default" }}
            connectionLineType={ConnectionLineType.Bezier}
            connectionLineStyle={{ stroke: "#14b8a6", strokeWidth: 2.5, strokeDasharray: "7 5" }}
            fitView
            fitViewOptions={{ padding: 0.2, maxZoom: 0.9 }}
            minZoom={0.2}
            maxZoom={1.5}
            deleteKeyCode={["Backspace", "Delete"]}
            proOptions={{ hideAttribution: true }}
            className="bg-[#f8fafc] dark:bg-background"
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="#cbd5e1" />
            <Controls
              showInteractive={false}
              position="bottom-left"
              className="!overflow-hidden !rounded-xl !border !border-border !bg-card !shadow-sm"
            />
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={minimapColor}
              nodeStrokeWidth={2}
              maskColor="rgba(148,163,184,0.16)"
              className="!overflow-hidden !rounded-xl !border !border-border !bg-card !shadow-sm"
              style={{ width: 150, height: 92 }}
            />
          </ReactFlow>
          {nodes.length <= 1 && (
            <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
              <div className="rounded-2xl border border-dashed border-border bg-card/90 px-5 py-4 text-center shadow-sm backdrop-blur">
                <p className="text-[13px] font-semibold">Start building your flow</p>
                <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                  Set trigger keywords in the Start step, then click <b>Add Step</b> to add Quick Replies,
                  Questions, List Menus, Conditions or a Handoff. Connect the dots to choose where each answer goes.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Discard confirm */}
      <AlertDialog open={confirmBack} onOpenChange={setConfirmBack}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your canvas has changes that are not saved yet. Going back will lose them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={onBack}>Discard & go back</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Test preview sheet */}
      <Sheet
        open={previewOpen}
        onOpenChange={(open) => {
          setPreviewOpen(open);
          if (!open) {
            setSim(null);
            setPreviewInput("");
            setPreviewError(null);
          }
        }}
      >
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[440px]">
          <SheetHeader className="border-b border-border px-4 py-3.5 text-left">
            <div className="flex items-center justify-between gap-2 pr-6">
              <div>
                <SheetTitle className="flex items-center gap-2 text-[15px]">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-[#25d366]/15 text-[#128c4a]">
                    <Bot className="h-4 w-4" />
                  </span>
                  Test conversation
                </SheetTitle>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Preview only — no WhatsApp message is sent and no lead is saved.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={restartPreview}>
                <RotateCcw className="h-3.5 w-3.5" /> Restart
              </Button>
            </div>
          </SheetHeader>

          {previewError ? (
            <div className="m-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-[12px] text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{previewError}</span>
            </div>
          ) : sim ? (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#e9e2d8]/45 px-3.5 py-4 dark:bg-white/[0.03]">
                <div className="mx-auto w-fit rounded-full bg-card/80 px-2.5 py-1 text-[10px] text-muted-foreground shadow-sm">
                  Sample lead: {sim.contact.name} · {sim.contact.phone}
                </div>
                {sim.bubbles.map((bubble) => {
                  if (bubble.role === "system") {
                    return (
                      <div key={bubble.id} className="mx-auto w-fit max-w-[90%] rounded-full bg-amber-50 px-3 py-1 text-center text-[10.5px] text-amber-800 shadow-sm dark:bg-amber-500/10 dark:text-amber-200">
                        {bubble.text}
                      </div>
                    );
                  }
                  return (
                    <div key={bubble.id} className={`flex ${bubble.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[86%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[12.5px] leading-[1.5] shadow-sm ${
                          bubble.role === "user"
                            ? "rounded-br-md bg-[#d9fdd3] text-[#111b21]"
                            : "rounded-bl-md bg-white text-[#111b21] dark:bg-slate-800 dark:text-slate-100"
                        }`}
                      >
                        {bubble.text}
                      </div>
                    </div>
                  );
                })}
                {sim.finished && (
                  <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5 text-[11px] shadow-sm">
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {sim.statusLabel === "Handoff" ? "Handed off to a human agent" : "Flow completed"}
                    </p>
                    {previewLeadSummary(sim).length > 0 ? (
                      <div className="mt-2 space-y-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Saved to lead</p>
                        {previewLeadSummary(sim).map((field) => (
                          <div key={field.label} className="flex items-start justify-between gap-3 rounded-lg bg-muted/40 px-2 py-1">
                            <span className="text-muted-foreground">{field.label}</span>
                            <span className="text-right font-medium text-foreground">{field.value}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-muted-foreground">No lead field was captured in this flow.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-border bg-card px-3.5 py-3">
                {sim.finished ? (
                  <Button variant="outline" className="w-full" onClick={restartPreview}>
                    <RotateCcw className="h-3.5 w-3.5" /> Test again
                  </Button>
                ) : sim.waiting?.kind === "question" ? (
                  <div className="flex gap-2">
                    <input
                      value={previewInput}
                      onChange={(event) => setPreviewInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && previewInput.trim()) {
                          event.preventDefault();
                          submitPreviewAnswer(previewInput);
                        }
                      }}
                      placeholder="Type the customer's answer…"
                      className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-[12px] outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/15"
                    />
                    <Button size="sm" disabled={!previewInput.trim()} onClick={() => submitPreviewAnswer(previewInput)}>
                      <Send className="h-3.5 w-3.5" /> Send
                    </Button>
                  </div>
                ) : sim.waiting?.kind === "quick_replies" ? (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Tap a quick reply</p>
                    <div className="flex flex-wrap gap-1.5">
                      {waitingOptions.map((option, index) => (
                        <button
                          key={`${option.label}-${index}`}
                          type="button"
                          onClick={() => submitPreviewAnswer(index)}
                          className="rounded-full border border-[#25d366]/40 bg-[#25d366]/10 px-3 py-1.5 text-[12px] font-medium text-[#128c4a] transition-colors hover:bg-[#25d366]/20"
                        >
                          {option.label || `Option ${index + 1}`}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : sim.waiting?.kind === "list_menu" ? (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Choose from list</p>
                    <div className="max-h-[220px] space-y-1.5 overflow-y-auto">
                      {waitingOptions.map((option, index) => (
                        <button
                          key={`${option.label}-${index}`}
                          type="button"
                          onClick={() => submitPreviewAnswer(index)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left transition-colors hover:border-[#25d366]/60 hover:bg-[#25d366]/5"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-medium">{option.label || `Option ${index + 1}`}</span>
                            <span className="block truncate text-[10px] text-muted-foreground">#{option.value || optionValue(option.label)}</span>
                          </span>
                          <span className="text-[11px] text-[#128c4a]">Select</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* AI Flow Builder dialog */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" /> AI Flow Builder
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Describe the goal. AI drafts steps you can review, then apply to the canvas. It replaces the current
              steps on the canvas (nothing is saved until you click Save Flow).
            </p>
            <textarea
              value={aiObjective}
              onChange={(event) => setAiObjective(event.target.value)}
              rows={3}
              className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-[12px] outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-400/15"
            />
            <Button variant="outline" className="w-full" disabled={aiBusy} onClick={() => void generateAi()}>
              {aiBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {aiBusy ? "Generating…" : "Generate flow"}
            </Button>
            {aiDraft.length > 0 && (
              <div className="space-y-2 rounded-[14px] border border-border/70 bg-muted/25 p-3">
                {aiDraft.map((node, index) => (
                  <div key={`${node.question}-${index}`} className="flex items-start gap-2 text-[12px]">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-600 text-[10px] font-bold text-white">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p>{node.question}</p>
                      {node.options?.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {node.options.map((option) => (
                            <span key={option} className="rounded-full bg-card px-2 py-0.5 text-[10px] text-muted-foreground ring-1 ring-border">
                              {option}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <span className="rounded-md bg-card px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground ring-1 ring-border">
                      {node.type}
                    </span>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <Button size="sm" className="flex-1" onClick={() => applyAiDraft(aiDraft)}>
                    Apply to canvas
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setAiDraft([])}>
                    Clear
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </BuilderContext.Provider>
  );
}
