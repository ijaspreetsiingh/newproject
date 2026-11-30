import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Archive,
  Download,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  Plus,
  Reply,
  Search,
  Send,
  Star,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConversations, useMailboxSend, useMe } from "@/lib/api/hooks";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import type { ConversationSummary, ConversationDetail } from "@/lib/api/types";

export const Route = createFileRoute("/mailbox")({
  head: () => meta("Email Mailbox", "Read, reply, compose and manage emails with SMTP configuration."),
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

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

function Mailbox() {
  const conversationsQuery = useConversations({ channel: "Email", pageSize: 200 });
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
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [archivedIds, setArchivedIds] = useState<Set<string>>(new Set());
  const [drafts, setDrafts] = useState<Email[]>([]);
  const [sent, setSent] = useState<Email[]>([]);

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
      { to: draft.toEmail || draft.to, subject: draft.subject, body: draft.body },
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
    const next: Email = { ...draft, id: Date.now(), folder: "Drafts", preview: draft.body.slice(0, 80), status: "Unread", date: new Date().toLocaleString() };
    setDrafts((prev) => [next, ...prev]);
    toast.success("Draft saved locally");
    setComposing(false);
    setDraft(emptyEmail());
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
      setDraft({ ...emptyEmail(), to: reply.from, toEmail: reply.fromEmail, subject: `Re: ${reply.subject}` });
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
    if (search && !`${e.subject} ${e.from} ${e.to} ${e.preview} ${e.body}`.toLowerCase().includes(search.toLowerCase())) return false;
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
          <p className="truncate font-semibold">{tab === "Sent" || tab === "Drafts" ? e.to : e.from}</p>
          <p className="truncate text-xs text-muted-foreground">{tab === "Sent" || tab === "Drafts" ? e.toEmail : e.fromEmail}</p>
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
      render: (e) => <StatusPill v={e.status} />,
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

  const TABS = ["Inbox", "Sent", "Drafts", "Starred", "Archive", "Read Mail", "Config"] as const;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Email Mailbox"
        subtitle={`${stats.inbox} inbox · ${stats.unread} unread · ${stats.starred} starred · ${stats.drafts} drafts`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => { void conversationsQuery.refetch(); toast.success("Mail synced"); }}>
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
        <Stat label="Inbox" value={stats.inbox} sub="Total emails" icon={<Inbox className="h-5 w-5" />} tone="blue" />
        <Stat label="Unread" value={stats.unread} sub="Needs attention" icon={<Mail className="h-5 w-5" />} tone="orange" />
        <Stat label="Starred" value={stats.starred} sub="Important" icon={<Star className="h-5 w-5" />} tone="violet" />
        <Stat label="Drafts" value={stats.drafts} sub="Unsent" icon={<MailOpen className="h-5 w-5" />} tone="green" />
      </Stats>

      {conversationsQuery.isLoading && <p className="text-sm text-muted-foreground">Loading emails from the CRM…</p>}
      {conversationsQuery.isError && <p role="alert" className="text-sm text-destructive">Could not load inbox: {errorMessage(conversationsQuery.error)}</p>}

      <TabBar tabs={[...TABS]} value={tab} onChange={(v) => setTab(v as MailFolder)} />

      <FilterBar>
        <NativeSelect options={["All folders", "Inbox", "Sent", "Drafts", "Starred", "Archive"]} value={folderFilter} onChange={setFolderFilter} />
        <SearchBox placeholder="Search emails..." value={search} onChange={setSearch} />
      </FilterBar>

      {tab !== "Config" && (
        <Card className="overflow-hidden p-0">
          <DataTablePro rows={filtered} cols={cols} onRowClick={(e) => { markRead(e); setSelected(e); }} getRowId={(e) => e.id} empty="No emails match your filters." />
        </Card>
      )}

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
                <div className="rounded-[12px] border border-border/70 bg-muted/25 p-4 whitespace-pre-wrap">{selected.body || selected.preview}</div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => openCompose(selected)}>
                    <Reply className="h-3.5 w-3.5" /> Reply
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { toggleStar(selected); }}>
                    <Star className="h-3.5 w-3.5" /> {selected.starred ? "Unstar" : "Star"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setArchivedIds((p) => new Set(p).add(selected.backendId ?? String(selected.id))); toast.success("Archived"); setSelected(null); }}>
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
          <DialogHeader><DialogTitle>{replyTo ? `Reply: ${replyTo.subject}` : "Compose Email"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <input className="h-9 w-full rounded-md border bg-background px-3 text-sm" placeholder="To (email)" value={draft.toEmail || draft.to} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value, toEmail: e.target.value }))} />
            <input className="h-9 w-full rounded-md border bg-background px-3 text-sm" placeholder="Subject" value={draft.subject} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} />
            <textarea rows={8} className="w-full rounded-md border bg-background px-3 py-2 text-sm" placeholder="Message" value={draft.body} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value, preview: e.target.value.slice(0, 80) }))} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { saveDraft(); }}>Save Draft</Button>
              <Button onClick={sendEmail} disabled={sendMutation.isPending}>
                <Send className="h-3.5 w-3.5" /> {sendMutation.isPending ? "Sending…" : "Send"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Config tab content */}
      {tab === "Config" && (
        <Card title="SMTP configuration">
          <p className="text-sm text-muted-foreground">
            Configure SMTP in <a className="text-primary underline" href="/tools">Tools → Custom Email (SMTP)</a>. Gmail users: use an App Password (Google Account → Security → 2-Step Verification → App passwords).
          </p>
        </Card>
      )}
    </div>
  );
}


