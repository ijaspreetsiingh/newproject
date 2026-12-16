import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox as InboxIcon,
  Mail,
  MessageCircle,
  Send,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  Empty,
  FilterBar,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  Stat,
  Stats,
  StatusPill,
  meta,
  type Tone,
} from "@/components/crm/kit";
import {
  useConversation,
  useConversations,
  useModuleRecords,
  useSendMessage,
  useUpdateConversation,
} from "@/lib/api/hooks";
import { formatDateTime } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import { phonesMatch } from "@/lib/messaging";

export const Route = createFileRoute("/inbox")({
  head: () =>
    meta(
      "Inbox",
      "Every WhatsApp and email reply waiting on you — who to answer, which customer it belongs to, and the next step.",
    ),
  component: Inbox,
});

type ViewMode = "reply" | "unassigned" | "all";

const CHANNEL_TONE: Record<string, Tone> = {
  WhatsApp: "green",
  Email: "violet",
  "Shared inbox": "blue",
};

function channelTone(channel: string): Tone {
  return CHANNEL_TONE[channel] ?? "gray";
}

/** Where a reply is actually written for this channel. */
function threadRoute(channel: string): "/whatsapp/chats" | "/mailbox" {
  return channel === "Email" ? "/mailbox" : "/whatsapp/chats";
}

function Inbox() {
  const conversationsQuery = useConversations({ pageSize: 300 });
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const [q, setQ] = useState("");
  const [channel, setChannel] = useState("All channels");
  const [view, setView] = useState<ViewMode>("reply");
  const [openId, setOpenId] = useState<string | null>(null);

  const conversations = conversationsQuery.data?.items ?? [];
  const leads = leadsQuery.data?.items ?? [];

  const channelOptions = useMemo(() => {
    const unique = Array.from(new Set(conversations.map((c) => c.channel))).sort();
    return ["All channels", ...unique];
  }, [conversations]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return conversations
      .map((conversation) => ({
        conversation,
        lead: leads.find((lead) => lead.phone && phonesMatch(conversation.contactPhone, lead.phone)),
        needsReply: conversation.lastDirection === "in",
      }))
      .filter(({ conversation, needsReply }) => {
        if (view === "reply" && !needsReply) return false;
        if (view === "unassigned" && conversation.assignedTo) return false;
        if (channel !== "All channels" && conversation.channel !== channel) return false;
        if (term) {
          const hay = `${conversation.contactName} ${conversation.contactEmail} ${conversation.contactPhone} ${conversation.subject} ${conversation.preview}`.toLowerCase();
          if (!hay.includes(term)) return false;
        }
        return true;
      });
  }, [conversations, leads, q, channel, view]);

  const needsReply = conversations.filter((c) => c.lastDirection === "in").length;
  const unassigned = conversations.filter((c) => !c.assignedTo).length;
  const whatsappCount = conversations.filter((c) => c.channel === "WhatsApp").length;
  const emailCount = conversations.filter((c) => c.channel === "Email").length;

  const activeRow = rows.find((row) => row.conversation.id === openId);
  const activeOpenId = activeRow ? activeRow.conversation.id : null;

  return (
    <>
      <PageHeader
        title="Inbox"
        subtitle="Everything that needs a reply across WhatsApp and email, in one list."
        help="Filter to who is waiting on you, open a thread to read it and reply without leaving the page. Marketing campaigns live under Campaigns instead."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/whatsapp/chats">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/mailbox">
                <Mail className="h-4 w-4" />
                Mailbox
              </Link>
            </Button>
          </>
        }
      />

      <Stats>
        <Stat label="Needs reply" value={needsReply} tone="orange" icon={<Clock className="h-4 w-4" />} sub="Customer messaged last" />
        <Stat label="Unassigned" value={unassigned} tone="red" icon={<UserPlus className="h-4 w-4" />} sub="No owner on the thread" />
        <Stat label="WhatsApp" value={whatsappCount} tone="green" icon={<MessageCircle className="h-4 w-4" />} />
        <Stat label="Email" value={emailCount} tone="violet" icon={<Mail className="h-4 w-4" />} />
      </Stats>

      <FilterBar
        right={
          <SegmentedControl<ViewMode>
            value={view}
            onChange={setView}
            options={[
              { value: "reply", label: "Needs reply" },
              { value: "unassigned", label: "Unassigned" },
              { value: "all", label: "All" },
            ]}
          />
        }
      >
        <SearchBox placeholder="Search name, phone, subject…" value={q} onChange={setQ} />
        <NativeSelect value={channel} onChange={setChannel} options={channelOptions} />
      </FilterBar>

      {conversationsQuery.isLoading && <p className="text-sm text-muted-foreground">Loading conversations…</p>}
      {conversationsQuery.isError && (
        <Empty text={`Could not load the inbox: ${errorMessage(conversationsQuery.error)}`} />
      )}

      {!conversationsQuery.isLoading && !conversationsQuery.isError && rows.length === 0 && (
        <Empty
          text={
            view === "reply"
              ? "No customer is waiting on a reply right now."
              : "No conversations match these filters."
          }
        />
      )}

      {rows.length > 0 && (
        <Card>
          <ul className="divide-y divide-border/70">
            {rows.map(({ conversation, lead, needsReply: waiting }) => (
              <li key={conversation.id}>
                <div className="flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4">
                  <Avatar name={conversation.contactName || "?"} tone={channelTone(conversation.channel)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">{conversation.contactName}</p>
                      <Pill tone={channelTone(conversation.channel)}>{conversation.channel}</Pill>
                      {waiting && <Pill tone="orange">Needs reply</Pill>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {conversation.subject || conversation.preview || "No messages yet"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {formatDateTime(conversation.lastMessageAt)}
                      {conversation.assignedTo ? ` · ${conversation.assignedTo}` : " · Unassigned"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {lead ? (
                      <Button asChild variant="outline" size="sm">
                        <Link to="/leads/$id" params={{ id: lead.id }}>
                          {lead.name}
                        </Link>
                      </Button>
                    ) : (
                      <StatusPill v={conversation.status} />
                    )}
                    <Button size="sm" onClick={() => setOpenId(conversation.id)}>
                      {waiting ? "Reply" : "Open"}
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Sheet open={Boolean(activeOpenId)} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[640px]">
          {activeOpenId ? (
            <ConversationPanel
              id={activeOpenId}
              leadId={activeRow?.lead?.id ?? null}
              leadName={activeRow?.lead?.name ?? null}
              channel={activeRow?.conversation.channel ?? "Shared inbox"}
              onClose={() => setOpenId(null)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function ConversationPanel({
  id,
  leadId,
  leadName,
  channel,
  onClose,
}: {
  id: string;
  leadId: string | null;
  leadName: string | null;
  channel: string;
  onClose: () => void;
}) {
  const detail = useConversation(id);
  const send = useSendMessage();
  const update = useUpdateConversation();
  const [body, setBody] = useState("");

  const conversation = detail.data;
  const messages = conversation?.messages ?? [];

  const reply = async () => {
    if (!body.trim()) return;
    try {
      await send.mutateAsync({ conversationId: id, body: body.trim(), direction: "out" });
      setBody("");
      toast.success("Reply sent");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const markResolved = () =>
    update.mutate(
      { id, input: { status: "Resolved" } },
      {
        onSuccess: () => toast.success("Marked resolved"),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <>
      <SheetHeader>
        <div className="flex items-center gap-3 pr-6">
          <Avatar name={conversation?.contactName || "?"} size={44} tone={channelTone(channel)} />
          <div className="min-w-0 flex-1">
            <SheetTitle className="truncate text-base">{conversation?.contactName ?? "Conversation"}</SheetTitle>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {channel}
              {conversation?.contactPhone ? ` · ${conversation.contactPhone}` : ""}
              {conversation?.contactEmail ? ` · ${conversation.contactEmail}` : ""}
            </p>
          </div>
          {conversation && <StatusPill v={conversation.status} />}
        </div>
      </SheetHeader>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {leadId && leadName ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/leads/$id" params={{ id: leadId }}>
              Open lead · {leadName}
            </Link>
          </Button>
        ) : (
          <Pill tone="gray">No linked customer</Pill>
        )}
        <Button asChild variant="outline" size="sm">
          <Link to={threadRoute(channel)}>
            Open in {channel === "Email" ? "Mailbox" : "WhatsApp"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
        <Button size="sm" variant="outline" onClick={markResolved} disabled={update.isPending}>
          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
          Mark resolved
        </Button>
      </div>

      <div className="mt-4 space-y-2">
        {detail.isLoading && <p className="text-sm text-muted-foreground">Loading messages…</p>}
        {!detail.isLoading && messages.length === 0 && (
          <Empty text="No messages in this thread yet. Write the first reply below." />
        )}
        {messages.map((message) => {
          const outgoing = message.direction === "out";
          return (
            <div
              key={message.id}
              className={
                outgoing
                  ? "ml-auto max-w-[85%] rounded-[14px] bg-primary/10 px-3 py-2 text-sm"
                  : "mr-auto max-w-[85%] rounded-[14px] border border-border/70 bg-muted/30 px-3 py-2 text-sm"
              }
            >
              <p className="whitespace-pre-wrap">{message.body || "📎 Attachment"}</p>
              <p className="mt-1 text-[10.5px] text-muted-foreground">
                {outgoing ? "You" : conversation?.contactName} · {formatDateTime(message.createdAt)}
                {message.delivery ? ` · ${message.delivery}` : ""}
              </p>
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-0 mt-4 border-t border-border/70 bg-card pt-3">
        <textarea
          rows={3}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={`Reply on ${channel}…`}
          className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
        />
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={() => void reply()} disabled={send.isPending || !body.trim()}>
            <Send className="h-3.5 w-3.5" />
            Send reply
          </Button>
        </div>
      </div>
    </>
  );
}
