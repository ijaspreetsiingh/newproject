import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Plug,
  Plus,
  Search,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Wand2,
  Workflow,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  clearAiConversation,
  confirmAiAction,
  fetchAiMessages,
  streamAiMessage,
  useAiAgentStatus,
  type AiAction,
  type AiPending,
  type AiStep,
} from "@/lib/api/ai-agent";

/**
 * The assistant bubble.
 *
 * It is not a canned FAQ: every reply comes from the workspace's own AI agent
 * calling real tools. Steps stream in as they happen, created records open on
 * their screen automatically, and anything that leaves the workspace (WhatsApp,
 * email, running an automation) waits for an explicit approval.
 */

type ChatItem = {
  id: string;
  role: "user" | "assistant";
  content: string;
  steps?: AiStep[] | undefined;
  actions?: AiAction[] | undefined;
  pending?: AiPending | undefined;
  live?: boolean | undefined;
  error?: boolean | undefined;
  provider?: string | undefined;
};

const SUGGESTIONS = [
  "Create a lead for Rahul Sharma, Manali, 4 nights, 2 travellers",
  "Make a quotation for the Goa honeymoon, 5 nights, ₹45,000",
  "Create an invoice of ₹18,500 for Acme Corp",
  "Build an automation: new lead → WhatsApp welcome + follow-up task",
  "Show this month's sales report",
  "What are my open follow-ups today?",
];

const TOOL_ICON: Record<string, typeof Plus> = {
  create_lead: Plus,
  create_quotation: FileText,
  create_invoice: FileText,
  create_task: Plus,
  create_workflow: Workflow,
  run_workflow: Workflow,
  list_workflows: Workflow,
  update_record: Wand2,
  search_records: Search,
  get_record: Search,
  list_overdue_invoices: Search,
  get_workspace_summary: Search,
  create_record: Plus,
  delete_record: Trash2,
  create_tag: Plus,
  list_tags: Search,
  list_tasks: Search,
  complete_task: Check,
  get_report: BarChart3,
  list_leaves: CalendarDays,
  apply_leave: CalendarDays,
  get_team_locations: MapPin,
  list_integrations: Plug,
  send_whatsapp: MessageCircle,
  send_email: Mail,
  open_page: ArrowRight,
};

function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className="whitespace-pre-wrap leading-relaxed">
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </p>
  );
}

function StepRow({ step }: { step: AiStep }) {
  const Icon = TOOL_ICON[step.tool] ?? Sparkles;
  const failed = step.status === "failed";
  const waiting = step.status === "awaiting_confirmation";
  return (
    <div className="flex items-start gap-2 py-1">
      <div
        className={cn(
          "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full",
          failed
            ? "bg-danger-soft text-destructive"
            : waiting
              ? "bg-warning-soft text-warning"
              : "bg-success-soft text-success",
        )}
      >
        {failed ? (
          <AlertTriangle className="h-3.5 w-3.5" />
        ) : waiting ? (
          <Clock3 className="h-3.5 w-3.5" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-foreground">{step.label}</p>
          <p className="text-[11px] leading-snug text-muted-foreground">{step.summary}</p>
        </div>
      </div>
    </div>
  );
}

function StepTrace({ steps, live, pending }: { steps: AiStep[]; live: boolean; pending: boolean }) {
  if (live && steps.length === 0) {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-[10px] border border-border/70 bg-muted/30 px-3 py-2 text-[11.5px] text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Understanding the request…
      </div>
    );
  }
  if (steps.length === 0) return null;
  const failed = steps.some((step) => step.status === "failed");
  const waiting = steps.filter((step) => step.status === "awaiting_confirmation").length;
  const done = steps.filter((step) => step.status === "done").length;
  const summary = waiting
    ? `${done} done · ${waiting} ${pending ? "waiting for approval" : "not run"}`
    : `${done} step${done === 1 ? "" : "s"} done`;
  return (
    <div className="mt-2 overflow-hidden rounded-[12px] border border-border/70 bg-muted/20">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-1.5">
        {live ? (
          <Loader2 className="h-3 w-3 animate-spin text-primary" />
        ) : waiting ? (
          <Clock3 className="h-3 w-3 text-warning" />
        ) : failed ? (
          <AlertTriangle className="h-3 w-3 text-destructive" />
        ) : (
          <CheckCircle2 className="h-3 w-3 text-success" />
        )}
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {live ? "Working now" : failed ? "Stopped after an error" : summary}
        </p>
      </div>
      <div className="divide-y divide-border/50 px-3 py-1">
        {steps.map((step) => (
          <StepRow key={step.id} step={step} />
        ))}
      </div>
    </div>
  );
}

function nowId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [showPromo, setShowPromo] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState("default");
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const autoNav = useRef<string | null>(null);
  const navigate = useNavigate();
  const { openLead } = useLeadDetails();
  const statusQuery = useAiAgentStatus();
  const status = statusQuery.data;

  /* A per-browser conversation keeps the thread across reloads without a route. */
  useEffect(() => {
    const key = "travl.ai.conversation";
    let id = window.localStorage.getItem(key);
    if (!id) {
      id = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      window.localStorage.setItem(key, id);
    }
    setConversationId(id);
  }, []);

  useEffect(() => {
    if (window.localStorage.getItem("travl.ai.autoOpen") === "1") {
      window.localStorage.removeItem("travl.ai.autoOpen");
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    const COOLDOWN_MS = 10 * 60 * 1000;
    const last = Number(window.localStorage.getItem("travl.ai.promoDismissed") || 0);
    if (Date.now() - last < COOLDOWN_MS) return;
    const timer = window.setTimeout(() => setShowPromo(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open || historyLoaded || conversationId === "default") return;
    let cancelled = false;
    setHistoryLoaded(true);
    void fetchAiMessages(conversationId)
      .then((rows) => {
        if (cancelled || rows.length === 0) return;
        setMessages(
          rows.map((row) => ({
            id: row.id,
            role: row.role,
            content: row.content,
            provider: row.model ?? undefined,
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, conversationId, historyLoaded]);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    node?.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (open) {
      setShowPromo(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const goTo = useCallback(
    (to: string) => {
      const lead = /^\/leads\/([^/?#]+)$/.exec(to);
      if (lead?.[1]) {
        openLead(lead[1]);
        return;
      }
      void navigate({ to: to as "/" });
    },
    [navigate, openLead],
  );

  // One place owns automatic navigation, so a pending approval and its final
  // result can never schedule two competing route changes.
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || last.live) return;
    const destination = last.actions?.find((action) => action.type === "navigate");
    if (!destination) return;
    const key = `${last.id}:${destination.to}`;
    if (autoNav.current === key) return;
    autoNav.current = key;
    const timer = window.setTimeout(() => goTo(destination.to), 900);
    return () => window.clearTimeout(timer);
  }, [messages, goTo]);

  const send = useCallback(
    async (text?: string) => {
      const message = (text ?? input).trim();
      if (!message || busy) return;
      setInput("");
      const userItem: ChatItem = { id: nowId("user"), role: "user", content: message };
      const liveId = nowId("live");
      setMessages((prev) => [
        ...prev,
        userItem,
        {
          id: liveId,
          role: "assistant",
          content: "",
          steps: [],
          live: true,
          provider: status?.providerLabel,
        },
      ]);
      setBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const final = await streamAiMessage(
          { message, conversationId },
          {
            signal: controller.signal,
            onStep: (step) =>
              setMessages((prev) =>
                prev.map((item) =>
                  item.id === liveId ? { ...item, steps: [...(item.steps ?? []), step] } : item,
                ),
              ),
          },
        );

        setMessages((prev) =>
          prev.map((item) =>
            item.id === liveId
              ? {
                  ...item,
                  content: final.reply,
                  steps: final.steps,
                  actions: final.actions,
                  pending: final.pending,
                  live: false,
                  error: false,
                  provider: final.provider,
                }
              : item,
          ),
        );

      } catch (error) {
        const aborted = controller.signal.aborted;
        setMessages((prev) =>
          prev.map((item) =>
            item.id === liveId
              ? {
                  ...item,
                  content: aborted
                    ? "Stopped. Nothing further was run."
                    : error instanceof Error
                      ? error.message
                      : "The assistant could not finish that request. Please try again.",
                  live: false,
                  error: !aborted,
                }
              : item,
          ),
        );
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [busy, conversationId, input, status?.providerLabel],
  );

  const approve = useCallback(
    async (item: ChatItem) => {
      if (!item.pending || confirming) return;
      const earlierSteps = item.steps ?? [];
      setConfirming(true);
      setMessages((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, pending: undefined, live: true } : entry,
        ),
      );
      try {
        const final = await confirmAiAction({ token: item.pending.token, conversationId });
        setMessages((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  content: final.reply,
                  steps: [
                    ...earlierSteps.filter((step) => step.status !== "awaiting_confirmation"),
                    ...final.steps,
                  ],
                  actions: final.actions,
                  live: false,
                  error: false,
                  provider: final.provider,
                }
              : entry,
          ),
        );
      } catch (error) {
        setMessages((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  content: error instanceof Error ? error.message : "That confirmation could not be completed.",
                  live: false,
                  error: true,
                }
              : entry,
          ),
        );
      } finally {
        setConfirming(false);
      }
    },
    [confirming, conversationId],
  );

  const cancelPending = useCallback((item: ChatItem) => {
    setMessages((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              pending: undefined,
              content: `${entry.content}\n\nCancelled — nothing was sent or run.`,
            }
          : entry,
      ),
    );
  }, []);

  const clear = () => {
    abortRef.current?.abort();
    setBusy(false);
    setMessages([]);
    void clearAiConversation(conversationId).catch(() => undefined);
  };

  const hasProvider = Boolean(status?.configured);
  const turnedOff = hasProvider && status?.enabled === false;
  const configured = hasProvider && !turnedOff;
  const agentName = "travl.js AI";
  const subtitle = turnedOff
    ? "Agent turned off in settings"
    : configured
      ? `${status?.providerLabel ?? "AI"} · ${status?.model ?? ""}`
      : "No AI provider connected";

  const dismissPromo = () => {
    setShowPromo(false);
    window.localStorage.setItem("travl.ai.promoDismissed", String(Date.now()));
  };

  return (
    <>
      {showPromo && !open && (
        <div className="fixed bottom-[5.5rem] right-5 z-50 w-80 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)]">
          <div className="relative bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-4 pb-3 pt-4">
            <button
              onClick={dismissPromo}
              aria-label="Dismiss"
              className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-md">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">travl.js AI</p>
                <p className="text-[15px] font-semibold leading-tight text-foreground">Your CRM, on autopilot</p>
              </div>
            </div>
          </div>
          <div className="px-4 pb-4 pt-3">
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">
              Just prompt it — create leads, quotations, invoices, bookings and follow-ups. Or let it run automatically across your whole workspace.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => { dismissPromo(); setOpen(true); }}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Try it now
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={dismissPromo}
                className="inline-flex h-9 items-center justify-center rounded-full border border-border px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105",
          open && "rotate-90",
        )}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && configured && (
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-success" />
        )}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[min(660px,calc(100dvh-7.5rem))] w-[404px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl">
          {/* Header */}
          <div className="bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-foreground/15">
                  <Bot className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{agentName}</p>
                  <p className="truncate text-[11px] opacity-80">{subtitle}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={() => {
                    setOpen(false);
                    goTo("/settings");
                  }}
                  className="rounded p-1.5 hover:bg-primary-foreground/20"
                  aria-label="AI agent settings"
                  title="AI agent settings"
                >
                  <Settings2 className="h-4 w-4" />
                </button>
                <button
                  onClick={clear}
                  className="rounded p-1.5 hover:bg-primary-foreground/20"
                  aria-label="Clear chat"
                  title="Clear chat"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded p-1.5 hover:bg-primary-foreground/20"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-3.5">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                  <div className="rounded-2xl border bg-card px-3 py-2.5 text-[13px]">
                    <p className="font-medium text-foreground">
                      {turnedOff
                        ? "The AI agent is turned off."
                        : configured
                          ? "Namaste! I run this workspace with you."
                          : "Namaste! Your AI agent is not connected yet."}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                      {turnedOff
                        ? "An admin can switch it back on in Settings → AI agent. Until then I only answer from the built-in rules."
                        : configured
                          ? "Ask for anything in the sidebar — leads, bookings, quotations, invoices, visas, packages, reports, follow-ups, leave, tags, integrations or a whole automation. I will do it and open the right screen so you can see it."
                          : "Add your own provider key in Settings → AI agent. After that I can work across every module, build automations and send messages for you."}
                    </p>
                    {(turnedOff || !configured) && (
                      <button
                        onClick={() => {
                          setOpen(false);
                          goTo("/settings");
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-[11.5px] font-medium text-primary-foreground"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        {turnedOff ? "Open AI agent settings" : "Connect your AI provider"}
                      </button>
                    )}
                  </div>
                </div>

                {configured && (
                  <div>
                    <p className="mb-1.5 px-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      Try asking
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => void send(suggestion)}
                          className="rounded-full border bg-card px-2.5 py-1 text-left text-[11.5px] text-foreground transition-colors hover:bg-accent"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {status && (
                  <div className="rounded-[12px] border border-border/70 bg-card/60 px-3 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
                    Every action uses your role's permissions and is written to the audit trail. The agent asks before
                    sending WhatsApp, email, or running an automation.
                  </div>
                )}
              </div>
            )}

            {messages.map((item) => (
              <div
                key={item.id}
                className={cn("flex gap-2", item.role === "user" ? "justify-end" : "justify-start")}
              >
                {item.role === "assistant" && (
                  <div className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    {item.live ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[82%] rounded-2xl px-3 py-2 text-[12.5px]",
                    item.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : item.error
                        ? "border border-destructive/40 bg-danger-soft text-foreground"
                        : "border bg-card text-foreground",
                  )}
                >
                  {item.content ? <RichText text={item.content} /> : null}

                  {item.role === "assistant" && (
                    <StepTrace
                      steps={item.steps ?? []}
                      live={Boolean(item.live)}
                      pending={Boolean(item.pending)}
                    />
                  )}

                  {item.actions && item.actions.length > 0 && !item.live && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.actions.map((action) => (
                        <button
                          key={`${action.to}-${action.label}`}
                          onClick={() => goTo(action.to)}
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-primary/5 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10"
                        >
                          {action.label}
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  {item.pending && (
                    <div className="mt-2 rounded-[12px] border border-warning/40 bg-warning-soft p-2.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-foreground">
                        <Clock3 className="h-3.5 w-3.5" />
                        Waiting for your approval
                      </p>
                      <ul className="mt-1 space-y-0.5 text-[11px] text-foreground/80">
                        {item.pending.preview.map((line, index) => (
                          <li key={index}>• {line}</li>
                        ))}
                      </ul>
                      <p className="mt-1 text-[10.5px] text-muted-foreground">
                        Nothing is sent or run until you approve.
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        <Button
                          size="sm"
                          className="h-7 text-[11.5px]"
                          disabled={confirming}
                          onClick={() => void approve(item)}
                        >
                          {confirming && <Loader2 className="h-3 w-3 animate-spin" />}
                          Approve &amp; run
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11.5px]"
                          disabled={confirming}
                          onClick={() => cancelPending(item)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {item.role === "assistant" && item.provider && !item.live && !item.error && (
                    <p className="mt-1.5 text-[10px] text-muted-foreground">{item.provider}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Composer */}
          <div className="border-t bg-card p-2.5">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                rows={1}
                onChange={(event) => setInput(event.target.value)}
                onInput={(event) => {
                  const node = event.currentTarget;
                  node.style.height = "auto";
                  node.style.height = `${Math.min(node.scrollHeight, 96)}px`;
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send();
                  }
                }}
                placeholder={
                  turnedOff
                    ? "The AI agent is turned off"
                    : configured
                      ? "Tell the agent what to do…"
                      : "Connect an AI provider in Settings → AI agent"
                }
                disabled={busy}
                className="max-h-24 min-h-9 flex-1 resize-none rounded-xl border bg-muted/40 px-3 py-2 text-[12.5px] outline-none focus:ring-2 focus:ring-ring/30 disabled:opacity-60"
              />
              {busy ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 w-9 shrink-0 p-0"
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Stop"
                  title="Stop"
                >
                  <X className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="h-9 w-9 shrink-0 p-0"
                  onClick={() => void send()}
                  disabled={!input.trim()}
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-muted-foreground">
              Enter to send · Shift + Enter for a new line
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;
