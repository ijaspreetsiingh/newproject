import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Ban,
  BellOff,
  CalendarPlus,
  Check,
  CheckCheck,
  Download,
  FileText,
  Image as ImageIcon,
  Info,
  MapPin,
  Mic,
  MoreVertical,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Phone,
  Play,
  Plus,
  Send,
  Smile,
  Sparkles,
  StickyNote,
  Tag,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Avatar,
  Card,
  DescriptionList,
  Empty,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  meta,
  type Tone,
} from "@/components/crm/kit";
import { WaCall } from "./leads.index";
import { DESTS, LEADS, type Lead } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import { useAuth } from "@/lib/api/auth";
import { useConversation, useConversations, useModuleRecords, useSendMessage, useUpdateConversation } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { formatDateTime, numericId } from "@/lib/api/adapters";
import type { ConversationMessage, ConversationSummary } from "@/lib/api/types";
import { sendInCrmWhatsApp, whatsappDigits } from "@/lib/messaging";

export const Route = createFileRoute("/whatsapp/chats")({
  head: () =>
    meta(
      "WhatsApp Chats",
      "Two-way WhatsApp inbox with conversation filters, message threads, quick replies and lead context.",
    ),
  component: WhatsAppChats,
});

type MsgKind = "text" | "image" | "document" | "voice";
type MsgStatus = "sent" | "delivered" | "read";
type Msg = {
  id: number;
  kind: MsgKind;
  text: string;
  out: boolean;
  time: string;
  day: string;
  status?: MsgStatus;
  meta?: string;
  caption?: string;
  attachmentId?: string;
};
type Convo = {
  id: number;
  backendId?: string;
  channel?: string;
  lead: Lead;
  tags: string[];
  group: boolean;
  pinned: boolean;
  unread: number;
  notes: string[];
  msgs: Msg[];
  bookings: { id: string; title: string; date: string; amount: number; status: string }[];
  quotations: { id: string; dest: string; amount: number; status: string }[];
};

function conversationToConvo(summary: ConversationSummary): Convo {
  const id = numericId(summary.id);
  const lead: Lead = {
    id, name: summary.contactName, phone: summary.contactPhone, email: summary.contactEmail,
    source: summary.channel, status: summary.status, stage: "Warm", assigned: summary.assignedTo || "Unassigned",
    created: formatDateTime(summary.lastMessageAt), dest: "—", pax: 0, budget: 0,
  };
  const detailText = summary.preview || "";
  const msgs: Msg[] = detailText ? [messageToUi({ id: "preview", direction: "in", channel: summary.channel, body: detailText, sentBy: "", createdAt: summary.lastMessageAt, delivery: null })] : [];
  return { id, backendId: summary.id, channel: summary.channel, lead, tags: [], group: summary.channel.toLowerCase().includes("group"), pinned: false, unread: summary.status === "Unread" ? 1 : 0, notes: [], msgs, bookings: [], quotations: [] };
}

function messageToUi(message: ConversationMessage): Msg {
  const stamp = formatDateTime(message.createdAt);
  const [day = "Today", time = "Now"] = stamp.split(", ").map((part) => part.trim());
  const attachmentId = typeof message.meta?.["attachmentId"] === "string" ? message.meta["attachmentId"] : undefined;
  const mime = String(message.meta?.["mimeType"] ?? "");
  const kind: MsgKind = attachmentId ? (mime.startsWith("image/") ? "image" : mime.startsWith("audio/") ? "voice" : "document") : "text";
  return { id: numericId(message.id), kind, text: message.body, out: message.direction === "out", time, day,
    ...(attachmentId ? { attachmentId, meta: String(message.meta?.["filename"] ?? "Attachment") } : {}),
    ...(message.direction === "out" ? { status: (message.delivery ?? "sent") as MsgStatus } : {}) };
}

const INCOMING = [
  "Hi, I saw your Manali package. Can you share the full itinerary?",
  "What is the total cost for 4 people in December?",
  "Is breakfast included in the hotel stay?",
  "Can we customise the travel dates a little?",
  "Do you offer EMI or part payment options?",
  "We are 2 adults and 1 child — do you have family rooms?",
  "Please share the Dubai visa process and required documents.",
  "Kashmir in December — is it safe to travel with kids?",
  "Can you arrange airport pickup once we land in Goa?",
  "Do you have group tour departures from Mumbai?",
];
const OUTGOING = [
  "Hello! Thanks for reaching out to Trevion Travels. Sharing the itinerary shortly.",
  "For 4 adults the package starts at ₹42,000 including stay and transfers.",
  "Yes, breakfast is included. Please confirm your travel dates.",
  "Absolutely, the dates are flexible. Which month works best for you?",
  "We offer 0% EMI for 3 and 6 months on eligible credit cards.",
  "Sharing 3 curated hotel options for your dates right away.",
  "Here is our Kashmir winter special — 5N/6D with Gulmarg & Pahalgam.",
];

const QUICK_REPLIES = [
  { label: "Share itinerary", text: "Here is your day-wise itinerary. Let me know if you'd like any changes. 🙂" },
  { label: "Pricing", text: "The package is priced at ₹{{amount}} per person, inclusive of stays, transfers and breakfast." },
  { label: "Payment link", text: "You can book with a 25% advance here: trevion.travel/pay. Balance due 15 days before travel." },
  { label: "Visa docs", text: "For the visa we need passport front/back, a photo, and 3-month bank statement. Applying takes 4–6 working days." },
  { label: "Follow-up", text: "Just checking in — did you get a chance to review the quotation? Happy to adjust it for you." },
];

const EMOJIS = ["😀", "😊", "🙏", "👍", "🎉", "✈️", "🏔️", "🏖️", "🌴", "✅", "🔥", "💬", "📅", "💰", "❤️", "😍", "🤝", "📍"];

const TAGS: string[][] = [
  ["Manali", "Hot Lead"],
  ["Dubai", "Family"],
  ["Goa", "Honeymoon", "Follow-up"],
  ["Kashmir", "Group"],
  ["Kerala", "Budget"],
  ["Thailand", "Visa Pending"],
  ["Ladakh", "Adventure"],
];

const avatarTone = (i: number): Tone =>
  (["blue", "green", "orange", "violet", "red"] as Tone[])[i % 5] ?? "blue";

function thread(i: number): Msg[] {
  const d1 = "12 Nov 2026";
  const d2 = "13 Nov 2026";
  const inc1 = INCOMING[i % INCOMING.length] ?? "";
  const inc2 = INCOMING[(i + 3) % INCOMING.length] ?? "";
  const out1 = OUTGOING[i % OUTGOING.length] ?? "";
  const out2 = OUTGOING[(i + 2) % OUTGOING.length] ?? "";
  const msgs: Msg[] = [
    { id: 1, kind: "text", text: inc1, out: false, time: "10:24 AM", day: d1 },
    { id: 2, kind: "text", text: out1, out: true, time: "10:26 AM", day: d1, status: "read" },
    {
      id: 3,
      kind: "image",
      text: "",
      caption: "Day-wise itinerary preview",
      meta: `${DESTS[i % DESTS.length] ?? "Trip"}-itinerary.jpg`,
      out: true,
      time: "10:28 AM",
      day: d1,
      status: "delivered",
    },
    { id: 4, kind: "text", text: inc2, out: false, time: "11:02 AM", day: d2 },
  ];
  if (i % 3 === 2)
    msgs.push({ id: 5, kind: "voice", text: "", meta: "0:42", out: false, time: "11:06 AM", day: d2 });
  if (i % 4 === 1)
    msgs.push({
      id: 6,
      kind: "document",
      text: "",
      meta: "Kashmir-Package.pdf",
      caption: "2.4 MB · PDF",
      out: true,
      time: "11:10 AM",
      day: d2,
      status: "sent",
    });
  msgs.push({ id: 7, kind: "text", text: out2, out: true, time: "11:14 AM", day: d2, status: "delivered" });
  return msgs;
}

function makeConvos(): Convo[] {
  return LEADS.slice(0, 16).map((raw, i) => {
    const lead: Lead = i % 5 === 0 ? { ...raw, assigned: "Unassigned" } : raw;
    return {
      id: lead.id,
      lead,
      tags: TAGS[i % TAGS.length] ?? ["General"],
      group: i % 6 === 3,
      pinned: i % 5 === 2,
      unread: i % 4 === 1 ? (i % 3) + 1 : 0,
      notes: [
        "Prefers a callback after 6 PM.",
        "Travelling with elderly parents — avoid long treks.",
      ].slice(0, i % 2 === 0 ? 2 : 1),
      msgs: thread(i),
      bookings:
        i % 3 === 0
          ? [
              { id: `BK-${4200 + i}`, title: `${lead.dest} 4N/5D Package`, date: "02 Jan 2026", amount: 128000, status: "Confirmed" },
              { id: `BK-${3100 + i}`, title: "Airport Transfer", date: "02 Jan 2026", amount: 4500, status: "Completed" },
            ]
          : [{ id: `BK-${3900 + i}`, title: `${lead.dest} Hotel Booking`, date: "18 Dec 2026", amount: 64000, status: "Confirmed" }],
      quotations:
        i % 2 === 0
          ? [
              { id: `QT-${880 + i}`, dest: lead.dest, amount: 142000, status: "Sent" },
              { id: `QT-${870 + i}`, dest: lead.dest, amount: 138500, status: "Approved" },
            ]
          : [{ id: `QT-${860 + i}`, dest: lead.dest, amount: 96000, status: "Draft" }],
    };
  });
}

const TABS = ["All", "Unread", "Assigned to me", "Unassigned", "Groups", "Archived", "Blocked"] as const;
type Tab = (typeof TABS)[number];

function WhatsAppChats() {
  const { user } = useAuth();
  const meName = user?.name ?? "";
  const staffOptions = useStaffOptions();
  const conversationsQuery = useConversations({ pageSize: 500 });
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const sendMessageMutation = useSendMessage();
  const updateConversationMutation = useUpdateConversation();
  const queryClient = useQueryClient();
  const summaries = (conversationsQuery.data?.items ?? []).map(conversationToConvo);
  const leadOnlyConvos: Convo[] = (leadsQuery.data?.items ?? [])
    .filter(
      (lead) =>
        lead.phone &&
        !summaries.some(
          (conversation) =>
            whatsappDigits(conversation.lead.phone) === whatsappDigits(lead.phone),
        ),
    )
    .map((lead, index) => ({
      id: -(index + 1),
      channel: "WhatsApp",
      lead: {
        id: numericId(lead.id),
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        source: lead.source || "Lead",
        status: lead.status || "New",
        stage: "Warm",
        assigned: lead.owner || "Unassigned",
        created: formatDateTime(lead.createdAt),
        dest: lead.destination || "—",
        pax: 0,
        budget: lead.amount || 0,
      },
      tags: [],
      group: false,
      pinned: false,
      unread: 0,
      notes: [],
      msgs: [],
      bookings: [],
      quotations: [],
    }));
  const allConvos = [...summaries, ...leadOnlyConvos];
  const [tab, setTab] = useState<Tab>("All");
  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<number>(0);
  const [text, setText] = useState("");
  const [panel, setPanel] = useState<"Chat" | "Notes" | "Lead info">("Chat");
  const [showDetails, setShowDetails] = useState(true);
  const [noteDraft, setNoteDraft] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatName, setNewChatName] = useState("");
  const [newChatPhone, setNewChatPhone] = useState("");
  const [newChatEmail, setNewChatEmail] = useState("");
  const selected = summaries.find((c) => c.id === activeId) ?? summaries[0];
  const activeConversationQuery = useConversation(selected?.backendId);
  const notesQuery = useQuery({ queryKey: ["conversations", selected?.backendId ?? "", "notes"], queryFn: () => api.get<Array<{ id: string; body: string; sentBy: string; createdAt: string }>>(`/conversations/${selected?.backendId}/notes`), enabled: Boolean(selected?.backendId) });
  const convos = allConvos.map((convo) => {
    const notes = convo.id === selected?.id ? (notesQuery.data ?? []).map((note) => note.body) : [];
    if (selected?.id === convo.id && activeConversationQuery.data) {
      return { ...convo, notes, msgs: activeConversationQuery.data.messages.map(messageToUi) };
    }
    return { ...convo, notes };
  });

  const counts = useMemo(
    () => ({
      All: convos.length,
      Unread: convos.filter((c) => c.unread > 0).length,
      "Assigned to me": convos.filter((c) => Boolean(meName) && c.lead.assigned === meName).length,
      Unassigned: convos.filter((c) => c.lead.assigned === "Unassigned").length,
      Groups: convos.filter((c) => c.group).length,
      Archived: convos.filter((c) => c.lead.status === "Archived").length,
      Blocked: convos.filter((c) => c.lead.status === "Blocked").length,
    }),
    [convos],
  );

  const list = useMemo(
    () =>
      convos
        .filter((c) => {
          if (tab === "Archived" && c.lead.status !== "Archived") return false;
          if (tab === "Blocked" && c.lead.status !== "Blocked") return false;
          if (tab !== "Archived" && tab !== "Blocked" && ["Archived", "Blocked"].includes(c.lead.status)) return false;
          if (tab === "Unread" && c.unread === 0) return false;
          if (tab === "Assigned to me" && (!meName || c.lead.assigned !== meName)) return false;
          if (tab === "Unassigned" && c.lead.assigned !== "Unassigned") return false;
          if (tab === "Groups" && !c.group) return false;
          return (c.lead.name + c.lead.phone + c.lead.dest).toLowerCase().includes(q.toLowerCase());
        })
        .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    [convos, tab, q, meName],
  );

  const active = convos.find((c) => c.id === activeId) ?? list[0] ?? convos[0];

  const unreadTotal = convos.reduce((n, c) => n + c.unread, 0);
  const awaiting = convos.filter((c) => c.lead.status === "No Answer" || c.lead.status === "Call Back").length;

  const openConvo = async (id: number) => {
    setActiveId(id);
    setPanel("Chat");
    const conversation = summaries.find((item) => item.id === id);
    if (conversation?.unread && conversation.backendId) updateConversationMutation.mutate({ id: conversation.backendId, input: { status: "In progress" } });
    const leadOnly = leadOnlyConvos.find((item) => item.id === id);
    if (leadOnly) {
      try {
        const created = await api.post<{ id: string }>("/conversations", {
          channel: "WhatsApp",
          contactName: leadOnly.lead.name,
          contactPhone: leadOnly.lead.phone,
          contactEmail: leadOnly.lead.email,
          status: "In progress",
        });
        await queryClient.invalidateQueries({ queryKey: ["conversations"] });
        setActiveId(numericId(created.id));
        toast.success(`WhatsApp chat opened for ${leadOnly.lead.name}`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not open a WhatsApp chat for this lead");
      }
    }
  };
  const openedFromUrl = useRef(false);
  useEffect(() => {
    if (openedFromUrl.current || typeof window === "undefined") return;
    const phone = new URLSearchParams(window.location.search).get("phone");
    if (!phone) return;
    openedFromUrl.current = true;
    const match = convos.find(
      (conversation) => whatsappDigits(conversation.lead.phone) === whatsappDigits(phone),
    );
    if (match) {
      setActiveId(match.id);
      if (match.id < 0) void openConvo(match.id);
    }
  }, [convos]);

  const createConversation = async () => {
    if (!newChatName.trim() || !newChatPhone.trim()) { toast.error("Contact name and phone are required"); return; }
    try {
      const created = await api.post<{ id: string }>("/conversations", { channel: "WhatsApp", contactName: newChatName.trim(), contactPhone: newChatPhone.trim(), contactEmail: newChatEmail.trim() });
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setActiveId(numericId(created.id)); setNewChatOpen(false); setNewChatName(""); setNewChatPhone(""); setNewChatEmail("");
      toast.success("WhatsApp conversation created. Sending requires WhatsApp provider setup and recipient consent.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not create conversation"); }
  };

  const send = async () => {
    const body = text.trim();
    if (!body) {
      toast("Type a message first");
      return;
    }
    if (!active) return;
    try {
      if (!active.backendId) {
        const result = await sendInCrmWhatsApp({
          name: active.lead.name,
          phone: active.lead.phone,
          email: active.lead.email,
          message: body,
        });
        setText("");
        await queryClient.invalidateQueries({ queryKey: ["conversations"] });
        if (result.delivery === "sent") toast.success(`Message sent to ${active.lead.name}`);
        else toast.success("Message saved in the CRM inbox. Provider delivery is queued.");
        return;
      }
      const response = await sendMessageMutation.mutateAsync({ conversationId: active.backendId, body, channel: active.channel ?? "WhatsApp" }) as { delivery?: string | null };
      setText("");
      if (response.delivery === "sent") toast.success(`Message sent to ${active.lead.name}`);
      else toast.error(`Message saved, but provider status is ${response.delivery ?? "unknown"}; check WhatsApp connection and consent.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message"); }
  };

  const sendAttachment = async (kind: MsgKind, file: File) => {
    if (!active?.backendId) return;
    try {
      const form = new FormData(); form.append("file", file); form.append("moduleId", "inbox");
      const attachment = await api.upload<{ id: string; filename: string }>("/uploads", form);
      const result = await api.post<{ delivery?: string | null; meta?: { error?: string } }>(`/conversations/${active.backendId}/messages`, { attachmentId: attachment.id, body: "", channel: active.channel ?? "WhatsApp" });
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (result.delivery === "sent") toast.success(`${file.name} attached and sent`);
      else toast.error(`${file.name} was uploaded, but delivery status is ${result.delivery ?? "unknown"}${result.meta?.error ? `: ${result.meta.error}` : ""}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : `Could not send ${kind}`); }
  };
  const shareLocation = () => {
    if (!active?.backendId || !navigator.geolocation) { toast.error("Location sharing is not available in this browser"); return; }
    navigator.geolocation.getCurrentPosition((position) => {
      void api.post(`/conversations/${active.backendId}/messages`, { body: `Shared location: https://maps.google.com/?q=${position.coords.latitude},${position.coords.longitude}`, channel: active.channel ?? "WhatsApp" })
        .then(() => queryClient.invalidateQueries({ queryKey: ["conversations"] }))
        .then(() => toast.success("Location sent"))
        .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not send location"));
    }, (error) => toast.error(error.message || "Location permission was denied"));
  };

  const assign = async (who: string) => {
    if (!active) return;
    if (!active.backendId) return;
    try { await updateConversationMutation.mutateAsync({ id: active.backendId, input: { assignedTo: who } }); toast.success(`Assigned to ${who}`); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not assign conversation"); }
  };

  return (
    <div>
      <PageHeader
        title="WhatsApp Chats"
        subtitle={`${convos.length} conversations · ${unreadTotal} unread · ${awaiting} awaiting reply`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setNewChatOpen(true)}>
              <Plus className="h-4 w-4" />
              New Chat
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowDetails((v) => !v)}>
              {showDetails ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
              {showDetails ? "Hide details" : "Show details"}
            </Button>
          </>
        }
      />
      {conversationsQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading conversations from the backend…</p>}
      {conversationsQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load conversations: {conversationsQuery.error instanceof Error ? conversationsQuery.error.message : "Please try again."}</p>}
      <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New WhatsApp Conversation</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <label className="block text-xs font-medium">Contact name<input value={newChatName} onChange={(e) => setNewChatName(e.target.value)} className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" /></label>
            <label className="block text-xs font-medium">WhatsApp number<input value={newChatPhone} onChange={(e) => setNewChatPhone(e.target.value)} placeholder="+91…" className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" /></label>
            <label className="block text-xs font-medium">Email (optional)<input value={newChatEmail} onChange={(e) => setNewChatEmail(e.target.value)} className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" /></label>
            <div className="flex justify-end"><Button onClick={() => void createConversation()}>Create Conversation</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Stats cols={4}>
        <Stat label="Active conversations" value={convos.length} sub="Across all agents" />
        <Stat label="Unread" value={unreadTotal} tone="green" sub="Waiting on you" />
        <Stat label="Awaiting reply" value={awaiting} tone="orange" sub="No answer / call back" />
        <Stat label="Avg first response" value="—" tone="violet" sub="Not provided by backend" />
      </Stats>

      <div className={`grid gap-4 ${showDetails ? "xl:grid-cols-[300px_1fr_320px]" : "xl:grid-cols-[300px_1fr]"}`}>
        {/* Pane 1 — conversation list */}
        <div className="flex h-[640px] flex-col overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-card">
          <div className="border-b p-3">
            <SearchBox placeholder="Search name, number, destination..." value={q} onChange={setQ} />
            <div className="mt-2 flex flex-wrap gap-1">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    tab === t ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t}
                  <span className={`rounded-full px-1 text-[10px] ${tab === t ? "bg-primary-foreground/20" : "bg-muted"}`}>
                    {counts[t]}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {list.length === 0 && <Empty text="No conversations match this filter" />}
            {list.map((c) => {
              const last = c.msgs[c.msgs.length - 1];
              const isActive = c.id === active?.id;
              return (
                <button
                  key={c.id}
                  onClick={() => void openConvo(c.id)}
                  className={`flex w-full items-start gap-3 border-b px-3 py-3 text-left transition-colors last:border-0 ${
                    isActive ? "bg-accent/60" : "hover:bg-muted/50"
                  }`}
                >
                  <div className="relative">
                    <Avatar name={c.group ? (c.lead.dest + " Group") : c.lead.name} tone={avatarTone(c.id)} size={40} />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${
                        c.unread > 0 ? "bg-warning" : "bg-success"
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">
                        {c.group ? `${c.lead.dest} Group Trip` : c.lead.name}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{last?.time ?? ""}</span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {last?.out && <span className="mr-1 font-medium text-success">You:</span>}
                      {last?.kind === "image"
                        ? "📷 Photo"
                        : last?.kind === "document"
                          ? "📎 Document"
                          : last?.kind === "voice"
                            ? "🎤 Voice message"
                            : last?.text || "No messages yet — click to start the chat"}
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      {c.group && <Pill tone="violet">Group</Pill>}
                      {c.id < 0 && <Pill tone="blue">Lead</Pill>}
                      <StatusPill v={c.lead.status} />
                    </div>
                  </div>
                  {c.unread > 0 && (
                    <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-success px-1 text-[10px] font-bold text-white">
                      {c.unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pane 2 — thread */}
        <div className="flex h-[640px] flex-col overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-card">
          {!active && <Empty text="Select a conversation to start chatting" />}
          {active && (
            <>
              <div className="flex items-center gap-3 border-b p-3">
                <Avatar name={active.group ? active.lead.dest + " Group" : active.lead.name} tone={avatarTone(active.id)} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">
                      {active.group ? `${active.lead.dest} Group Trip` : active.lead.name}
                    </p>
                    <StatusPill v={active.lead.status} />
                  </div>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    {active.lead.phone}
                    <span className="mx-1">·</span>
                    <span>{active.group ? "6 participants" : active.lead.source}</span>
                  </p>
                </div>
                <div className="hidden flex-wrap items-center gap-1 md:flex">
                  {active.tags.map((t) => (
                    <Pill key={t} tone="blue">
                      <Tag className="mr-1 inline h-3 w-3" />
                      {t}
                    </Pill>
                  ))}
                </div>
                <WaCall />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      <UserPlus className="h-4 w-4" />
                      Assign
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
                    <DropdownMenuLabel>Assign conversation</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {staffOptions.map((s) => (
                      <DropdownMenuItem key={s} onClick={() => assign(s)}>
                        {active.lead.assigned === s && <Check className="h-3.5 w-3.5" />}
                        {s}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" size="sm" onClick={async () => {
                  if (!active.backendId) return;
                  try { await api.post("/workspace/bookings/records", { name: `${active.lead.name} — booking draft`, phone: active.lead.phone, email: active.lead.email, status: "Draft", source: "WhatsApp Inbox", extra: { conversationId: active.backendId } }); await queryClient.invalidateQueries({ queryKey: ["workspace", "bookings"] }); toast.success("Booking draft created from this conversation"); }
                  catch (error) { toast.error(error instanceof Error ? error.message : "Could not create booking draft"); }
                }}>
                  <CalendarPlus className="h-4 w-4" />
                  <span className="hidden lg:inline">Add to Booking</span>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => active.backendId && updateConversationMutation.mutate({ id: active.backendId, input: { status: "Unread" } }, { onSuccess: () => toast.success("Conversation marked unread"), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not mark unread") })}>
                      <BellOff className="h-4 w-4" />
                      Mark as unread
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      const content = active.msgs.map((message) => `${message.day} ${message.time} ${message.out ? "Agent" : active.lead.name}: ${message.text || message.meta || "Attachment"}`).join("\n");
                      const blob = new Blob([content], { type: "text/plain;charset=utf-8" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${active.lead.name.replace(/[^a-z0-9-_]/gi, "_")}-chat.txt`; a.click(); URL.revokeObjectURL(url); toast.success("Conversation exported");
                    }}>
                      <Download className="h-4 w-4" />
                      Export chat
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => active.backendId && updateConversationMutation.mutate({ id: active.backendId, input: { status: "Archived" } }, { onSuccess: () => toast.success("Conversation archived"), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not archive conversation") })}>
                      <Archive className="h-4 w-4" />
                      Archive
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={() => active.backendId && updateConversationMutation.mutate({ id: active.backendId, input: { status: "Blocked" } }, { onSuccess: () => toast.success("Conversation blocked"), onError: (e) => toast.error(e instanceof Error ? e.message : "Could not block conversation") })}>
                      <Ban className="h-4 w-4" />
                      Block contact
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex gap-1 border-b border-border/70 bg-muted/30 px-3 py-1.5">
                {(["Chat", "Notes", "Lead info"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPanel(p)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                      panel === p
                        ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p === "Chat" ? <Send className="h-3 w-3" /> : p === "Notes" ? <StickyNote className="h-3 w-3" /> : <Info className="h-3 w-3" />}
                    {p}
                  </button>
                ))}
              </div>

              {panel === "Chat" && (
                <ThreadPanel
                  convo={active}
                  text={text}
                  setText={setText}
                  send={send}
                  sendAttachment={sendAttachment}
                  shareLocation={shareLocation}
                  downloadAttachment={(id, filename) => { void api.download(`/uploads/${id}`, filename).catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not download attachment")); }}
                />
              )}

              {panel === "Notes" && (
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                    <textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      rows={2}
                      placeholder="Add an internal note visible only to your team..."
                      className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                    />
                    <div className="mt-2 flex justify-end">
                      <Button
                        size="sm"
                        onClick={() => {
                          const v = noteDraft.trim();
                          if (!v) { toast("Note is empty"); return; }
                          if (!active.backendId) return;
                          void api.post(`/conversations/${active.backendId}/notes`, { body: v }).then(async () => { await notesQuery.refetch(); setNoteDraft(""); toast.success("Internal note saved to this conversation"); }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save internal note"));
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        Add Note
                      </Button>
                    </div>
                  </div>
                  {active.notes.map((n, i) => (
                    <div key={`${n}-${i}`} className="rounded-lg border bg-warning-soft/40 p-3">
                      <p className="text-sm text-foreground">{n}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">Saved to conversation history</p>
                    </div>
                  ))}
                </div>
              )}

              {panel === "Lead info" && (
                <div className="flex-1 overflow-y-auto p-4">
                  <DescriptionList
                    items={[
                      { label: "Name", value: active.lead.name },
                      { label: "Phone", value: active.lead.phone },
                      { label: "Email", value: active.lead.email },
                      { label: "Source", value: <Pill tone="blue">{active.lead.source}</Pill> },
                      { label: "Destination", value: <Pill tone="violet">{active.lead.dest}</Pill> },
                      { label: "Travellers", value: `${active.lead.pax} pax` },
                      { label: "Budget", value: `₹${active.lead.budget.toLocaleString("en-IN")}` },
                      { label: "Assigned", value: <Pill tone={active.lead.assigned === "Unassigned" ? "gray" : "violet"}>{active.lead.assigned}</Pill> },
                      { label: "Status", value: <StatusPill v={active.lead.status} /> },
                      { label: "Lead stage", value: <StatusPill v={active.lead.stage} /> },
                    ]}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Pane 3 — lead details */}
        {showDetails && active && (
          <div className="flex h-[640px] flex-col gap-3 overflow-y-auto">
            <Card>
              <div className="flex items-center gap-3">
                <Avatar name={active.lead.name} tone={avatarTone(active.id)} size={44} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{active.lead.name}</p>
                  <p className="text-xs text-muted-foreground">{active.lead.phone}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {active.tags.map((t) => (
                  <Pill key={t} tone="blue">
                    {t}
                  </Pill>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  ["Bookings", active.bookings.length],
                  ["Quotes", active.quotations.length],
                  ["Pax", active.lead.pax],
                ].map(([l, v]) => (
                  <div key={String(l)} className="rounded-lg bg-muted p-2">
                    <p className="text-[10px] uppercase text-muted-foreground">{l}</p>
                    <p className="text-sm font-bold">{v}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Lead details">
              <DescriptionList
                cols={1}
                items={[
                  { label: "Contact", value: `${active.lead.phone} · ${active.lead.email}` },
                  { label: "Source", value: <Pill tone="blue">{active.lead.source}</Pill> },
                  { label: "Status", value: <StatusPill v={active.lead.status} /> },
                  { label: "Stage", value: <StatusPill v={active.lead.stage} /> },
                  { label: "Destination", value: active.lead.dest },
                  { label: "Assigned to", value: active.lead.assigned },
                  { label: "Created", value: active.lead.created },
                ]}
              />
            </Card>

            <Card title="Previous bookings">
              <div className="space-y-2">
                {active.bookings.map((b) => (
                  <div key={b.id} className="flex items-center gap-2 rounded-lg border p-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{b.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {b.id} · {b.date}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold">₹{b.amount.toLocaleString("en-IN")}</p>
                      <Pill tone="green">{b.status}</Pill>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Quotations">
              <div className="space-y-2">
                {active.quotations.map((qq) => (
                  <div key={qq.id} className="flex items-center gap-2 rounded-lg border p-2">
                    <FileText className="h-4 w-4 text-violet" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">
                        {qq.dest} package · {qq.id}
                      </p>
                      <p className="text-[11px] text-muted-foreground">₹{qq.amount.toLocaleString("en-IN")}</p>
                    </div>
                    <StatusPill v={qq.status} />
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Notes">
              <div className="space-y-2">
                {active.notes.map((n, i) => (
                  <p key={`${n}-${i}`} className="rounded-lg border p-2 text-xs text-muted-foreground">
                    {n}
                  </p>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function ThreadPanel({
  convo,
  text,
  setText,
  send,
  sendAttachment,
  shareLocation,
  downloadAttachment,
}: {
  convo: Convo;
  text: string;
  setText: (v: string) => void;
  send: () => void;
  sendAttachment: (kind: MsgKind, file: File) => void;
  shareLocation: () => void;
  downloadAttachment: (id: string, filename: string) => void;
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<MsgKind>("document");
  const fileInput = useRef<HTMLInputElement>(null);
  const chooseFile = (kind: MsgKind) => { setPendingKind(kind); fileInput.current?.click(); };
  let lastDay = "";

  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4">
        {convo.msgs.map((m) => {
          const showDay = m.day !== lastDay;
          lastDay = m.day;
          return (
            <div key={m.id}>
              {showDay && (
                <div className="my-2 flex justify-center">
                  <span className="rounded-full bg-card px-3 py-0.5 text-[10px] font-medium text-muted-foreground shadow-sm">
                    {m.day}
                  </span>
                </div>
              )}
              <div className={`flex ${m.out ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                    m.out ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-card text-foreground"
                  }`}
                >
                  {m.kind === "text" && <p className="whitespace-pre-wrap">{m.text}</p>}
                  {m.kind === "image" && (
                    <div className="w-56">
                      <button type="button" onClick={() => m.attachmentId && m.meta && downloadAttachment(m.attachmentId, m.meta)} className="grid h-32 w-full place-items-center rounded-lg bg-muted text-muted-foreground"><ImageIcon className="h-8 w-8" /><span className="text-xs">{m.meta ?? "Photo"} · download</span></button>
                      {m.caption && (
                        <p className={`mt-1.5 text-xs ${m.out ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
                          {m.caption}
                        </p>
                      )}
                    </div>
                  )}
                  {m.kind === "document" && (
                    <button type="button" onClick={() => m.attachmentId && m.meta && downloadAttachment(m.attachmentId, m.meta)} className={`flex w-56 items-center gap-2 rounded-lg p-2 text-left ${m.out ? "bg-primary-foreground/15" : "bg-muted"}`}>
                      <FileText className="h-6 w-6 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">{m.meta}</p>
                        <p className="text-[10px] opacity-80">{m.caption}</p>
                      </div>
                      <Download className="ml-auto h-4 w-4 shrink-0" />
                    </button>
                  )}
                  {m.kind === "voice" && (
                    <div className={`flex w-56 items-center gap-2 rounded-lg p-2 ${m.out ? "bg-primary-foreground/15" : "bg-muted"}`}>
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Play className="h-3.5 w-3.5" />
                      </span>
                      <span className="flex h-6 flex-1 items-center gap-0.5">
                        {[3, 6, 9, 6, 3, 8, 5, 9, 4, 7, 3, 6].map((h, i) => (
                          <span key={i} className="w-0.5 rounded-full bg-current opacity-70" style={{ height: `${h * 2}px` }} />
                        ))}
                      </span>
                      <button type="button" onClick={() => m.attachmentId && m.meta && downloadAttachment(m.attachmentId, m.meta)} className="text-[10px] font-medium underline">{m.meta ?? "Voice note"}</button>
                    </div>
                  )}
                  <p
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      m.out ? "text-primary-foreground/70" : "text-muted-foreground"
                    }`}
                  >
                    {m.time}
                    {m.out &&
                      (m.status === "sent" ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <CheckCheck className={`h-3 w-3 ${m.status === "read" ? "text-primary-foreground" : "opacity-70"}`} />
                      ))}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t p-2.5">
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Sparkles className="h-4 w-4" />
                <span className="hidden sm:inline">Templates</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-w-xs">
              <DropdownMenuLabel>Quick replies</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {QUICK_REPLIES.map((qr) => (
                <DropdownMenuItem key={qr.label} onClick={() => setText(qr.text)}>
                  <span className="flex flex-col">
                    <span className="text-xs font-semibold">{qr.label}</span>
                    <span className="line-clamp-2 text-[11px] text-muted-foreground">{qr.text}</span>
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8">
                <Paperclip className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => chooseFile("image")}>
                <ImageIcon className="h-4 w-4" />
                Photo
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => chooseFile("document")}>
                <FileText className="h-4 w-4" />
                Document
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => chooseFile("voice")}>
                <Mic className="h-4 w-4" />
                Audio / voice note
              </DropdownMenuItem>
              <DropdownMenuItem onClick={shareLocation}>
                <MapPin className="h-4 w-4" />
                Location
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input ref={fileInput} className="sr-only" type="file" accept={pendingKind === "image" ? "image/*" : pendingKind === "voice" ? "audio/*" : ".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"} onChange={(event) => { const file = event.target.files?.[0]; if (file) sendAttachment(pendingKind, file); event.target.value = ""; }} />

          <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8">
                <Smile className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64" align="start">
              <div className="grid grid-cols-9 gap-1">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setText(text + e)}
                    className="grid h-7 w-7 place-items-center rounded hover:bg-accent"
                  >
                    {e}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Type a message... (Enter to send)"
            className="h-9 flex-1 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
          />
          <Button size="sm" onClick={send}>
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </div>
      </div>
    </>
  );
}
