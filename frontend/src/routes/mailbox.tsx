import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Inbox,
  Mail,
  MailOpen,
  Plus,
  RefreshCw,
  Reply,
  RotateCcw,
  Send,
  Star,
  Trash2,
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  Empty,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  meta,
  type ProCol,
} from "@/components/crm/kit";
import { useIsMobile } from "@/hooks/use-mobile";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import {
  useConversation,
  useConversations,
  useMailboxSend,
  useMe,
  useSendMessage,
  useUpdateConversation,
} from "@/lib/api/hooks";
import type { ConversationSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/mailbox")({
  head: () =>
    meta(
      "Email Mailbox",
      "Read inbound email, reply in-thread, compose new mail, manage drafts and track delivery in the outbox.",
    ),
  component: Mailbox,
});

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type MailTab = "Inbox" | "Sent" | "Drafts" | "Starred" | "Archive" | "Outbox" | "Settings";
type MailFilter = "All emails" | "Unread" | "Needs reply";
const MAIL_FILTERS: readonly MailFilter[] = ["All emails", "Unread", "Needs reply"];

type OutboxItem = {
  id: string;
  to: string;
  subject: string;
  body: string;
  template?: string | null;
  status: "queued" | "sent" | "failed";
  error?: string | null;
  providerRef?: string | null;
  userId?: string | null;
  relatedModule?: string | null;
  relatedReference?: string;
  createdAt: string;
  sentAt?: string | null;
};

type OutboxStats = { queued: number; sent: number; failed: number; total: number };
type OutboxPage = { items: OutboxItem[]; total: number; page: number; pageSize: number; pages: number };

type EmailTemplate = { name: string; subject: string; body: string; category: string };

type EmailDraft = {
  id: string | number;
  to: string;
  subject: string;
  body: string;
  template?: string;
  updatedAt?: string;
};

type ReadRow = { id: string | number; conversationId: string; lastMessageAt: string };
type StarRow = { id: string | number; conversationId: string };

type ComposeFields = {
  id: string | number | undefined;
  to: string;
  subject: string;
  body: string;
  template: string;
};

const EMPTY_COMPOSE: ComposeFields = { id: undefined, to: "", subject: "", body: "", template: "" };

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function isResolved(status: string): boolean {
  return /resolved|closed/i.test(status);
}

function isBlocked(status: string): boolean {
  return /blocked/i.test(status);
}

function isArchived(status: string): boolean {
  return /archived/i.test(status);
}

function readDelivery(result: unknown): string | null {
  if (typeof result !== "object" || result === null || !("delivery" in result)) return null;
  const value = (result as { delivery?: unknown }).delivery;
  return typeof value === "string" ? value : null;
}

function deliveryTone(status: string): "green" | "orange" | "red" | "gray" {
  if (status === "sent") return "green";
  if (status === "queued") return "orange";
  if (status === "failed") return "red";
  return "gray";
}

/* ------------------------------------------------------------------ */
/* Main component                                                     */
/* ------------------------------------------------------------------ */

function Mailbox() {
  const isMobile = useIsMobile();
  const qc = useQueryClient();
  const meQuery = useMe();

  const conversationsQuery = useConversations({ channel: "Email", pageSize: 500 });
  const sendNewEmail = useMailboxSend();
  const sendReply = useSendMessage();
  const updateConversation = useUpdateConversation();

  const [tab, setTab] = useState<MailTab>("Inbox");
  const [search, setSearch] = useState("");
  const [mailFilter, setMailFilter] = useState<MailFilter>("All emails");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeSeed, setComposeSeed] = useState<ComposeFields>({ ...EMPTY_COMPOSE });
  const [outboxSelected, setOutboxSelected] = useState<OutboxItem | null>(null);

  const [outboxPage, setOutboxPage] = useState(1);
  const [outboxSearch, setOutboxSearch] = useState("");
  const [outboxStatus, setOutboxStatus] = useState("");
  const markedRef = useRef("");

  /* ---- Mailbox data ---- */
  const readsQuery = useQuery({
    queryKey: ["mailbox", "reads"],
    queryFn: () => api.get<ReadRow[] | null>("/mailbox/reads"),
  });
  const starredQuery = useQuery({
    queryKey: ["mailbox", "starred"],
    queryFn: () => api.get<StarRow[] | null>("/mailbox/starred"),
  });
  const draftsQuery = useQuery({
    queryKey: ["mailbox", "drafts"],
    queryFn: async () => {
      const rows = await api.get<EmailDraft[] | null>("/mailbox/drafts");
      return Array.isArray(rows) ? rows : [];
    },
  });
  const templatesQuery = useQuery({
    queryKey: ["mailbox", "templates"],
    queryFn: () => api.get<{ templates: EmailTemplate[] }>("/mailbox/templates"),
  });
  const outboxStatsQuery = useQuery({
    queryKey: ["mailbox", "outbox-stats"],
    queryFn: () => api.get<OutboxStats>("/mailbox/outbox/stats"),
    refetchInterval: 15_000,
  });
  const smtpQuery = useQuery({
    queryKey: ["mailbox", "smtp"],
    queryFn: () => api.get<{ email?: { configured?: boolean } }>("/channels"),
    enabled: tab === "Settings",
  });

  const outboxStatusForTab = tab === "Sent" ? "sent" : outboxStatus || undefined;
  const outboxQuery = useQuery({
    queryKey: ["mailbox", "outbox", tab === "Sent" ? "sent" : "all", outboxPage, outboxSearch, outboxStatus],
    queryFn: () =>
      api.get<OutboxPage>("/mailbox/outbox", {
        query: {
          page: outboxPage,
          pageSize: 25,
          ...(outboxStatusForTab ? { status: outboxStatusForTab } : {}),
          ...(outboxSearch.trim() ? { search: outboxSearch.trim() } : {}),
        },
      }),
    enabled: tab === "Outbox" || tab === "Sent",
    refetchInterval: 15_000,
  });

  /* ---- Mutations ---- */
  const markRead = useMutation({
    mutationFn: (input: { rowId?: string | number; conversationId: string; lastMessageAt: string }) => {
      const payload = { conversationId: input.conversationId, lastMessageAt: input.lastMessageAt };
      return input.rowId !== undefined
        ? api.patch(`/mailbox/reads/${input.rowId}`, payload)
        : api.post("/mailbox/reads", payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mailbox", "reads"] });
    },
    onError: () => {
      markedRef.current = "";
    },
  });

  const toggleStar = useMutation({
    mutationFn: (input: { conversationId: string; row?: StarRow; nextRows: StarRow[] }) =>
      input.row
        ? api.put("/mailbox/starred", { value: input.nextRows })
        : api.post("/mailbox/starred", { conversationId: input.conversationId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mailbox", "starred"] });
    },
  });

  const deleteConversation = useMutation({
    mutationFn: (id: string) => api.delete(`/conversations/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const saveDraft = useMutation({
    mutationFn: (input: EmailDraft) => {
      const payload = {
        to: input.to.trim(),
        subject: input.subject.trim(),
        body: input.body,
        ...(input.template ? { template: input.template } : {}),
        updatedAt: new Date().toISOString(),
      };
      return input.id !== undefined && input.id !== ""
        ? api.patch(`/mailbox/drafts/${input.id}`, payload)
        : api.post("/mailbox/drafts", payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mailbox", "drafts"] });
    },
  });

  const deleteDraft = useMutation({
    // The generic dataset delete needs the "delete" action; rewriting the list
    // works with normal inbox edit permission.
    mutationFn: (nextRows: EmailDraft[]) => api.put("/mailbox/drafts", { value: nextRows }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mailbox", "drafts"] });
    },
  });

  const retryOutbox = useMutation({
    mutationFn: (id: string) => api.post(`/mailbox/outbox/${id}/retry`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mailbox"] });
    },
  });

  const deleteOutbox = useMutation({
    mutationFn: (id: string) => api.delete(`/mailbox/outbox/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mailbox"] });
    },
  });

  /* ---- Derived mailbox data ---- */
  const conversations = useMemo(
    () => conversationsQuery.data?.items ?? [],
    [conversationsQuery.data],
  );
  const reads = useMemo(
    () => (Array.isArray(readsQuery.data) ? readsQuery.data : []),
    [readsQuery.data],
  );
  const starred = useMemo(
    () => (Array.isArray(starredQuery.data) ? starredQuery.data : []),
    [starredQuery.data],
  );
  const drafts = draftsQuery.data ?? [];
  const templates = templatesQuery.data?.templates ?? [];
  const outboxStats = outboxStatsQuery.data ?? { queued: 0, sent: 0, failed: 0, total: 0 };

  const readByConversation = useMemo(() => {
    const map = new Map<string, ReadRow>();
    for (const row of reads) map.set(row.conversationId, row);
    return map;
  }, [reads]);

  const starredByConversation = useMemo(() => {
    const map = new Map<string, StarRow>();
    for (const row of starred) map.set(row.conversationId, row);
    return map;
  }, [starred]);

  const unreadOf = (conversation: ConversationSummary): boolean => {
    if (isResolved(conversation.status)) return false;
    const read = readByConversation.get(conversation.id);
    if (!read) return conversation.lastDirection === "in";
    return new Date(conversation.lastMessageAt).getTime() > new Date(read.lastMessageAt).getTime();
  };

  const activeConversations = conversations.filter((item) => !isArchived(item.status));
  const archivedConversations = conversations.filter((item) => isArchived(item.status));
  const starredConversations = conversations.filter((item) => starredByConversation.has(item.id));
  const unreadCount = activeConversations.filter(unreadOf).length;

  const selectedConversation =
    conversations.find((item) => item.id === selectedId) ?? null;
  const selectedDetail = useConversation(selectedConversation?.id);

  /* ---- Mark the open email read (persisted per workspace) ---- */
  useEffect(() => {
    if (!selectedConversation) return;
    const row = readByConversation.get(selectedConversation.id);
    if (row && row.lastMessageAt >= selectedConversation.lastMessageAt) return;
    const key = `${selectedConversation.id}:${selectedConversation.lastMessageAt}`;
    if (markedRef.current === key) return;
    markedRef.current = key;
    markRead.mutate({
      ...(row ? { rowId: row.id } : {}),
      conversationId: selectedConversation.id,
      lastMessageAt: selectedConversation.lastMessageAt,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConversation?.id, selectedConversation?.lastMessageAt, readByConversation]);

  useEffect(() => {
    setReplyText("");
  }, [selectedConversation?.id]);

  useEffect(() => {
    setOutboxPage(1);
    setOutboxSearch("");
    setOutboxStatus("");
  }, [tab]);

  const visibleConversations = useMemo(() => {
    const source =
      tab === "Archive"
        ? archivedConversations
        : tab === "Starred"
          ? starredConversations
          : activeConversations;
    const term = search.trim().toLowerCase();
    return [...source]
      .filter((conversation) => {
        if (mailFilter === "Unread" && !unreadOf(conversation)) return false;
        if (
          mailFilter === "Needs reply" &&
          !(
            conversation.lastDirection === "in" &&
            !isResolved(conversation.status) &&
            !isBlocked(conversation.status)
          )
        ) {
          return false;
        }
        if (!term) return true;
        const hay = [
          conversation.contactName,
          conversation.contactEmail,
          conversation.contactPhone,
          conversation.subject,
          conversation.preview,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(term);
      })
      .sort(
        (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, search, mailFilter, conversations, starred, reads]);

  const tabs: Array<{ key: MailTab; label: string }> = [
    { key: "Inbox", label: `Inbox (${activeConversations.length})` },
    { key: "Sent", label: `Sent (${outboxStats.sent})` },
    { key: "Drafts", label: `Drafts (${drafts.length})` },
    { key: "Starred", label: `Starred (${starredConversations.length})` },
    { key: "Archive", label: `Archive (${archivedConversations.length})` },
    { key: "Outbox", label: `Outbox (${outboxStats.queued + outboxStats.failed})` },
    { key: "Settings", label: "Settings" },
  ];

  /* ---- Actions ---- */
  const refreshAll = () => {
    void conversationsQuery.refetch();
    void outboxStatsQuery.refetch();
    void qc.invalidateQueries({ queryKey: ["mailbox"] });
  };

  const handleToggleStar = (conversation: ConversationSummary) => {
    const row = starredByConversation.get(conversation.id);
    toggleStar.mutate(
      {
        conversationId: conversation.id,
        ...(row ? { row } : {}),
        nextRows: starred.filter((item) => item.conversationId !== conversation.id),
      },
      {
        onSuccess: () =>
          toast.success(row ? "Removed from starred" : "Added to starred"),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const setArchived = async (conversation: ConversationSummary, archived: boolean) => {
    try {
      await updateConversation.mutateAsync({
        id: conversation.id,
        input: { status: archived ? "Archived" : "Open" },
      });
      toast.success(archived ? "Email archived" : "Moved back to Inbox");
      if (selectedId === conversation.id) setSelectedId(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleDeleteConversation = async (conversation: ConversationSummary) => {
    if (!window.confirm(`Delete the email thread "${conversation.subject || conversation.contactName}"?`)) {
      return;
    }
    try {
      await deleteConversation.mutateAsync(conversation.id);
      if (selectedId === conversation.id) setSelectedId(null);
      toast.success("Email thread deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const submitReply = async () => {
    if (!selectedConversation) return;
    const body = replyText.trim();
    if (!body) return;
    try {
      const result = await sendReply.mutateAsync({
        conversationId: selectedConversation.id,
        body,
        channel: "Email",
        direction: "out",
      });
      setReplyText("");
      void selectedDetail.refetch();
      void qc.invalidateQueries({ queryKey: ["mailbox"] });
      const delivery = readDelivery(result);
      if (delivery === "sent") toast.success("Reply sent");
      else if (delivery === "queued") toast.info("Reply queued — connect SMTP to deliver");
      else if (delivery === "failed") toast.error("Reply saved, but delivery failed");
      else toast.info("Reply saved to the thread");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleReplyKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void submitReply();
    }
  };

  const openCompose = (seed?: { to?: string; subject?: string; body?: string; template?: string }) => {
    setComposeSeed({
      id: undefined,
      to: seed?.to ?? "",
      subject: seed?.subject ?? "",
      body: seed?.body ?? "",
      template: seed?.template ?? "",
    });
    setComposeOpen(true);
  };

  const openDraft = (draft: EmailDraft) => {
    setComposeSeed({
      id: draft.id,
      to: draft.to,
      subject: draft.subject,
      body: draft.body,
      template: draft.template ?? "",
    });
    setComposeOpen(true);
  };

  const handleSaveDraft = async (draft: {
    id?: string | number;
    to: string;
    subject: string;
    body: string;
    template?: string;
  }) => {
    if (!draft.to.trim() && !draft.subject.trim() && !draft.body.trim()) {
      toast.error("Write something before saving a draft.");
      return;
    }
    try {
      await saveDraft.mutateAsync({
        id: draft.id ?? "",
        to: draft.to,
        subject: draft.subject,
        body: draft.body,
        ...(draft.template ? { template: draft.template } : {}),
      });
      setComposeOpen(false);
      toast.success("Draft saved");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const sendComposed = async (draft: {
    id?: string | number;
    to: string;
    subject: string;
    body: string;
    template?: string;
  }) => {
    const to = draft.to.trim();
    const subject = draft.subject.trim();
    if (!to.includes("@")) {
      toast.error("Enter a valid recipient email address.");
      return;
    }
    if (!subject) {
      toast.error("Add a subject before sending.");
      return;
    }
    if (!draft.body.trim()) {
      toast.error("Write the message before sending.");
      return;
    }
    try {
      const result = await sendNewEmail.mutateAsync({
        to,
        subject,
        body: draft.body,
        ...(draft.template ? { template: draft.template } : {}),
      });
      if (draft.id !== undefined && draft.id !== "") {
        await deleteDraft
          .mutateAsync(drafts.filter((item) => String(item.id) !== String(draft.id)))
          .catch(() => undefined);
      }
      void qc.invalidateQueries({ queryKey: ["mailbox"] });
      setComposeOpen(false);
      if (result.status === "queued") {
        toast.info(`Email queued for ${to} — connect SMTP to deliver`);
      } else if (result.status === "failed") {
        toast.error(`Email to ${to} failed — check the Outbox`);
      } else {
        toast.success(`Email sent to ${to}`);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const sendDraftNow = async (draft: EmailDraft) => {
    await sendComposed({
      id: draft.id,
      to: draft.to,
      subject: draft.subject,
      body: draft.body,
      ...(draft.template ? { template: draft.template } : {}),
    });
  };

  const removeDraft = async (id: string | number) => {
    if (!window.confirm("Delete this draft?")) return;
    try {
      await deleteDraft.mutateAsync(drafts.filter((item) => String(item.id) !== String(id)));
      toast.success("Draft deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const retryOutboxEmail = async (id: string) => {
    try {
      const result = (await retryOutbox.mutateAsync(id)) as { status?: string };
      toast.success(result.status === "sent" ? "Email sent" : "Email re-queued");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeOutboxEmail = async (id: string) => {
    if (!window.confirm("Delete this email from the outbox?")) return;
    try {
      await deleteOutbox.mutateAsync(id);
      if (outboxSelected?.id === id) setOutboxSelected(null);
      toast.success("Outbox email deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const testSmtp = async () => {
    const address = meQuery.data?.user?.email;
    if (!address) {
      toast.error("Your account email is not available for the test message");
      return;
    }
    try {
      const result = await api.post<{ status?: string; queued?: boolean }>("/mailbox/test", {});
      if (result.queued || result.status === "queued") {
        toast.info(`Test email queued for ${address}; delivery is not yet confirmed.`);
      } else if (result.status === "failed") {
        toast.error("Test email failed — check SMTP settings");
      } else {
        toast.success(`Test email sent to ${address}`);
      }
      void qc.invalidateQueries({ queryKey: ["mailbox"] });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- Table columns ---- */
  const outboxCols: ProCol<OutboxItem>[] = [
    {
      key: "to",
      label: "To",
      render: (item) => <span className="font-medium text-foreground">{item.to}</span>,
      sortValue: (item) => item.to,
    },
    {
      key: "subject",
      label: "Subject",
      render: (item) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{item.subject || "(no subject)"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {item.body.replace(/\s+/g, " ").slice(0, 90) || "—"}
          </p>
        </div>
      ),
      sortValue: (item) => item.subject,
    },
    {
      key: "status",
      label: "Status",
      render: (item) => (
        <StatusPill v={item.status.charAt(0).toUpperCase() + item.status.slice(1)} />
      ),
      sortValue: (item) => item.status,
    },
    {
      key: "date",
      label: tab === "Sent" ? "Sent" : "Created",
      render: (item) => (
        <div className="min-w-[130px]">
          <p className="text-[12.5px] text-foreground">
            {formatDateTime(item.sentAt ?? item.createdAt)}
          </p>
          <p className="text-[11px] text-muted-foreground">{timeAgo(item.sentAt ?? item.createdAt)}</p>
        </div>
      ),
      sortValue: (item) => item.sentAt ?? item.createdAt,
    },
    ...(tab === "Outbox"
      ? [
          {
            key: "actions",
            label: "",
            render: (item: OutboxItem) => (
              <div className="flex items-center gap-1">
                {item.status !== "sent" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(event) => {
                      event.stopPropagation();
                      void retryOutboxEmail(item.id);
                    }}
                    disabled={retryOutbox.isPending}
                    title="Retry delivery"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                )}
                {item.status !== "sent" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(event) => {
                      event.stopPropagation();
                      void removeOutboxEmail(item.id);
                    }}
                    disabled={deleteOutbox.isPending}
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ),
            sortValue: () => "",
          },
        ]
      : []),
  ];

  const draftCols: ProCol<EmailDraft>[] = [
    {
      key: "to",
      label: "To",
      render: (draft) => <span className="font-medium text-foreground">{draft.to || "—"}</span>,
      sortValue: (draft) => draft.to,
    },
    {
      key: "subject",
      label: "Subject",
      render: (draft) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{draft.subject || "(no subject)"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {draft.body.replace(/\s+/g, " ").slice(0, 90) || "—"}
          </p>
        </div>
      ),
      sortValue: (draft) => draft.subject,
    },
    {
      key: "updated",
      label: "Updated",
      render: (draft) => (
        <span className="text-xs text-muted-foreground">
          {draft.updatedAt ? formatDateTime(draft.updatedAt) : "—"}
        </span>
      ),
      sortValue: (draft) => draft.updatedAt ?? "",
    },
    {
      key: "actions",
      label: "",
      render: (draft) => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              openDraft(draft);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              void sendDraftNow(draft);
            }}
            disabled={sendNewEmail.isPending}
          >
            <Send className="h-3.5 w-3.5" /> Send
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              void removeDraft(draft.id);
            }}
            disabled={deleteDraft.isPending}
            title="Delete draft"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
      sortValue: () => "",
    },
  ];

  /* ---- Conversation list + reader ---- */
  const conversationList = (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:h-full">
      <div className="shrink-0 space-y-2.5 border-b border-border/60 p-3">
        <SearchBox
          placeholder="Search sender, subject or preview…"
          value={search}
          onChange={setSearch}
        />
        <NativeSelect
          value={mailFilter}
          onChange={(value) => setMailFilter(value as MailFilter)}
          options={[...MAIL_FILTERS]}
          className="w-full"
        />
      </div>
      <div className="max-h-[62vh] min-h-0 flex-1 overflow-y-auto lg:max-h-none">
        {conversationsQuery.isLoading && (
          <p className="p-6 text-center text-xs text-muted-foreground">Loading emails…</p>
        )}
        {conversationsQuery.isError && (
          <div className="p-4">
            <Empty
              text={`Could not load inbox: ${errorMessage(conversationsQuery.error)}`}
              action={
                <Button size="sm" variant="outline" onClick={() => void conversationsQuery.refetch()}>
                  Try again
                </Button>
              }
            />
          </div>
        )}
        {!conversationsQuery.isLoading &&
          !conversationsQuery.isError &&
          visibleConversations.length === 0 && (
            <div className="p-4">
              <Empty
                text={
                  search.trim()
                    ? "No emails match this search."
                    : tab === "Starred"
                      ? "No starred emails yet."
                      : tab === "Archive"
                        ? "No archived emails."
                        : "No emails in this folder yet."
                }
                action={
                  tab === "Inbox" ? (
                    <Button size="sm" onClick={() => openCompose()}>
                      <Plus className="h-3.5 w-3.5" /> Compose email
                    </Button>
                  ) : undefined
                }
              />
            </div>
          )}
        <ul className="divide-y divide-border/60">
          {visibleConversations.map((conversation) => {
            const unread = unreadOf(conversation);
            const isStarred = starredByConversation.has(conversation.id);
            const isActive = conversation.id === selectedId;
            return (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(conversation.id)}
                  className={cn(
                    "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-accent/40",
                    isActive && "bg-primary/[0.06] shadow-[inset_3px_0_0_0_var(--primary)]",
                  )}
                >
                  <Avatar
                    name={conversation.contactName || conversation.contactEmail || "?"}
                    size={36}
                    tone={unread ? "blue" : "gray"}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p
                        className={cn(
                          "truncate text-[13px] text-foreground",
                          unread ? "font-semibold" : "font-medium",
                        )}
                      >
                        {conversation.contactName || conversation.contactEmail || "Unknown sender"}
                      </p>
                      <span className="ml-auto shrink-0 text-[10.5px] text-muted-foreground">
                        {timeAgo(conversation.lastMessageAt)}
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-0.5 truncate text-[12px] text-foreground/90",
                        unread && "font-semibold",
                      )}
                    >
                      {conversation.subject || "(no subject)"}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                      {conversation.preview || "No message preview"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {unread && <Pill tone="orange">Unread</Pill>}
                      {isStarred && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] text-warning">
                          <Star className="h-3 w-3 fill-warning text-warning" /> Starred
                        </span>
                      )}
                      {isBlocked(conversation.status) && <Pill tone="red">Blocked</Pill>}
                      {isResolved(conversation.status) && (
                        <StatusPill v={conversation.status} />
                      )}
                      {isArchived(conversation.status) && (
                        <Pill tone="gray">Archived</Pill>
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
  );

  const reader =
    selectedConversation && selectedDetail ? (
      <MailReader
        key={selectedConversation.id}
        conversation={selectedConversation}
        detail={selectedDetail.data}
        detailLoading={selectedDetail.isLoading}
        detailError={selectedDetail.error}
        starred={starredByConversation.has(selectedConversation.id)}
        replyText={replyText}
        setReplyText={setReplyText}
        sending={sendReply.isPending}
        onReply={submitReply}
        onReplyKeyDown={handleReplyKeyDown}
        onToggleStar={() => handleToggleStar(selectedConversation)}
        onArchive={() => void setArchived(selectedConversation, !isArchived(selectedConversation.status))}
        onDelete={() => void handleDeleteConversation(selectedConversation)}
        onOpenCompose={() =>
          openCompose({
            to: selectedConversation.contactEmail,
            subject: selectedConversation.subject,
          })
        }
        onRefetch={() => void selectedDetail.refetch()}
        starBusy={toggleStar.isPending}
        actionBusy={updateConversation.isPending || deleteConversation.isPending}
      />
    ) : (
      <div className="hidden min-h-[560px] place-items-center rounded-[20px] border border-dashed border-border bg-card/60 p-8 text-center lg:grid lg:h-full">
        <div className="max-w-xs">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <Mail className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">Select an email</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Pick a thread to read the conversation, reply in-thread, star it or move it to the
            archive.
          </p>
        </div>
      </div>
    );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Email Mailbox"
        subtitle={`${activeConversations.length} in inbox · ${unreadCount} unread · ${outboxStats.sent} sent · ${drafts.length} drafts · ${outboxStats.queued} queued · ${outboxStats.failed} failed`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={refreshAll} title="Refresh mailbox">
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  (conversationsQuery.isFetching || outboxStatsQuery.isFetching) && "animate-spin",
                )}
              />
              <span className="hidden sm:inline">Sync</span>
            </Button>
            <Button size="sm" onClick={() => openCompose()}>
              <Plus className="h-4 w-4" /> Compose
            </Button>
          </>
        }
      />

      <Stats>
        <Stat
          label="Inbox"
          value={activeConversations.length}
          sub="Active email threads"
          icon={<Inbox className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Unread"
          value={unreadCount}
          sub="Needs attention"
          icon={<Mail className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Sent"
          value={outboxStats.sent}
          sub="Delivered emails"
          icon={<Send className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Drafts"
          value={drafts.length}
          sub="Saved across your team"
          icon={<MailOpen className="h-5 w-5" />}
          tone="violet"
        />
      </Stats>

      <TabBar
        tabs={tabs.map((item) => item.label)}
        value={tabs.find((item) => item.key === tab)?.label ?? tabs[0]!.label}
        onChange={(value) => {
          const picked = tabs.find((item) => item.label === value);
          if (picked) setTab(picked.key);
        }}
      />

      {/* Inbox / Starred / Archive: split list + reader */}
      {(tab === "Inbox" || tab === "Starred" || tab === "Archive") && (
        <>
          <div className="grid gap-4 lg:h-[calc(100vh-310px)] lg:min-h-[540px] lg:grid-cols-[minmax(320px,390px)_minmax(0,1fr)]">
            <div className="flex min-h-0 flex-col lg:h-full">{conversationList}</div>
            <div className="hidden min-h-0 lg:block lg:h-full">{reader}</div>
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
                className="flex w-full max-w-none flex-col gap-0 overflow-y-auto p-0 sm:max-w-[680px]"
              >
                <SheetTitle className="sr-only">
                  Email from {selectedConversation.contactName}
                </SheetTitle>
                {reader}
              </SheetContent>
            </Sheet>
          )}
        </>
      )}

      {/* Sent + Outbox tables */}
      {(tab === "Sent" || tab === "Outbox") && (
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/50 p-3">
            <div className="flex flex-wrap items-center gap-2">
              {tab === "Outbox" && (
                <NativeSelect
                  options={["", "queued", "sent", "failed"]}
                  value={outboxStatus}
                  onChange={(value) => {
                    setOutboxStatus(value);
                    setOutboxPage(1);
                  }}
                />
              )}
              <div className="min-w-[220px]">
                <SearchBox
                  placeholder={`Search ${tab === "Sent" ? "sent emails" : "outbox"}…`}
                  value={outboxSearch}
                  onChange={(value) => {
                    setOutboxSearch(value);
                    setOutboxPage(1);
                  }}
                />
              </div>
              {tab === "Outbox" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setOutboxSearch("");
                    setOutboxStatus("");
                    setOutboxPage(1);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </Button>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              Showing {outboxQuery.data?.items.length ?? 0} of{" "}
              {outboxQuery.data?.total ?? 0}
            </span>
          </div>
          {outboxQuery.isError && (
            <div className="p-4">
              <Empty
                text={`Could not load ${tab === "Sent" ? "sent emails" : "outbox"}: ${errorMessage(outboxQuery.error)}`}
                action={
                  <Button size="sm" variant="outline" onClick={() => void outboxQuery.refetch()}>
                    Try again
                  </Button>
                }
              />
            </div>
          )}
          {!outboxQuery.isError && (
            <>
              <DataTablePro<OutboxItem>
                rows={outboxQuery.data?.items ?? []}
                cols={outboxCols}
                getRowId={(item) => item.id}
                selectable={false}
                onRowClick={(item) => setOutboxSelected(item)}
                empty={
                  outboxQuery.isLoading
                    ? "Loading emails…"
                    : tab === "Sent"
                      ? "No sent emails yet."
                      : "No outbox emails."
                }
              />
              {(outboxQuery.data?.pages ?? 1) > 1 && (
                <div className="flex items-center justify-between border-t border-border/70 bg-card p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={outboxPage <= 1 || outboxQuery.isFetching}
                      onClick={() => setOutboxPage((page) => page - 1)}
                    >
                      Prev
                    </Button>
                    <span>
                      Page {outboxPage} of {outboxQuery.data?.pages ?? 1}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={
                        outboxPage >= (outboxQuery.data?.pages ?? 1) || outboxQuery.isFetching
                      }
                      onClick={() => setOutboxPage((page) => page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Drafts */}
      {tab === "Drafts" && (
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <DataTablePro<EmailDraft>
            rows={drafts}
            cols={draftCols}
            getRowId={(draft) => draft.id}
            selectable={false}
            onRowClick={(draft) => openDraft(draft)}
            empty={
              draftsQuery.isLoading
                ? "Loading drafts…"
                : "No drafts yet. Start a new email and save it as a draft."
            }
            toolbar={
              <div className="flex items-center justify-between gap-2 border-b border-border/70 p-3">
                <p className="text-xs text-muted-foreground">
                  Drafts are saved to your workspace and shared with your team.
                </p>
                <Button size="sm" variant="outline" onClick={() => openCompose()}>
                  <Plus className="h-3.5 w-3.5" /> New draft
                </Button>
              </div>
            }
          />
          {draftsQuery.isError && (
            <div className="p-4">
              <p role="alert" className="text-sm text-destructive">
                Could not load drafts: {errorMessage(draftsQuery.error)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Settings */}
      {tab === "Settings" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card title="Email delivery">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[14px] font-semibold text-foreground">
                    SMTP / Gmail / Outlook connection
                  </h3>
                  <Pill tone={smtpQuery.data?.email?.configured ? "green" : "orange"}>
                    {smtpQuery.data?.email?.configured ? "Connected" : "Not configured"}
                  </Pill>
                </div>
                <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">
                  Inbound email arrives through your configured provider webhook. Outbound email
                  uses your SMTP, Gmail API or Microsoft Graph account. Without a provider,
                  messages stay in the Outbox until email is connected.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void testSmtp()}
                  disabled={!smtpQuery.data?.email?.configured || sendNewEmail.isPending}
                >
                  <Send className="h-3.5 w-3.5" /> Send test email
                </Button>
                <a
                  href="/tools"
                  className="inline-flex h-8 items-center rounded-md px-2.5 text-[12.5px] font-medium text-primary hover:underline"
                >
                  Open email setup
                </a>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Queued
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground">{outboxStats.queued}</p>
              </div>
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Sent
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground">{outboxStats.sent}</p>
              </div>
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Failed
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground">{outboxStats.failed}</p>
              </div>
            </div>
            {outboxStats.failed > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-[12.5px] text-destructive">
                  {outboxStats.failed} email{outboxStats.failed === 1 ? "" : "s"} failed to deliver.
                </p>
                <Button size="sm" variant="outline" onClick={() => setTab("Outbox")}>
                  Open Outbox
                </Button>
              </div>
            )}
          </Card>
          <Card title="How mail flows">
            <ul className="space-y-2 text-[12.5px] leading-relaxed text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">Inbound:</span> provider webhook
                creates or continues the email thread in Inbox.
              </li>
              <li>
                <span className="font-medium text-foreground">Reply:</span> replies are sent from
                the thread and recorded on the lead timeline.
              </li>
              <li>
                <span className="font-medium text-foreground">Compose:</span> new email goes
                through the configured account and appears in Sent and Outbox.
              </li>
              <li>
                <span className="font-medium text-foreground">Outbox:</span> queued or failed
                emails can be retried or removed after the connection is fixed.
              </li>
            </ul>
          </Card>
        </div>
      )}

      {/* Outbox item detail sheet */}
      <Sheet
        open={Boolean(outboxSelected)}
        onOpenChange={(open) => {
          if (!open) setOutboxSelected(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {outboxSelected && (
            <>
              <SheetHeader>
                <SheetTitle>{outboxSelected.subject || "(no subject)"}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-3 text-sm">
                <DescriptionList
                  cols={1}
                  items={[
                    { label: "To", value: outboxSelected.to },
                    {
                      label: "Status",
                      value: outboxSelected.status.charAt(0).toUpperCase() + outboxSelected.status.slice(1),
                    },
                    {
                      label: "Created",
                      value: formatDateTime(outboxSelected.createdAt),
                    },
                    ...(outboxSelected.sentAt
                      ? [{ label: "Sent", value: formatDateTime(outboxSelected.sentAt) }]
                      : []),
                    ...(outboxSelected.template
                      ? [{ label: "Template", value: outboxSelected.template }]
                      : []),
                  ]}
                />
                {outboxSelected.error && (
                  <p className="rounded-[10px] border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
                    {outboxSelected.error}
                  </p>
                )}
                <div className="whitespace-pre-wrap rounded-[12px] border border-border/70 bg-muted/25 p-4 text-[13px] leading-relaxed">
                  {outboxSelected.body || "(empty message)"}
                </div>
                {outboxSelected.status !== "sent" && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void retryOutboxEmail(outboxSelected.id)}
                      disabled={retryOutbox.isPending}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive"
                      onClick={() => void removeOutboxEmail(outboxSelected.id)}
                      disabled={deleteOutbox.isPending}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Compose / edit draft dialog */}
      <ComposeDialog
        open={composeOpen}
        initial={composeSeed}
        templates={templates}
        sending={sendNewEmail.isPending}
        saving={saveDraft.isPending}
        onClose={() => setComposeOpen(false)}
        onSaveDraft={(draft) => void handleSaveDraft(draft)}
        onSend={(draft) => void sendComposed(draft)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reader                                                             */
/* ------------------------------------------------------------------ */

function MailReader({
  conversation,
  detail,
  detailLoading,
  detailError,
  starred,
  replyText,
  setReplyText,
  sending,
  onReply,
  onReplyKeyDown,
  onToggleStar,
  onArchive,
  onDelete,
  onOpenCompose,
  onRefetch,
  starBusy,
  actionBusy,
}: {
  conversation: ConversationSummary;
  detail: ReturnType<typeof useConversation>["data"];
  detailLoading: boolean;
  detailError: unknown;
  starred: boolean;
  replyText: string;
  setReplyText: (value: string) => void;
  sending: boolean;
  onReply: () => void;
  onReplyKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onToggleStar: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onOpenCompose: () => void;
  onRefetch: () => void;
  starBusy: boolean;
  actionBusy: boolean;
}) {
  const threadRef = useRef<HTMLDivElement | null>(null);
  const messages = detail?.messages ?? [];
  const guarded = isBlocked(conversation.status) || isArchived(conversation.status);
  const archived = isArchived(conversation.status);

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conversation.id, messages.length]);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="shrink-0 border-b border-border/60 p-4">
        <div className="flex items-start gap-3">
          <Avatar
            name={conversation.contactName || conversation.contactEmail || "?"}
            size={42}
            tone="violet"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-foreground">
                {conversation.subject || "(no subject)"}
              </h2>
              {archived && <Pill tone="gray">Archived</Pill>}
              {isBlocked(conversation.status) && <Pill tone="red">Blocked</Pill>}
            </div>
            <p className="mt-1 truncate text-[12px] text-muted-foreground">
              {conversation.contactName || "Unknown sender"}
              {conversation.contactEmail ? ` · ${conversation.contactEmail}` : ""}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Last activity {formatDateTime(conversation.lastMessageAt)} · {messages.length} message
              {messages.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={onToggleStar} disabled={starBusy}>
            <Star className={cn("h-3.5 w-3.5", starred && "fill-warning text-warning")} />
            {starred ? "Unstar" : "Star"}
          </Button>
          <Button size="sm" variant="outline" onClick={onArchive} disabled={actionBusy}>
            <Archive className="h-3.5 w-3.5" />
            {archived ? "Move to Inbox" : "Archive"}
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenCompose}>
            <Mail className="h-3.5 w-3.5" /> Compose new
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="ml-auto text-destructive"
            onClick={onDelete}
            disabled={actionBusy}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
        </div>
      </div>

      <div ref={threadRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/10 p-4">
        {detailLoading && (
          <p className="py-6 text-center text-xs text-muted-foreground">Loading conversation…</p>
        )}
        {Boolean(detailError) && (
          <Empty
            text={`Could not load this email thread: ${errorMessage(detailError)}`}
            action={
              <Button size="sm" variant="outline" onClick={onRefetch}>
                Try again
              </Button>
            }
          />
        )}
        {!detailLoading && !detailError && messages.length === 0 && (
          <Empty text="No messages in this thread yet." />
        )}
        {messages.map((message) => {
          const outgoing = message.direction === "out";
          const meta = (message.meta ?? {}) as Record<string, unknown>;
          const attachmentName =
            typeof meta["filename"] === "string" ? meta["filename"] : "";
          return (
            <div key={message.id} className={cn("flex", outgoing ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[86%] rounded-[14px] border px-3.5 py-2.5 text-[13px] leading-relaxed shadow-[0_1px_1px_rgba(0,0,0,0.03)]",
                  outgoing
                    ? "border-primary/15 bg-primary/[0.08] text-foreground"
                    : "border-border/70 bg-card text-foreground",
                )}
              >
                <div className="mb-1 flex flex-wrap items-center gap-2 text-[10.5px] text-muted-foreground">
                  <span className="font-semibold text-foreground/75">
                    {outgoing
                      ? message.sentBy || "You"
                      : conversation.contactName || conversation.contactEmail || "Sender"}
                  </span>
                  <span>{formatDateTime(message.createdAt)}</span>
                  {message.delivery && (
                    <Pill tone={deliveryTone(message.delivery)}>{message.delivery}</Pill>
                  )}
                </div>
                <p className="whitespace-pre-wrap break-words">
                  {message.body || (attachmentName ? `📎 ${attachmentName}` : "")}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="shrink-0 border-t border-border/60 p-3">
        {guarded && (
          <p className="mb-2 rounded-[10px] border border-destructive/30 bg-destructive/5 px-3 py-2 text-[11.5px] text-destructive">
            {archived
              ? "This email is archived. Move it back to Inbox before replying."
              : "This contact is blocked. Unblock them in Inbox before replying."}
          </p>
        )}
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">
            Reply to {conversation.contactEmail || conversation.contactName}
          </span>
          <span className="text-[10.5px] text-muted-foreground">Ctrl/⌘ + Enter to send</span>
        </div>
        <textarea
          rows={3}
          value={replyText}
          onChange={(event) => setReplyText(event.target.value)}
          onKeyDown={onReplyKeyDown}
          disabled={guarded}
          placeholder="Write your reply…"
          className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <div className="mt-2 flex items-center justify-end">
          <Button
            size="sm"
            onClick={onReply}
            disabled={sending || !replyText.trim() || guarded}
          >
            <Reply className="h-3.5 w-3.5" />
            {sending ? "Sending…" : "Send reply"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Compose dialog                                                     */
/* ------------------------------------------------------------------ */

function ComposeDialog({
  open,
  initial,
  templates,
  sending,
  saving,
  onClose,
  onSaveDraft,
  onSend,
}: {
  open: boolean;
  initial: ComposeFields;
  templates: EmailTemplate[];
  sending: boolean;
  saving: boolean;
  onClose: () => void;
  onSaveDraft: (draft: {
    id?: string | number;
    to: string;
    subject: string;
    body: string;
    template?: string;
  }) => void;
  onSend: (draft: {
    id?: string | number;
    to: string;
    subject: string;
    body: string;
    template?: string;
  }) => void;
}) {
  const [to, setTo] = useState(initial.to);
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [template, setTemplate] = useState(initial.template);

  useEffect(() => {
    if (!open) return;
    setTo(initial.to);
    setSubject(initial.subject);
    setBody(initial.body);
    setTemplate(initial.template);
  }, [open, initial]);

  const draft = () => ({
    ...(initial.id !== undefined ? { id: initial.id } : {}),
    to,
    subject,
    body,
    ...(template ? { template } : {}),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !sending) onClose(); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial.id !== undefined ? "Edit draft" : "Compose email"}</DialogTitle>
          <DialogDescription>
            Send through your configured SMTP, Gmail or Outlook account. Without a connection,
            the email is queued in the Outbox.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
              Template
            </span>
            <NativeSelect
              value={template}
              onChange={(value) => {
                setTemplate(value);
                const picked = templates.find((item) => item.name === value);
                if (picked) {
                  setSubject(picked.subject);
                  setBody(picked.body);
                }
              }}
              options={[
                { value: "", label: "No template" },
                ...templates.map((item) => ({ value: item.name, label: item.name })),
              ]}
              className="w-full"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
              To <span className="text-destructive">*</span>
            </span>
            <input
              type="email"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              placeholder="client@example.com"
              className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
              Subject <span className="text-destructive">*</span>
            </span>
            <input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Subject"
              className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
              Message <span className="text-destructive">*</span>
            </span>
            <textarea
              rows={10}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Write your email…"
              className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] leading-relaxed text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
            />
          </label>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => onSaveDraft(draft())}
            disabled={saving || sending}
          >
            {saving ? "Saving…" : "Save draft"}
          </Button>
          <Button onClick={() => onSend(draft())} disabled={sending}>
            <Send className="h-3.5 w-3.5" />
            {sending ? "Sending…" : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
