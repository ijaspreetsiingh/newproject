import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History as HistoryIcon,
  LayoutTemplate,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  MoreVertical,
  Navigation,
  Pencil,
  Phone,
  PhoneCall,
  Plane,
  Plus,
  Receipt,
  RefreshCw,
  StickyNote,
  Ticket,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wallet,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Pill, StatusPill, toneFor, type Tone } from "@/components/crm/kit";
import {
  AssignModal,
  CallModal,
  FollowUpModal,
  MeetingModal,
  UpdateStatusModal,
} from "@/components/crm/lead-modals";
import { cn } from "@/lib/utils";
import { DESTS, SOURCES, inr } from "@/lib/crm-data";import {
  extraString,
  formatDate,
  formatDateTime,
  recordToLead,
  timeAgo,
} from "@/lib/api/adapters";
import type { RecordDto, RecordInput } from "@/lib/api/types";
import {
  useAddTimelineEvent,
  useCallLogs,
  useCreateRecord,
  useDeleteRecord,
  useDeleteTask,
  useLogCall,
  useModuleRecords,
  useRecord,
  useTasks,
  useTimeline,
  useUpdateRecord,
  useUpdateTask,
  useCreateTask,
} from "@/lib/api/hooks";
import { useLeadStatuses } from "@/lib/lead-statuses";
import { useStaffOptions } from "@/lib/staff";
import { errorMessage } from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import {
  logOutboundActivity,
  mailtoUrl,
  sendInCrmWhatsApp,
  whatsappWebUrl,
} from "@/lib/messaging";

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */
type DuplicateGroup = {
  key: string;
  reasons: string[];
  records: Array<{
    id: string;
    reference: string;
    name: string;
    phone: string;
    email: string;
    status: string;
    date: string;
  }>;
};

const TABS = [
  "Activities",
  "History",
  "Call Logs",
  "Lead Info",
  "Travel",
  "Documents",
] as const;
type TabKey = (typeof TABS)[number];

type Traveler = {
  id: string;
  name: string;
  age: string;
  dob: string;
  passport: string;
  phone: string;
};

type PaymentInfo = { total: string; advance: string; mode: string; dueDate: string };

type ConsentInfo = { dnc: boolean; whatsapp: boolean; email: boolean };

type AttachmentRow = {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  moduleId: string | null;
  recordId: string | null;
  url: string;
  createdAt: string;
};

const PAYMENT_MODES = ["Bank Transfer", "UPI", "Cash", "Cheque", "Card", "Credit"];

const FIRST_RESPONSE_SLA_HOURS = 24;

function extraRecord(raw: RecordDto, key: string): Record<string, unknown> {
  const value = raw.extra?.[key];
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  return `${hours.toFixed(1)}h`;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderTemplate(
  template: string,
  lead: { name: string; dest: string; budget: number; pax: number; assigned: string } | undefined,
): string {
  if (!lead) return template;
  return template
    .replaceAll("{name}", lead.name)
    .replaceAll("{dest}", lead.dest !== "—" ? lead.dest : "travel")
    .replaceAll("{amount}", inr(lead.budget))
    .replaceAll("{pax}", String(lead.pax))
    .replaceAll("{agent}", lead.assigned !== "Unassigned" ? lead.assigned : "our team");
}

const MESSAGE_TEMPLATES: Array<{ label: string; body: string }> = [
  {
    label: "Follow-up",
    body: "Hi {name}, just following up on your {dest} enquiry. Any questions I can help with? — {agent}",
  },
  {
    label: "Quotation",
    body: "Hi {name}, your {dest} quotation ({amount} for {pax} pax) is ready. Shall I share the details?",
  },
  {
    label: "Payment reminder",
    body: "Hi {name}, a gentle reminder for the pending advance on your {dest} trip. Please let me know once done.",
  },
  {
    label: "Itinerary ready",
    body: "Hi {name}, your {dest} itinerary is ready for review. I'd love your feedback before we confirm.",
  },
  {
    label: "Documents needed",
    body: "Hi {name}, to proceed with your {dest} booking, please share your passport/ID copies on WhatsApp.",
  },
];

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

/* ------------------------------------------------------------------ */
/* Small helpers                                                        */
/* ------------------------------------------------------------------ */
function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function typeLabel(type: string) {
  const clean = type.replaceAll("_", " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Activity";
}

function eventTone(type: string): Tone {
  const t = type.toLowerCase();
  if (t.includes("whatsapp")) return "green";
  if (t.includes("email")) return "violet";
  if (t.includes("status")) return "orange";
  if (t.includes("call") || t.includes("phone")) return "blue";
  if (t.includes("note")) return "gray";
  return "blue";
}

function eventIcon(type: string): ReactNode {
  const t = type.toLowerCase();
  if (t.includes("whatsapp")) return <MessageCircle className="h-3 w-3" />;
  if (t.includes("email")) return <Mail className="h-3 w-3" />;
  if (t.includes("status")) return <RefreshCw className="h-3 w-3" />;
  if (t.includes("call") || t.includes("phone")) return <PhoneCall className="h-3 w-3" />;
  if (t.includes("field")) return <Pencil className="h-3 w-3" />;
  if (t.includes("relation") || t.includes("meeting")) return <CalendarDays className="h-3 w-3" />;
  if (t.includes("note")) return <StickyNote className="h-3 w-3" />;
  return <Clock className="h-3 w-3" />;
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ------------------------------------------------------------------ */
/* Lead Detail Sheet                                                    */
/* ------------------------------------------------------------------ */
export function LeadDetailSheet({
  open,
  recordId,
  onOpenChange,
  onOpenLead,
}: {
  open: boolean;
  recordId: string | undefined;
  onOpenChange: (open: boolean) => void;
  /** Lets a duplicate row inside the panel switch the panel to that lead. */
  onOpenLead?: (recordId: string) => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const staffOptions = useStaffOptions();
  const { statuses } = useLeadStatuses();

  const recordQuery = useRecord("leads", recordId);
  const timelineQuery = useTimeline(recordId);
  const callQuery = useCallLogs({ recordId });
  const taskQuery = useTasks({ pageSize: 500, relatedModule: "leads" });
  const meetingQuery = useModuleRecords("meetings", { pageSize: 500 });
  const quoteQuery = useModuleRecords("quotations", { pageSize: 500 }, { enabled: open && Boolean(recordId) });
  const itineraryQuery = useModuleRecords("itineraries", { pageSize: 500 }, { enabled: open && Boolean(recordId) });
  const bookingQuery = useModuleRecords("bookings", { pageSize: 500 }, { enabled: open && Boolean(recordId) });
  const invoiceQuery = useModuleRecords(
    "finance",
    { pageSize: 500, tab: "Invoices" },
    { enabled: open && Boolean(recordId) },
  );
  const duplicatesQuery = useQuery({
    queryKey: ["leads", "duplicates"],
    queryFn: () =>
      api.get<{ groups: DuplicateGroup[]; scanned: number }>("/workspace/leads/duplicates"),
    enabled: open && Boolean(recordId),
    staleTime: 60_000,
  });
  const attachmentsQuery = useQuery({
    queryKey: ["uploads", "leads", recordQuery.data?.id ?? "none"],
    queryFn: () =>
      api.get<AttachmentRow[]>("/uploads", {
        query: { moduleId: "leads", recordId: recordQuery.data?.id ?? "" },
      }),
    enabled: open && Boolean(recordQuery.data?.id),
  });

  const updateRecord = useUpdateRecord("leads");
  const deleteLead = useDeleteRecord("leads");
  const addTimelineEvent = useAddTimelineEvent();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const createMeeting = useCreateRecord("meetings");
  const updateMeeting = useUpdateRecord("meetings");
  const deleteMeeting = useDeleteRecord("meetings");
  const logCall = useLogCall();
  const createLead = useCreateRecord("leads");
  const createCompany = useCreateRecord("companies");

  const [tab, setTab] = useState<TabKey>("Activities");
  const [noteText, setNoteText] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [companyOpen, setCompanyOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [duplicatesOpen, setDuplicatesOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState("");
  const [editTaskAt, setEditTaskAt] = useState("");
  const [editingMeetingId, setEditingMeetingId] = useState<string | null>(null);
  const [editMeetingTitle, setEditMeetingTitle] = useState("");
  const [editMeetingAt, setEditMeetingAt] = useState("");
  const [scoreOpen, setScoreOpen] = useState(false);
  const [mergeCandidateRef, setMergeCandidateRef] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [travelersDraft, setTravelersDraft] = useState<Traveler[]>([]);
  const [paymentDraft, setPaymentDraft] = useState<PaymentInfo>({
    total: "",
    advance: "",
    mode: "",
    dueDate: "",
  });
  const [noteVisibility, setNoteVisibility] = useState<"internal" | "client">("internal");
  const [msgDraft, setMsgDraft] = useState("");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [eventType, setEventType] = useState("all");
  const [eventVisibility, setEventVisibility] = useState("all");
  const [eventSearch, setEventSearch] = useState("");
  const [eventFrom, setEventFrom] = useState("");
  const [eventTo, setEventTo] = useState("");

  const raw = recordQuery.data;
  const lead = useMemo(() => (raw ? recordToLead(raw) : undefined), [raw]);

  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    email: "",
    source: "",
    dest: "",
    status: "",
    stage: "Warm" as "Hot" | "Warm" | "Cold",
    assigned: "Unassigned",
    budget: "",
    pax: "",
    tripType: "",
    travelDate: "",
    hotel: "",
    vehicle: "",
    pickup: "",
    drop: "",
    subAssignees: "",
    tags: "",
    expectedClose: "",
    probability: "",
    notes: "",
  });

  /* Reset panel state when another lead is opened. */
  useEffect(() => {
    setTab("Activities");
    setNoteText("");
    setEditOpen(false);
    setEditingTaskId(null);
    setEditingMeetingId(null);
    setDuplicatesOpen(false);
    setCompanyOpen(false);
    setScoreOpen(false);
    setMergeCandidateRef(null);
    setNoteVisibility("internal");
    setTemplatesOpen(false);
    setMsgDraft("");
    setEventType("all");
    setEventVisibility("all");
    setEventSearch("");
    setEventFrom("");
    setEventTo("");
  }, [recordId]);

  /* Derived structured extras (consent, travellers, payment). */
  const consent = useMemo<ConsentInfo>(() => {
    const c = raw ? extraRecord(raw, "consent") : {};
    return {
      dnc: asBool(c["dnc"], false),
      whatsapp: asBool(c["whatsapp"], true),
      email: asBool(c["email"], true),
    };
  }, [raw]);

  const travelers = useMemo<Traveler[]>(() => {
    const list = raw?.extra?.["travelers"];
    if (!Array.isArray(list)) return [];
    return list.map((item, index) => {
      const o =
        item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      return {
        id: asText(o["id"]) || `traveller-${index}`,
        name: asText(o["name"]),
        age: asText(o["age"]),
        dob: asText(o["dob"]),
        passport: asText(o["passport"]),
        phone: asText(o["phone"]),
      };
    });
  }, [raw]);

  const payment = useMemo<PaymentInfo>(() => {
    const p = raw ? extraRecord(raw, "payment") : {};
    return {
      total: asText(p["total"]),
      advance: asText(p["advance"]),
      mode: asText(p["mode"]),
      dueDate: asText(p["dueDate"]),
    };
  }, [raw]);

  useEffect(() => {
    if (!raw) return;
    setTravelersDraft(travelers);
    setPaymentDraft(payment);
  }, [raw, travelers, payment]);

  /* Fill the edit form from the loaded record. */
  useEffect(() => {
    if (!raw) return;
    const l = recordToLead(raw);
    const travelDateRaw = extraString(raw, "travelDate", "");
    setEditForm({
      name: l.name,
      phone: l.phone,
      email: l.email,
      source: l.source,
      dest: l.dest === "—" ? "" : l.dest,
      status: l.status,
      stage: l.stage,
      assigned: l.assigned,
      budget: String(l.budget || ""),
      pax: String(l.pax || ""),
      tripType: extraString(raw, "tripType", ""),
      travelDate: travelDateRaw ? travelDateRaw.slice(0, 10) : "",
      hotel: extraString(raw, "hotel", ""),
      vehicle: extraString(raw, "vehicle", ""),
      pickup: extraString(raw, "pickup", ""),
      drop: extraString(raw, "drop", ""),
      subAssignees: extraString(raw, "subAssignees", ""),
      tags: Array.isArray(raw.extra?.["tags"])
        ? (raw.extra["tags"] as unknown[]).map(String).join(", ")
        : extraString(raw, "tags", ""),
      expectedClose: extraString(raw, "expectedClose", ""),
      probability: extraString(raw, "probability", ""),
      notes: l.notes ?? "",
    });
  }, [raw]);

  const duplicateGroup = useMemo(() => {
    const groups = Array.isArray(duplicatesQuery.data?.groups) ? duplicatesQuery.data.groups : [];
    if (!raw) return undefined;
    return groups.find((g) =>
      g.records.some((r) => r.id === raw.id || r.reference === raw.reference),
    );
  }, [duplicatesQuery.data, raw]);

  const otherDuplicates = useMemo(() => {
    if (!duplicateGroup || !raw) return [];
    return duplicateGroup.records.filter((r) => r.id !== raw.id && r.reference !== raw.reference);
  }, [duplicateGroup, raw]);

  useEffect(() => {
    if (otherDuplicates.length > 0) setDuplicatesOpen(true);
  }, [otherDuplicates.length, recordId]);

  const tasks = useMemo(
    () =>
      (taskQuery.data?.items ?? [])
        .filter((task) => task.relatedRecordId === recordId)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [taskQuery.data, recordId],
  );

  const meetings = useMemo(() => {
    if (!raw) return [];
    const ref = raw.reference;
    return (meetingQuery.data?.items ?? [])
      .filter((m) => {
        const extra = m.extra ?? {};
        const linked = String(extra["leadRecordId"] ?? "");
        const leadRef = String(extra["leadReference"] ?? "");
        return (
          linked === raw.id ||
          (ref && (linked === ref || leadRef === ref || m.reference === ref))
        );
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [meetingQuery.data, raw]);

  const events = timelineQuery.data?.events ?? [];

  /* ---- Travel tab: everything linked to this lead ---- */
  const linkedQuotes = useMemo(() => {
    if (!raw || !lead) return [];
    return (quoteQuery.data?.items ?? []).filter(
      (row) =>
        String(row.extra?.["sourceLeadId"] ?? "") === raw.id ||
        (lead.phone && row.phone === lead.phone) ||
        (lead.email && row.email === lead.email),
    );
  }, [quoteQuery.data, raw, lead]);

  const linkedItineraries = useMemo(() => {
    if (!raw || !lead) return [];
    return (itineraryQuery.data?.items ?? []).filter(
      (row) =>
        String(row.extra?.["sourceLeadId"] ?? "") === raw.id ||
        (lead.phone && row.phone === lead.phone) ||
        (lead.email && row.email === lead.email),
    );
  }, [itineraryQuery.data, raw, lead]);

  const linkedBookings = useMemo(() => {
    if (!raw || !lead) return [];
    return (bookingQuery.data?.items ?? []).filter(
      (row) =>
        String(row.extra?.["sourceLeadId"] ?? "") === raw.id ||
        (lead.phone && row.phone === lead.phone) ||
        (lead.email && row.email === lead.email),
    );
  }, [bookingQuery.data, raw, lead]);

  const linkedInvoices = useMemo(() => {
    if (!raw || !lead) return [];
    return (invoiceQuery.data?.items ?? []).filter(
      (row) =>
        String(row.extra?.["leadRecordId"] ?? "") === raw.id ||
        (lead.phone && row.phone === lead.phone) ||
        (lead.email && row.email === lead.email),
    );
  }, [invoiceQuery.data, raw, lead]);

  const travelTotal =
    linkedQuotes.length + linkedItineraries.length + linkedBookings.length + linkedInvoices.length;

  const refreshAll = () => {
    void recordQuery.refetch();
    void timelineQuery.refetch();
    void callQuery.refetch();
    void taskQuery.refetch();
    void meetingQuery.refetch();
    void duplicatesQuery.refetch();
    toast.success("Lead refreshed");
  };

  /* ---- write helpers ---- */
  const pushTimeline = async (
    type: string,
    body: string,
    meta?: Record<string, unknown>,
  ) => {
    if (!recordId) return;
    await addTimelineEvent.mutateAsync({ recordId, type, body, ...(meta ? { meta } : {}) });
  };

  const handleStatus = async (status: string, comment: string) => {
    if (!raw) throw new Error("Wait for the lead to load first");
    await updateRecord.mutateAsync({
      id: raw.id,
      input: {
        status,
        ...(comment ? { notes: comment } : {}),
      },
    });
    await pushTimeline("status_change", `Status updated to ${status}${comment ? ` — ${comment}` : ""}`);
  };

  const handleAssign = async (staff: string) => {
    if (!raw) throw new Error("Wait for the lead to load first");
    const owner = staff === "Unassigned" ? "" : staff;
    await updateRecord.mutateAsync({ id: raw.id, input: { owner } });
    await pushTimeline("field_change", owner ? `Assigned to ${owner}` : "Lead unassigned", {
      field: "owner",
      to: owner,
    });
  };

  const handleFollowUpScheduled = async (o: {
    title: string;
    at: string;
    priority: string;
    sendWa?: boolean;
  }) => {
    if (!raw || !lead) throw new Error("Wait for the lead to load first");
    const normalized = o.at.includes("T") ? o.at : o.at.replace(" ", "T");
    const isoAt = normalized.split(":").length >= 3 ? normalized : `${normalized}:00`;
    const due = new Date(isoAt);
    if (Number.isNaN(due.getTime())) throw new Error("Invalid due date and time");
    await createTask.mutateAsync({
      title: o.title,
      date: isoAt,
      priority: o.priority === "High" || o.priority === "Urgent" ? o.priority : o.priority === "Low" ? "Low" : "Normal",
      ...(lead.assigned !== "Unassigned" ? { owner: lead.assigned } : {}),
      relatedModule: "leads",
      relatedRecordId: raw.id,
      contactPhone: lead.phone,
      notes: `Follow-up for ${lead.name}`,
    });
    await pushTimeline("note", `${o.title} · due ${formatDateTime(isoAt)}`, {
      event: "follow_up_scheduled",
    });
  };

  const handleMeetingScheduled = async (
    title: string,
    at: string,
    agenda: string,
    host: string,
  ) => {
    if (!raw || !lead) throw new Error("Save the lead before scheduling a meeting");
    const normalized = at.includes("T") ? at : at.replace(" ", "T");
    const isoAt =
      normalized.includes(":") && normalized.split(":").length === 2
        ? `${normalized}:00`
        : normalized;
    const date = new Date(isoAt);
    if (Number.isNaN(date.getTime())) throw new Error("Choose a valid meeting date and time");
    const meeting = await createMeeting.mutateAsync({
      name: title,
      detail: agenda,
      destination: lead.dest,
      owner: host,
      date: isoAt,
      status: "Scheduled",
      phone: lead.phone,
      email: lead.email,
      extra: {
        lead: lead.name,
        leadRecordId: raw.id,
        leadReference: raw.reference,
        mode: "Office",
        agenda,
        duration: 30,
      },
    });
    await api.post("/relations", { fromId: raw.id, toId: meeting.id, kind: "related" }).catch(() => undefined);
    await pushTimeline("relation_added", `Meeting scheduled: ${title} · ${formatDateTime(isoAt)}`, {
      event: "meeting_scheduled",
      meetingId: meeting.id,
    });
    toast.success("Meeting scheduled and linked to this lead");
  };

  const handleCallLogged = async (o: { outcome: string; notes: string; duration: string }) => {
    if (!raw || !lead) throw new Error("Wait for the lead to load first");
    const durationMinutes = Number.parseInt(o.duration, 10) || 0;
    await logCall.mutateAsync({
      contactName: lead.name,
      contactPhone: lead.phone,
      direction: "Outbound",
      outcome: o.outcome,
      durationMinutes,
      notes: o.notes,
      recordId: raw.id,
      owner: lead.assigned,
    });
  };

  const addNote = async () => {
    if (!recordId) return;
    const text = noteText.trim();
    if (!text) {
      toast.error("Write a note first");
      return;
    }
    try {
      await pushTimeline("note", text, { visibility: noteVisibility });
      setNoteText("");
      toast.success(noteVisibility === "internal" ? "Internal note added" : "Client-visible note added");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const saveConsent = async (next: ConsentInfo) => {
    if (!raw) return;
    try {
      await updateRecord.mutateAsync({
        id: raw.id,
        input: { extra: { ...(raw.extra ?? {}), consent: next } },
      });
      await pushTimeline(
        "field_change",
        `Consent updated — Do Not Call: ${next.dnc ? "Yes" : "No"}, WhatsApp: ${
          next.whatsapp ? "Opt-in" : "Opt-out"
        }, Email: ${next.email ? "Opt-in" : "Opt-out"}`,
      );
      toast.success("Consent preferences updated");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const saveTravelDetails = async () => {
    if (!raw) return;
    try {
      const cleanedTravelers = travelersDraft.filter(
        (t) => t.name.trim() || t.passport.trim() || t.dob.trim() || t.phone.trim(),
      );
      await updateRecord.mutateAsync({
        id: raw.id,
        input: {
          extra: {
            ...(raw.extra ?? {}),
            travelers: cleanedTravelers,
            payment: paymentDraft,
          },
        },
      });
      await pushTimeline(
        "field_change",
        `Traveller manifest (${cleanedTravelers.length}) and payment tracker updated`,
      );
      toast.success("Traveller & payment details saved");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const uploadAttachment = async (file: File) => {
    if (!raw) return;
    setUploadingDoc(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("moduleId", "leads");
      form.append("recordId", raw.id);
      await api.upload<AttachmentRow>("/uploads", form);
      await attachmentsQuery.refetch();
      await pushTimeline("note", `Document uploaded: ${file.name}`, {
        event: "document_uploaded",
        filename: file.name,
      });
      toast.success(`${file.name} uploaded`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploadingDoc(false);
    }
  };

  const removeAttachment = async (attachmentId: string) => {
    try {
      await api.delete<{ deleted: boolean }>(`/uploads/${attachmentId}`);
      await attachmentsQuery.refetch();
      toast.success("Document removed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const openAttachment = async (attachment: AttachmentRow) => {
    try {
      const blob = await api.blob(`/uploads/${attachment.id}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reopenLead = async () => {
    if (!raw) return;
    const reopenStatus =
      statuses.find((s) => /follow/i.test(s)) ??
      statuses.find((s) => /new/i.test(s)) ??
      statuses[0] ??
      "New";
    try {
      await handleStatus(reopenStatus, "Re-opened lead for follow-up");
      toast.success("Lead re-opened");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const saveEdit = async () => {
    if (!raw || !lead) return;
    if (!editForm.name.trim()) {
      toast.error("Lead name is required");
      return;
    }
    const extra = {
      ...(raw.extra ?? {}),
      tripType: editForm.tripType,
      travelDate: editForm.travelDate,
      hotel: editForm.hotel,
      vehicle: editForm.vehicle,
      pickup: editForm.pickup,
      drop: editForm.drop,
      subAssignees: editForm.subAssignees,
      tags: editForm.tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      expectedClose: editForm.expectedClose,
      probability: editForm.probability,
    };
    const input: Partial<RecordInput> = {
      name: editForm.name.trim(),
      phone: editForm.phone.trim(),
      email: editForm.email.trim(),
      source: editForm.source,
      destination: editForm.dest,
      status: editForm.status,
      stage: editForm.stage,
      owner: editForm.assigned === "Unassigned" ? "" : editForm.assigned,
      amount: Number(editForm.budget) || 0,
      pax: Number(editForm.pax) || 0,
      notes: editForm.notes,
      extra,
      ...(editForm.travelDate ? { date: editForm.travelDate } : {}),
    };
    try {
      await updateRecord.mutateAsync({ id: raw.id, input });
      await pushTimeline("field_change", "Lead details updated");
      toast.success("Lead updated");
      setEditOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const markTaskDone = async (taskId: string) => {
    try {
      await updateTask.mutateAsync({ id: taskId, input: { done: true } });
      await pushTimeline("note", "Follow-up marked as completed");
      toast.success("Follow-up completed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeTask = async (taskId: string) => {
    try {
      await deleteTask.mutateAsync(taskId);
      toast.success("Follow-up removed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const saveTaskEdit = async (taskId: string) => {
    if (!editTaskTitle.trim() || !editTaskAt) {
      toast.error("Title and due time are required");
      return;
    }
    try {
      await updateTask.mutateAsync({
        id: taskId,
        input: { title: editTaskTitle.trim(), date: new Date(editTaskAt).toISOString() },
      });
      setEditingTaskId(null);
      toast.success("Follow-up updated");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const saveMeetingEdit = async (meetingId: string) => {
    if (!editMeetingTitle.trim() || !editMeetingAt) {
      toast.error("Meeting title and time are required");
      return;
    }
    try {
      await updateMeeting.mutateAsync({
        id: meetingId,
        input: { name: editMeetingTitle.trim(), date: new Date(editMeetingAt).toISOString() },
      });
      setEditingMeetingId(null);
      toast.success("Meeting updated");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const completeMeeting = async (meetingId: string) => {
    try {
      await updateMeeting.mutateAsync({ id: meetingId, input: { status: "Completed" } });
      toast.success("Meeting marked completed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeMeeting = async (meetingId: string) => {
    try {
      await deleteMeeting.mutateAsync(meetingId);
      toast.success("Meeting removed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handoff = (target: "bookings" | "itineraries" | "invoices" | "quotations" | "vouchers") => {
    if (!raw || !lead) return;
    if (target === "vouchers") {
      const booking = linkedBookings[0];
      if (!booking) {
        toast.info("No booking yet for this lead");
        return;
      }
      onOpenChange(false);
      void navigate({ to: "/vouchers", search: { booking: booking.id } });
      toast.info("Vouchers are issued from a saved booking.");
      return;
    }
    window.sessionStorage.setItem(
      "crm.leadDraft",
      JSON.stringify({
        id: raw.id,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        destination: lead.dest,
        pax: lead.pax,
        budget: lead.budget,
        source: lead.source,
      }),
    );
    onOpenChange(false);
    if (target === "bookings") {
      void navigate({ to: "/bookings" });
      toast.info("Lead carried into the booking wizard. Confirm dates, price and suppliers before saving.");
    } else if (target === "itineraries") {
      void navigate({ to: "/itineraries" });
      toast.info("Lead carried into a new itinerary.");
    } else if (target === "invoices") {
      void navigate({ to: "/invoices" });
      toast.info("Lead carried into an invoice draft.");
    } else if (target === "quotations") {
      void navigate({ to: "/quotations" });
      toast.info("Lead carried into a quotation draft.");
    }
  };

  const convertToContact = async () => {
    if (!raw || !lead) return;
    try {
      const result = await api.post<{ alreadyProcessed: boolean }>("/conversions", {
        type: "lead-to-customer",
        sourceId: raw.id,
        idempotencyKey: crypto.randomUUID(),
        target: {
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          source: lead.source,
          status: "Prospect",
          amount: lead.budget,
          notes: `Auto-converted from Lead ${raw.reference ?? raw.id}`,
          extra: {
            leadReference: raw.reference ?? raw.id,
            companyName: "",
            designation: "",
            city: "",
            country: "India",
            tags: [],
            preferred: "WhatsApp",
            birthday: "",
            anniversary: "",
            lastContact: new Date().toISOString().slice(0, 10),
            leads: 1,
            bookings: 0,
            gstin: "",
          },
        },
      });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
      toast.success(
        `${result.alreadyProcessed ? "Existing contact linked" : "Contact created"} for "${lead.name}"`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const createCompanyFromLead = async () => {
    if (!raw || !lead) return;
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    try {
      await createCompany.mutateAsync({
        name: companyName.trim(),
        phone: lead.phone,
        email: lead.email,
        ...(lead.assigned !== "Unassigned" ? { owner: lead.assigned } : {}),
        status: "Prospect",
        notes: `Auto-created from Lead ${raw.reference ?? raw.id}`,
        extra: {
          industry: "Other",
          gstin: "",
          pan: "",
          website: "",
          billingAddress: "",
          city: "",
          state: "",
          country: "India",
          pincode: "",
          size: "11-50",
          tags: [],
          travelPolicy: "",
          costCentres: [],
          gstApplicable: false,
          paymentTerms: "Net 30",
        },
      });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "companies"] });
      setCompanyName("");
      setCompanyOpen(false);
      toast.success(`Company "${companyName.trim()}" created`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const duplicateLead = async () => {
    if (!raw || !lead) return;
    try {
      await createLead.mutateAsync({
        name: `${lead.name} (Copy)`,
        phone: lead.phone,
        email: lead.email,
        source: lead.source,
        destination: lead.dest === "—" ? "" : lead.dest,
        amount: lead.budget,
        pax: lead.pax,
        status: statuses[0] ?? "New",
        stage: lead.stage,
        notes: lead.notes ?? "",
        ...(lead.assigned !== "Unassigned" ? { owner: lead.assigned } : {}),
        extra: { ...(raw.extra ?? {}), duplicatedFrom: raw.reference ?? raw.id },
      });
      toast.success("Lead duplicated as a new lead");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDeleteLead = async () => {
    if (!raw) return;
    try {
      await deleteLead.mutateAsync(raw.id);
      toast.success(`Lead "${raw.name}" deleted`);
      setDeleteOpen(false);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const mergeDuplicate = async (mergeRef: string) => {
    if (!raw) return;
    try {
      await api.post("/workspace/leads/merge", { keep: raw.reference, merge: [mergeRef] });
      toast.success(`Merged ${mergeRef} into ${raw.reference}`);
      setMergeCandidateRef(null);
      void duplicatesQuery.refetch();
      void recordQuery.refetch();
      void attachmentsQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const waMessage = lead
    ? `Hello ${lead.name}, following up on your ${lead.dest !== "—" ? lead.dest : "travel"} enquiry. How can we help?`
    : "";

  const openWhatsAppWeb = () => {
    if (!raw || !lead) return;
    if (!consent.whatsapp) {
      toast.error("WhatsApp opt-in is off for this lead");
      return;
    }
    const url = whatsappWebUrl(lead.phone, waMessage);
    if (!url) {
      toast.error("Add a valid phone number before opening WhatsApp");
      return;
    }
    void logOutboundActivity({
      recordId: raw.id,
      type: "whatsapp",
      body: waMessage,
      meta: { channel: "WhatsApp Web" },
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const openWhatsAppWebWith = (message: string) => {
    if (!raw || !lead) return;
    if (!consent.whatsapp) {
      toast.error("WhatsApp opt-in is off for this lead");
      return;
    }
    if (!message.trim()) {
      toast.error("Write a message first");
      return;
    }
    const url = whatsappWebUrl(lead.phone, message);
    if (!url) {
      toast.error("Add a valid phone number before opening WhatsApp");
      return;
    }
    void logOutboundActivity({
      recordId: raw.id,
      type: "whatsapp",
      body: message,
      meta: { channel: "WhatsApp Web", template: true },
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const sendCrmWhatsApp = async () => {
    if (!raw || !lead) return;
    if (!consent.whatsapp) {
      toast.error("WhatsApp opt-in is off for this lead");
      return;
    }
    try {
      const result = await sendInCrmWhatsApp({
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        message: waMessage,
        recordId: raw.id,
      });
      if (result.delivery === "sent") toast.success(`Message sent to ${lead.name}`);
      else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const sendCustomWhatsApp = async (message: string) => {
    if (!raw || !lead) return;
    if (!consent.whatsapp) {
      toast.error("WhatsApp opt-in is off for this lead");
      return;
    }
    if (!message.trim()) {
      toast.error("Write a message first");
      return;
    }
    try {
      const result = await sendInCrmWhatsApp({
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        message,
        recordId: raw.id,
      });
      if (result.delivery === "sent") toast.success(`Message sent to ${lead.name}`);
      else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const openMail = () => {
    if (!raw || !lead) return;
    if (!consent.email) {
      toast.error("Email opt-in is off for this lead");
      return;
    }
    const url = mailtoUrl(lead.email, `Travel update — ${lead.dest !== "—" ? lead.dest : "your trip"}`, waMessage);
    if (!url) {
      toast.error("Add an email address before sending an email");
      return;
    }
    void logOutboundActivity({
      recordId: raw.id,
      type: "email",
      body: waMessage,
      meta: { subject: "Travel update" },
    });
    window.location.href = url;
  };

  const openMailWith = (message: string) => {
    if (!raw || !lead) return;
    if (!consent.email) {
      toast.error("Email opt-in is off for this lead");
      return;
    }
    if (!message.trim()) {
      toast.error("Write a message first");
      return;
    }
    const subject = `Travel update — ${lead.dest !== "—" ? lead.dest : "your trip"}`;
    const url = mailtoUrl(lead.email, subject, message);
    if (!url) {
      toast.error("Add an email address before sending an email");
      return;
    }
    void logOutboundActivity({
      recordId: raw.id,
      type: "email",
      body: message,
      meta: { subject, template: true },
    });
    window.location.href = url;
  };

  const callLead = () => {
    if (!lead) return;
    if (consent.dnc) {
      toast.error("This lead is marked Do Not Call");
      return;
    }
    const tel = lead.phone.replace(/[^+\d]/g, "");
    if (!tel) {
      toast.error("This lead has no phone number");
      return;
    }
    window.location.href = `tel:${tel}`;
  };

  const vac = raw ? {
    hotel: extraString(raw, "hotel", ""),
    vehicle: extraString(raw, "vehicle", ""),
    pickup: extraString(raw, "pickup", ""),
    drop: extraString(raw, "drop", ""),
    tripType: extraString(raw, "tripType", ""),
    travelDate: extraString(raw, "travelDate", ""),
  } : null;

  const score =
    raw && typeof raw.extra?.["score"] === "number"
      ? (raw.extra["score"] as number)
      : undefined;

  /* ---- real-world lead health + next-action signals ---- */
  const tags = useMemo<string[]>(() => {
    if (!raw) return [];
    const t = raw.extra?.["tags"];
    if (Array.isArray(t)) return t.map(String).filter(Boolean);
    if (typeof t === "string") return t.split(",").map((s) => s.trim()).filter(Boolean);
    return [];
  }, [raw]);

  const nextTask = tasks.find((t) => !t.done);
  const overdueTasks = tasks.filter((t) => !t.done && t.state === "Overdue");
  const nextMeeting = meetings.find((m) => !/completed|cancel/i.test(m.status));

  const ageDays = raw
    ? Math.max(0, Math.floor((Date.now() - new Date(raw.createdAt).getTime()) / 86_400_000))
    : 0;
  const lastActivityAt = events[0]?.createdAt ?? raw?.updatedAt ?? raw?.createdAt;
  const daysSinceActivity = lastActivityAt
    ? Math.max(0, Math.floor((Date.now() - new Date(lastActivityAt).getTime()) / 86_400_000))
    : 0;
  const staleLead = daysSinceActivity >= 7 && lead?.status !== "Lost" && lead?.status !== "Converted";

  const expectedClose = raw ? extraString(raw, "expectedClose", "") : "";
  const probability = raw ? extraString(raw, "probability", "") : "";

  /* ---- real-world signals: SLA, score breakdown, LTV, filters, merge preview ---- */
  const firstOutbound = useMemo(
    () =>
      events
        .filter((e) => /(call|whatsapp|email)/i.test(e.type))
        .slice()
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0],
    [events],
  );
  const createdMs = raw ? new Date(raw.createdAt).getTime() : Date.now();
  const hoursOpen = Math.max(0, (Date.now() - createdMs) / 3_600_000);
  const firstResponseHours = firstOutbound
    ? Math.max(0, (new Date(firstOutbound.createdAt).getTime() - createdMs) / 3_600_000)
    : null;
  const noFirstResponse =
    Boolean(raw) &&
    !firstOutbound &&
    hoursOpen > FIRST_RESPONSE_SLA_HOURS &&
    lead?.status !== "Lost" &&
    lead?.status !== "Converted";

  const computedScore = useMemo(() => {
    const empty = { total: 0, parts: [] as Array<{ label: string; points: number; max: number; hint: string }> };
    if (!raw || !lead) return empty;
    const profileFields = [
      lead.phone,
      lead.email,
      lead.source,
      lead.dest !== "—" ? lead.dest : "",
      lead.budget > 0 ? "yes" : "",
      lead.pax > 0 ? "yes" : "",
    ];
    const filled = profileFields.filter(Boolean).length;
    const profilePts = Math.round((filled / profileFields.length) * 30);
    const activityCount = events.length + (callQuery.data?.length ?? 0);
    const engagementPts = Math.min(30, activityCount * 5);
    const stagePts = lead.stage === "Hot" ? 25 : lead.stage === "Warm" ? 15 : 5;
    const recencyPts = daysSinceActivity <= 3 ? 15 : daysSinceActivity <= 7 ? 8 : 0;
    return {
      total: profilePts + engagementPts + stagePts + recencyPts,
      parts: [
        {
          label: "Profile completeness",
          points: profilePts,
          max: 30,
          hint: `${filled}/${profileFields.length} key fields filled`,
        },
        {
          label: "Engagement",
          points: engagementPts,
          max: 30,
          hint: `${activityCount} timeline event(s) / call log(s)`,
        },
        { label: "Stage", points: stagePts, max: 25, hint: `${lead.stage} stage` },
        {
          label: "Recency",
          points: recencyPts,
          max: 15,
          hint: daysSinceActivity === 0 ? "Active today" : `${daysSinceActivity}d since last activity`,
        },
      ],
    };
  }, [raw, lead, events, callQuery.data, daysSinceActivity]);

  const lifetimeBilled = useMemo(
    () => linkedInvoices.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
    [linkedInvoices],
  );
  const repeatCustomer = linkedBookings.length + linkedInvoices.length >= 2;

  const hasEventFilters =
    eventType !== "all" ||
    eventVisibility !== "all" ||
    eventSearch.trim() !== "" ||
    eventFrom !== "" ||
    eventTo !== "";

  const filteredEvents = useMemo(() => {
    const fromMs = eventFrom ? new Date(`${eventFrom}T00:00:00`).getTime() : null;
    const toMs = eventTo ? new Date(`${eventTo}T23:59:59.999`).getTime() : null;
    const query = eventSearch.trim().toLowerCase();
    return events.filter((event) => {
      if (eventType !== "all" && !event.type.toLowerCase().includes(eventType)) return false;
      const vis =
        typeof event.meta?.["visibility"] === "string" ? String(event.meta["visibility"]) : "";
      if (eventVisibility === "internal" && vis !== "internal") return false;
      if (eventVisibility === "client" && vis === "internal") return false;
      const at = new Date(event.createdAt).getTime();
      if (fromMs != null && at < fromMs) return false;
      if (toMs != null && at > toMs) return false;
      if (query) {
        const hay = `${event.type} ${event.body} ${event.actorName ?? ""} ${String(
          event.meta?.["title"] ?? "",
        )}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [events, eventType, eventVisibility, eventSearch, eventFrom, eventTo]);

  const payTotal = Number(paymentDraft.total) || 0;
  const payAdvance = Number(paymentDraft.advance) || 0;
  const payBalance = Math.max(0, payTotal - payAdvance);
  const payPercent = payTotal > 0 ? Math.min(100, Math.round((payAdvance / payTotal) * 100)) : 0;

  const mergeTarget = mergeCandidateRef
    ? otherDuplicates.find((rec) => rec.reference === mergeCandidateRef)
    : undefined;
  const mergeGaps: string[] = [];
  if (raw && mergeTarget) {
    if (!raw.phone && mergeTarget.phone) mergeGaps.push("phone");
    if (!raw.email && mergeTarget.email) mergeGaps.push("email");
  }

  const nextStep = lead
    ? (() => {
        const s = `${lead.status} ${lead.stage}`.toLowerCase();
        if (/lost|not interested/.test(s)) {
          return { label: "Re-open lead", run: () => void reopenLead() };
        }
        if (/converted/.test(s)) {
          return { label: "Create booking", run: () => handoff("bookings") };
        }
        if (/quotation/.test(s)) {
          return { label: "Send invoice", run: () => handoff("invoices") };
        }
        if (/interested|hot/.test(s)) {
          return { label: "Send quotation", run: () => handoff("quotations") };
        }
        return { label: "Call now", run: callLead };
      })()
    : null;

  const noteTemplates = [
    "Quotation sent — awaiting client confirmation.",
    "Payment reminder — advance pending to confirm booking.",
    "Itinerary ready — shared with the client for review.",
    "Followed up; client will revert with travel dates.",
    "Client not reachable — will retry tomorrow.",
  ];

  const mobileActionBtn =
    "inline-flex shrink-0 items-center gap-1 rounded-lg border border-border/70 bg-card px-2.5 py-1.5 text-[11.5px] font-medium text-foreground hover:bg-accent";
  const railBtn =
    "flex w-[58px] flex-col items-center gap-1 rounded-[12px] px-1 py-2 text-[10px] font-medium leading-tight text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

  const tripItems: Array<{ label: string; value: string; icon: ReactNode }> =
    raw && lead && vac
      ? [
          {
            label: "Travel Dates",
            value: vac.travelDate ? formatDate(vac.travelDate) : "—",
            icon: <CalendarDays className="h-3.5 w-3.5" />,
          },
          {
            label: "Travellers Count",
            value: `${lead.pax} pax`,
            icon: <Users className="h-3.5 w-3.5" />,
          },
          {
            label: "Hotel / Category",
            value: vac.hotel || "—",
            icon: <Building2 className="h-3.5 w-3.5" />,
          },
          {
            label: "Vehicle Preference",
            value: vac.vehicle || "—",
            icon: <Car className="h-3.5 w-3.5" />,
          },
          {
            label: "Pickup Location",
            value: vac.pickup || "—",
            icon: <MapPin className="h-3.5 w-3.5" />,
          },
          {
            label: "Drop Location",
            value: vac.drop || "—",
            icon: <Navigation className="h-3.5 w-3.5" />,
          },
          {
            label: "Trip Type",
            value: vac.tripType || "—",
            icon: <MapIcon className="h-3.5 w-3.5" />,
          },
          {
            label: "Destination",
            value: lead.dest,
            icon: <Plane className="h-3.5 w-3.5" />,
          },
          {
            label: "Budget",
            value: inr(lead.budget),
            icon: <Wallet className="h-3.5 w-3.5" />,
          },
        ]
      : [];

  return (
    <>
      <Sheet open={open && Boolean(recordId)} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[1440px]"
        >
          <SheetTitle className="sr-only">
            {lead ? `${lead.name} — lead details` : "Lead details"}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Contact, trip details, activity, follow-ups and meetings for this lead.
          </SheetDescription>

          {recordQuery.isLoading && !raw && (
            <div className="grid flex-1 place-items-center p-10 text-sm text-muted-foreground">
              Loading lead…
            </div>
          )}

          {!recordQuery.isLoading && !raw && (
            <div className="grid flex-1 place-items-center p-10 text-center">
              <div>
                <p className="text-sm font-semibold text-foreground">Lead could not be loaded</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  The record may have been removed or you may not have access.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}

          {raw && lead && (
            <div className="flex min-h-0 flex-1">
              {/* Main area */}
              <div className="flex min-w-0 flex-1 flex-col">
                {/* Header */}
                <div className="border-b border-border/70 px-5 pb-4 pt-4 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => setScoreOpen(true)}
                        title="Lead score — click for breakdown"
                        aria-label="Lead score breakdown"
                        className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-[3px] border-success/70 text-[15px] font-bold text-success transition-colors hover:bg-success-soft"
                      >
                        {Math.round(score ?? computedScore.total)}
                      </button>
                      <div className="min-w-0">
                        <h2 className="truncate text-[22px] font-semibold leading-tight tracking-[-0.03em] text-foreground">
                          {lead.name}
                        </h2>
                        <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                          {raw.detail || `${lead.source} Lead — ${lead.dest}`}
                        </p>
                        {otherDuplicates.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setDuplicatesOpen((v) => !v)}
                            className="mt-1 inline-flex max-w-full items-center gap-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
                          >
                            <span className="shrink-0">Duplicate Leads:</span>
                            <Pill tone="red">
                              {otherDuplicates[0]?.name}
                              {otherDuplicates.length > 1 ? ` +${otherDuplicates.length - 1}` : ""}
                            </Pill>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <UpdateStatusModal
                        name={lead.name}
                        current={lead.status}
                        options={statuses}
                        onStatus={handleStatus}
                        trigger={
                          <Button variant="outline" size="sm">
                            <RefreshCw className="h-3.5 w-3.5" />
                            Status
                          </Button>
                        }
                      />
                      <FollowUpModal
                        leadName={lead.name}
                        onScheduled={handleFollowUpScheduled}
                        trigger={
                          <Button variant="outline" size="sm">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Follow Up
                          </Button>
                        }
                      />
                      <MeetingModal
                        leadName={lead.name}
                        onScheduled={handleMeetingScheduled}
                        trigger={
                          <Button variant="outline" size="sm">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Schedule Meeting
                          </Button>
                        }
                      />
                      <Button variant="outline" size="sm" onClick={refreshAll} title="Refresh lead" aria-label="Refresh lead">
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Next-action / lead-health strip */}
                {(overdueTasks.length > 0 ||
                  nextTask ||
                  nextMeeting ||
                  staleLead ||
                  noFirstResponse ||
                  firstResponseHours != null ||
                  Boolean(nextStep)) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border/70 bg-muted/30 px-5 py-2 text-[12px] sm:px-6">
                    {overdueTasks.length > 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {overdueTasks.length} overdue follow-up
                        {overdueTasks.length > 1 ? "s" : ""}
                        {overdueTasks[0] ? ` — ${overdueTasks[0].title}` : ""}
                      </span>
                    ) : nextTask ? (
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <Clock className="h-3.5 w-3.5 text-warning" />
                        Next follow-up: <span className="font-medium">{nextTask.title}</span>
                        <span className="text-muted-foreground">· {timeAgo(nextTask.date)}</span>
                      </span>
                    ) : null}
                    {nextMeeting && (
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <CalendarDays className="h-3.5 w-3.5 text-primary" />
                        Next meeting: <span className="font-medium">{nextMeeting.name}</span>
                        <span className="text-muted-foreground">· {timeAgo(nextMeeting.date)}</span>
                      </span>
                    )}
                    {staleLead && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-warning">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        No activity for {daysSinceActivity} days
                      </span>
                    )}
                    {noFirstResponse ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        No first response — {Math.floor(hoursOpen)}h since creation
                      </span>
                    ) : firstResponseHours != null ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5",
                          firstResponseHours <= FIRST_RESPONSE_SLA_HOURS
                            ? "text-muted-foreground"
                            : "font-medium text-warning",
                        )}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        First response {formatHours(firstResponseHours)}
                        {firstResponseHours > FIRST_RESPONSE_SLA_HOURS ? " (past SLA)" : ""}
                      </span>
                    ) : null}
                    {nextStep && (
                      <button
                        type="button"
                        onClick={nextStep.run}
                        className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        Next step: {nextStep.label} →
                      </button>
                    )}
                  </div>
                )}

                {/* Summary strip */}
                <div className="grid grid-cols-2 gap-px border-b border-border/70 bg-border/60 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    {
                      label: "Phone",
                      value: lead.phone ? (
                        <a href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`} className="hover:text-primary hover:underline">
                          {lead.phone}
                        </a>
                      ) : (
                        "—"
                      ),
                      icon: <Phone className="h-3.5 w-3.5 text-primary" />,
                    },
                    {
                      label: "Status",
                      value: <StatusPill v={lead.status} />,
                      icon: <RefreshCw className="h-3.5 w-3.5 text-success" />,
                    },
                    {
                      label: "Stage",
                      value: <Pill tone={toneFor(lead.stage)}>{lead.stage}</Pill>,
                      icon: <Clock className="h-3.5 w-3.5 text-warning" />,
                    },
                    {
                      label: "Source",
                      value: lead.source,
                      icon: <MessageCircle className="h-3.5 w-3.5 text-violet" />,
                    },
                    {
                      label: "Assigned To",
                      value: lead.assigned,
                      icon: <Users className="h-3.5 w-3.5 text-primary" />,
                    },
                    {
                      label: "Sub-assignees",
                      value: (
                        <span className="inline-flex items-center gap-1">
                          {extraString(raw, "subAssignees", "") || "None"}
                          <button
                            type="button"
                            title="Edit sub-assignees"
                            aria-label="Edit sub-assignees"
                            onClick={() => setEditOpen(true)}
                            className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </span>
                      ),
                      icon: <Users className="h-3.5 w-3.5 text-warning" />,
                    },
                  ].map((cell) => (
                    <div key={cell.label} className="flex min-w-0 items-center gap-2 bg-card px-4 py-2.5">
                      {cell.icon}
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                          {cell.label}
                        </p>
                        <div className="mt-0.5 truncate text-[12.5px] font-semibold text-foreground">
                          {cell.value}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick actions on small screens (the right rail is desktop-only) */}
                <div className="flex gap-1.5 overflow-x-auto border-b border-border/70 bg-card px-4 py-2 sm:hidden">
                  <button type="button" onClick={callLead} className={mobileActionBtn}>
                    <Phone className="h-3.5 w-3.5 text-primary" /> Call
                  </button>
                  <button type="button" onClick={openWhatsAppWeb} className={mobileActionBtn}>
                    <MessageCircle className="h-3.5 w-3.5 text-success" /> WhatsApp
                  </button>
                  <button type="button" onClick={openMail} className={mobileActionBtn}>
                    <Mail className="h-3.5 w-3.5 text-destructive" /> Mail
                  </button>
                  <button type="button" onClick={() => handoff("bookings")} className={mobileActionBtn}>
                    <Plane className="h-3.5 w-3.5 text-success" /> Book Tour
                  </button>
                  <button type="button" onClick={() => handoff("quotations")} className={mobileActionBtn}>
                    <FileText className="h-3.5 w-3.5 text-destructive" /> Quote
                  </button>
                  <button type="button" onClick={() => handoff("invoices")} className={mobileActionBtn}>
                    <Receipt className="h-3.5 w-3.5 text-warning" /> Invoice
                  </button>
                  <button type="button" onClick={() => setEditOpen(true)} className={mobileActionBtn}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => setTemplatesOpen(true)} className={mobileActionBtn}>
                    <LayoutTemplate className="h-3.5 w-3.5 text-primary" /> Templates
                  </button>
                  <AssignModal
                    leadName={lead.name}
                    current={lead.assigned}
                    onAssign={handleAssign}
                    trigger={
                      <button type="button" className={mobileActionBtn}>
                        <UserPlus className="h-3.5 w-3.5 text-violet" /> Assign
                      </button>
                    }
                  />
                </div>

                {/* Body */}
                <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[290px_minmax(0,1fr)_280px]">
                  {/* Left column */}
                  <div className="space-y-3 border-b border-border/70 bg-muted/20 p-4 lg:border-b-0 lg:border-r">
                    {/* Contact */}
                    <div className="rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-foreground">Contact</p>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Call on phone"
                            aria-label="Call on phone"
                            onClick={callLead}
                            className="grid h-6 w-6 place-items-center rounded-md border border-border/70 text-primary hover:bg-accent"
                          >
                            <Phone className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Open WhatsApp Web"
                            aria-label="Open WhatsApp Web"
                            onClick={openWhatsAppWeb}
                            className="grid h-6 w-6 place-items-center rounded-md border border-border/70 text-success hover:bg-accent"
                          >
                            <MessageCircle className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Send email"
                            aria-label="Send email"
                            onClick={openMail}
                            className="grid h-6 w-6 place-items-center rounded-md border border-border/70 text-destructive hover:bg-accent"
                          >
                            <Mail className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5 text-[12.5px]">
                        <p className="truncate font-semibold text-foreground" title={lead.phone}>
                          {lead.phone || "No phone number"}
                        </p>
                        <p className="truncate text-muted-foreground" title={lead.email}>
                          {lead.email || "No email address"}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground/80">
                          Ref {raw.reference || "—"} · Lead created {formatDate(raw.createdAt)} ·{" "}
                          {ageDays === 0 ? "new today" : `${ageDays}d old`}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground/80">
                          Last activity {timeAgo(lastActivityAt ?? "")}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground/80">
                          {linkedBookings.length} booking{linkedBookings.length === 1 ? "" : "s"} ·
                          Lifetime billed {inr(lifetimeBilled)}
                        </p>
                        {(repeatCustomer || consent.dnc) && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {repeatCustomer && <Pill tone="violet">Repeat customer</Pill>}
                            {consent.dnc && <Pill tone="red">Do Not Call</Pill>}
                          </div>
                        )}
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {tags.map((tag) => (
                              <Pill key={tag} tone="blue">
                                {tag}
                              </Pill>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-foreground">
                          Consent & Channel Opt-in
                        </p>
                        {consent.dnc && <Pill tone="red">DNC</Pill>}
                      </div>
                      <div className="space-y-1.5">
                        {(
                          [
                            {
                              key: "dnc",
                              label: "Do Not Call",
                              value: consent.dnc,
                              on: "Yes",
                              off: "No",
                              tone: "red",
                            },
                            {
                              key: "whatsapp",
                              label: "WhatsApp opt-in",
                              value: consent.whatsapp,
                              on: "Opt-in",
                              off: "Opt-out",
                              tone: "green",
                            },
                            {
                              key: "email",
                              label: "Email opt-in",
                              value: consent.email,
                              on: "Opt-in",
                              off: "Opt-out",
                              tone: "green",
                            },
                          ] as Array<{
                            key: keyof ConsentInfo;
                            label: string;
                            value: boolean;
                            on: string;
                            off: string;
                            tone: Tone;
                          }>
                        ).map((row) => (
                          <button
                            key={row.key}
                            type="button"
                            onClick={() =>
                              void saveConsent({ ...consent, [row.key]: !row.value })
                            }
                            className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-border/70 bg-muted/30 px-2.5 py-1.5 text-[12px] text-foreground transition-colors hover:bg-accent/60"
                          >
                            <span>{row.label}</span>
                            <Pill tone={row.value ? row.tone : "gray"}>
                              {row.value ? row.on : row.off}
                            </Pill>
                          </button>
                        ))}
                      </div>
                      <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
                        Outbound calls, WhatsApp and email are blocked when a channel is opted out.
                      </p>
                    </div>

                    <div className="rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-foreground">Trip Details</p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handoff("bookings")}
                            className="rounded-md px-2 py-1 text-[11px] font-semibold text-success hover:bg-success-soft"
                          >
                            + Book Tour
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditOpen(true)}
                            className="rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-info-soft"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {tripItems.map((item, i) => (
                          <div
                            key={item.label}
                            className={cn(
                              "min-w-0 rounded-[11px] bg-muted/55 px-2.5 py-2",
                              i === tripItems.length - 1 && "col-span-2",
                            )}
                          >
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              {item.icon}
                              <span className="truncate text-[10.5px] font-medium">{item.label}</span>
                            </div>
                            <p className="mt-0.5 truncate text-[12.5px] font-semibold text-foreground" title={item.value}>
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <p className="text-[11.5px] font-semibold text-muted-foreground">
                        Special Requests / Notes
                      </p>
                      <div className="mt-2 rounded-[11px] bg-muted/55 px-3 py-2.5 text-[12.5px] leading-relaxed text-foreground">
                        {lead.notes?.trim() ? lead.notes : "No special requests"}
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-[16px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <button
                        type="button"
                        onClick={() => setDuplicatesOpen((v) => !v)}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left"
                      >
                        <span className="flex items-center gap-2 text-[12.5px] font-semibold text-foreground">
                          Duplicate Leads
                          <Pill tone={otherDuplicates.length > 0 ? "red" : "gray"}>
                            {otherDuplicates.length}
                          </Pill>
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform",
                            duplicatesOpen && "rotate-180",
                          )}
                        />
                      </button>
                      {duplicatesOpen && (
                        <div className="space-y-2 border-t border-border/60 p-3">
                          {otherDuplicates.length === 0 ? (
                            <p className="text-[12px] text-muted-foreground">
                              No other leads share this phone or email.
                            </p>
                          ) : (
                            otherDuplicates.map((rec) => (
                              <div
                                key={rec.id || rec.reference}
                                className="rounded-[11px] border border-border/70 bg-muted/30 p-2.5"
                              >
                                <p className="truncate text-[12.5px] font-semibold text-foreground">
                                  {rec.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                  {rec.reference} · {rec.status} · {rec.date}
                                </p>
                                <div className="mt-2 flex gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-[11px]"
                                    onClick={() => {
                                      if (rec.id) onOpenLead?.(rec.id);
                                    }}
                                  >
                                    Open
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-[11px]"
                                    onClick={() => setMergeCandidateRef(rec.reference)}
                                  >
                                    Merge
                                  </Button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Center column */}
                  <div className="min-w-0 border-b border-border/70 lg:border-b-0 lg:border-r">
                    <div className="flex gap-1 overflow-x-auto border-b border-border/70 px-4">
                      {TABS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTab(t)}
                          className={cn(
                            "whitespace-nowrap border-b-2 px-3 py-3 text-[12.5px] font-semibold transition-colors",
                            tab === t
                              ? "border-primary text-primary"
                              : "border-transparent text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    <div className="p-4">
                      {tab === "Activities" && (
                        <div className="space-y-4">
                          {filteredEvents.length === 0 ? (
                            <p className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                              {events.length === 0
                                ? "No activity yet. Add a note, log a call or schedule a follow-up."
                                : "No activity matches these filters."}
                            </p>
                          ) : (
                            <ol className="relative space-y-4 border-l border-border/80 pl-5">
                              {filteredEvents.map((event) => (
                                <li key={event.id} className="relative">
                                  <span
                                    className={cn(
                                      "absolute -left-[27px] grid h-5 w-5 place-items-center rounded-full ring-4 ring-card",
                                      eventTone(event.type) === "green"
                                        ? "bg-success-soft text-success"
                                        : eventTone(event.type) === "orange"
                                          ? "bg-warning-soft text-warning"
                                          : eventTone(event.type) === "violet"
                                            ? "bg-violet-soft text-violet"
                                            : eventTone(event.type) === "gray"
                                              ? "bg-muted text-muted-foreground"
                                              : "bg-info-soft text-primary",
                                    )}
                                  >
                                    {eventIcon(event.type)}
                                  </span>
                                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="text-[12.5px] font-semibold text-foreground">
                                        {typeof event.meta?.["title"] === "string" && event.meta["title"]
                                          ? String(event.meta["title"])
                                          : typeLabel(event.type)}
                                      </p>
                                      {typeof event.meta?.["visibility"] === "string" && (
                                        <Pill
                                          tone={
                                            event.meta["visibility"] === "internal" ? "violet" : "blue"
                                          }
                                        >
                                          {event.meta["visibility"] === "internal"
                                            ? "Internal"
                                            : "Client-visible"}
                                        </Pill>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-muted-foreground">
                                      {timeAgo(event.createdAt)}
                                    </span>
                                  </div>
                                  {event.body && (
                                    <p className="mt-0.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-muted-foreground">
                                      {event.body}
                                    </p>
                                  )}
                                  <p className="mt-0.5 text-[11px] text-muted-foreground/80">
                                    By {event.actorName ?? "System"}
                                  </p>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      )}

                      {tab === "History" && (
                        <div>
                          {events.filter((e) =>
                            /status|field|relation/.test(e.type.toLowerCase()),
                          ).length === 0 ? (
                            <p className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                              No status or field changes recorded yet.
                            </p>
                          ) : (
                            <ol className="relative space-y-4 border-l border-border/80 pl-5">
                              {events
                                .filter((e) => /status|field|relation/.test(e.type.toLowerCase()))
                                .map((event) => (
                                  <li key={event.id} className="relative">
                                    <span className="absolute -left-[27px] grid h-5 w-5 place-items-center rounded-full bg-info-soft text-primary ring-4 ring-card">
                                      <HistoryIcon className="h-3 w-3" />
                                    </span>
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                      <p className="text-[12.5px] font-semibold text-foreground">
                                        {typeLabel(event.type)}
                                      </p>
                                      <span className="text-[11px] text-muted-foreground">
                                        {formatDateTime(event.createdAt)}
                                      </span>
                                    </div>
                                    {event.body && (
                                      <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                                        {event.body}
                                      </p>
                                    )}
                                    <p className="mt-0.5 text-[11px] text-muted-foreground/80">
                                      By {event.actorName ?? "System"}
                                    </p>
                                  </li>
                                ))}
                            </ol>
                          )}
                        </div>
                      )}

                      {tab === "Call Logs" && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] text-muted-foreground">
                              {(callQuery.data ?? []).length} call(s) logged
                            </p>
                            <CallModal
                              leadName={lead.name}
                              phone={lead.phone}
                              onLogged={handleCallLogged}
                              trigger={
                                <Button size="sm" variant="outline">
                                  <PhoneCall className="h-3.5 w-3.5" />
                                  Log Call
                                </Button>
                              }
                            />
                          </div>
                          {(callQuery.data ?? []).length === 0 ? (
                            <p className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                              No calls logged yet for this lead.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {(callQuery.data ?? []).map((call) => (
                                <div
                                  key={call.id}
                                  className="rounded-[12px] border border-border/70 bg-card px-3 py-2.5"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <StatusPill v={call.outcome} />
                                    <span className="text-[11.5px] text-muted-foreground">
                                      {call.direction} · {call.durationMinutes} min
                                    </span>
                                    <span className="ml-auto text-[11px] text-muted-foreground">
                                      {timeAgo(call.calledAt)}
                                    </span>
                                  </div>
                                  {call.notes && (
                                    <p className="mt-1 text-[12.5px] text-muted-foreground">{call.notes}</p>
                                  )}
                                  <p className="mt-1 text-[11px] text-muted-foreground/80">
                                    By {call.owner || "—"}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {tab === "Lead Info" && (
                        <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[12.5px]">
                          {[
                            ["Reference", raw.reference || "—"],
                            ["Name", lead.name],
                            ["Phone", lead.phone || "—"],
                            ["Email", lead.email || "—"],
                            ["Source", lead.source],
                            ["Status", <StatusPill key="s" v={lead.status} />],
                            ["Stage", <Pill key="st" tone={toneFor(lead.stage)}>{lead.stage}</Pill>],
                            ["Destination", lead.dest],
                            ["Travellers", `${lead.pax} pax`],
                            ["Budget", inr(lead.budget)],
                            ["Trip Type", vac?.tripType || "—"],
                            ["Travel Date", vac?.travelDate ? formatDate(vac.travelDate) : "—"],
                            ["Hotel", vac?.hotel || "—"],
                            ["Vehicle", vac?.vehicle || "—"],
                            ["Pickup", vac?.pickup || "—"],
                            ["Drop", vac?.drop || "—"],
                            ["Assigned To", lead.assigned],
                            ["Sub-assignees", extraString(raw, "subAssignees", "") || "None"],
                            ["Tags", tags.length > 0 ? tags.join(", ") : "—"],
                            ["Expected Close", expectedClose ? formatDate(expectedClose) : "—"],
                            ["Win Probability", probability ? `${probability}%` : "—"],
                            ["Created", formatDateTime(raw.createdAt)],
                            ["Last Updated", timeAgo(raw.updatedAt)],
                          ].map(([label, value]) => (
                            <div key={String(label)} className="contents">
                              <span className="text-muted-foreground">{label}</span>
                              <span className="min-w-0 break-words font-medium text-foreground">
                                {value as ReactNode}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {tab === "Travel" && (
                        <div className="space-y-4">
                          {/* Traveller manifest */}
                          <div className="rounded-[14px] border border-border/70 bg-card p-3.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-[12.5px] font-semibold text-foreground">
                                  Traveller Manifest
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {travelersDraft.length} traveller
                                  {travelersDraft.length === 1 ? "" : "s"} captured · lead has{" "}
                                  {lead.pax} pax
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-[11px]"
                                  onClick={() =>
                                    setTravelersDraft((list) => [
                                      ...list,
                                      {
                                        id: crypto.randomUUID(),
                                        name: "",
                                        age: "",
                                        dob: "",
                                        passport: "",
                                        phone: "",
                                      },
                                    ])
                                  }
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Add traveller
                                </Button>
                                <Button
                                  size="sm"
                                  className="h-7 px-2 text-[11px]"
                                  disabled={updateRecord.isPending}
                                  onClick={() => void saveTravelDetails()}
                                >
                                  {updateRecord.isPending ? "Saving…" : "Save"}
                                </Button>
                              </div>
                            </div>
                            {travelersDraft.length === 0 ? (
                              <p className="mt-2 rounded-[11px] border border-dashed border-border px-3 py-4 text-center text-[12px] text-muted-foreground">
                                No travellers added yet. Capture name, age, DOB, passport/ID and
                                phone for booking, visa and insurance work.
                              </p>
                            ) : (
                              <div className="mt-2 space-y-2">
                                {travelersDraft.map((traveller, index) => (
                                  <div
                                    key={traveller.id}
                                    className="rounded-[11px] border border-border/70 bg-muted/30 p-2.5"
                                  >
                                    <div className="mb-1.5 flex items-center justify-between">
                                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Traveller {index + 1}
                                      </span>
                                      <button
                                        type="button"
                                        title="Remove traveller"
                                        aria-label="Remove traveller"
                                        onClick={() =>
                                          setTravelersDraft((list) =>
                                            list.filter((row) => row.id !== traveller.id),
                                          )
                                        }
                                        className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-destructive"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-6">
                                      {(
                                        [
                                          ["name", "Full name (as per passport)", "text", "e.g. Tushar Mohan"],
                                          ["age", "Age", "number", "32"],
                                          ["dob", "Date of birth", "date", ""],
                                          ["passport", "Passport / ID", "text", "Z1234567"],
                                          ["phone", "Phone", "text", "+91 …"],
                                        ] as Array<[keyof Omit<Traveler, "id">, string, string, string]>
                                      ).map(([field, label, type, placeholder]) => (
                                        <label
                                          key={field}
                                          className={cn("block", field === "name" && "sm:col-span-2")}
                                        >
                                          <span className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
                                            {label}
                                          </span>
                                          <input
                                            type={type}
                                            className={cn(inputCls, "h-8 py-1 text-[12px]")}
                                            placeholder={placeholder}
                                            value={traveller[field]}
                                            onChange={(e) =>
                                              setTravelersDraft((list) =>
                                                list.map((row) =>
                                                  row.id === traveller.id
                                                    ? { ...row, [field]: e.target.value }
                                                    : row,
                                                ),
                                              )
                                            }
                                          />
                                        </label>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Payment / advance tracker */}
                          <div className="rounded-[14px] border border-border/70 bg-card p-3.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-[12.5px] font-semibold text-foreground">
                                  Payment / Advance Tracker
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  Advance received vs balance due for this booking.
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Pill tone="blue">Total {inr(payTotal)}</Pill>
                                <Pill tone="green">Received {inr(payAdvance)}</Pill>
                                <Pill
                                  tone={
                                    payBalance > 0
                                      ? paymentDraft.dueDate &&
                                        new Date(paymentDraft.dueDate).getTime() < Date.now()
                                        ? "red"
                                        : "orange"
                                      : "green"
                                  }
                                >
                                  Balance {inr(payBalance)}
                                </Pill>
                              </div>
                            </div>
                            <div className="mt-2 grid gap-2 sm:grid-cols-4">
                              {(
                                [
                                  ["total", "Total package value (₹)", "number", "0"],
                                  ["advance", "Advance received (₹)", "number", "0"],
                                ] as Array<[keyof PaymentInfo, string, string, string]>
                              ).map(([field, label, type, placeholder]) => (
                                <label key={field} className="block">
                                  <span className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
                                    {label}
                                  </span>
                                  <input
                                    type={type}
                                    className={cn(inputCls, "h-8 py-1 text-[12px]")}
                                    placeholder={placeholder}
                                    value={paymentDraft[field]}
                                    onChange={(e) =>
                                      setPaymentDraft((p) => ({ ...p, [field]: e.target.value }))
                                    }
                                  />
                                </label>
                              ))}
                              <label className="block">
                                <span className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
                                  Payment mode
                                </span>
                                <select
                                  className={cn(inputCls, "h-8 py-1 text-[12px]")}
                                  value={paymentDraft.mode}
                                  onChange={(e) =>
                                    setPaymentDraft((p) => ({ ...p, mode: e.target.value }))
                                  }
                                >
                                  <option value="">Select mode</option>
                                  {PAYMENT_MODES.map((m) => (
                                    <option key={m}>{m}</option>
                                  ))}
                                </select>
                              </label>
                              <label className="block">
                                <span className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
                                  Balance due date
                                </span>
                                <input
                                  type="date"
                                  className={cn(inputCls, "h-8 py-1 text-[12px]")}
                                  value={paymentDraft.dueDate}
                                  onChange={(e) =>
                                    setPaymentDraft((p) => ({ ...p, dueDate: e.target.value }))
                                  }
                                />
                              </label>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <div className="h-1.5 min-w-[120px] flex-1 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-success transition-all"
                                  style={{ width: `${payPercent}%` }}
                                />
                              </div>
                              <span className="w-9 text-right text-[11px] font-semibold text-muted-foreground">
                                {payPercent}%
                              </span>
                              <Button
                                size="sm"
                                className="h-7 px-2 text-[11px]"
                                disabled={updateRecord.isPending}
                                onClick={() => void saveTravelDetails()}
                              >
                                {updateRecord.isPending ? "Saving…" : "Save payment"}
                              </Button>
                            </div>
                            {paymentDraft.dueDate && payBalance > 0 && (
                              <p
                                className={cn(
                                  "mt-1 text-[10.5px]",
                                  new Date(paymentDraft.dueDate).getTime() < Date.now()
                                    ? "text-destructive"
                                    : "text-muted-foreground",
                                )}
                              >
                                Balance due {formatDate(paymentDraft.dueDate)}
                                {new Date(paymentDraft.dueDate).getTime() < Date.now()
                                  ? " — overdue"
                                  : ""}
                              </p>
                            )}
                          </div>

                          {travelTotal === 0 ? (
                            <p className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                              No quotations, itineraries, bookings or invoices for this lead yet.
                            </p>
                          ) : (
                            [
                              { title: "Quotations", rows: linkedQuotes },
                              { title: "Itineraries", rows: linkedItineraries },
                              { title: "Bookings", rows: linkedBookings },
                              { title: "Invoices", rows: linkedInvoices },
                            ]
                              .filter((section) => section.rows.length > 0)
                              .map((section) => (
                                <div key={section.title}>
                                  <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                                    {section.title} ({section.rows.length})
                                  </p>
                                  <div className="space-y-2">
                                    {section.rows.map((row) => (
                                      <div
                                        key={row.id}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border/70 bg-card px-3 py-2"
                                      >
                                        <div className="min-w-0">
                                          <p className="truncate text-[12.5px] font-semibold text-foreground">
                                            {row.detail || row.name}
                                          </p>
                                          <p className="truncate text-[11px] text-muted-foreground">
                                            {row.reference} · {formatDate(row.date || row.createdAt)}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span className="text-[12px] font-semibold text-foreground">
                                            {inr(row.amount)}
                                          </span>
                                          <StatusPill v={row.status} />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      )}

                      {tab === "Documents" && (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-[12.5px] font-semibold text-foreground">
                                Documents & Attachments
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Passport copies, tickets, vouchers and IDs attached to this lead.
                              </p>
                            </div>
                            <label
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/70 bg-card px-2.5 py-1.5 text-[11.5px] font-medium text-foreground hover:bg-accent",
                                uploadingDoc && "pointer-events-none opacity-60",
                              )}
                            >
                              <Upload className="h-3.5 w-3.5" />
                              {uploadingDoc ? "Uploading…" : "Upload document"}
                              <input
                                type="file"
                                className="hidden"
                                disabled={uploadingDoc}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void uploadAttachment(file);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          </div>
                          {attachmentsQuery.isLoading ? (
                            <p className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                              Loading documents…
                            </p>
                          ) : (attachmentsQuery.data ?? []).length === 0 ? (
                            <p className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                              No documents attached yet. Upload passport scans, tickets or vouchers
                              (PDF, image, DOC/XLS or CSV).
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {(attachmentsQuery.data ?? []).map((att) => (
                                <div
                                  key={att.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border/70 bg-card px-3 py-2.5"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-[12.5px] font-semibold text-foreground">
                                      {att.filename}
                                    </p>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                      {formatBytes(att.size)} · {att.mimeType} ·{" "}
                                      {timeAgo(att.createdAt)}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      title="Open document"
                                      aria-label={`Open ${att.filename}`}
                                      onClick={() => void openAttachment(att)}
                                      className="grid h-7 w-7 place-items-center rounded-md border border-border/70 text-muted-foreground hover:bg-accent hover:text-foreground"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Delete document"
                                      aria-label={`Delete ${att.filename}`}
                                      onClick={() => void removeAttachment(att.id)}
                                      className="grid h-7 w-7 place-items-center rounded-md border border-border/70 text-muted-foreground hover:bg-danger-soft hover:text-destructive"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right column */}
                  <div className="space-y-4 bg-muted/20 p-4">
                    {/* Follow Ups */}
                    <div className="rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <p className="text-[13px] font-semibold text-foreground">
                          Follow Ups ({tasks.filter((t) => !t.done).length})
                        </p>
                        <FollowUpModal
                          leadName={lead.name}
                          onScheduled={handleFollowUpScheduled}
                          trigger={
                            <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]">
                              + New Follow Up
                            </Button>
                          }
                        />
                      </div>
                      {tasks.length === 0 ? (
                        <p className="rounded-[11px] border border-dashed border-border px-3 py-5 text-center text-[12px] text-muted-foreground">
                          No follow-ups for this lead yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {tasks.map((task) => {
                            const overdue = task.state === "Overdue";
                            const dueToday = task.state === "Due Today";
                            const editing = editingTaskId === task.id;
                            return (
                              <div
                                key={task.id}
                                className={cn(
                                  "rounded-[11px] border border-border/70 bg-muted/40 p-2.5",
                                  overdue && "border-l-[3px] border-l-destructive",
                                  dueToday && !overdue && "border-l-[3px] border-l-warning",
                                  task.done && "opacity-70",
                                )}
                              >
                                <div className="flex items-center gap-1.5">
                                  {(overdue || dueToday) && !task.done && (
                                    <Pill tone={overdue ? "red" : "orange"}>
                                      {overdue ? "Overdue" : "Due Today"}
                                    </Pill>
                                  )}
                                  {task.done && <Pill tone="gray">Completed</Pill>}
                                  <span className="ml-auto text-[10.5px] text-muted-foreground">
                                    {task.owner || "Unassigned"}
                                  </span>
                                </div>
                                {editing ? (
                                  <div className="mt-2 space-y-1.5">
                                    <input
                                      className={inputCls}
                                      value={editTaskTitle}
                                      onChange={(e) => setEditTaskTitle(e.target.value)}
                                      placeholder="Follow-up title"
                                    />
                                    <input
                                      type="datetime-local"
                                      className={inputCls}
                                      value={editTaskAt}
                                      onChange={(e) => setEditTaskAt(e.target.value)}
                                    />
                                    <div className="flex justify-end gap-1.5">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 px-2 text-[11px]"
                                        onClick={() => setEditingTaskId(null)}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        size="sm"
                                        className="h-7 px-2 text-[11px]"
                                        onClick={() => void saveTaskEdit(task.id)}
                                      >
                                        Save
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <p
                                      className={cn(
                                        "mt-1 text-[12.5px] font-semibold text-foreground",
                                        task.done && "line-through",
                                      )}
                                    >
                                      {task.title}
                                    </p>
                                    <div className="mt-1 flex items-center justify-between gap-2">
                                      <span
                                        className={cn(
                                          "inline-flex items-center gap-1 text-[11px]",
                                          overdue ? "text-destructive" : "text-muted-foreground",
                                        )}
                                      >
                                        <Clock className="h-3 w-3" />
                                        {timeAgo(task.date)}
                                      </span>
                                      <div className="flex items-center gap-0.5">
                                        {!task.done && (
                                          <>
                                            <button
                                              type="button"
                                              title="Mark completed"
                                              aria-label="Mark completed"
                                              onClick={() => void markTaskDone(task.id)}
                                              className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-success-soft hover:text-success"
                                            >
                                              <CheckCircle2 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              title="Edit follow-up"
                                              aria-label="Edit follow-up"
                                              onClick={() => {
                                                setEditingTaskId(task.id);
                                                setEditTaskTitle(task.title);
                                                setEditTaskAt(toLocalInput(task.date));
                                              }}
                                              className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                              <Pencil className="h-3 w-3" />
                                            </button>
                                          </>
                                        )}
                                        <button
                                          type="button"
                                          title="Delete follow-up"
                                          aria-label="Delete follow-up"
                                          onClick={() => void removeTask(task.id)}
                                          className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-destructive"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Meetings */}
                    <div className="rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <p className="text-[13px] font-semibold text-foreground">
                          Meetings ({meetings.length})
                        </p>
                        <MeetingModal
                          leadName={lead.name}
                          onScheduled={handleMeetingScheduled}
                          trigger={
                            <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]">
                              + New Meeting
                            </Button>
                          }
                        />
                      </div>
                      {meetings.length === 0 ? (
                        <p className="rounded-[11px] border border-dashed border-border px-3 py-5 text-center text-[12px] text-muted-foreground">
                          No meetings scheduled for this lead.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {meetings.map((m) => {
                            const done = /completed|cancel/i.test(m.status);
                            const overdue = !done && new Date(m.date).getTime() < Date.now();
                            return (
                              <div
                                key={m.id}
                                className={cn(
                                  "rounded-[11px] border border-border/70 bg-muted/40 p-2.5",
                                  overdue && "border-l-[3px] border-l-destructive",
                                )}
                              >
                                <div className="flex items-center gap-1.5">
                                  {overdue ? (
                                    <Pill tone="red">Overdue</Pill>
                                  ) : (
                                    <StatusPill v={m.status} />
                                  )}
                                  <span className="ml-auto text-[10.5px] text-muted-foreground">
                                    {m.owner || "Unassigned"}
                                  </span>
                                </div>
                                {editingMeetingId === m.id ? (
                                  <div className="mt-2 space-y-1.5">
                                    <input
                                      className={inputCls}
                                      value={editMeetingTitle}
                                      onChange={(e) => setEditMeetingTitle(e.target.value)}
                                      placeholder="Meeting title"
                                    />
                                    <input
                                      type="datetime-local"
                                      className={inputCls}
                                      value={editMeetingAt}
                                      onChange={(e) => setEditMeetingAt(e.target.value)}
                                    />
                                    <div className="flex justify-end gap-1.5">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 px-2 text-[11px]"
                                        onClick={() => setEditingMeetingId(null)}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        size="sm"
                                        className="h-7 px-2 text-[11px]"
                                        onClick={() => void saveMeetingEdit(m.id)}
                                      >
                                        Save
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <p className="mt-1 text-[12.5px] font-semibold text-foreground">
                                      {m.name}
                                    </p>
                                    {m.detail && (
                                      <p className="mt-0.5 text-[11.5px] text-muted-foreground">{m.detail}</p>
                                    )}
                                    <div className="mt-1 flex items-center justify-between gap-2">
                                      <span
                                        className={cn(
                                          "inline-flex items-center gap-1 text-[11px]",
                                          overdue ? "text-destructive" : "text-muted-foreground",
                                        )}
                                      >
                                        <Clock className="h-3 w-3" />
                                        {timeAgo(m.date)}
                                      </span>
                                      <div className="flex items-center gap-0.5">
                                        {!done && (
                                          <button
                                            type="button"
                                            title="Mark completed"
                                            aria-label="Mark completed"
                                            onClick={() => void completeMeeting(m.id)}
                                            className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-success-soft hover:text-success"
                                          >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          title="Edit meeting"
                                          aria-label="Edit meeting"
                                          onClick={() => {
                                            setEditingMeetingId(m.id);
                                            setEditMeetingTitle(m.name);
                                            setEditMeetingAt(toLocalInput(m.date));
                                          }}
                                          className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                        >
                                          <Pencil className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          title="Delete meeting"
                                          aria-label="Delete meeting"
                                          onClick={() => void removeMeeting(m.id)}
                                          className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-destructive"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right action rail */}
              <aside className="hidden w-[72px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-l border-border/70 bg-card px-1.5 pb-4 pt-14 sm:flex">
                <button type="button" className={railBtn} onClick={callLead}>
                  <Phone className="h-4 w-4 text-primary" />
                  Call
                </button>
                <button type="button" className={railBtn} onClick={openWhatsAppWeb}>
                  <MessageCircle className="h-4 w-4 text-success" />
                  WA Web
                </button>
                <button type="button" className={railBtn} onClick={() => void sendCrmWhatsApp()}>
                  <MessageCircle className="h-4 w-4 text-success" />
                  WA CRM
                </button>
                <button type="button" className={railBtn} onClick={openMail}>
                  <Mail className="h-4 w-4 text-destructive" />
                  Mail
                </button>
                <button
                  type="button"
                  className={railBtn}
                  onClick={() => setTemplatesOpen(true)}
                  title="Templates & activity options"
                  aria-label="Templates & activity options"
                >
                  <LayoutTemplate className="h-4 w-4 text-primary" />
                  Templates
                </button>
                <button type="button" className={railBtn} onClick={() => handoff("bookings")}>
                  <Plane className="h-4 w-4 text-success" />
                  Book Tour
                </button>
                <button type="button" className={railBtn} onClick={() => handoff("itineraries")}>
                  <MapIcon className="h-4 w-4 text-primary" />
                  Itinerary
                </button>
                <button type="button" className={railBtn} onClick={() => handoff("invoices")}>
                  <Receipt className="h-4 w-4 text-warning" />
                  Invoice
                </button>
                <button type="button" className={railBtn} onClick={() => handoff("quotations")}>
                  <FileText className="h-4 w-4 text-destructive" />
                  Quote
                </button>
                <button type="button" className={railBtn} onClick={() => handoff("vouchers")}>
                  <Ticket className="h-4 w-4 text-warning" />
                  Voucher
                </button>
                <button type="button" className={railBtn} onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4 text-foreground" />
                  Edit
                </button>
                <AssignModal
                  leadName={lead.name}
                  current={lead.assigned}
                  onAssign={handleAssign}
                  trigger={
                    <button type="button" className={railBtn}>
                      <UserPlus className="h-4 w-4 text-violet" />
                      Assign
                    </button>
                  }
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className={railBtn} title="More actions" aria-label="More actions">
                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                      More
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Lead actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => void convertToContact()}>
                      <UserPlus className="h-4 w-4" />
                      Convert to Contact
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setCompanyOpen(true)}>
                      <Building2 className="h-4 w-4" />
                      Create Company
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void duplicateLead()}>
                      <Copy className="h-4 w-4" />
                      Duplicate Lead
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        onOpenChange(false);
                        void navigate({ to: "/leads/$id", params: { id: raw.id } });
                      }}
                    >
                      <ExternalLink className="h-4 w-4" />
                      Open Full Page
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteOpen(true)}>
                      <Trash2 className="h-4 w-4" />
                      Delete Lead
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </aside>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Templates & activity options dialog */}
      <Dialog open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Templates & activity</DialogTitle>
            <DialogDescription>
              Quick note templates, message templates, note visibility and activity filters for{" "}
              {lead?.name ?? "this lead"}.
            </DialogDescription>
          </DialogHeader>
          {lead && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Quick templates:
                </span>
                {noteTemplates.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setNoteText(tpl)}
                    title={tpl}
                    className="max-w-[220px] truncate rounded-full border border-border/70 bg-card px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  >
                    {tpl.split(" — ")[0]?.split(".")[0] ?? tpl}
                  </button>
                ))}
              </div>

              <div className="rounded-[12px] border border-border/70 bg-muted/25 p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Message template
                  </span>
                  {MESSAGE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setMsgDraft(tpl.body)}
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                        msgDraft === tpl.body
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  className={cn(inputCls, "mt-2 h-auto py-2 text-[12.5px]")}
                  value={msgDraft}
                  onChange={(e) => setMsgDraft(e.target.value)}
                  placeholder="Pick a template or write your own. Tokens {name}, {dest}, {amount}, {pax}, {agent} are filled automatically."
                />
                {msgDraft.trim() && (
                  <p className="mt-1.5 rounded-[9px] bg-card px-2.5 py-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">Preview: </span>
                    {renderTemplate(msgDraft, lead)}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] text-muted-foreground">
                    Variables filled for {lead.name}
                  </span>
                  <div className="ml-auto flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-[11px]"
                      disabled={!msgDraft.trim()}
                      onClick={() => void sendCustomWhatsApp(renderTemplate(msgDraft, lead))}
                    >
                      <MessageCircle className="h-3 w-3 text-success" />
                      WA CRM
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-[11px]"
                      disabled={!msgDraft.trim()}
                      onClick={() => openWhatsAppWebWith(renderTemplate(msgDraft, lead))}
                    >
                      WA Web
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-[11px]"
                      disabled={!msgDraft.trim()}
                      onClick={() => openMailWith(renderTemplate(msgDraft, lead))}
                    >
                      <Mail className="h-3 w-3 text-destructive" />
                      Email
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Note visibility:
                </span>
                <button
                  type="button"
                  onClick={() => setNoteVisibility("internal")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                    noteVisibility === "internal"
                      ? "border-violet/50 bg-violet-soft text-violet"
                      : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Lock className="h-3 w-3" />
                  Internal (team only)
                </button>
                <button
                  type="button"
                  onClick={() => setNoteVisibility("client")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                    noteVisibility === "client"
                      ? "border-primary/50 bg-info-soft text-primary"
                      : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Eye className="h-3 w-3" />
                  Client-visible
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  placeholder={
                    noteVisibility === "internal"
                      ? "Add an internal note (hidden from client)…"
                      : "Add a client-visible note…"
                  }
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void addNote();
                  }}
                />
                <Button size="sm" className="h-9 shrink-0" onClick={() => void addNote()}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 rounded-[12px] border border-border/70 bg-muted/25 p-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Filter activity
                </span>
                <select
                  aria-label="Filter activity by type"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className={cn(inputCls, "h-8 w-auto py-1 text-[11.5px]")}
                >
                  <option value="all">All types</option>
                  <option value="note">Notes</option>
                  <option value="call">Calls</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="status">Status changes</option>
                  <option value="field">Field changes</option>
                  <option value="relation">Relations / Meetings</option>
                </select>
                <select
                  aria-label="Filter activity by visibility"
                  value={eventVisibility}
                  onChange={(e) => setEventVisibility(e.target.value)}
                  className={cn(inputCls, "h-8 w-auto py-1 text-[11.5px]")}
                >
                  <option value="all">All visibility</option>
                  <option value="internal">Internal only</option>
                  <option value="client">Client-visible</option>
                </select>
                <input
                  type="date"
                  aria-label="Activity from date"
                  value={eventFrom}
                  onChange={(e) => setEventFrom(e.target.value)}
                  className={cn(inputCls, "h-8 w-auto py-1 text-[11.5px]")}
                />
                <span className="text-[11px] text-muted-foreground">to</span>
                <input
                  type="date"
                  aria-label="Activity to date"
                  value={eventTo}
                  onChange={(e) => setEventTo(e.target.value)}
                  className={cn(inputCls, "h-8 w-auto py-1 text-[11.5px]")}
                />
                <input
                  aria-label="Search activity"
                  placeholder="Search activity…"
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  className={cn(inputCls, "h-8 w-auto min-w-[150px] flex-1 py-1 text-[11.5px]")}
                />
                {hasEventFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setEventType("all");
                      setEventVisibility("all");
                      setEventSearch("");
                      setEventFrom("");
                      setEventTo("");
                    }}
                    className="rounded-full px-2 py-1 text-[11px] font-medium text-primary hover:bg-info-soft"
                  >
                    Clear filters
                  </button>
                )}
                <span className="ml-auto text-[10.5px] text-muted-foreground">
                  Showing {filteredEvents.length} of {events.length}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit lead dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Lead{lead ? ` — ${lead.name}` : ""}</DialogTitle>
            <DialogDescription>
              Update contact, status and trip details. Changes are saved to this lead and recorded in its history.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["Full Name", "name", "text", "e.g. Tushar Mohan"],
                ["Phone", "phone", "text", "+91 98xxxxxxxx"],
                ["Email", "email", "email", "name@gmail.com"],
                ["Destination", "dest", "text", "e.g. Manali"],
                ["Budget (₹)", "budget", "number", "0"],
                ["Travellers", "pax", "number", "2"],
                ["Trip Type", "tripType", "text", "FIT / Group"],
                ["Travel Date", "travelDate", "date", ""],
                ["Hotel / Category", "hotel", "text", "e.g. 4 Star"],
                ["Vehicle Preference", "vehicle", "text", "e.g. Sedan"],
                ["Pickup Location", "pickup", "text", "e.g. Airport"],
                ["Drop Location", "drop", "text", "e.g. Hotel"],
                ["Sub-assignees", "subAssignees", "text", "e.g. Visa team"],
                ["Tags (comma separated)", "tags", "text", "VIP, Honeymoon"],
                ["Expected Close", "expectedClose", "date", ""],
                ["Win Probability (%)", "probability", "number", "e.g. 60"],
              ] as Array<[string, keyof typeof editForm, string, string]>
            ).map(([label, key, type, placeholder]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
                <input
                  type={type}
                  className={inputCls}
                  value={String(editForm[key])}
                  placeholder={placeholder}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, [key]: e.target.value }))
                  }
                />
              </label>
            ))}

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Source</span>
              <select
                className={inputCls}
                value={editForm.source}
                onChange={(e) => setEditForm((f) => ({ ...f, source: e.target.value }))}
              >
                {(SOURCES.includes(editForm.source) ? SOURCES : [editForm.source, ...SOURCES]).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Status</span>
              <select
                className={inputCls}
                value={editForm.status}
                onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
              >
                {(statuses.includes(editForm.status) ? statuses : [editForm.status, ...statuses]).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Stage</span>
              <select
                className={inputCls}
                value={editForm.stage}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, stage: e.target.value as "Hot" | "Warm" | "Cold" }))
                }
              >
                {["Hot", "Warm", "Cold"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Assigned To</span>
              <select
                className={inputCls}
                value={editForm.assigned}
                onChange={(e) => setEditForm((f) => ({ ...f, assigned: e.target.value }))}
              >
                {["Unassigned", ...staffOptions].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Special Requests / Notes
              </span>
              <textarea
                rows={3}
                className={cn(inputCls, "h-auto py-2")}
                value={editForm.notes}
                placeholder="Requirements, call preferences, references…"
                onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void saveEdit()} disabled={updateRecord.isPending}>
              {updateRecord.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create company dialog */}
      <Dialog open={companyOpen} onOpenChange={setCompanyOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Company</DialogTitle>
            <DialogDescription>
              Create a company record for {lead?.name} and link this lead's contact details to it.
            </DialogDescription>
          </DialogHeader>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Company Name *</span>
            <input
              className={inputCls}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Acme Corp"
            />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompanyOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void createCompanyFromLead()} disabled={createCompany.isPending}>
              {createCompany.isPending ? "Creating…" : "Create Company"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete lead dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this lead?</DialogTitle>
            <DialogDescription>
              {lead?.name} will be moved out of the active leads list. This action can be reversed only by an administrator.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmDeleteLead()}
              disabled={deleteLead.isPending}
            >
              {deleteLead.isPending ? "Deleting…" : "Delete Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Score breakdown dialog */}
      <Dialog open={scoreOpen} onOpenChange={setScoreOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Lead Score Breakdown{lead ? ` — ${lead.name}` : ""}</DialogTitle>
            <DialogDescription>
              Suggested score from profile completeness, engagement, stage and recency. Use it
              to prioritise follow-ups.
            </DialogDescription>
          </DialogHeader>
          {lead && raw && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-[12px] border border-border/70 bg-muted/30 px-3 py-2.5">
                <span className="text-[12px] text-muted-foreground">Suggested score</span>
                <span className="text-[20px] font-semibold text-foreground">
                  {computedScore.total}
                  <span className="text-[12px] text-muted-foreground"> / 100</span>
                </span>
              </div>
              {score != null && (
                <p className="text-[11.5px] text-muted-foreground">
                  Stored score on record:{" "}
                  <span className="font-semibold text-foreground">{Math.round(score)}</span>
                </p>
              )}
              <div className="space-y-2.5">
                {computedScore.parts.map((part) => (
                  <div key={part.label}>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-foreground">{part.label}</span>
                      <span className="text-muted-foreground">
                        {part.points} / {part.max}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((part.points / part.max) * 100)}%` }}
                      />
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">{part.hint}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Merge preview dialog */}
      <Dialog
        open={Boolean(mergeCandidateRef)}
        onOpenChange={(v) => {
          if (!v) setMergeCandidateRef(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Merge duplicate into this lead?</DialogTitle>
            <DialogDescription>
              {mergeTarget && raw
                ? `${mergeTarget.reference} (${mergeTarget.name}) will be folded into ${raw.reference || "this lead"} and soft-deleted.`
                : "Choose a duplicate to merge."}
            </DialogDescription>
          </DialogHeader>
          {raw && mergeTarget && (
            <div className="space-y-3 text-[12px]">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-[11px] border border-success/40 bg-success-soft/40 p-2.5">
                  <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-success">
                    Keep (survivor)
                  </p>
                  <p className="truncate font-semibold text-foreground">{raw.name}</p>
                  <p className="truncate text-muted-foreground">{raw.reference}</p>
                  <p className="truncate text-muted-foreground">{raw.phone || "No phone"}</p>
                  <p className="truncate text-muted-foreground">{raw.email || "No email"}</p>
                  <p className="mt-1">
                    <StatusPill v={raw.status} />
                  </p>
                </div>
                <div className="rounded-[11px] border border-destructive/30 bg-danger-soft/30 p-2.5">
                  <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-destructive">
                    Merge (removed)
                  </p>
                  <p className="truncate font-semibold text-foreground">{mergeTarget.name}</p>
                  <p className="truncate text-muted-foreground">{mergeTarget.reference}</p>
                  <p className="truncate text-muted-foreground">
                    {mergeTarget.phone || "No phone"}
                  </p>
                  <p className="truncate text-muted-foreground">
                    {mergeTarget.email || "No email"}
                  </p>
                  <p className="mt-1">
                    <StatusPill v={mergeTarget.status} />
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 rounded-[11px] border border-border/70 bg-muted/30 p-2.5">
                <p className="font-semibold text-foreground">What happens on merge</p>
                <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                  <li>
                    Empty fields on the survivor are filled from the duplicate
                    {mergeGaps.length > 0
                      ? ` (${mergeGaps.join(", ")} will be filled).`
                      : " — shared phone/email are already filled, so nothing is overwritten."}
                  </li>
                  <li>
                    Duplicate&apos;s tasks, call logs, conversations, notifications and attachments
                    move to this lead.
                  </li>
                  <li>
                    Old reference {mergeTarget.reference} stays searchable and resolves to this
                    lead.
                  </li>
                  <li>The merged duplicate is soft-deleted; nothing is permanently erased.</li>
                </ul>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMergeCandidateRef(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (mergeCandidateRef) void mergeDuplicate(mergeCandidateRef);
              }}
            >
              Merge duplicate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
