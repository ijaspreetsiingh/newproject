import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Archive,
  Delete,
  Download,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  Plus,
  RefreshCw,
  Reply,
  RotateCcw,
  Search,
  Send,
  Star,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  meta,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  type ProCol,
} from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { formatDateTime, numericId } from "@/lib/api/adapters";
import {
  useConversation,
  useConversations,
  useMailboxSend,
  useMe,
} from "@/lib/api/hooks";
import type { ConversationSummary } from "@/lib/api/types";

export const Route = createFileRoute("/mailbox")({
  head: () =>
    meta(
      "Email Mailbox",
      "Read, reply, compose and manage emails with SMTP configuration and outbox tracking.",
    ),
  component: Mailbox,
});

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type MailFolder = "Inbox" | "Sent" | "Drafts" | "Starred" | "Archive";
type MailStatus = "Unread" | "Read";

type Email = {
  id: number;
  backendId?: string;
  folder: MailFolder;
  from: string;
  fromEmail: string;
  to: string;
  toEmail: string;
  subject: string;
  preview: string;
  body: string;
  date: string;
  status: MailStatus;
  starred: boolean;
  attachments: string[];
};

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

type OutboxStats = {
  queued: number;
  sent: number;
  failed: number;
  total: number;
};

type EmailTemplate = {
  name: string;
  subject: string;
  body: string;
  category: string;
};

const emptyEmail = (): Email => ({
  id: 0,
  folder: "Drafts",
  from: "BD Admin",
  fromEmail: "",
  to: "",
  toEmail: "",
  subject: "",
  preview: "",
  body: "",
  date: "",
  status: "Unread",
  starred: false,
  attachments: [],
});

const DEFAULT_TEMPLATES: EmailTemplate[] = [
  {
    name: "Quotation",
    subject: "Your travel quotation — {{subject}}",
    body:
      "Dear {{clientName}},\n\nPlease find attached your travel quotation.\n\n{{quotationDetails}}\n\nRegards,\n{{orgName}}",
    category: "quotation",
  },
  {
    name: "Invoice",
    subject: "Invoice — {{invoiceNumber}}",
    body:
      "Dear {{clientName}},\n\nYour invoice {{invoiceNumber}} for {{amount}} is now due.\n\nPlease make payment by {{dueDate}}.\n\nRegards,\n{{orgName}}",
    category: "invoice",
  },
  {
    name: "Itinerary",
    subject: "Your trip itinerary — {{tripName}}",
    body:
      "Dear {{clientName}},\n\nYour trip itinerary is ready.\n\n{{itineraryDetails}}\n\nRegards,\n{{orgName}}",
    category: "itinerary",
  },
  {
    name: "Follow-up",
    subject: "Following up — {{subject}}",
    body:
      "Dear {{clientName}},\n\nJust checking in regarding {{subject}}.\n\nPlease let me know how I can help.\n\nRegards,\n{{orgName}}",
    category: "followup",
  },
];

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function Mailbox() {
  const conversationsQuery = useConversations({ channel: "Email", pageSize: 500 });
  const sendMutation = useMailboxSend();

  const meQuery = useMe();

  const [rows, setRows] = useState<Email[]>([]);
  const [tab, setTab] = useState<string>("Inbox");
  const [folderFilter, setFolderFilter] = useState("All folders");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Email | null>(null);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState<Email>(emptyEmail());
  const [replyTo, setReplyTo] = useState<Email | null>(null);
  const [starredIds, setStarredIds] = useState<Set<string>>(() => new Set(readLocal<string[]>("crm:mailbox:starred", [])));
  const [archivedIds, setArchivedIds] = useState<Set<string>>(() => new Set(readLocal<string[]>("crm:mailbox:archived", [])));
  const [drafts, setDrafts] = useState<Email[]>(() => readLocal<Email[]>("crm:mailbox:drafts", []));
  const [sent, setSent] = useState<Email[]>([]);
  const detailQuery = useConversation(selected?.backendId);

  useEffect(() => {
    try { localStorage.setItem("crm:mailbox:starred", JSON.stringify([...starredIds])); } catch { /* storage unavailable */ }
  }, [starredIds]);
  useEffect(() => {
    try { localStorage.setItem("crm:mailbox:archived", JSON.stringify([...archivedIds])); } catch { /* storage unavailable */ }
  }, [archivedIds]);
  useEffect(() => {
    try { localStorage.setItem("crm:mailbox:drafts", JSON.stringify(drafts)); } catch { /* storage unavailable */ }
  }, [drafts]);

  const selectedMessages = detailQuery.data?.messages ?? [];
  const selectedBody = selected
    ? [selected.body, ...selectedMessages.map((m) => m.body)].filter((part) => Boolean(part) && part !== selected.preview).join("\n\n———\n\n") || selected.body || selected.preview
    : "";

  /* ---- Outbox state ---- */
  const [outboxItems, setOutboxItems] = useState<OutboxItem[]>([]);
  const [outboxStats, setOutboxStats] = useState<OutboxStats>({
    queued: 0,
    sent: 0,
    failed: 0,
    total: 0,
  });
  const [outboxLoading, setOutboxLoading] = useState(false);
  const [outboxPage, setOutboxPage] = useState(1);
  const [outboxPages, setOutboxPages] = useState(1);
  const [outboxSearch, setOutboxSearch] = useState("");
  const [outboxStatusFilter, setOutboxStatusFilter] = useState("");

  /* ---- Template state ---- */
  const [templates, setTemplates] = useState<EmailTemplate[]>(DEFAULT_TEMPLATES);
  const [templateLoading, setTemplateLoading] = useState(false);

  // Load real inbound emails from conversations (channel = Email).
  useEffect(() => {
    const items = conversationsQuery.data?.items ?? [];
    const mapped: Email[] = items
      .filter((c) => !archivedIds.has(c.id))
      .map((c) => ({
        id: numericId(c.id),
        backendId: c.id,
        folder: starredIds.has(c.id) ? "Starred" : "Inbox",
        from: c.contactName || "Unknown sender",
        fromEmail: c.contactEmail,
        to: "Me",
        toEmail: meQuery.data?.user?.email ?? "",
        subject: c.subject || "(no subject)",
        preview: c.preview,
        body: c.preview,
        date: formatDateTime(c.lastMessageAt),
        status: c.status === "Closed" || c.status === "Resolved" ? "Read" : "Unread",
        starred: starredIds.has(c.id),
        attachments: [],
      }));
    setRows(mapped);
  }, [conversationsQuery.data, starredIds, archivedIds, meQuery.data]);

  /* ---- Outbox fetch ---- */
  const loadOutbox = async () => {
    setOutboxLoading(true);
    try {
      const [itemsRes, statsRes] = await Promise.all([
        api.get<{ items: OutboxItem[]; total: number; page: number; pageSize: number; pages: number }>(
          "/mailbox/outbox",
          {
            query: {
              status: outboxStatusFilter || undefined,
              page: outboxPage,
              pageSize: 50,
              search: outboxSearch || undefined,
            },
          },
        ),
        api.get<OutboxStats>("/mailbox/outbox/stats"),
      ]);
      setOutboxItems(itemsRes.items);
      setOutboxPage(itemsRes.page);
      setOutboxPages(itemsRes.pages);
      setOutboxStats(statsRes);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setOutboxLoading(false);
    }
  };

  useEffect(() => {
    loadOutbox();
  }, [outboxPage, outboxSearch, outboxStatusFilter]);

  const retryOutbox = async (id: string) => {
    try {
      await api.post(`/mailbox/outbox/${id}/retry`);
      toast.success("Email retried");
      loadOutbox();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const deleteOutbox = async (id: string) => {
    try {
      await api.delete(`/mailbox/outbox/${id}`);
      toast.success("Email deleted");
      loadOutbox();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- Templates fetch ---- */
  const loadTemplates = async () => {
    setTemplateLoading(true);
    try {
      const res = await api.get<{ templates: EmailTemplate[] }>("/mailbox/templates");
      setTemplates(res.templates.length > 0 ? res.templates : DEFAULT_TEMPLATES);
    } catch {
      setTemplates(DEFAULT_TEMPLATES);
    } finally {
      setTemplateLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const applyTemplate = (template: EmailTemplate) => {
    setDraft((d) => ({
      ...d,
      subject: template.subject,
      body: template.body,
      preview: template.body.slice(0, 80),
    }));
  };

  const sendEmail = () => {
    if (!draft.to.trim() || !draft.subject.trim()) {
      toast.error("To and subject are required");
      return;
    }
    const next: Email = {
      ...draft,
      id: Date.now(),
      folder: "Sent",
      from: meQuery.data?.user?.name ?? "Me",
      fromEmail: meQuery.data?.user?.email ?? "",
      preview: draft.body.slice(0, 80),
      status: "Read",
      date: new Date().toLocaleString(),
    };
    setSent((prev) => [next, ...prev]);
    sendMutation.mutate(
      {
        to: draft.toEmail || draft.to,
        subject: draft.subject,
        body: draft.body,
      },
      {
        onSuccess: (result) =>
          toast.success(
            result.status === "queued"
              ? `Email queued for ${draft.to} (SMTP not configured)`
              : `Email sent to ${draft.to}`,
          ),
        onError: () => toast.error(`Saved to Sent, but delivery failed for ${draft.to}`),
      },
    );
    setComposing(false);
    setDraft(emptyEmail());
    setReplyTo(null);
  };

  const saveDraft = () => {
    const next: Email = {
      ...draft,
      id: Date.now(),
      folder: "Drafts",
      preview: draft.body.slice(0, 80),
      status: "Unread",
      date: new Date().toLocaleString(),
    };
    setDrafts((prev) => [next, ...prev]);
    toast.success("Draft saved on this device");
    setComposing(false);
    setDraft(emptyEmail());
    setReplyTo(null);
  };

  const markRead = (e: Email) => {
    if (e.backendId) {
      void api.patch(`/conversations/${e.backendId}`, { status: "Closed" }).catch(() => undefined);
    }
    setRows((prev) => prev.map((r) => (r.id === e.id ? { ...r, status: "Read" } : r)));
  };

  const toggleStar = (e: Email) => {
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(e.backendId ?? String(e.id))) next.delete(e.backendId ?? String(e.id));
      else next.add(e.backendId ?? String(e.id));
      return next;
    });
    toast.success(e.starred ? "Unstarred" : "Starred");
  };

  const remove = (e: Email) => {
    if (e.backendId) {
      void api.delete(`/conversations/${e.backendId}`).catch(() => undefined);
    }
    setRows((prev) => prev.filter((r) => r.id !== e.id));
    setSent((prev) => prev.filter((r) => r.id !== e.id));
    setDrafts((prev) => prev.filter((r) => r.id !== e.id));
    if (selected?.id === e.id) setSelected(null);
    toast.success(`Email "${e.subject}" removed`);
  };

  const openCompose = (reply?: Email) => {
    if (reply) {
      setReplyTo(reply);
      setDraft({
        ...emptyEmail(),
        to: reply.from,
        toEmail: reply.fromEmail,
        subject: `Re: ${reply.subject}`,
      });
    } else {
      setReplyTo(null);
      setDraft(emptyEmail());
    }
    setComposing(true);
  };

  // Combine rows based on tab.
  const allRows: Email[] = [...rows, ...sent, ...drafts].map((e) => {
    if (archivedIds.has(e.backendId ?? String(e.id))) return { ...e, folder: "Archive" };
    if (starredIds.has(e.backendId ?? String(e.id))) return { ...e, folder: "Starred", starred: true };
    return e;
  });

  const filtered = allRows.filter((e) => {
    if (tab === "Starred" && !e.starred) return false;
    if (tab === "Read Mail" && e.status !== "Read") return false;
    if (["Inbox", "Sent", "Drafts", "Archive"].includes(tab) && e.folder !== tab) return false;
    if (folderFilter !== "All folders" && e.folder !== folderFilter) return false;
    if (search && !`${e.subject} ${e.from} ${e.to} ${e.preview} ${e.body}`.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  const stats = {
    inbox: allRows.filter((e) => e.folder === "Inbox").length,
    unread: allRows.filter((e) => e.folder === "Inbox" && e.status === "Unread").length,
    starred: allRows.filter((e) => e.starred).length,
    drafts: allRows.filter((e) => e.folder === "Drafts").length,
  };

  const cols: ProCol<Email>[] = [
    {
      key: "from",
      label: "From / To",
      render: (e) => (
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {tab === "Sent" || tab === "Drafts" ? e.to : e.from}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {tab === "Sent" || tab === "Drafts" ? e.toEmail : e.fromEmail}
          </p>
        </div>
      ),
      sortValue: (e) => e.from,
    },
    {
      key: "subject",
      label: "Subject",
      render: (e) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{e.subject}</p>
          <p className="truncate text-xs text-muted-foreground">{e.preview}</p>
        </div>
      ),
      sortValue: (e) => e.subject,
    },
    {
      key: "date",
      label: "Date",
      render: (e) => <span className="text-xs text-muted-foreground">{e.date}</span>,
      sortValue: (e) => e.date,
    },
    {
      key: "status",
      label: "Status",
      render: (e) => (
        <StatusPill v={e.status === "Unread" ? "Unread" : "Read"} />
      ),
      sortValue: (e) => e.status,
    },
    {
      key: "star",
      label: "",
      render: (e) => (
        <button
          onClick={(ev) => { ev.stopPropagation(); toggleStar(e); }}
          className="text-muted-foreground hover:text-warning"
        >
          <Star className={`h-4 w-4 ${e.starred ? "fill-warning text-warning" : ""}`} />
        </button>
      ),
    },
  ];

  /* ---- Outbox columns ---- */
  const outboxCols: ProCol<OutboxItem>[] = [
    {
      key: "to",
      label: "To",
      render: (e) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{e.to}</p>
        </div>
      ),
      sortValue: (e) => e.to,
    },
    {
      key: "subject",
      label: "Subject",
      render: (e) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{e.subject}</p>
          <p className="truncate text-xs text-muted-foreground">{e.template ?? "—"}</p>
        </div>
      ),
      sortValue: (e) => e.subject,
    },
    {
      key: "status",
      label: "Status",
      render: (e) => (
        <StatusPill v={e.status.charAt(0).toUpperCase() + e.status.slice(1)} />
      ),
      sortValue: (e) => e.status,
    },
    {
      key: "created",
      label: "Created",
      render: (e) => <span className="text-xs text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</span>,
      sortValue: (e) => e.createdAt,
    },
    {
      key: "actions",
      label: "",
      render: (e) => (
        <div className="flex items-center gap-1">
          {e.status === "failed" || e.status === "queued" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => retryOutbox(e.id)}
              disabled={outboxLoading}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            onClick={() => deleteOutbox(e.id)}
            disabled={outboxLoading}
          >
            <Delete className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
      sortValue: () => "",
    },
  ];

  const TABS = [
    "Inbox",
    "Sent",
    "Drafts",
    "Starred",
    "Archive",
    "Read Mail",
    "Outbox",
    "Config",
  ] as const;

  /* ---- SMTP config state ---- */
  const [smtpLoading, setSmtpLoading] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const loadSmtpStatus = async () => {
    try {
      const res = await api.get<{ email: { configured: boolean } }>("/channels");
      setSmtpConfigured(res.email?.configured ?? false);
    } catch {
      setSmtpConfigured(false);
    }
  };

  useEffect(() => {
    loadSmtpStatus();
  }, []);

  const sendSmtpTest = async () => {
    const address = meQuery.data?.user?.email;
    if (!address) {
      toast.error("Your account email is not available for the test message");
      return;
    }
    setSmtpLoading(true);
    try {
      const result = await api.post<{ status?: string; queued?: boolean }>("/mailbox/test", {});
      if (result.queued || result.status === "queued") {
        toast.info(`Test email queued for ${address}; delivery is not yet confirmed.`);
      } else {
        toast.success(`Test email sent to ${address}`);
      }
      loadSmtpStatus();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSmtpLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Email Mailbox"
        subtitle={`${stats.inbox} inbox · ${stats.unread} unread · ${stats.starred} starred · ${stats.drafts} drafts · ${outboxStats.queued} queued`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void conversationsQuery.refetch();
                toast.success("Mail synced");
              }}
            >
              <Download className="h-4 w-4" />
              Sync
            </Button>
            <Button size="sm" onClick={() => openCompose()}>
              <Plus className="h-4 w-4" />
              Compose
            </Button>
          </>
        }
      />

      <Stats>
        <Stat
          label="Inbox"
          value={stats.inbox}
          sub="Total emails"
          icon={<Inbox className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Unread"
          value={stats.unread}
          sub="Needs attention"
          icon={<Mail className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Starred"
          value={stats.starred}
          sub="Important"
          icon={<Star className="h-5 w-5" />}
          tone="violet"
        />
        <Stat
          label="Drafts"
          value={stats.drafts}
          sub="Unsent"
          icon={<MailOpen className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Queued"
          value={outboxStats.queued}
          sub="Awaiting delivery"
          icon={<Paperclip className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Failed"
          value={outboxStats.failed}
          sub="Delivery failed"
          icon={<Delete className="h-5 w-5" />}
          tone="red"
        />
      </Stats>

      {conversationsQuery.isLoading && <p className="text-sm text-muted-foreground">Loading emails from the CRM…</p>}
      {conversationsQuery.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not load inbox: {errorMessage(conversationsQuery.error)}
        </p>
      )}

      <TabBar tabs={[...TABS]} value={tab} onChange={(v) => setTab(v as MailFolder)} />

      <FilterBar>
        <NativeSelect
          options={["All folders", "Inbox", "Sent", "Drafts", "Starred", "Archive"]}
          value={folderFilter}
          onChange={setFolderFilter}
        />
        <SearchBox placeholder="Search emails..." value={search} onChange={setSearch} />
      </FilterBar>

      {tab === "Outbox" ? (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 border-b border-border/70 bg-muted/50">
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect
                options={["", "queued", "sent", "failed"]}
                value={outboxStatusFilter}
                onChange={(v) => {
                  setOutboxStatusFilter(v);
                  setOutboxPage(1);
                }}
              />
              <SearchBox
                placeholder="Search outbox..."
                value={outboxSearch}
                onChange={(v) => {
                  setOutboxSearch(v);
                  setOutboxPage(1);
                }}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setOutboxSearch("");
                  setOutboxStatusFilter("");
                  setOutboxPage(1);
                }}
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              <span>Showing {outboxItems.length} of {outboxStats.total}</span>
            </div>
          </div>
          <DataTablePro
            rows={outboxItems}
            cols={outboxCols}
            getRowId={(e) => e.id}
            selectable={false}
            empty="No outbox emails."
          />
          {outboxPages > 1 && (
            <div className="p-3 border-t border-border/70 bg-card flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={outboxPage === 1 || outboxLoading}
                  onClick={() => setOutboxPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <span>{outboxPage} of {outboxPages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={outboxPage === outboxPages || outboxLoading}
                  onClick={() => setOutboxPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      ) : tab !== "Config" ? (
        <Card className="overflow-hidden p-0">
          <DataTablePro
            rows={filtered}
            cols={cols}
            onRowClick={(e) => { markRead(e); setSelected(e); }}
            getRowId={(e) => e.id}
            selectable={false}
            empty="No emails match your filters."
          />
        </Card>
      ) : null}

      {/* Detail sheet */}
      <Sheet open={Boolean(selected)} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.subject}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-3 text-sm">
                <DescriptionList cols={1} items={[
                  { label: "From", value: `${selected.from} <${selected.fromEmail}>` },
                  { label: "To", value: `${selected.to} <${selected.toEmail}>` },
                  { label: "Date", value: selected.date },
                ]} />
                <div className="rounded-[12px] border border-border/70 bg-muted/25 p-4 whitespace-pre-wrap">
                  {detailQuery.isLoading ? "Loading full email…" : selectedBody}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openCompose(selected)}
                  >
                    <Reply className="h-3.5 w-3.5" /> Reply
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { toggleStar(selected); }}
                  >
                    <Star className="h-3.5 w-3.5" /> {selected.starred ? "Unstar" : "Star"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setArchivedIds((p) => new Set(p).add(selected.backendId ?? String(selected.id)));
                      toast.success("Archived");
                      setSelected(null);
                    }}
                  >
                    <Archive className="h-3.5 w-3.5" /> Archive
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => remove(selected)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Compose dialog */}
      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{replyTo ? `Reply: ${replyTo.subject}` : "Compose Email"}</DialogTitle>
            <DialogDescription>
              Compose and send a real email through your configured SMTP or Gmail/Outlook account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Template
              <NativeSelect
                value=""
                onChange={(v) => {
                  const t = templates.find((tmpl) => tmpl.name === v);
                  if (t) applyTemplate(t);
                }}
                options={["", ...templates.map((t) => t.name)]}
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              To (email)
              <input
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="client@example.com"
                value={draft.toEmail || draft.to}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, to: e.target.value, toEmail: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Subject
              <input
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="Subject"
                value={draft.subject}
                onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))}
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Message
              <textarea
                rows={10}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm font-mono"
                placeholder="Type your email…"
                value={draft.body}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    body: e.target.value,
                    preview: e.target.value.slice(0, 80),
                  }))
                }
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { saveDraft(); }}>
                Save Draft
              </Button>
              <Button onClick={sendEmail} disabled={sendMutation.isPending}>
                <Send className="h-3.5 w-3.5" />
                {sendMutation.isPending ? "Sending…" : "Send"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Config tab content */}
      {tab === "Config" && (
        <Card className="overflow-hidden">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">SMTP Configuration</h2>
              <Pill
                tone={smtpConfigured ? "green" : "gray"}
              >
                {smtpConfigured ? "SMTP Connected" : "SMTP Not Configured"}
              </Pill>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Configure your organisation's own SMTP account to send emails from your domain.
              Works with Gmail App Password, Outlook, Zoho, Brevo and any SMTP host.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                disabled={smtpLoading || !smtpConfigured}
                onClick={sendSmtpTest}
              >
                <Send className="h-3.5 w-3.5" />
                {smtpLoading ? "Testing…" : "Send Test Email"}
              </Button>
              <a
                href="/tools"
                className="text-sm text-primary underline hover:text-primary/80"
              >
                Go to Tools → Full SMTP setup
              </a>
            </div>
            <div className="mt-4 p-3 rounded-[12px] border border-border/70 bg-muted/50 text-sm text-muted-foreground">
              <p className="mb-1">How it works:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Emails are sent via your configured SMTP, Gmail API (OAuth), or Microsoft Graph (OAuth)</li>
                <li>If no provider is configured, emails are queued in the Outbox and delivered once SMTP is set up</li>
                <li>Failed emails can be retried from the Outbox tab</li>
              </ul>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

