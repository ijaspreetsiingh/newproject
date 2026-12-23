import { createFileRoute } from "@tanstack/react-router";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  FileText,
  Inbox as InboxIcon,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  StickyNote,
  Unlink,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import {
  Avatar,
  DataTablePro,
  Empty,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  StatusPill,
  TabBar,
  meta,
  toneFor,
  type ProCol,
  type Tone,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { TeamChatPanel } from "@/components/crm/team-chat-panel";
import { WaCall } from "@/components/crm/wa-call";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth, errorMessage } from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import {
  useAddConversationNote,
  useCallLogs,
  useConversation,
  useConversationNotes,
  useConversations,
  useCreateConversation,
  useCreateRecord,
  useLogCall,
  useMessageTemplates,
  useModuleRecords,
  useSendMessage,
  useUpdateConversation,
} from "@/lib/api/hooks";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import type {
  CallLogDto,
  ConversationMessage,
  ConversationSummary,
  RecordDto,
} from "@/lib/api/types";
import { phonesMatch, whatsappDigits } from "@/lib/messaging";
import { useStaffOptions } from "@/lib/staff";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/inbox")({
  validateSearch: (search: Record<string, unknown>): { phone?: string } => {
    const phone = typeof search["phone"] === "string" ? search["phone"].trim() : "";
    return phone ? { phone } : {};
  },
  head: () =>
    meta(
      "Inbox",
      "Customer conversations and call logs in one workspace: reply, link the lead, keep internal notes and log calls.",
    ),
  component: Inbox,
});

type MainTab = "conversations" | "team" | "calls";
type StateFilter = "Needs reply" | "All" | "Unassigned" | "Resolved";
type WorkspaceTab = "thread" | "notes" | "calls";
type LogCallPrefill = {
  contactName: string;
  contactPhone: string;
  recordId: string | null;
};

const STATE_FILTERS: readonly StateFilter[] = ["Needs reply", "All", "Unassigned", "Resolved"];
const CALL_DIRECTIONS = ["All directions", "Inbound", "Outbound"] as const;
const CALL_OUTCOMES = [
  "Connected",
  "No answer",
  "Busy",
  "Switch Off",
  "Wrong Number",
  "Callback requested",
  "Not interested",
  "Converted",
] as const;
const NEW_CONVERSATION_CHANNELS = ["WhatsApp", "Email", "Shared inbox", "SMS"] as const;
/** Channels the inbox filter always offers, even when a channel has no threads yet. */
const FILTER_CHANNELS = ["WhatsApp", "Email", "Shared inbox", "SMS"] as const;
const NO_LEAD = "No linked lead";
const UNASSIGNED = "Unassigned";

const CHANNEL_TONE: Record<string, Tone> = {
  WhatsApp: "green",
  Email: "violet",
  Call: "orange",
  "Shared inbox": "blue",
  SMS: "blue",
};

function channelTone(channel: string): Tone {
  return CHANNEL_TONE[channel] ?? "gray";
}

function isResolvedStatus(status: string): boolean {
  return /resolved|closed/i.test(status);
}

function isBlockedStatus(status: string): boolean {
  return /blocked/i.test(status);
}

function leadLabel(lead: RecordDto): string {
  return lead.reference ? `${lead.name || "Unnamed lead"} · ${lead.reference}` : lead.name || "Unnamed lead";
}

/** Finds the lead behind a thread or call: explicit record link first, then contact match. */
function resolveLead(
  leads: RecordDto[],
  recordId: string | null | undefined,
  phone: string | undefined,
  email: string | undefined,
): RecordDto | null {
  if (recordId) {
    const byRecord = leads.find((lead) => lead.id === recordId);
    if (byRecord) return byRecord;
  }
  if (phone && phone.trim()) {
    const byPhone = leads.find((lead) => lead.phone && phonesMatch(phone, lead.phone));
    if (byPhone) return byPhone;
  }
  const mail = (email ?? "").trim().toLowerCase();
  if (mail) {
    const byEmail = leads.find((lead) => lead.email.trim().toLowerCase() === mail);
    if (byEmail) return byEmail;
  }
  return null;
}

function readDelivery(result: unknown): string | null {
  if (typeof result !== "object" || result === null || !("delivery" in result)) return null;
  const value = (result as { delivery?: unknown }).delivery;
  return typeof value === "string" ? value : null;
}

function deliveryTone(status: string): Tone {
  if (status === "sent") return "green";
  if (status === "queued") return "orange";
  if (status === "failed") return "red";
  return "gray";
}

function emptyConversationText(
  state: StateFilter,
  q: string,
  channel: string,
  assignee: string,
): string {
  if (q.trim() || channel !== "All channels" || assignee !== "All assignees") {
    return "No conversations match these filters.";
  }
  if (state === "Needs reply") return "No customer is waiting on a reply right now.";
  if (state === "Unassigned") return "Every conversation has an owner.";
  if (state === "Resolved") return "No resolved conversations yet.";
  return "No conversations yet. Start one with New conversation.";
}

function Inbox() {
  const { openLead } = useLeadDetails();
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const staffOptions = useStaffOptions();
  const search = Route.useSearch();

  const conversationsQuery = useConversations({ pageSize: 300 });
  const callsQuery = useCallLogs({ take: 200 });
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });

  const [tab, setTab] = useState<MainTab>("conversations");
  const [q, setQ] = useState(search.phone ?? "");
  const [channel, setChannel] = useState("All channels");
  const [assignee, setAssignee] = useState("All assignees");
  const [stateFilter, setStateFilter] = useState<StateFilter>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [logCallPrefill, setLogCallPrefill] = useState<LogCallPrefill | null>(null);
  const [callSearch, setCallSearch] = useState("");
  const [callDirection, setCallDirection] = useState("All directions");
  const [callOutcome, setCallOutcome] = useState("All outcomes");

  useEffect(() => {
    if (search.phone) setQ(search.phone);
  }, [search.phone]);

  const conversationItems = conversationsQuery.data?.items;
  const conversations = useMemo(() => conversationItems ?? [], [conversationItems]);
  const calls = callsQuery.data ?? [];
  const leads = leadsQuery.data?.items ?? [];

  const channelOptions = useMemo(() => {
    const extra = Array.from(new Set(conversations.map((item) => item.channel)))
      .filter(
        (item): item is string =>
          Boolean(item) && !(FILTER_CHANNELS as readonly string[]).includes(item),
      )
      .sort();
    return ["All channels", ...FILTER_CHANNELS, ...extra];
  }, [conversations]);

  const newChannelOptions = useMemo(() => {
    const extra = conversations
      .map((item) => item.channel)
      .filter(
        (item): item is string =>
          Boolean(item) && !(NEW_CONVERSATION_CHANNELS as readonly string[]).includes(item),
      );
    return Array.from(new Set<string>([...NEW_CONVERSATION_CHANNELS, ...extra]));
  }, [conversations]);

  const assigneeOptions = useMemo(
    () => ["All assignees", UNASSIGNED, ...staffOptions],
    [staffOptions],
  );

  const rows = useMemo(
    () =>
      conversations.map((conversation) => ({
        conversation,
        lead: resolveLead(
          leads,
          conversation.recordId,
          conversation.contactPhone,
          conversation.contactEmail,
        ),
        waiting:
          conversation.lastDirection === "in" &&
          !isResolvedStatus(conversation.status) &&
          !isBlockedStatus(conversation.status),
      })),
    [conversations, leads],
  );

  const waitingCount = rows.filter((row) => row.waiting).length;
  const unassignedCount = conversations.filter((item) => !item.assignedTo).length;
  const resolvedCount = conversations.filter((item) => isResolvedStatus(item.status)).length;

  const filteredRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const termDigits = whatsappDigits(q);
    return rows.filter(({ conversation, lead, waiting }) => {
      if (stateFilter === "Needs reply" && !waiting) return false;
      if (stateFilter === "Unassigned" && conversation.assignedTo) return false;
      if (stateFilter === "Resolved" && !isResolvedStatus(conversation.status)) return false;
      if (channel !== "All channels" && conversation.channel !== channel) return false;
      if (assignee !== "All assignees") {
        if (assignee === UNASSIGNED) {
          if (conversation.assignedTo) return false;
        } else if (conversation.assignedTo !== assignee) {
          return false;
        }
      }
      if (term) {
        const hay = [
          conversation.contactName,
          conversation.contactEmail,
          conversation.contactPhone,
          conversation.subject,
          conversation.preview,
          conversation.assignedTo ?? "",
          lead?.name ?? "",
          lead?.reference ?? "",
        ]
          .join(" ")
          .toLowerCase();
        const phoneDigits = whatsappDigits(
          `${conversation.contactPhone} ${lead?.phone ?? ""}`,
        );
        const phoneMatch = termDigits.length >= 3 && phoneDigits.includes(termDigits);
        if (!hay.includes(term) && !phoneMatch) return false;
      }
      return true;
    });
  }, [rows, stateFilter, channel, assignee, q]);

  const selectedConversation = selectedId
    ? conversations.find((item) => item.id === selectedId) ?? null
    : null;
  const activeConversation =
    selectedConversation ?? (!isMobile ? filteredRows[0]?.conversation ?? null : null);

  const callOutcomeOptions = useMemo(() => {
    const known = new Set<string>(CALL_OUTCOMES);
    const extras = Array.from(new Set(calls.map((call) => call.outcome).filter(Boolean)))
      .filter((outcome) => !known.has(outcome))
      .sort();
    return ["All outcomes", ...CALL_OUTCOMES, ...extras];
  }, [calls]);

  const filteredCalls = useMemo(() => {
    const term = callSearch.trim().toLowerCase();
    return [...calls]
      .filter((call) => {
        if (callDirection !== "All directions" && call.direction !== callDirection) return false;
        if (callOutcome !== "All outcomes" && call.outcome !== callOutcome) return false;
        if (term) {
          const lead = resolveLead(leads, call.recordId, call.contactPhone, undefined);
          const hay = [
            call.contactName,
            call.contactPhone,
            call.direction,
            call.outcome,
            call.notes,
            call.owner,
            lead?.name ?? "",
            lead?.reference ?? "",
          ]
            .join(" ")
            .toLowerCase();
          const termDigits = whatsappDigits(callSearch);
          const phoneMatch =
            termDigits.length >= 3 && whatsappDigits(call.contactPhone).includes(termDigits);
          if (!hay.includes(term) && !phoneMatch) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.calledAt).getTime() - new Date(a.calledAt).getTime());
  }, [calls, callSearch, callDirection, callOutcome, leads]);

  const callCols: ProCol<CallLogDto>[] = [
    {
      key: "contact",
      label: "Contact",
      sortValue: (call) => call.contactName,
      render: (call) => (
        <div className="flex min-w-[190px] items-center gap-2.5">
          <Avatar name={call.contactName || "?"} size={32} tone="blue" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-foreground">
              {call.contactName || "Unknown contact"}
            </p>
            <p className="truncate text-[11.5px] text-muted-foreground">
              {call.contactPhone || "No phone number"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "direction",
      label: "Direction",
      sortValue: (call) => call.direction,
      render: (call) => (
        <Pill tone={call.direction === "Inbound" ? "blue" : "violet"}>{call.direction}</Pill>
      ),
    },
    {
      key: "outcome",
      label: "Outcome",
      sortValue: (call) => call.outcome,
      render: (call) => <Pill tone={toneFor(call.outcome)}>{call.outcome}</Pill>,
    },
    {
      key: "duration",
      label: "Duration",
      sortValue: (call) => call.durationMinutes,
      render: (call) => (
        <span className="text-[12.5px] text-muted-foreground">
          {call.durationMinutes > 0 ? `${call.durationMinutes} min` : "—"}
        </span>
      ),
    },
    {
      key: "owner",
      label: "Owner",
      sortValue: (call) => call.owner || "",
      render: (call) =>
        call.owner ? (
          <span className="text-[12.5px] text-foreground">{call.owner}</span>
        ) : (
          <Pill tone="gray">Unassigned</Pill>
        ),
    },
    {
      key: "calledAt",
      label: "Called",
      sortValue: (call) => call.calledAt,
      render: (call) => (
        <div className="min-w-[130px]">
          <p className="text-[12.5px] text-foreground">{formatDateTime(call.calledAt)}</p>
          <p className="text-[11px] text-muted-foreground">{timeAgo(call.calledAt)}</p>
        </div>
      ),
    },
    {
      key: "notes",
      label: "Notes",
      sortValue: (call) => call.notes,
      render: (call) => (
        <p className="max-w-[240px] truncate text-[12px] text-muted-foreground" title={call.notes}>
          {call.notes || "—"}
        </p>
      ),
    },
    {
      key: "lead",
      label: "Lead",
      sortValue: (call) =>
        resolveLead(leads, call.recordId, call.contactPhone, undefined)?.name ?? "",
      render: (call) => {
        const lead = resolveLead(leads, call.recordId, call.contactPhone, undefined);
        if (!lead && !call.recordId) {
          return <span className="text-[12px] text-muted-foreground">Unlinked</span>;
        }
        return (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openLead(lead?.id ?? call.recordId ?? "");
            }}
            className="max-w-[160px] truncate text-left text-[12.5px] font-semibold text-primary hover:underline"
          >
            {lead?.name || "Linked record"}
          </button>
        );
      },
    },
  ];

  const isRefreshing =
    conversationsQuery.isFetching || callsQuery.isFetching || leadsQuery.isFetching;

  const openLogCall = (prefill?: LogCallPrefill) => {
    setLogCallPrefill(
      prefill ?? { contactName: "", contactPhone: "", recordId: null },
    );
  };

  const mainTabLabels: Record<MainTab, string> = {
    conversations: `Conversations (${conversations.length})`,
    team: "Team chat",
    calls: `Call log (${calls.length})`,
  };

  return (
    <>
      <PageHeader
        title="Inbox"
        subtitle="Answer WhatsApp, email, SMS and shared-inbox conversations, chat with your team, keep the lead linked and log calls without leaving the page."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void conversationsQuery.refetch();
                void callsQuery.refetch();
                void leadsQuery.refetch();
              }}
              title="Refresh inbox"
              aria-label="Refresh inbox"
            >
              <RefreshCw className={isRefreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </Button>
            <Button variant="outline" size="sm" onClick={() => openLogCall()}>
              <Phone className="h-4 w-4" />
              <span className="hidden sm:inline">Log call</span>
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" />
              New conversation
            </Button>
          </>
        }
      />

      <TabBar
        tabs={[mainTabLabels.conversations, mainTabLabels.team, mainTabLabels.calls]}
        value={mainTabLabels[tab]}
        onChange={(value) => {
          if (value === mainTabLabels.calls) setTab("calls");
          else if (value === mainTabLabels.team) setTab("team");
          else setTab("conversations");
        }}
        className="mb-4"
      />

      {tab === "conversations" && (
        <>
          <div className="grid gap-4 lg:h-[calc(100vh-270px)] lg:min-h-[560px] lg:grid-cols-[minmax(320px,390px)_minmax(0,1fr)]">
            <div className="flex min-h-0 flex-col overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:h-full">
              <div className="shrink-0 space-y-2.5 border-b border-border/60 p-3">
                <SearchBox
                  placeholder="Search name, phone, subject or lead…"
                  value={q}
                  onChange={setQ}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <NativeSelect
                    value={channel}
                    onChange={setChannel}
                    options={channelOptions}
                    className="min-w-[120px] flex-1"
                  />
                  <NativeSelect
                    value={assignee}
                    onChange={setAssignee}
                    options={assigneeOptions}
                    className="min-w-[120px] flex-1"
                  />
                </div>
                <SegmentedControl<StateFilter>
                  value={stateFilter}
                  onChange={setStateFilter}
                  options={[
                    { value: "Needs reply", label: `Needs reply (${waitingCount})` },
                    { value: "All", label: `All (${conversations.length})` },
                    { value: "Unassigned", label: `Unassigned (${unassignedCount})` },
                    { value: "Resolved", label: `Resolved (${resolvedCount})` },
                  ]}
                  className="w-full"
                />
              </div>

              <div className="max-h-[62vh] min-h-0 flex-1 overflow-y-auto lg:max-h-none">
                {conversationsQuery.isLoading && (
                  <p className="p-6 text-center text-xs text-muted-foreground">
                    Loading conversations…
                  </p>
                )}
                {conversationsQuery.isError && (
                  <div className="p-4">
                    <Empty
                      text={`Could not load conversations: ${errorMessage(conversationsQuery.error)}`}
                    />
                  </div>
                )}
                {!conversationsQuery.isLoading &&
                  !conversationsQuery.isError &&
                  filteredRows.length === 0 && (
                    <div className="p-4">
                      <Empty
                        text={emptyConversationText(stateFilter, q, channel, assignee)}
                      />
                    </div>
                  )}
                <ul className="divide-y divide-border/60">
                  {filteredRows.map(({ conversation, lead, waiting }) => (
                    <li key={conversation.id}>
                      <ConversationRow
                        conversation={conversation}
                        lead={lead}
                        waiting={waiting}
                        active={activeConversation?.id === conversation.id}
                        onSelect={() => setSelectedId(conversation.id)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {activeConversation ? (
              <ConversationWorkspace
                key={activeConversation.id}
                conversation={activeConversation}
                leads={leads}
                calls={calls}
                staffOptions={staffOptions}
                currentUserName={user?.name ?? ""}
                onLogCall={openLogCall}
              />
            ) : (
              <div className="hidden min-h-[560px] place-items-center rounded-[20px] border border-dashed border-border bg-card/60 p-8 text-center lg:grid lg:h-full">
                <div className="max-w-xs">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                    <InboxIcon className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-foreground">
                    Select a conversation
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Pick a thread to read the history, reply, add internal notes and see calls
                    linked to this contact.
                  </p>
                </div>
              </div>
            )}
          </div>

          {isMobile && selectedConversation && (
            <Sheet
              open
              onOpenChange={(open) => {
                if (!open) setSelectedId(null);
              }}
            >
              <SheetContent
                side="right"
                className="flex w-full max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-[680px]"
              >
                <SheetTitle className="sr-only">
                  Conversation with {selectedConversation.contactName}
                </SheetTitle>
                <ConversationWorkspace
                  key={selectedConversation.id}
                  conversation={selectedConversation}
                  leads={leads}
                  calls={calls}
                  staffOptions={staffOptions}
                  currentUserName={user?.name ?? ""}
                  onLogCall={openLogCall}
                  inSheet
                />
              </SheetContent>
            </Sheet>
          )}
        </>
      )}

      {tab === "team" && <TeamChatPanel />}

      {tab === "calls" && (
        <>
          {callsQuery.isError && (
            <Empty text={`Could not load the call log: ${errorMessage(callsQuery.error)}`} />
          )}
          {!callsQuery.isError && (
            <DataTablePro<CallLogDto>
              cols={callCols}
              rows={filteredCalls}
              getRowId={(call) => call.id}
              selectable={false}
              label="calls"
              empty={callsQuery.isLoading ? "Loading call log…" : "No calls match these filters."}
              toolbar={
                <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
                  <div className="min-w-[220px] flex-1 sm:max-w-md">
                    <SearchBox
                      placeholder="Search calls, contacts, outcomes or notes…"
                      value={callSearch}
                      onChange={setCallSearch}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                    <NativeSelect
                      value={callDirection}
                      onChange={setCallDirection}
                      options={[...CALL_DIRECTIONS]}
                    />
                    <NativeSelect
                      value={callOutcome}
                      onChange={setCallOutcome}
                      options={callOutcomeOptions}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCallSearch("");
                        setCallDirection("All directions");
                        setCallOutcome("All outcomes");
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </Button>
                  </div>
                </div>
              }
            />
          )}
        </>
      )}

      {newOpen && (
        <NewConversationDialog
          channelOptions={newChannelOptions}
          leads={leads}
          staffOptions={staffOptions}
          onClose={() => setNewOpen(false)}
          onCreated={(created) => {
            setNewOpen(false);
            setTab("conversations");
            setQ("");
            setChannel("All channels");
            setAssignee("All assignees");
            setStateFilter("All");
            setSelectedId(created.id);
          }}
        />
      )}

      {logCallPrefill && (
        <LogCallDialog
          prefill={logCallPrefill}
          leads={leads}
          staffOptions={staffOptions}
          currentUserName={user?.name ?? ""}
          onClose={() => setLogCallPrefill(null)}
        />
      )}
    </>
  );
}

function ConversationRow({
  conversation,
  lead,
  waiting,
  active,
  onSelect,
}: {
  conversation: ConversationSummary;
  lead: RecordDto | null;
  waiting: boolean;
  active: boolean;
  onSelect: () => void;
}) {
  const resolved = isResolvedStatus(conversation.status);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-accent/40",
        active && "bg-primary/[0.06] shadow-[inset_3px_0_0_0_var(--primary)]",
      )}
    >
      <Avatar
        name={conversation.contactName || "?"}
        size={36}
        tone={channelTone(conversation.channel)}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[13px] font-semibold text-foreground">
            {conversation.contactName || "Unknown contact"}
          </p>
          <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
            {timeAgo(conversation.lastMessageAt)}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
          {conversation.preview || conversation.subject || "No messages yet"}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Pill tone={channelTone(conversation.channel)}>{conversation.channel}</Pill>
          {waiting && <Pill tone="orange">Needs reply</Pill>}
          {resolved && <StatusPill v={conversation.status} />}
          {isBlockedStatus(conversation.status) && <StatusPill v={conversation.status} />}
          {!conversation.assignedTo && !resolved && <Pill tone="gray">Unassigned</Pill>}
          {(lead || conversation.recordId) && (
            <span className="inline-flex min-w-0 items-center gap-1 text-[11px] font-medium text-primary">
              <Link2 className="h-3 w-3 shrink-0" />
              <span className="truncate">{lead?.name || "Linked lead"}</span>
            </span>
          )}
          {conversation.assignedTo && (
            <span className="truncate text-[11px] text-muted-foreground">
              {conversation.assignedTo}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function MessageBubble({
  message,
  contactName,
}: {
  message: ConversationMessage;
  contactName: string;
}) {
  const outgoing = message.direction === "out";
  const attachmentId =
    typeof message.meta?.["attachmentId"] === "string" ? message.meta["attachmentId"] : "";
  const filename =
    typeof message.meta?.["filename"] === "string" && message.meta["filename"]
      ? message.meta["filename"]
      : "Attachment";
  return (
    <div className={cn("flex", outgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed shadow-[0_1px_1px_rgba(0,0,0,0.03)]",
          outgoing
            ? "border border-primary/15 bg-primary/[0.08] text-foreground"
            : "border border-border/70 bg-muted/35 text-foreground",
        )}
      >
        <p className="whitespace-pre-wrap break-words">{message.body || "📎 Attachment"}</p>
        {attachmentId && (
          <button
            type="button"
            onClick={() =>
              void api
                .download(`/uploads/${attachmentId}`, filename)
                .catch((error: unknown) => toast.error(errorMessage(error)))
            }
            className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-border/70 bg-card/70 px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
            title="Download attachment"
          >
            <FileText className="h-3.5 w-3.5" />
            {filename}
          </button>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground">
          <span className="font-medium text-foreground/70">
            {outgoing ? message.sentBy || "You" : contactName || "Customer"}
          </span>
          <span>·</span>
          <span>{formatDateTime(message.createdAt)}</span>
          {message.delivery && <Pill tone={deliveryTone(message.delivery)}>{message.delivery}</Pill>}
        </div>
      </div>
    </div>
  );
}

function ConversationWorkspace({
  conversation,
  leads,
  calls,
  staffOptions,
  currentUserName,
  onLogCall,
  inSheet = false,
}: {
  conversation: ConversationSummary;
  leads: RecordDto[];
  calls: CallLogDto[];
  staffOptions: string[];
  currentUserName: string;
  onLogCall: (prefill: LogCallPrefill) => void;
  inSheet?: boolean;
}) {
  const { openLead } = useLeadDetails();
  const detailQuery = useConversation(conversation.id);
  const notesQuery = useConversationNotes(conversation.id);
  const templatesQuery = useMessageTemplates(conversation.channel);
  const sendMessage = useSendMessage();
  const updateConversation = useUpdateConversation();
  const addNote = useAddConversationNote();
  const createLead = useCreateRecord("leads");

  const [tab, setTab] = useState<WorkspaceTab>("thread");
  const [replyText, setReplyText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const threadScrollRef = useRef<HTMLDivElement | null>(null);

  const c: ConversationSummary = detailQuery.data ?? conversation;
  const messages = detailQuery.data?.messages ?? [];
  const notes = notesQuery.data ?? [];
  const templates = templatesQuery.data ?? [];
  const lead = resolveLead(leads, c.recordId, c.contactPhone, c.contactEmail);
  const resolved = isResolvedStatus(c.status);
  const blocked = isBlockedStatus(c.status);
  const threadCount = detailQuery.data ? messages.length : c.messageCount;
  const callPrefill: LogCallPrefill = {
    contactName: c.contactName,
    contactPhone: c.contactPhone,
    recordId: c.recordId ?? lead?.id ?? null,
  };

  const contactCalls = useMemo(() => {
    return calls
      .filter(
        (call) =>
          (c.recordId && call.recordId === c.recordId) ||
          (lead && call.recordId === lead.id) ||
          phonesMatch(call.contactPhone, c.contactPhone),
      )
      .sort((a, b) => new Date(b.calledAt).getTime() - new Date(a.calledAt).getTime());
  }, [calls, c.recordId, c.contactPhone, lead]);

  useEffect(() => {
    if (tab !== "thread") return;
    const el = threadScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [tab, messages.length]);

  const setStatus = (status: string, successMessage: string) => {
    updateConversation.mutate(
      { id: c.id, input: { status } },
      {
        onSuccess: () => toast.success(successMessage),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const assignTo = (value: string) => {
    const next = value === UNASSIGNED || value === "" ? null : value;
    updateConversation.mutate(
      { id: c.id, input: { assignedTo: next } },
      {
        onSuccess: () =>
          toast.success(next ? `Assigned to ${next}` : "Conversation marked unassigned"),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const linkLead = (recordId: string) => {
    updateConversation.mutate(
      { id: c.id, input: { recordId } },
      {
        onSuccess: () => {
          setLinkOpen(false);
          toast.success("Lead linked");
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const unlinkLead = () => {
    updateConversation.mutate(
      { id: c.id, input: { recordId: null } },
      {
        onSuccess: () => toast.success("Lead unlinked"),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const createLeadFromThread = async () => {
    if (createLead.isPending || updateConversation.isPending) return;
    try {
      const created = await createLead.mutateAsync({
        name: c.contactName || "New enquiry",
        phone: c.contactPhone || "",
        email: c.contactEmail || "",
        source: c.channel === "Email" ? "Email" : c.channel === "WhatsApp" ? "WhatsApp" : "Shared inbox",
        status: "New",
        notes: c.subject
          ? `From ${c.channel} inbox: ${c.subject}`
          : `From ${c.channel} inbox`,
      });
      await updateConversation.mutateAsync({ id: c.id, input: { recordId: created.id } });
      toast.success("Lead created and linked");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const sendReply = async () => {
    const text = replyText.trim();
    if (!text || sendMessage.isPending) return;
    try {
      const result = await sendMessage.mutateAsync({
        conversationId: c.id,
        body: text,
        channel: c.channel,
        direction: "out",
      });
      setReplyText("");
      void detailQuery.refetch();
      const delivery = readDelivery(result);
      if (delivery === "sent") toast.success("Reply sent");
      else if (delivery === "queued") toast.info("Reply queued for delivery");
      else if (delivery === "failed") toast.error("Reply saved, but delivery failed");
      else toast.info("Reply saved to the thread — no external provider delivery was recorded");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleReplyKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void sendReply();
    }
  };

  const submitNote = async () => {
    const text = noteText.trim();
    if (!text || addNote.isPending) return;
    try {
      await addNote.mutateAsync({ conversationId: c.id, body: text });
      setNoteText("");
      toast.success("Internal note added");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const tabs: { key: WorkspaceTab; label: string }[] = [
    { key: "thread", label: `Thread (${threadCount})` },
    { key: "notes", label: `Internal notes (${notes.length})` },
    { key: "calls", label: `Calls (${contactCalls.length})` },
  ];

  const openTarget = lead?.id ?? c.recordId ?? "";

  return (
    <div
      className={cn(
        "flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card",
        !inSheet &&
          "rounded-[20px] border border-border/70 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
      )}
    >
      <div className={cn("shrink-0 border-b border-border/60 p-4", inSheet && "pr-10")}>
        <div className="flex items-start gap-3">
          <Avatar name={c.contactName || "?"} size={44} tone={channelTone(c.channel)} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-foreground">
                {c.contactName || "Unknown contact"}
              </h2>
              <Pill tone={channelTone(c.channel)}>{c.channel}</Pill>
              <StatusPill v={c.status} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted-foreground">
              {c.contactPhone && <span>{c.contactPhone}</span>}
              {c.contactEmail && <span className="truncate">{c.contactEmail}</span>}
              {c.subject && <span className="truncate">{c.subject}</span>}
            </div>
          </div>
          <WaCall phone={c.contactPhone || undefined} name={c.contactName || undefined} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <NativeSelect
            value={c.assignedTo ?? UNASSIGNED}
            onChange={assignTo}
            options={[UNASSIGNED, ...staffOptions]}
            disabled={updateConversation.isPending}
            className="h-8 min-w-[140px]"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setStatus(
                resolved ? "Open" : "Resolved",
                resolved ? "Conversation reopened" : "Conversation resolved",
              )
            }
            disabled={updateConversation.isPending}
          >
            {resolved ? (
              <RotateCcw className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            )}
            {resolved ? "Reopen" : "Resolve"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onLogCall(callPrefill)}>
            <Phone className="h-3.5 w-3.5" />
            Log call
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                aria-label="More conversation actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {openTarget && (
                <DropdownMenuItem onClick={() => openLead(openTarget)}>
                  <ExternalLink className="h-4 w-4" />
                  Open linked lead
                </DropdownMenuItem>
              )}
              {openTarget && <DropdownMenuSeparator />}
              <DropdownMenuItem onClick={() => setLinkOpen(true)}>
                <Link2 className="h-4 w-4" />
                {c.recordId || lead ? "Change linked lead" : "Link a lead"}
              </DropdownMenuItem>
              {c.recordId && (
                <DropdownMenuItem onClick={unlinkLead} disabled={updateConversation.isPending}>
                  <Unlink className="h-4 w-4" />
                  Unlink lead
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              {blocked ? (
                <DropdownMenuItem onClick={() => setStatus("Open", "Contact unblocked")}>
                  <RotateCcw className="h-4 w-4" />
                  Unblock contact
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => setStatus("Blocked", "Contact blocked")}
                >
                  <Ban className="h-4 w-4" />
                  Block contact
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="shrink-0 border-b border-border/60 bg-muted/20 px-4 py-2.5">
        {c.recordId || lead ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-soft text-violet">
              <Link2 className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate text-[12.5px] font-semibold text-foreground">
                  {lead ? lead.name || "Unnamed lead" : "Linked CRM record"}
                </p>
                {lead?.status && <StatusPill v={lead.status} />}
                {!c.recordId && lead && <Pill tone="orange">Matched by contact</Pill>}
              </div>
              <p className="truncate text-[11px] text-muted-foreground">
                {lead
                  ? [lead.reference, lead.destination, lead.phone || lead.email]
                      .filter(Boolean)
                      .join(" · ")
                  : `Record ${c.recordId}`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {openTarget && (
                <Button size="sm" variant="outline" onClick={() => openLead(openTarget)}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open lead
                </Button>
              )}
              {!c.recordId && lead && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => linkLead(lead.id)}
                  disabled={updateConversation.isPending}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Link lead
                </Button>
              )}
              {c.recordId && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setLinkOpen(true)}
                  disabled={updateConversation.isPending}
                >
                  Change
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-foreground">No linked lead</p>
              <p className="text-[11px] text-muted-foreground">
                Link this conversation to a lead or create one from the contact details.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={() => setLinkOpen(true)}>
                <Link2 className="h-3.5 w-3.5" />
                Link lead
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void createLeadFromThread()}
                disabled={createLead.isPending || updateConversation.isPending}
              >
                <UserPlus className="h-3.5 w-3.5" />
                {createLead.isPending ? "Creating…" : "Create lead"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 border-b border-border/60 px-4">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "border-b-2 px-2.5 py-2.5 text-[12.5px] font-medium transition-colors",
              tab === item.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "thread" && (
          <>
            <div
              ref={threadScrollRef}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
            >
              {detailQuery.isLoading && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Loading messages…
                </p>
              )}
              {detailQuery.isError && (
                <Empty
                  text={`Could not load this thread: ${errorMessage(detailQuery.error)}`}
                />
              )}
              {!detailQuery.isLoading && !detailQuery.isError && messages.length === 0 && (
                <div className="grid h-full place-items-center py-8 text-center">
                  <div className="max-w-xs">
                    <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <p className="mt-2 text-[13px] font-semibold text-foreground">
                      No messages yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Write the first reply below to start the conversation.
                    </p>
                  </div>
                </div>
              )}
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  contactName={c.contactName}
                />
              ))}
            </div>
            <div className="shrink-0 border-t border-border/60 p-3">
              {blocked && (
                <p className="mb-2 rounded-[10px] border border-destructive/30 bg-destructive/5 px-3 py-2 text-[11.5px] text-destructive">
                  This contact is blocked. Unblock or reopen the conversation to send
                  outbound messages.
                </p>
              )}
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {templates.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline">
                        <FileText className="h-3.5 w-3.5" />
                        Templates
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="max-h-72 w-72 overflow-y-auto">
                      <DropdownMenuLabel>{c.channel} templates</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {templates.map((template) => (
                        <DropdownMenuItem
                          key={template.id}
                          onClick={() => setReplyText(template.body)}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-medium">
                              {template.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {template.body}
                            </p>
                          </div>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <span className="ml-auto text-[10.5px] text-muted-foreground">
                  Ctrl/⌘ + Enter to send
                </span>
              </div>
              <textarea
                rows={3}
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                onKeyDown={handleReplyKeyDown}
                disabled={blocked}
                placeholder={`Reply on ${c.channel}…`}
                className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <div className="mt-2 flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  onClick={() => void sendReply()}
                  disabled={sendMessage.isPending || !replyText.trim() || blocked}
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendMessage.isPending ? "Sending…" : "Send reply"}
                </Button>
              </div>
            </div>
          </>
        )}

        {tab === "notes" && (
          <>
            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
              {notesQuery.isLoading && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Loading internal notes…
                </p>
              )}
              {notesQuery.isError && (
                <Empty
                  text={`Could not load internal notes: ${errorMessage(notesQuery.error)}`}
                />
              )}
              {!notesQuery.isLoading && !notesQuery.isError && notes.length === 0 && (
                <div className="grid h-full place-items-center py-8 text-center">
                  <div className="max-w-xs">
                    <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <StickyNote className="h-4 w-4" />
                    </div>
                    <p className="mt-2 text-[13px] font-semibold text-foreground">
                      No internal notes yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Notes are only visible to your team and are never sent to the customer.
                    </p>
                  </div>
                </div>
              )}
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-[12px] border border-warning/25 bg-warning-soft/60 px-3.5 py-2.5"
                >
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground">
                    {note.body}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-muted-foreground">
                    {note.sentBy || "Team"} · {formatDateTime(note.createdAt)}
                  </p>
                </div>
              ))}
            </div>
            <div className="shrink-0 border-t border-border/60 p-3">
              <textarea
                rows={2}
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                placeholder="Add an internal note for your team…"
                className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
              />
              <div className="mt-2 flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void submitNote()}
                  disabled={addNote.isPending || !noteText.trim()}
                >
                  <StickyNote className="h-3.5 w-3.5" />
                  {addNote.isPending ? "Adding…" : "Add note"}
                </Button>
              </div>
            </div>
          </>
        )}

        {tab === "calls" && (
          <>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
              {contactCalls.length === 0 && (
                <div className="grid h-full place-items-center py-8 text-center">
                  <div className="max-w-xs">
                    <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Phone className="h-4 w-4" />
                    </div>
                    <p className="mt-2 text-[13px] font-semibold text-foreground">
                      No calls logged for this contact
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Log a call outcome and it will appear here and on the linked lead.
                    </p>
                  </div>
                </div>
              )}
              {contactCalls.map((call) => (
                <div
                  key={call.id}
                  className="rounded-[12px] border border-border/70 px-3.5 py-3"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-full",
                        call.direction === "Inbound"
                          ? "bg-info-soft text-primary"
                          : "bg-violet-soft text-violet",
                      )}
                    >
                      {call.direction === "Inbound" ? (
                        <PhoneIncoming className="h-3.5 w-3.5" />
                      ) : (
                        <PhoneOutgoing className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <Pill tone={toneFor(call.outcome)}>{call.outcome}</Pill>
                    <Pill tone={call.direction === "Inbound" ? "blue" : "violet"}>
                      {call.direction}
                    </Pill>
                    {call.durationMinutes > 0 && (
                      <span className="text-[11px] text-muted-foreground">
                        {call.durationMinutes} min
                      </span>
                    )}
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {formatDateTime(call.calledAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                    {call.owner ? `By ${call.owner}` : "Unassigned"} · {timeAgo(call.calledAt)}
                    {call.contactPhone ? ` · ${call.contactPhone}` : ""}
                  </p>
                  {call.notes && (
                    <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-foreground/90">
                      {call.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/60 p-3">
              <p className="text-[11px] text-muted-foreground">
                Calls linked to this lead or matching this contact's phone.
              </p>
              <Button size="sm" variant="outline" onClick={() => onLogCall(callPrefill)}>
                <Phone className="h-3.5 w-3.5" />
                Log call
              </Button>
            </div>
          </>
        )}
      </div>

      {linkOpen && (
        <LinkLeadDialog
          leads={leads}
          currentRecordId={c.recordId}
          busy={updateConversation.isPending}
          onPick={linkLead}
          onClose={() => setLinkOpen(false)}
        />
      )}
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
        {label}
        {required ? " *" : ""}
      </span>
      {children}
    </label>
  );
}

function LinkLeadDialog({
  leads,
  currentRecordId,
  busy,
  onPick,
  onClose,
}: {
  leads: RecordDto[];
  currentRecordId: string | null;
  busy: boolean;
  onPick: (recordId: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const sorted = [...leads].sort((a, b) => a.name.localeCompare(b.name));
    if (!term) return sorted;
    return sorted.filter((lead) =>
      [lead.name, lead.reference, lead.phone, lead.email, lead.destination, lead.status]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [leads, search]);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Link a lead</DialogTitle>
          <DialogDescription>
            Choose the lead this conversation belongs to. The thread and its calls will then
            appear on that lead's timeline.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <SearchBox
            placeholder="Search leads by name, phone, email or reference…"
            value={search}
            onChange={setSearch}
          />
          <div className="max-h-[340px] divide-y divide-border/60 overflow-y-auto rounded-[14px] border border-border/70">
            {filtered.length === 0 && (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No leads match this search.
              </p>
            )}
            {filtered.map((lead) => {
              const isCurrent = currentRecordId === lead.id;
              return (
                <button
                  key={lead.id}
                  type="button"
                  disabled={busy || isCurrent}
                  onClick={() => onPick(lead.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-accent/40 disabled:cursor-default disabled:opacity-75",
                    isCurrent && "bg-primary/[0.06]",
                  )}
                >
                  <Avatar name={lead.name || "?"} size={32} tone="violet" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {lead.name || "Unnamed lead"}
                      </p>
                      {lead.status && <StatusPill v={lead.status} />}
                    </div>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {[lead.reference, lead.phone || lead.email, lead.destination]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {isCurrent ? (
                    <Pill tone="blue">Linked</Pill>
                  ) : (
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewConversationDialog({
  channelOptions,
  leads,
  staffOptions,
  onClose,
  onCreated,
}: {
  channelOptions: string[];
  leads: RecordDto[];
  staffOptions: string[];
  onClose: () => void;
  onCreated: (conversation: ConversationSummary) => void;
}) {
  const createConversation = useCreateConversation();
  const [channel, setChannel] = useState(channelOptions[0] ?? "WhatsApp");
  const [assignedTo, setAssignedTo] = useState(UNASSIGNED);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [linkedLead, setLinkedLead] = useState(NO_LEAD);

  const leadOptions = useMemo(
    () => [
      NO_LEAD,
      ...[...leads].sort((a, b) => a.name.localeCompare(b.name)).map((lead) => leadLabel(lead)),
    ],
    [leads],
  );

  const pickLead = (label: string) => {
    setLinkedLead(label);
    const lead = leads.find((item) => leadLabel(item) === label);
    if (!lead) return;
    if (!contactName.trim()) setContactName(lead.name);
    if (!contactPhone.trim()) setContactPhone(lead.phone);
    if (!contactEmail.trim()) setContactEmail(lead.email);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = contactName.trim();
    if (!name) {
      toast.error("Add a contact name to start a conversation.");
      return;
    }
    const selectedLead = leads.find((lead) => leadLabel(lead) === linkedLead);
    try {
      const created = await createConversation.mutateAsync({
        channel,
        contactName: name,
        ...(contactPhone.trim() ? { contactPhone: contactPhone.trim() } : {}),
        ...(contactEmail.trim() ? { contactEmail: contactEmail.trim() } : {}),
        ...(subject.trim() ? { subject: subject.trim() } : {}),
        ...(selectedLead ? { recordId: selectedLead.id } : {}),
        ...(assignedTo && assignedTo !== UNASSIGNED ? { assignedTo } : {}),
      });
      toast.success("Conversation started");
      onCreated(created);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New conversation</DialogTitle>
          <DialogDescription>
            Start a thread for a customer on WhatsApp, email, SMS or your shared inbox.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Channel" required>
              <NativeSelect
                value={channel}
                onChange={setChannel}
                options={channelOptions}
                className="w-full"
              />
            </Field>
            <Field label="Assign to">
              <NativeSelect
                value={assignedTo}
                onChange={setAssignedTo}
                options={[UNASSIGNED, ...staffOptions]}
                className="w-full"
              />
            </Field>
          </div>
          <Field label="Contact name" required>
            <Input
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
              placeholder="e.g. Asha Mehta"
              className="h-9"
              required
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Phone">
              <Input
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                placeholder="+91 98…"
                className="h-9"
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                placeholder="name@example.com"
                className="h-9"
              />
            </Field>
          </div>
          <Field label="Subject">
            <Input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="e.g. Bali trip enquiry for 4 travellers"
              className="h-9"
            />
          </Field>
          <Field label="Linked lead">
            <NativeSelect
              value={linkedLead}
              onChange={pickLead}
              options={leadOptions}
              className="w-full"
            />
          </Field>
          <DialogFooter className="pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createConversation.isPending || !contactName.trim()}
            >
              {createConversation.isPending ? "Starting…" : "Start conversation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LogCallDialog({
  prefill,
  leads,
  staffOptions,
  currentUserName,
  onClose,
}: {
  prefill: LogCallPrefill;
  leads: RecordDto[];
  staffOptions: string[];
  currentUserName: string;
  onClose: () => void;
}) {
  const logCall = useLogCall();
  const [contactName, setContactName] = useState(prefill.contactName);
  const [contactPhone, setContactPhone] = useState(prefill.contactPhone);
  const [direction, setDirection] = useState<"Inbound" | "Outbound">("Outbound");
  const [outcome, setOutcome] = useState<string>("Connected");
  const [duration, setDuration] = useState("0");
  const [owner, setOwner] = useState(currentUserName || UNASSIGNED);
  const [notes, setNotes] = useState("");
  const [linkedLead, setLinkedLead] = useState(() => {
    const preset = prefill.recordId
      ? leads.find((lead) => lead.id === prefill.recordId)
      : undefined;
    return preset ? leadLabel(preset) : NO_LEAD;
  });

  const leadOptions = useMemo(
    () => [
      NO_LEAD,
      ...[...leads].sort((a, b) => a.name.localeCompare(b.name)).map((lead) => leadLabel(lead)),
    ],
    [leads],
  );

  const pickLead = (label: string) => {
    setLinkedLead(label);
    const lead = leads.find((item) => leadLabel(item) === label);
    if (!lead) return;
    if (!contactName.trim()) setContactName(lead.name);
    if (!contactPhone.trim()) setContactPhone(lead.phone);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = contactName.trim();
    if (!name) {
      toast.error("Add a contact name to log this call.");
      return;
    }
    const parsedDuration = Number(duration);
    const selectedLead = leads.find((lead) => leadLabel(lead) === linkedLead);
    try {
      await logCall.mutateAsync({
        contactName: name,
        ...(contactPhone.trim() ? { contactPhone: contactPhone.trim() } : {}),
        direction,
        outcome,
        durationMinutes:
          Number.isFinite(parsedDuration) && parsedDuration >= 0 ? parsedDuration : 0,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(selectedLead ? { recordId: selectedLead.id } : {}),
        ...(owner && owner !== UNASSIGNED ? { owner } : {}),
      });
      toast.success(`Call logged · ${outcome}`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log a call</DialogTitle>
          <DialogDescription>
            Record the outcome so the call log, linked lead and follow-ups stay accurate.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Contact name" required>
              <Input
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                placeholder="e.g. Asha Mehta"
                className="h-9"
                required
              />
            </Field>
            <Field label="Phone">
              <Input
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                placeholder="+91 98…"
                className="h-9"
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Direction">
              <NativeSelect
                value={direction}
                onChange={(value) =>
                  setDirection(value === "Inbound" ? "Inbound" : "Outbound")
                }
                options={["Outbound", "Inbound"]}
                className="w-full"
              />
            </Field>
            <Field label="Outcome">
              <NativeSelect
                value={outcome}
                onChange={setOutcome}
                options={[...CALL_OUTCOMES]}
                className="w-full"
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Duration (minutes)">
              <Input
                type="number"
                min={0}
                max={1440}
                step={1}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                className="h-9"
              />
            </Field>
            <Field label="Call owner">
              <NativeSelect
                value={owner}
                onChange={setOwner}
                options={[UNASSIGNED, ...staffOptions]}
                className="w-full"
              />
            </Field>
          </div>
          <Field label="Linked lead">
            <NativeSelect
              value={linkedLead}
              onChange={pickLead}
              options={leadOptions}
              className="w-full"
            />
          </Field>
          <Field label="Notes">
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What was discussed, next step or follow-up date…"
              className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
            />
          </Field>
          <DialogFooter className="pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={logCall.isPending || !contactName.trim()}>
              <Phone className="h-3.5 w-3.5" />
              {logCall.isPending ? "Saving…" : "Save call"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


