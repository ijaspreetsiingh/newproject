import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Hash, MessageSquare, Plus, Send, Users as UsersIcon } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api/client";
import { Card, PageHeader, SegmentedControl, meta } from "@/components/crm/kit";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { useMe, useModuleRecords } from "@/lib/api/hooks";

export const Route = createFileRoute("/team-chat")({
  head: () => meta("Team chat", "Internal messaging for your travel team."),
  component: TeamChat,
});

type Channel = {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  isDirect: boolean;
  memberCount: number;
  unreadCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
};

type Message = {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
  reactions: { emoji: string; count: number; mine: boolean }[];
};

function TeamChat() {
  const me = useMe();
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [audience, setAudience] = useState<"staff" | "customers">("staff");
  const [newChannel, setNewChannel] = useState("");

  const channelsQuery = useQuery({
    queryKey: ["team-channels"],
    queryFn: () => api.get<Channel[]>("/team-chat/channels"),
    refetchInterval: 10_000,
  });
  const channels = channelsQuery.data ?? [];
  const customersQuery = useModuleRecords("leads", { pageSize: 50 }, { enabled: audience === "customers" });
  const customers = customersQuery.data?.items ?? [];

  const messagesQuery = useQuery({
    queryKey: ["team-messages", activeId],
    queryFn: () => api.get<Message[]>(`/team-chat/channels/${activeId}/messages?pageSize=50`),
    enabled: Boolean(activeId),
    refetchInterval: 5_000,
  });
  const messages = messagesQuery.data ?? [];

  const sendMutation = useMutation({
    mutationFn: (body: string) =>
      api.post<Message>(`/team-chat/channels/${activeId}/messages`, { body }),
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["team-messages", activeId] });
      qc.invalidateQueries({ queryKey: ["team-channels"] });
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const createChannelMutation = useMutation({
    mutationFn: (name: string) => api.post<Channel>("/team-chat/channels", { name }),
    onSuccess: (ch) => {
      setNewChannel("");
      qc.invalidateQueries({ queryKey: ["team-channels"] });
      setActiveId(ch.id);
      toast.success("Channel created");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const active = channels.find((c) => c.id === activeId) ?? (channels.length > 0 ? channels[0] : undefined);
  useEffect(() => {
    if (!activeId && channels.length > 0 && channels[0]) setActiveId(channels[0].id);
  }, [activeId, channels]);

  return (
    <div className="space-y-4">
      <PageHeader title="Team chat" subtitle="Message your team (staff) or reach out to customers (via WhatsApp / email)." />
      <SegmentedControl
        options={[
          { value: "staff" as const, label: "Staff (internal)" },
          { value: "customers" as const, label: "Customers" },
        ]}
        value={audience}
        onChange={setAudience}
      />
      {audience === "staff" && (
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Card title="Channels">
          <div className="space-y-1">
            {channels.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm ${activeId === c.id ? "bg-accent" : "hover:bg-muted"}`}
              >
                <span className="flex items-center gap-2">
                  {c.isDirect ? <MessageSquare className="h-3.5 w-3.5" /> : <Hash className="h-3.5 w-3.5" />}
                  {c.isDirect ? c.description : c.name}
                </span>
                {c.unreadCount > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">{c.unreadCount}</span>}
              </button>
            ))}
            {channels.length === 0 && <p className="text-xs text-muted-foreground">No channels yet.</p>}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              value={newChannel}
              onChange={(e) => setNewChannel(e.target.value)}
              placeholder="New channel name"
              className="h-8 flex-1 rounded-md border bg-background px-2 text-sm"
            />
            <button
              aria-label="Create channel"
              onClick={() => { if (newChannel.trim()) createChannelMutation.mutate(newChannel.trim()); }}
              className="inline-flex h-8 items-center rounded-md bg-primary px-2 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </Card>

        <Card title={active ? (active.isDirect ? active.description : active.name) : "Select a channel"}>
          {active ? (
            <div className="flex h-[60vh] flex-col">
              <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {messages.map((m) => (
                  <div key={m.id} className="rounded-lg border bg-muted/30 p-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">{m.senderName}</span>
                      <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="mt-1 text-sm whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
                {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet. Say hello.</p>}
              </div>
              <div className="flex gap-2 border-t pt-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && text.trim()) { e.preventDefault(); sendMutation.mutate(text.trim()); } }}
                  placeholder="Type a message…"
                  className="h-9 flex-1 rounded-md border bg-background px-3 text-sm"
                />
                <button
                  aria-label="Send message"
                  onClick={() => { if (text.trim()) sendMutation.mutate(text.trim()); }}
                  disabled={sendMutation.isPending || !text.trim()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Pick a channel to start chatting.</p>
          )}
        </Card>
      </div>
      )}
      {audience === "customers" && (
        <Card title="Customers">
          {customersQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading customers…</p>
          ) : customers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No customer leads found.</p>
          ) : (
            <div className="space-y-2">
              {customers.map((c) => {
                const phone = (c.phone || "").replace(/[^\d]/g, "");
                const mailUrl = c.email ? `mailto:${c.email}` : undefined;
                return (
                  <div key={c.id} className="flex items-center justify-between rounded-md border border-border/70 p-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.name || c.email || "Unnamed"}</p>
                      <p className="truncate text-xs text-muted-foreground">{c.email || c.phone || "—"}</p>
                    </div>
                    <div className="flex gap-1">
                      {phone && (
                        <button
                          type="button"
                          onClick={(event) =>
                            askWhatsApp({ name: c.name, phone: c.phone }, event.currentTarget)
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-success-soft px-2 text-xs font-semibold text-success"
                        >
                          WhatsApp
                        </button>
                      )}
                      {mailUrl && (
                        <a href={mailUrl} className="inline-flex h-8 items-center gap-1 rounded-md bg-primary/10 px-2 text-xs font-semibold text-primary">
                          Email
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}