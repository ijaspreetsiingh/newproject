import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CornerUpLeft,
  Download,
  FileText,
  FolderOpen,
  Hash,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Smile,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, Empty, Pill, SearchBox } from "@/components/crm/kit";
import { useIsMobile } from "@/hooks/use-mobile";
import { api } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import { cn } from "@/lib/utils";

type ChatChannel = {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  isDirect: boolean;
  memberCount: number;
  unreadCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
  createdAt: string;
};

type ChatMessage = {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  body: string;
  replyToId: string | null;
  replyToBody: string | null;
  edited: boolean;
  reactions: Array<{ emoji: string; count: number; mine: boolean }>;
  createdAt: string;
};

type ChatMember = { id: string; name: string; avatarUrl?: string | null; online?: boolean };

type SearchHit = {
  id: string;
  channelId: string;
  body: string;
  senderName: string;
  channelName: string;
  channelType: "dm" | "channel";
  createdAt: string;
};

type SharedFile = {
  messageId: string;
  fileName: string;
  size: number;
  mimeType: string;
  attachmentId: string | null;
  senderName: string;
  channelName: string;
  createdAt: string;
};

const QUICK_REACTIONS = ["👍", "✅", "❤️", "😂", "🎉"];
const PAGE_SIZE = 50;

function channelTitle(channel: ChatChannel): string {
  if (channel.isDirect) return channel.description || "Direct message";
  return channel.name || "Channel";
}

function formatBytes(size: number): string {
  if (!Number.isFinite(size) || size <= 0) return "0 B";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function dayKey(iso: string): string {
  return new Date(iso).toDateString();
}

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

function parseFileBody(body: string): {
  fileName: string;
  size: number;
  mimeType: string;
  attachmentId: string;
} | null {
  if (!body.startsWith("[file]")) return null;
  const parts = body.replace("[file]", "").split("|").map((part) => part.trim());
  return {
    fileName: parts[0] || "Shared file",
    size: Number(parts[1] ?? 0),
    mimeType: parts[2] || "application/octet-stream",
    attachmentId: parts[3] || "",
  };
}

export function TeamChatPanel() {
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const myId = user?.id ?? "";
  const qc = useQueryClient();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [reactionOpenId, setReactionOpenId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [newChannelOpen, setNewChannelOpen] = useState(false);
  const [newDmOpen, setNewDmOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const markedRef = useRef("");

  const channelsQuery = useQuery({
    queryKey: ["team-chat", "channels"],
    queryFn: () => api.get<ChatChannel[]>("/team-chat/channels"),
    refetchInterval: 15_000,
  });
  const membersQuery = useQuery({
    queryKey: ["team-chat", "members"],
    queryFn: () => api.get<ChatMember[]>("/team-chat/members"),
  });

  const channels = channelsQuery.data ?? [];
  const members = membersQuery.data ?? [];
  const active = channels.find((channel) => channel.id === activeId) ?? null;

  useEffect(() => {
    if (channels.length > 0 && !channels.some((channel) => channel.id === activeId)) {
      setActiveId(channels[0]!.id);
    }
  }, [activeId, channels]);

  useEffect(() => {
    setReplyTo(null);
    setText("");
    setReactionOpenId(null);
  }, [activeId]);

  const searchTerm = search.trim();
  const searchQuery = useQuery({
    queryKey: ["team-chat", "search", searchTerm],
    queryFn: () =>
      api.get<{ results: SearchHit[] }>("/team-chat-ext/search", {
        query: { q: searchTerm },
      }),
    enabled: searchTerm.length >= 2,
  });
  const searchHits = searchTerm.length >= 2 ? searchQuery.data?.results ?? [] : [];

  const messagesQuery = useInfiniteQuery({
    queryKey: ["team-chat", "messages", activeId],
    queryFn: ({ pageParam }) =>
      api.get<ChatMessage[]>(`/team-chat/channels/${activeId}/messages`, {
        query: { pageSize: PAGE_SIZE, ...(pageParam ? { before: pageParam } : {}) },
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length >= PAGE_SIZE ? lastPage[0]?.id : undefined,
    enabled: Boolean(activeId),
    refetchInterval: 15_000,
  });

  const messagePages = messagesQuery.data?.pages ?? [];
  const messages = useMemo(
    () => messagePages.slice().reverse().flatMap((page) => page),
    [messagePages],
  );
  const newestId = messages.length > 0 ? messages[messages.length - 1]!.id : "";

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeId, newestId]);

  const markRead = useMutation({
    mutationFn: (channelId: string) =>
      api.post(`/team-chat/channels/${channelId}/read`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["team-chat", "channels"] });
    },
  });

  useEffect(() => {
    if (!activeId) return;
    const key = `${activeId}:${newestId || "empty"}`;
    if (markedRef.current === key) return;
    markedRef.current = key;
    markRead.mutate(activeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, newestId]);

  const sendMessage = useMutation({
    mutationFn: (input: { channelId: string; body: string; replyToId?: string; channelLabel: string }) =>
      api.post<ChatMessage>(`/team-chat/channels/${input.channelId}/messages`, {
        body: input.body,
        ...(input.replyToId ? { replyToId: input.replyToId } : {}),
      }),
    onSuccess: (created, variables) => {
      setText("");
      setReplyTo(null);
      setReactionOpenId(null);
      void qc.invalidateQueries({ queryKey: ["team-chat", "messages", variables.channelId] });
      void qc.invalidateQueries({ queryKey: ["team-chat", "channels"] });

      // Notify teammates mentioned by @Name in the message.
      const lower = variables.body.toLowerCase();
      const mentioned = members
        .filter((member) => {
          if (member.id === myId) return false;
          const full = member.name.toLowerCase();
          const compact = full.replace(/\s+/g, "");
          return lower.includes(`@${full}`) || lower.includes(`@${compact}`);
        })
        .map((member) => member.id);
      if (mentioned.length > 0) {
        void api
          .post("/team-chat-ext/mentions", {
            messageId: created.id,
            mentionedUserIds: Array.from(new Set(mentioned)),
            messagePreview: variables.body.slice(0, 200),
            channelName: variables.channelLabel,
          })
          .catch(() => undefined);
      }
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const toggleReaction = useMutation({
    mutationFn: (input: { channelId: string; messageId: string; emoji: string }) =>
      api.post<ChatMessage>(
        `/team-chat/channels/${input.channelId}/messages/${input.messageId}/reactions`,
        { emoji: input.emoji },
      ),
    onSuccess: (_data, variables) => {
      setReactionOpenId(null);
      void qc.invalidateQueries({ queryKey: ["team-chat", "messages", variables.channelId] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const createChannel = useMutation({
    mutationFn: (input: {
      name: string;
      description: string;
      isPrivate: boolean;
      memberIds: string[];
    }) => api.post<ChatChannel>("/team-chat/channels", input),
    onSuccess: (channel) => {
      setNewChannelOpen(false);
      setActiveId(channel.id);
      setMobileChatOpen(true);
      void qc.invalidateQueries({ queryKey: ["team-chat", "channels"] });
      toast.success("Channel created");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const openDm = useMutation({
    mutationFn: (userId: string) => api.post<ChatChannel | null>("/team-chat/dm", { userId }),
    onSuccess: (channel) => {
      setNewDmOpen(false);
      if (channel) {
        setActiveId(channel.id);
        setMobileChatOpen(true);
      }
      void qc.invalidateQueries({ queryKey: ["team-chat", "channels"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const filesQuery = useQuery({
    queryKey: ["team-chat", "files", activeId],
    queryFn: () =>
      api.get<{ files: SharedFile[] }>("/team-chat-ext/files", {
        query: { channelId: activeId },
      }),
    enabled: Boolean(activeId) && filesOpen,
  });
  const files = filesQuery.data?.files ?? [];

  const submitMessage = () => {
    const body = text.trim();
    if (!body || !activeId || sendMessage.isPending) return;
    sendMessage.mutate({
      channelId: activeId,
      body,
      ...(replyTo ? { replyToId: replyTo.id } : {}),
      channelLabel: active ? channelTitle(active) : "channel",
    });
  };

  const shareFile = async (file: File) => {
    if (!activeId) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("moduleId", "inbox");
      const uploaded = await api.upload<{ id: string; filename?: string }>("/uploads", form);
      await api.post("/team-chat-ext/files", {
        channelId: activeId,
        fileName: uploaded.filename || file.name,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        attachmentId: uploaded.id,
      });
      toast.success("File shared in chat");
      void qc.invalidateQueries({ queryKey: ["team-chat", "messages", activeId] });
      void qc.invalidateQueries({ queryKey: ["team-chat", "channels"] });
      void qc.invalidateQueries({ queryKey: ["team-chat", "files", activeId] });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const filteredChannels = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return channels;
    return channels.filter((channel) => {
      const hay = [channelTitle(channel), channel.description, channel.lastMessage ?? ""]
        .join(" ")
        .toLowerCase();
      return hay.includes(term);
    });
  }, [channels, searchTerm]);

  const openSearchHit = (hit: SearchHit) => {
    setSearch("");
    setActiveId(hit.channelId);
    setMobileChatOpen(true);
  };

  const showSidebar = !isMobile || !mobileChatOpen;
  const showChat = !isMobile || mobileChatOpen;
  const latestActivity = channels.reduce<string | null>((latest, channel) => {
    if (!channel.lastMessageAt) return latest;
    if (!latest || channel.lastMessageAt > latest) return channel.lastMessageAt;
    return latest;
  }, null);

  return (
    <div className="grid h-[calc(100dvh-240px)] min-h-[520px] gap-4 lg:h-[calc(100vh-270px)] lg:min-h-[560px] lg:grid-cols-[minmax(290px,350px)_minmax(0,1fr)]">
      {/* Channels + DMs */}
      <div
        className={cn(
          "flex min-h-0 flex-col overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:h-full",
          !showSidebar && "hidden",
        )}
      >
        <div className="shrink-0 space-y-2.5 border-b border-border/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold tracking-[-0.01em] text-foreground">
                Team chat
              </p>
              <p className="text-[11px] text-muted-foreground">
                {channels.length} conversation{channels.length === 1 ? "" : "s"}
                {latestActivity ? ` · active ${timeAgo(latestActivity)}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setNewDmOpen(true)}
                title="New direct message"
                aria-label="New direct message"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                onClick={() => setNewChannelOpen(true)}
                title="New channel"
                aria-label="New channel"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <SearchBox
            placeholder="Search channels, DMs or messages…"
            value={search}
            onChange={setSearch}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {channelsQuery.isLoading && (
            <p className="p-6 text-center text-xs text-muted-foreground">Loading team chat…</p>
          )}
          {channelsQuery.isError && (
            <div className="p-4">
              <Empty
                text={`Could not load team chat: ${errorMessage(channelsQuery.error)}`}
                action={
                  <Button size="sm" variant="outline" onClick={() => void channelsQuery.refetch()}>
                    Try again
                  </Button>
                }
              />
            </div>
          )}

          {searchTerm.length >= 2 && (
            <div className="border-b border-border/60 bg-muted/20 p-2">
              <p className="px-1.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                Message matches
              </p>
              {searchQuery.isLoading && (
                <p className="px-1.5 py-2 text-xs text-muted-foreground">Searching messages…</p>
              )}
              {!searchQuery.isLoading && searchHits.length === 0 && (
                <p className="px-1.5 py-2 text-xs text-muted-foreground">No message matches.</p>
              )}
              <div className="space-y-1">
                {searchHits.slice(0, 8).map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => openSearchHit(hit)}
                    className="w-full rounded-[10px] px-2 py-1.5 text-left transition-colors hover:bg-accent/50"
                  >
                    <p className="truncate text-[11.5px] font-medium text-foreground">
                      {hit.senderName} ·{" "}
                      {hit.channelType === "dm" ? "Direct message" : hit.channelName}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{hit.body}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!channelsQuery.isLoading &&
            !channelsQuery.isError &&
            filteredChannels.length === 0 && (
              <div className="p-4">
                <Empty
                  text={
                    searchTerm
                      ? "No channels match this search."
                      : "No channels yet. Create a channel or start a direct message."
                  }
                  action={
                    !searchTerm ? (
                      <Button size="sm" onClick={() => setNewChannelOpen(true)}>
                        <Plus className="h-3.5 w-3.5" /> New channel
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            )}

          <ul className="divide-y divide-border/60">
            {filteredChannels.map((channel) => {
              const title = channelTitle(channel);
              const isActive = channel.id === activeId;
              return (
                <li key={channel.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(channel.id);
                      setMobileChatOpen(true);
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-accent/40",
                      isActive && "bg-primary/[0.06] shadow-[inset_3px_0_0_0_var(--primary)]",
                    )}
                  >
                    {channel.isDirect ? (
                      <Avatar name={title} size={36} tone={isActive ? "violet" : "blue"} />
                    ) : (
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-full",
                          channel.isPrivate
                            ? "bg-warning-soft text-warning"
                            : "bg-info-soft text-primary",
                        )}
                      >
                        {channel.isPrivate ? (
                          <Lock className="h-4 w-4" />
                        ) : (
                          <Hash className="h-4 w-4" />
                        )}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {title}
                        </p>
                        {channel.unreadCount > 0 && (
                          <span className="ml-auto shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                            {channel.unreadCount > 99 ? "99+" : channel.unreadCount}
                          </span>
                        )}
                        {channel.unreadCount === 0 && channel.lastMessageAt && (
                          <span className="ml-auto shrink-0 text-[10.5px] text-muted-foreground">
                            {timeAgo(channel.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                        {channel.lastMessage
                          ? parseFileBody(channel.lastMessage)
                            ? `📎 ${parseFileBody(channel.lastMessage)?.fileName}`
                            : channel.lastMessage
                          : channel.isDirect
                            ? "No messages yet"
                            : channel.description || "No messages yet"}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Pill tone={channel.isDirect ? "violet" : channel.isPrivate ? "orange" : "blue"}>
                          {channel.isDirect ? "DM" : channel.isPrivate ? "Private" : "Channel"}
                        </Pill>
                        {!channel.isDirect && (
                          <span className="text-[10.5px] text-muted-foreground">
                            {channel.memberCount} member{channel.memberCount === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Active conversation */}
      <div
        className={cn(
          "flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
          !showChat && "hidden",
        )}
      >
        {active ? (
          <>
            <div className="flex shrink-0 items-center gap-3 border-b border-border/60 p-3.5">
              {isMobile && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => setMobileChatOpen(false)}
                  aria-label="Back to channels"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              {active.isDirect ? (
                <Avatar name={channelTitle(active)} size={38} tone="violet" />
              ) : (
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-full",
                    active.isPrivate
                      ? "bg-warning-soft text-warning"
                      : "bg-info-soft text-primary",
                  )}
                >
                  {active.isPrivate ? <Lock className="h-4 w-4" /> : <Hash className="h-4 w-4" />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-[14.5px] font-semibold tracking-[-0.02em] text-foreground">
                    {channelTitle(active)}
                  </h2>
                  {active.isPrivate && <Pill tone="orange">Private</Pill>}
                </div>
                <p className="truncate text-[11.5px] text-muted-foreground">
                  {active.isDirect
                    ? "Direct message"
                    : `${active.memberCount} member${active.memberCount === 1 ? "" : "s"}${
                        active.description ? ` · ${active.description}` : ""
                      }`}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFilesOpen(true)}
                title="Shared files"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Files</span>
              </Button>
            </div>

            <div
              ref={scrollRef}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/10 p-4"
            >
              {messagesQuery.isLoading && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Loading messages…
                </p>
              )}
              {messagesQuery.isError && (
                <Empty
                  text={`Could not load messages: ${errorMessage(messagesQuery.error)}`}
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void messagesQuery.refetch()}
                    >
                      Try again
                    </Button>
                  }
                />
              )}
              {messagesQuery.hasNextPage && (
                <div className="flex justify-center pb-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void messagesQuery.fetchNextPage()}
                    disabled={messagesQuery.isFetchingNextPage}
                  >
                    {messagesQuery.isFetchingNextPage ? "Loading older messages…" : "Load earlier messages"}
                  </Button>
                </div>
              )}
              {!messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0 && (
                <div className="grid h-full place-items-center py-8 text-center">
                  <div className="max-w-xs">
                    <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <p className="mt-2 text-[13px] font-semibold text-foreground">
                      No messages yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Write the first message to start the conversation.
                    </p>
                  </div>
                </div>
              )}
              {messages.map((message, index) => {
                const previous = index > 0 ? messages[index - 1]! : null;
                const showDay = !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt);
                const mine = message.senderId === myId;
                const file = parseFileBody(message.body);
                return (
                  <div key={message.id} className="space-y-3">
                    {showDay && (
                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-border/70" />
                        <span className="rounded-full border border-border/70 bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {dayLabel(message.createdAt)}
                        </span>
                        <div className="h-px flex-1 bg-border/70" />
                      </div>
                    )}
                    <div className={cn("group flex gap-2.5", mine ? "justify-end" : "justify-start")}>
                      {!mine && (
                        <Avatar name={message.senderName || "?"} size={32} tone="blue" />
                      )}
                      <div className={cn("max-w-[82%] min-w-0", mine && "flex flex-col items-end")}>
                        <div
                          className={cn(
                            "rounded-[14px] border px-3.5 py-2.5 text-[13px] leading-relaxed shadow-[0_1px_1px_rgba(0,0,0,0.03)]",
                            mine
                              ? "border-primary/15 bg-primary/[0.08] text-foreground"
                              : "border-border/70 bg-card text-foreground",
                          )}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11.5px] font-semibold text-foreground/80">
                              {mine ? "You" : message.senderName || "Team member"}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(message.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          {message.replyToBody && (
                            <div className="mt-1.5 rounded-[8px] border-l-2 border-primary/50 bg-muted/40 px-2 py-1 text-[11px] text-muted-foreground">
                              <span className="line-clamp-2 break-words">{message.replyToBody}</span>
                            </div>
                          )}

                          {file ? (
                            <div className="mt-2 flex items-center gap-2 rounded-[10px] border border-border/70 bg-muted/30 p-2">
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-card text-primary">
                                <FileText className="h-4 w-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[12px] font-semibold text-foreground">
                                  {file.fileName}
                                </p>
                                <p className="text-[10.5px] text-muted-foreground">
                                  {formatBytes(file.size)} · {file.mimeType}
                                </p>
                              </div>
                              {file.attachmentId && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2"
                                  onClick={() => {
                                    void api
                                      .download(`/uploads/${file.attachmentId}`, file.fileName)
                                      .catch((error: unknown) => toast.error(errorMessage(error)));
                                  }}
                                  title="Download file"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          ) : (
                            <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
                          )}

                          {message.reactions.length > 0 && (
                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              {message.reactions.map((reaction) => (
                                <button
                                  key={reaction.emoji}
                                  type="button"
                                  onClick={() =>
                                    activeId &&
                                    toggleReaction.mutate({
                                      channelId: activeId,
                                      messageId: message.id,
                                      emoji: reaction.emoji,
                                    })
                                  }
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] transition-colors",
                                    reaction.mine
                                      ? "border-primary/40 bg-primary/10 text-primary"
                                      : "border-border/70 bg-card text-muted-foreground hover:bg-accent/50",
                                  )}
                                  title={reaction.mine ? "Remove your reaction" : "React with this"}
                                >
                                  <span>{reaction.emoji}</span>
                                  <span>{reaction.count}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-1 flex items-center gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => setReplyTo(message)}
                            className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10.5px] text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="Reply to this message"
                          >
                            <CornerUpLeft className="h-3 w-3" /> Reply
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReactionOpenId((current) =>
                                current === message.id ? null : message.id,
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10.5px] text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="Add reaction"
                          >
                            <Smile className="h-3 w-3" /> React
                          </button>
                        </div>
                        {reactionOpenId === message.id && activeId && (
                          <div className="mt-1 flex items-center gap-1 rounded-full border border-border/70 bg-card px-1.5 py-1 shadow-sm">
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() =>
                                  toggleReaction.mutate({
                                    channelId: activeId,
                                    messageId: message.id,
                                    emoji,
                                  })
                                }
                                className="grid h-6 w-6 place-items-center rounded-full text-[13px] hover:bg-accent"
                                title={`React ${emoji}`}
                              >
                                {emoji}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setReactionOpenId(null)}
                              className="ml-0.5 grid h-6 w-6 place-items-center rounded-full text-muted-foreground hover:bg-accent"
                              aria-label="Close reactions"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="shrink-0 border-t border-border/60 p-3">
              {replyTo && (
                <div className="mb-2 flex items-start gap-2 rounded-[10px] border border-primary/20 bg-primary/[0.04] px-3 py-2">
                  <CornerUpLeft className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-foreground">
                      Replying to {replyTo.senderId === myId ? "yourself" : replyTo.senderName}
                    </p>
                    <p className="line-clamp-2 break-words text-[11px] text-muted-foreground">
                      {parseFileBody(replyTo.body)?.fileName ?? replyTo.body}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label="Cancel reply"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <textarea
                rows={2}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    submitMessage();
                  }
                }}
                placeholder={`Message ${channelTitle(active)}…`}
                className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void shareFile(file);
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  title="Share a file"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  {uploading ? "Uploading…" : "Attach"}
                </Button>
                <span className="text-[10.5px] text-muted-foreground">
                  Enter to send · Shift+Enter for a new line
                </span>
                <Button
                  size="sm"
                  className="ml-auto"
                  onClick={submitMessage}
                  disabled={sendMessage.isPending || !text.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendMessage.isPending ? "Sending…" : "Send"}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="grid h-full min-h-[420px] place-items-center p-8 text-center">
            <div className="max-w-xs">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                <MessageSquare className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                Select a channel or DM
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Pick a team conversation on the left, or create a new channel or direct message.
              </p>
            </div>
          </div>
        )}
      </div>

      <NewChannelDialog
        open={newChannelOpen}
        onOpenChange={setNewChannelOpen}
        members={members.filter((member) => member.id !== myId)}
        pending={createChannel.isPending}
        onCreate={(input) => createChannel.mutate(input)}
      />

      <NewDmDialog
        open={newDmOpen}
        onOpenChange={setNewDmOpen}
        members={members.filter((member) => member.id !== myId)}
        pending={openDm.isPending}
        onPick={(userId) => openDm.mutate(userId)}
      />

      <Dialog open={filesOpen} onOpenChange={setFilesOpen}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Shared files</DialogTitle>
            <DialogDescription>
              Files shared in {active ? channelTitle(active) : "this conversation"}.
            </DialogDescription>
          </DialogHeader>
          {filesQuery.isLoading && (
            <p className="py-6 text-center text-xs text-muted-foreground">Loading files…</p>
          )}
          {filesQuery.isError && (
            <p role="alert" className="text-sm text-destructive">
              Could not load files: {errorMessage(filesQuery.error)}
            </p>
          )}
          {!filesQuery.isLoading && !filesQuery.isError && files.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No files have been shared in this conversation yet.
            </p>
          )}
          <div className="divide-y divide-border/60 rounded-[14px] border border-border/70">
            {files.map((file) => (
              <div key={file.messageId} className="flex items-center gap-3 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    {file.fileName}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {file.senderName} · {formatDateTime(file.createdAt)} · {formatBytes(file.size)}
                  </p>
                </div>
                {file.attachmentId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void api
                        .download(`/uploads/${file.attachmentId}`, file.fileName)
                        .catch((error: unknown) => toast.error(errorMessage(error)));
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NewChannelDialog({
  open,
  onOpenChange,
  members,
  pending,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: ChatMember[];
  pending: boolean;
  onCreate: (input: {
    name: string;
    description: string;
    isPrivate: boolean;
    memberIds: string[];
  }) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [memberSearch, setMemberSearch] = useState("");

  useEffect(() => {
    if (!open) {
      setName("");
      setDescription("");
      setIsPrivate(false);
      setSelected(new Set());
      setMemberSearch("");
    }
  }, [open]);

  const filteredMembers = useMemo(() => {
    const term = memberSearch.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) => member.name.toLowerCase().includes(term));
  }, [members, memberSearch]);

  const submit = () => {
    const trimmed = name.trim();
    if (trimmed.length < 1) {
      toast.error("Enter a channel name.");
      return;
    }
    onCreate({
      name: trimmed,
      description: description.trim(),
      isPrivate,
      memberIds: [...selected],
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New channel</DialogTitle>
          <DialogDescription>
            Create a team channel for a project, department or group. Private channels are
            visible only to the people you add.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
              Channel name <span className="text-destructive">*</span>
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Operations team"
              className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
              Description
            </span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this channel about?"
              className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(event) => setIsPrivate(event.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
            Private channel
          </label>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">
                Add members ({selected.size} selected)
              </span>
            </div>
            <div className="mb-2">
              <SearchBox
                placeholder="Search teammates…"
                value={memberSearch}
                onChange={setMemberSearch}
              />
            </div>
            <div className="max-h-52 divide-y divide-border/60 overflow-y-auto rounded-[12px] border border-border/70">
              {filteredMembers.length === 0 && (
                <p className="p-4 text-center text-xs text-muted-foreground">
                  No teammates found.
                </p>
              )}
              {filteredMembers.map((member) => (
                <label
                  key={member.id}
                  className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-accent/40"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(member.id)}
                    onChange={(event) =>
                      setSelected((current) => {
                        const next = new Set(current);
                        if (event.target.checked) next.add(member.id);
                        else next.delete(member.id);
                        return next;
                      })
                    }
                    className="h-4 w-4 accent-primary"
                  />
                  <Avatar name={member.name || "?"} size={28} tone="blue" />
                  <span className="truncate text-[13px] text-foreground">{member.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={pending || !name.trim()}>
            {pending ? "Creating…" : "Create channel"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewDmDialog({
  open,
  onOpenChange,
  members,
  pending,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: ChatMember[];
  pending: boolean;
  onPick: (userId: string) => void;
}) {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) => member.name.toLowerCase().includes(term));
  }, [members, search]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New direct message</DialogTitle>
          <DialogDescription>
            Start a private one-to-one conversation with a member of your workspace.
          </DialogDescription>
        </DialogHeader>
        <SearchBox placeholder="Search teammates…" value={search} onChange={setSearch} />
        <div className="mt-3 max-h-72 divide-y divide-border/60 overflow-y-auto rounded-[12px] border border-border/70">
          {filteredMembers.length === 0 && (
            <p className="p-4 text-center text-xs text-muted-foreground">No teammates found.</p>
          )}
          {filteredMembers.map((member) => (
            <button
              key={member.id}
              type="button"
              disabled={pending}
              onClick={() => onPick(member.id)}
              className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-accent/40 disabled:opacity-60"
            >
              <Avatar name={member.name || "?"} size={34} tone="violet" />
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
                {member.name}
              </span>
              <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
