import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  FileText,
  MessageCircle,
  MoreVertical,
  Pencil,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  Plane,
  Plus,
  Receipt,
  RefreshCw,
  Send,
  Share2,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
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
import {
  Avatar,
  Card,
  DescriptionList,
  FormDrawer,
  PageHeader,
  Pill,
  Progress,
  StatusPill,
  TabBar,
  Timeline,
  meta,
  toneFor,
  type TimelineItem,
  type Tone,
} from "@/components/crm/kit";
import {
  AssignModal,
  CallModal,
  FollowUpModal,
  MeetingModal,
  UpdateStatusModal,
  WhatsAppModal,
} from "@/components/crm/lead-modals";
import { ChannelChooserDialog } from "@/components/crm/channel-chooser";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DESTS, LEADS, SOURCES, STAFF, STATUSES, inr, type Lead } from "@/lib/crm-data";
import { WaCall } from "@/routes/leads.index";
import {
  useRecord,
  useUpdateRecord,
  useCallLogs,
  useLogCall,
  useAddTimelineEvent,
  useCreateTask,
  useTasks,
  useModuleRecords,
  useTimeline,
  useCreateRecord,
} from "@/lib/api/hooks";
import { leadStatusToApi, recordToLead, formatDateTime, numericId } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";

export const Route = createFileRoute("/leads/$id")({
  head: () =>
    meta("Lead Details", "Lead 360° — trip details, activity feed, call logs and follow-ups."),
  component: LeadDetail,
});

/* ------------------------------------------------------------------ */
/* Seed data helpers for the detail page                               */
/* ------------------------------------------------------------------ */
const CALL_OUTCOMES = ["Connected", "No Answer", "Busy", "Switched Off", "Wrong Number"] as const;

type CallLog = {
  id: number;
  direction: "out" | "in";
  outcome: (typeof CALL_OUTCOMES)[number];
  duration: string;
  at: string;
  agent: string;
  notes: string;
};

type FollowUpEntry = {
  id: number;
  title: string;
  due: string;
  priority: "High" | "Medium" | "Low";
  state: "Overdue" | "Upcoming" | "Completed" | "Due Today";
  assigned: string;
};

type MeetingEntry = {
  id: number;
  subject: string;
  at: string;
  mode: "Office" | "Video" | "Client Place";
  status: "Scheduled" | "Completed" | "Cancelled" | "No-show";
  host: string;
};

type QuoteEntry = { id: string; subject: string; amount: number; status: string; date: string };
type InvoiceEntry = { id: string; subject: string; amount: number; status: string; date: string };

function seedCallLogs(lead: Lead): CallLog[] {
  return [
    {
      id: 1,
      direction: "out",
      outcome: "Connected",
      duration: "2m 14s",
      at: "04 Nov 2026, 11:18 AM",
      agent: lead.assigned === "Unassigned" ? STAFF[0]! : lead.assigned,
      notes: "Client asked for Manali package details. Will share itinerary.",
    },
    {
      id: 2,
      direction: "out",
      outcome: "No Answer",
      duration: "0s",
      at: "03 Nov 2026, 05:02 PM",
      agent: lead.assigned === "Unassigned" ? STAFF[0]! : lead.assigned,
      notes: "",
    },
    {
      id: 3,
      direction: "in",
      outcome: "Connected",
      duration: "1m 44s",
      at: "02 Nov 2026, 03:30 PM",
      agent: lead.assigned === "Unassigned" ? STAFF[0]! : lead.assigned,
      notes: "Lead called back. Confirmed interest in 6-day package.",
    },
    {
      id: 4,
      direction: "out",
      outcome: "Busy",
      duration: "0s",
      at: "01 Nov 2026, 10:00 AM",
      agent: STAFF[1]!,
      notes: "",
    },
  ];
}

function seedFollowUps(lead: Lead): FollowUpEntry[] {
  return [
    {
      id: 101,
      title: `Follow up: ${lead.name.split(" ")[0]}`,
      due: "23 Nov 2026, 06:00 PM",
      priority: "High",
      state: "Due Today",
      assigned: lead.assigned === "Unassigned" ? STAFF[0]! : lead.assigned,
    },
    {
      id: 102,
      title: "Send revised quotation",
      due: "25 Nov 2026, 11:00 AM",
      priority: "Medium",
      state: "Upcoming",
      assigned: lead.assigned === "Unassigned" ? STAFF[0]! : lead.assigned,
    },
    {
      id: 103,
      title: "Payment reminder call",
      due: "10 Nov 2026, 03:00 PM",
      priority: "High",
      state: "Overdue",
      assigned: STAFF[1]!,
    },
    {
      id: 104,
      title: "Confirm travel dates",
      due: "05 Nov 2026, 02:00 PM",
      priority: "Low",
      state: "Completed",
      assigned: STAFF[1]!,
    },
  ];
}

function seedMeetings(lead: Lead): MeetingEntry[] {
  return [
    {
      id: 201,
      subject: `Package Discussion — ${lead.dest}`,
      at: "23 Nov 2026, 04:00 PM",
      mode: "Office",
      status: "Scheduled",
      host: lead.assigned === "Unassigned" ? STAFF[0]! : lead.assigned,
    },
    {
      id: 202,
      subject: "Site Visit",
      at: "10 Nov 2026, 05:30 PM",
      mode: "Client Place",
      status: "Completed",
      host: STAFF[1]!,
    },
  ];
}

function seedQuotes(lead: Lead): QuoteEntry[] {
  return [
    {
      id: "QT-0028",
      subject: `${lead.dest} — 6 Days`,
      amount: lead.budget,
      status: "Sent",
      date: "04 Nov 2026",
    },
    {
      id: "QT-0019",
      subject: `${lead.dest} — Budget Package`,
      amount: Math.round(lead.budget * 0.75),
      status: "Viewed",
      date: "28 Oct 2026",
    },
  ];
}

function seedInvoices(lead: Lead): InvoiceEntry[] {
  return [
    {
      id: "INV-0012",
      subject: `${lead.dest} Tour Package`,
      amount: lead.budget,
      status: "Pending",
      date: "10 Nov 2026",
    },
  ];
}

function buildActivityFeed(lead: Lead, calls: CallLog[], fups: FollowUpEntry[]): TimelineItem[] {
  return [
    {
      title: `Status updated to ${lead.status}`,
      description: `${lead.assigned} updated the pipeline stage`,
      time: "04 Nov 2026, 11:20 AM",
      tone: toneFor(lead.status),
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    {
      title: "Outgoing call — Connected · 2m 14s",
      description: calls[0]?.notes || "Client picked up",
      time: "04 Nov 2026, 11:18 AM",
      tone: "green",
      icon: <PhoneCall className="h-3 w-3" />,
    },
    {
      title: "WhatsApp auto-message sent",
      description: "booking_confirmation template delivered",
      time: "03 Nov 2026, 09:04 AM",
      tone: "violet",
      icon: <MessageCircle className="h-3 w-3" />,
    },
    {
      title: "Outgoing call — No Answer",
      description: "Will retry at 6 PM",
      time: "03 Nov 2026, 05:02 PM",
      tone: "orange",
      icon: <PhoneMissed className="h-3 w-3" />,
    },
    {
      title: `Follow-up scheduled: ${fups[0]?.title}`,
      description: `Due ${fups[0]?.due} · Assigned ${fups[0]?.assigned}`,
      time: "02 Nov 2026, 06:30 PM",
      tone: "blue",
      icon: <CalendarClock className="h-3 w-3" />,
    },
    {
      title: `Lead assigned to ${lead.assigned === "Unassigned" ? STAFF[0] : lead.assigned}`,
      description: "Auto-assigned via round-robin rule",
      time: "02 Nov 2026, 09:02 AM",
      tone: "violet",
      icon: <UserCheck className="h-3 w-3" />,
    },
    {
      title: "Lead created",
      description: `Source: ${lead.source}`,
      time: lead.created,
      tone: "blue",
      icon: <UserPlus className="h-3 w-3" />,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Priority colour                                                      */
/* ------------------------------------------------------------------ */
const priTone = (p: string): Tone => (p === "High" ? "red" : p === "Medium" ? "orange" : "blue");

/* ------------------------------------------------------------------ */
/* Sub-tabs                                                             */
/* ------------------------------------------------------------------ */
const TABS = [
  "Overview",
  "Activity Feed",
  "Call Logs",
  "Follow Ups",
  "Meetings",
  "Quotations",
  "Invoices",
];

/* ------------------------------------------------------------------ */
/* Page component                                                       */
/* ------------------------------------------------------------------ */
function LeadDetail() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = Route.useParams();
  const recordQuery = useRecord("leads", id);
  const updateRecord = useUpdateRecord("leads");
  const callQuery = useCallLogs({ recordId: id });
  const logCall = useLogCall();
  const addTimelineEvent = useAddTimelineEvent();
  const createTask = useCreateTask();
  const createMeeting = useCreateRecord("meetings");
  const createLead = useCreateRecord("leads");
  const createFinance = useCreateRecord("finance");
  const createCustomer = useCreateRecord("customers");
  const taskQuery = useTasks({ pageSize: 500, relatedModule: "leads" });
  const meetingQuery = useModuleRecords("meetings", { pageSize: 500 });
  const quoteQuery = useModuleRecords("quotations", { pageSize: 500 });
  const invoiceQuery = useModuleRecords("finance", { pageSize: 500, tab: "Invoices" });
  const duplicatesQuery = useQuery({
    queryKey: ["leads", "duplicates"],
    queryFn: () => api.get<{
      groups: Array<{
        key: string;
        reasons: string[];
        records: Array<{ id: string; reference: string; name: string; phone: string; email: string; status: string; date: string }>;
      }>;
      scanned: number;
    }>("/workspace/leads/duplicates"),
    staleTime: 60_000,
  });
  const timelineQuery = useTimeline(recordQuery.data?.id);
  // A real record arrives from the API below; until then (or when the demo
  // rows are disabled) this blank shape keeps the page renderable.
  const baseLead: Lead = LEADS.find((x) => String(x.id) === id) ??
    LEADS[0] ?? {
      id: Number(id) || 0,
      name: "",
      phone: "",
      email: "",
      source: "",
      status: "New",
      stage: "Warm",
      assigned: "Unassigned",
      created: "",
      dest: "",
      pax: 0,
      budget: 0,
    };

  const [lead, setLead] = useState<Lead>(baseLead);
  // Reads `lead`, so it has to sit after the state declaration — evaluating
  // this memo above it crashed the page with a temporal-dead-zone error.
  const duplicateGroup = useMemo(() => {
    const groups = Array.isArray(duplicatesQuery.data?.groups) ? duplicatesQuery.data.groups : [];
    return groups.find((g) => g.records.some((r) => r.reference === lead.reference || r.id === id));
  }, [duplicatesQuery.data, lead.reference, id]);
  const [tab, setTab] = useState("Overview");
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpEntry[]>([]);
  const [chooserOpen, setChooserOpen] = useState(false);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [chooserMessage, setChooserMessage] = useState("");
  const [chooserSubject, setChooserSubject] = useState("Travel update");
  const [meetings, setMeetings] = useState<MeetingEntry[]>([]);
  const [quotes, setQuotes] = useState<QuoteEntry[]>([]);
  const [invoices, setInvoices] = useState<InvoiceEntry[]>([]);
  const [activity, setActivity] = useState<TimelineItem[]>([]);

  useEffect(() => {
    if (recordQuery.data) setLead(recordToLead(recordQuery.data));
  }, [recordQuery.data]);
  useEffect(() => {
    if (callQuery.data)
      setCalls(
        callQuery.data.map((call) => ({
          id: numericId(call.id),
          direction: call.direction.toLowerCase() === "inbound" ? "in" : "out",
          outcome: call.outcome as CallLog["outcome"],
          duration: `${call.durationMinutes} min`,
          at: formatDateTime(call.calledAt),
          agent: call.owner || "—",
          notes: call.notes,
        })),
      );
  }, [callQuery.data]);
  useEffect(() => {
    if (!taskQuery.data) return;
    setFollowUps(
      taskQuery.data.items
        .filter((task) => task.relatedRecordId === recordQuery.data?.id)
        .map((task) => ({
          id: numericId(task.id),
          title: task.title,
          due: formatDateTime(task.date),
          priority:
            task.priority === "Urgent"
              ? "High"
              : task.priority === "Normal"
                ? "Medium"
                : task.priority,
          state: task.state,
          assigned: task.owner || "Unassigned",
        })),
    );
  }, [taskQuery.data, recordQuery.data?.id]);
  useEffect(() => {
    if (!meetingQuery.data || !lead.recordId) return;
    setMeetings(
      meetingQuery.data.items
        .filter(
          (row) =>
            row.phone === lead.phone ||
            row.email === lead.email ||
            String(row.extra?.["leadRecordId"] ?? "") === lead.recordId,
        )
        .map((row) => {
          const rawStatus = row.status === "No show" ? "No-show" : row.status;
          const status: MeetingEntry["status"] =
            rawStatus === "Completed" || rawStatus === "Cancelled" || rawStatus === "No-show"
              ? rawStatus
              : "Scheduled";
          return {
            id: numericId(row.reference || row.id),
            subject: row.name,
            at: formatDateTime(row.date || row.createdAt),
            mode:
              row.extra?.["mode"] === "Video" || row.extra?.["mode"] === "Client Place"
                ? row.extra["mode"]
                : "Office",
            status,
            host: row.owner || "Unassigned",
          };
        }),
    );
  }, [meetingQuery.data, lead.recordId, lead.phone, lead.email]);
  useEffect(() => {
    if (!quoteQuery.data) return;
    setQuotes(
      quoteQuery.data.items
        .filter(
          (row) =>
            row.phone === lead.phone ||
            row.email === lead.email ||
            String(row.extra?.["sourceLeadId"] ?? "") === lead.recordId,
        )
        .map((row) => ({
          id: row.reference || row.id,
          subject: row.detail || row.name,
          amount: row.amount,
          status: row.status,
          date: formatDateTime(row.date || row.createdAt),
        })),
    );
  }, [quoteQuery.data, lead.recordId, lead.phone, lead.email]);
  useEffect(() => {
    if (!invoiceQuery.data) return;
    setInvoices(
      invoiceQuery.data.items
        .filter(
          (row) =>
            row.phone === lead.phone ||
            row.email === lead.email ||
            String(row.extra?.["leadRecordId"] ?? "") === lead.recordId,
        )
        .map((row) => ({
          id: row.reference || row.id,
          subject: row.detail || row.name,
          amount: row.amount,
          status: row.status,
          date: formatDateTime(row.date || row.createdAt),
        })),
    );
  }, [invoiceQuery.data, lead.recordId, lead.phone, lead.email]);
  useEffect(() => {
    if (!timelineQuery.data) return;
    setActivity(
      timelineQuery.data.events.map((event) => ({
        title: String(event.meta?.["title"] ?? event.type.replaceAll("_", " ")),
        description: event.body,
        time: formatDateTime(event.createdAt),
        tone: "blue" as Tone,
      })),
    );
  }, [timelineQuery.data]);

  const pushActivity = (item: TimelineItem) => setActivity((prev) => [item, ...prev]);

  const startQuotation = () => {
    if (!lead.recordId) {
      toast.error("Wait for this lead to load from the workspace before creating a quotation");
      return;
    }
    window.sessionStorage.setItem(
      "crm.leadDraft",
      JSON.stringify({
        id: lead.recordId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        destination: lead.dest,
        pax: lead.pax,
        budget: lead.budget,
        source: lead.source,
      }),
    );
    void navigate({ to: "/quotations" });
    toast.info(
      "Lead details carried into a quotation draft. Review the customer, pricing and validity before saving.",
    );
  };

  const startBooking = () => {
    if (!lead.recordId) {
      toast.error("Wait for this lead to load from the workspace before creating a booking");
      return;
    }
    window.sessionStorage.setItem(
      "crm.leadDraft",
      JSON.stringify({
        id: lead.recordId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        destination: lead.dest,
        pax: lead.pax,
        budget: lead.budget,
      }),
    );
    void navigate({ to: "/bookings" });
    toast.info(
      "Lead carried into the booking wizard. Confirm travel dates, price and suppliers before saving.",
    );
  };

  const openLeadWhatsApp = () => {
    const phone = lead.phone.replace(/\D/g, "");
    if (!phone) {
      toast.error("Add a valid phone number before opening WhatsApp");
      return;
    }
    const message = `Hello ${lead.name}, following up on your ${lead.dest || "travel"} enquiry. How can we help?`;
    setChooserMessage(message);
    setChooserSubject(`Lead ${lead.reference || lead.name}`);
    setChooserOpen(true);
  };

  const duplicateLead = async () => {
    if (!lead.recordId) {
      toast.error("Wait for this lead to load from the workspace before duplicating");
      return;
    }
    try {
      const copy = await createLead.mutateAsync({
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        destination: lead.dest,
        amount: lead.budget,
        pax: lead.pax,
        source: "Manual",
        status: "New",
        notes: `Follow-up copy of ${lead.reference || lead.recordId}`,
      });
      await api.post("/relations", { fromId: lead.recordId, toId: copy.id, kind: "related" });
      toast.success(`New lead ${copy.reference || copy.name} created and linked`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not duplicate lead");
    }
  };

  const createFromBooking = (kind: "invoice" | "voucher") => {
    if (!lead.recordId) {
      toast.error("Wait for this lead to load from the workspace first");
      return;
    }
    window.sessionStorage.setItem(
      "crm.leadDraft",
      JSON.stringify({
        id: lead.recordId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        destination: lead.dest,
        pax: lead.pax,
        budget: lead.budget,
      }),
    );
    void navigate({ to: "/bookings" });
    toast.info(
      kind === "invoice"
        ? "Create or confirm this lead's booking first; invoices are issued from saved bookings."
        : "Create or confirm this lead's booking first; vouchers are issued from its travel documents.",
    );
  };

  /** Direct invoice creation from lead — creates a finance record linked to this lead */
  const createInvoiceFromLead = async () => {
    if (!lead.recordId) {
      toast.error("Wait for this lead to load from the workspace first");
      return;
    }
    try {
      await createFinance.mutateAsync({
        name: `Invoice — ${lead.name}`,
        reference: `INV-${lead.recordId.slice(-6)}`,
        detail: `${lead.dest} Tour Package — ${lead.pax} pax`,
        destination: lead.dest,
        owner: lead.assigned || "Unassigned",
        amount: lead.budget,
        currency: "INR",
        status: "Pending",
        email: lead.email,
        phone: lead.phone,
        source: "Lead",
        notes: `Auto-created invoice from Lead ${lead.reference || lead.recordId}`,
        extra: {
          leadRecordId: lead.recordId,
          leadName: lead.name,
          clientPhone: lead.phone,
          clientEmail: lead.email,
          travelDate: lead.created,
          pax: lead.pax,
          gst: Math.round(lead.budget * 0.18),
          paymentMode: "Pending",
        },
      });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "finance"] });
      toast.success(
        `Invoice INV-${lead.recordId.slice(-6)} created for ₹${lead.budget.toLocaleString("en-IN")}`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create invoice");
    }
  };

  /** Convert lead to contact in Customers module */
  const convertLeadToContact = async () => {
    if (!lead.recordId) {
      toast.error("Wait for this lead to load from the workspace first");
      return;
    }
    try {
      await createCustomer.mutateAsync({
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        source: lead.source,
        status: "Prospect",
        notes: `Auto-converted from Lead ${lead.reference || lead.recordId}`,
        amount: lead.budget,
        extra: {
          leadReference: lead.reference ?? String(lead.recordId),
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
      });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
      toast.success(`Contact created for "${lead.name}" — now in Contacts page`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create contact");
    }
  };

  const handleStatusUpdate = async (status: string, comment: string) => {
    if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
    try {
      await updateRecord.mutateAsync({
        id: lead.recordId,
        input: {
          status: leadStatusToApi(status),
          ...(comment ? { notes: comment } : {}),
          ...(status === "Lost"
            ? {
                extra: {
                  ...(recordQuery.data?.extra ?? {}),
                  lostReason: comment.trim() || "Unspecified",
                },
              }
            : {}),
        },
      });
      await addTimelineEvent.mutateAsync({
        recordId: lead.recordId,
        type: "status_changed",
        body: `Status updated to ${status}${comment ? ` — ${comment}` : ""}`,
      });
    } catch (error) {
      // Extract validation details from the error response for better debugging
      const details = (error as { details?: Array<{ path: string; message: string }> })?.details;
      if (details && Array.isArray(details) && details.length > 0) {
        throw new Error(
          `Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`,
        );
      }
      throw new Error(errorMessage(error));
    }
    setLead((l) => ({ ...l, status }));
    pushActivity({
      title: `Status updated to ${status}`,
      ...(comment ? { description: comment } : {}),
      time: "Just now",
      tone: toneFor(status),
      icon: <CheckCircle2 className="h-3 w-3" />,
    });
  };

  const handleAssign = async (staff: string) => {
    if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
    try {
      await updateRecord.mutateAsync({ id: lead.recordId, input: { owner: staff } });
      await addTimelineEvent.mutateAsync({
        recordId: lead.recordId,
        type: "field_change",
        body: `Assigned to ${staff}`,
        meta: { field: "owner", from: lead.assigned, to: staff },
      });
    } catch (error) {
      // Extract validation details from the error response for better debugging
      const details = (error as { details?: Array<{ path: string; message: string }> })?.details;
      if (details && Array.isArray(details) && details.length > 0) {
        throw new Error(
          `Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`,
        );
      }
      throw new Error(errorMessage(error));
    }
    setLead((l) => ({ ...l, assigned: staff }));
    pushActivity({
      title: `Assigned to ${staff}`,
      time: "Just now",
      tone: "violet",
      icon: <UserCheck className="h-3 w-3" />,
    });
  };

  const handleCallLog = async (o: { outcome: string; notes: string; duration: string }) => {
    if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
    const durationMinutes = Number.parseInt(o.duration, 10) || 0;
    try {
      const saved = await logCall.mutateAsync({
        contactName: lead.name,
        contactPhone: lead.phone,
        direction: "Outbound",
        outcome: o.outcome,
        durationMinutes,
        notes: o.notes,
        recordId: lead.recordId,
        owner: lead.assigned,
      });
      setCalls((current) => [
        {
          id: numericId(saved.id),
          direction: "out",
          outcome: saved.outcome as CallLog["outcome"],
          duration: `${saved.durationMinutes} min`,
          at: formatDateTime(saved.calledAt),
          agent: saved.owner || "—",
          notes: saved.notes,
        },
        ...current,
      ]);
    } catch (error) {
      // Extract validation details from the error response for better debugging
      const details = (error as { details?: Array<{ path: string; message: string }> })?.details;
      if (details && Array.isArray(details) && details.length > 0) {
        throw new Error(
          `Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`,
        );
      }
      throw new Error(errorMessage(error));
    }
    const entry: CallLog = {
      id: Date.now(),
      direction: "out",
      outcome: o.outcome as CallLog["outcome"],
      duration: o.duration,
      at: "Just now",
      agent: lead.assigned === "Unassigned" ? (STAFF[0] ?? "Agent") : lead.assigned,
      notes: o.notes,
    };
    void entry;
    pushActivity({
      title: `Call logged — ${o.outcome} · ${o.duration}`,
      ...(o.notes ? { description: o.notes } : {}),
      time: "Just now",
      tone: o.outcome === "Connected" ? "green" : "orange",
      icon: <PhoneCall className="h-3 w-3" />,
    });
  };

  const handleFollowUpScheduled = async (o: { title: string; at: string; priority: string; sendWa?: boolean }) => {
    if (!lead.recordId) throw new Error("This lead has not been loaded from the backend.");
    // Build ISO datetime: "2026-11-25 10:00" or "2026-11-25T10:00" → "2026-11-25T10:00:00"
    const normalized = o.at.includes("T") ? o.at : o.at.replace(" ", "T");
    const parts = normalized.split(":");
    const isoAt = parts.length >= 3 ? normalized : `${normalized}:00`;
    const due = new Date(isoAt);
    if (Number.isNaN(due.getTime())) throw new Error("Invalid due date and time");
    try {
      const task = await createTask.mutateAsync({
        title: o.title,
        date: isoAt,
        priority:
          o.priority === "High" || o.priority === "Urgent"
            ? o.priority
            : o.priority === "Low"
              ? "Low"
              : "Normal",
        ...(lead.assigned !== "Unassigned" ? { owner: lead.assigned } : {}),
        relatedModule: "leads",
        relatedRecordId: lead.recordId,
        contactPhone: lead.phone,
        notes: `Follow-up for ${lead.name}`,
      });
      await addTimelineEvent.mutateAsync({
        recordId: lead.recordId,
        type: "note",
        body: `${o.title} · due ${o.at}`,
        meta: { event: "follow_up_scheduled", taskId: task.id, priority: o.priority },
      });
      setFollowUps((f) => [
        {
          id: numericId(task.id),
          title: task.title,
          due: formatDateTime(task.date),
          priority:
            task.priority === "Urgent"
              ? "High"
              : task.priority === "Normal"
                ? "Medium"
                : task.priority,
          state: task.state,
          assigned: task.owner || "Unassigned",
        },
        ...f,
      ]);
      if (o.sendWa) {
        const phone = lead.phone.replace(/\\D/g, "");
        if (phone) {
          setChooserMessage(`Hello ${lead.name}, follow-up "${o.title}" is scheduled for ${o.at}.`);
          setChooserSubject(`Follow-up: ${o.title}`);
          setChooserOpen(true);
        } else {
          toast.error("Add a valid phone number before sending WhatsApp");
        }
      }
    } catch (error) {
      // Extract validation details from the error response for better debugging
      const details = (error as { details?: Array<{ path: string; message: string }> })?.details;
      if (details && Array.isArray(details) && details.length > 0) {
        throw new Error(
          `Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`,
        );
      }
      throw new Error(errorMessage(error));
    }
    pushActivity({
      title: `Follow-up scheduled: ${o.title}`,
      description: `Due ${o.at} · Priority ${o.priority}`,
      time: "Just now",
      tone: "blue",
      icon: <CalendarClock className="h-3 w-3" />,
    });
  };

  const handleWaSent = (_text: string) => undefined;
  const handleMeetingScheduled = async (
    title: string,
    at: string,
    agenda: string,
    host: string,
    options: { sendMail: boolean; sendWa: boolean } = { sendMail: false, sendWa: false },
  ) => {
    if (!lead.recordId) throw new Error("Save the lead before scheduling a meeting");
    // Accept "2026-11-25T10:00" (datetime-local input) or "2026-11-25 10:00" → ISO "2026-11-25T10:00:00"
    const normalized = at.includes("T") ? at : at.replace(" ", "T");
    // datetime-local gives "2026-11-25T10:00" — needs seconds appended for ISO
    const isoAt =
      normalized.includes(":") && !normalized.endsWith(":00") ? `${normalized}:00` : normalized;
    const date = new Date(isoAt);
    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now())
      throw new Error("Choose a future meeting date and time");
    try {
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
          leadRecordId: lead.recordId,
          mode: "Office",
          agenda,
          duration: 30,
        },
      });
      await api.post("/relations", { fromId: lead.recordId, toId: meeting.id, kind: "related" });
      await addTimelineEvent.mutateAsync({
        recordId: lead.recordId,
        type: "relation_added",
        body: `Meeting scheduled: ${title} · ${formatDateTime(at)}`,
        meta: { event: "meeting_scheduled", meetingId: meeting.id },
      });
      toast.success("Meeting saved and linked to this lead");
      if (options.sendWa) {
        const phone = lead.phone.replace(/\D/g, "");
        const message = `Hello ${lead.name}, your meeting "${title}" is scheduled for ${formatDateTime(at)}. Host: ${host}.`;
        if (phone) {
          setChooserMessage(message);
          setChooserSubject(`Meeting: ${title}`);
          setChooserOpen(true);
        } else {
          toast.error("Add a valid phone number before sending WhatsApp");
        }
      }
      if (options.sendMail && lead.email) {
        const subject = `Meeting scheduled — ${title}`;
        const body = `Hello ${lead.name},\n\nYour meeting "${title}" is scheduled for ${formatDateTime(at)}.\nHost: ${host}\n\n${agenda}`;
        window.location.href = `mailto:${lead.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
    } catch (error) {
      // Extract validation details from the error response for better debugging
      const details = (error as { details?: Array<{ path: string; message: string }> })?.details;
      if (details && Array.isArray(details) && details.length > 0) {
        throw new Error(
          `Validation failed: ${details.map((d) => `${d.path || "field"} - ${d.message}`).join("; ")}`,
        );
      }
      throw new Error(errorMessage(error));
    }
  };

  /* ---- computed ---- */
  const pendingFups = followUps.filter((f) => f.state !== "Completed").length;
  const overdueFups = followUps.filter((f) => f.state === "Overdue").length;

  if (recordQuery.isLoading)
    return (
      <div className="rounded-[18px] border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
        Loading lead from your workspace…
      </div>
    );
  if (recordQuery.error || !recordQuery.data)
    return (
      <div className="rounded-[18px] border border-border/80 bg-card p-8 text-center">
        <p className="font-semibold">Lead could not be loaded</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The record may have been removed or your account may not have access.
        </p>
        <Link to="/leads" className="mt-3 inline-block text-sm font-medium text-primary">
          Back to leads
        </Link>
      </div>
    );

  return (
    <div>
      {/* Record hero */}
      <div className="mb-5 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent px-5 py-4">
          <div className="flex min-w-0 flex-wrap items-start gap-3">
            <Link
              to="/leads"
              className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Lead record
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.032em]">
                  {lead.name}
                </h1>
                <StatusPill v={lead.status} />
                <StatusPill v={lead.stage} />
                {overdueFups > 0 && (
                  <Pill tone="red">
                    {overdueFups} overdue follow-up{overdueFups > 1 ? "s" : ""}
                  </Pill>
                )}
              </div>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                {lead.phone} · {lead.dest} · {lead.pax > 0 ? `${lead.pax} travellers` : "travellers not set"}
              </p>
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 px-3 py-2.5">
          <WaCall phone={lead.phone} />

          <CallModal
            leadName={lead.name}
            phone={lead.phone}
            onLogged={handleCallLog}
            trigger={
              <Button size="sm" variant="outline">
                <PhoneCall className="h-3.5 w-3.5" />
                Log Call
              </Button>
            }
          />

          <WhatsAppModal
            leadName={lead.name}
            phone={lead.phone}
            email={lead.email}
            recordId={lead.recordId}
            onSent={handleWaSent}
            trigger={
              <Button size="sm" variant="outline">
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </Button>
            }
          />

          <Button size="sm" variant="outline" onClick={() => setInvoiceDialogOpen(true)}>
            <Receipt className="h-3.5 w-3.5" />
            New Invoice
          </Button>
          <Button size="sm" variant="outline" onClick={startBooking}>
            <Plane className="h-3.5 w-3.5" />
            New Booking
          </Button>
          <Button size="sm" variant="outline" onClick={convertLeadToContact}>
            <UserPlus className="h-3.5 w-3.5" />
            Contact
          </Button>

          <FollowUpModal
            leadName={lead.name}
            onScheduled={handleFollowUpScheduled}
            trigger={
              <Button size="sm" variant="outline">
                <CalendarClock className="h-3.5 w-3.5" />
                Follow Up
              </Button>
            }
          />

          <MeetingModal
            leadName={lead.name}
            trigger={
              <Button size="sm" variant="outline">
                <CalendarPlus className="h-3.5 w-3.5" />
                Meeting
              </Button>
            }
            onScheduled={handleMeetingScheduled}
          />

          <UpdateStatusModal
            name={lead.name}
            current={lead.status}
            onStatus={handleStatusUpdate}
            trigger={
              <Button size="sm">
                <RefreshCw className="h-3.5 w-3.5" />
                Update Status
              </Button>
            }
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>More actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={startQuotation}>
                <FileText className="h-4 w-4" />
                New Quotation
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  if (!lead.recordId) {
                    toast.error("Wait for this lead to load from the workspace first");
                    return;
                  }
                  window.sessionStorage.setItem(
                    "crm.leadDraft",
                    JSON.stringify({
                      id: lead.recordId,
                      name: lead.name,
                      phone: lead.phone,
                      email: lead.email,
                      destination: lead.dest,
                      pax: lead.pax,
                      budget: lead.budget,
                      source: lead.source,
                    }),
                  );
                  void navigate({ to: "/invoices" });
                  toast.info(
                    "Lead details carried into an invoice draft. Review the customer, pricing and GST before saving.",
                  );
                }}
              >
                <Receipt className="h-4 w-4" />
                New Invoice
              </DropdownMenuItem>
              <DropdownMenuItem onClick={startBooking}>
                <Plane className="h-4 w-4" />
                Create Booking
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void duplicateLead()}>
                <Copy className="h-4 w-4" />
                Duplicate Lead
              </DropdownMenuItem>
              <DropdownMenuItem onClick={openLeadWhatsApp}>
                <Share2 className="h-4 w-4" />
                Share Lead
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  downloadCsv(
                    `${lead.reference || "lead"}.csv`,
                    [
                      { key: "name", label: "Lead" },
                      { key: "phone", label: "Phone" },
                      { key: "email", label: "Email" },
                      { key: "destination", label: "Destination" },
                      { key: "status", label: "Status" },
                      { key: "assigned", label: "Assigned to" },
                    ],
                    [
                      {
                        name: lead.name,
                        phone: lead.phone,
                        email: lead.email,
                        destination: lead.dest,
                        status: lead.status,
                        assigned: lead.assigned,
                      },
                    ],
                  );
                  toast.success("Lead record exported to CSV");
                }}
              >
                <Download className="h-4 w-4" />
                Export PDF
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() =>
                  void handleStatusUpdate("Lost", "Marked lost from lead actions").catch(
                    (error: unknown) =>
                      toast.error(
                        error instanceof Error ? error.message : "Could not mark lead lost",
                      ),
                  )
                }
              >
                <Users className="h-4 w-4" />
                Mark as Lost
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Workbench */}
      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_300px]">
        {/* ---- Left panel ---- */}
        <div className="space-y-4">
          {/* Lead info */}
          <Card title="Lead Details">
            <DescriptionList
              cols={1}
              items={[
                { label: "Phone", value: lead.phone },
                { label: "Email", value: lead.email },
                { label: "Source", value: <Pill tone="blue">{lead.source}</Pill> },
                { label: "Status", value: <StatusPill v={lead.status} /> },
                { label: "Lead Stage", value: <StatusPill v={lead.stage} /> },
                { label: "Created", value: lead.created },
              ]}
            />
          </Card>

          {/* Trip info */}
          <Card
            title="Trip Details"
            actions={
              <FormDrawer
                title="Edit Trip Details"
                submit="Save"
                trigger={
                  <button className="grid h-6 w-6 place-items-center rounded-md border text-muted-foreground hover:bg-accent">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                }
                sections={[
                  {
                    title: "Trip",
                    fields: [
                      { label: "Destination", type: "select", options: DESTS, value: lead.dest },
                      { label: "Travel Date", type: "date" },
                      { label: "Return Date", type: "date" },
                      { label: "No. of Pax", type: "number", value: String(lead.pax) },
                      { label: "Budget (₹)", type: "number", value: String(lead.budget) },
                      {
                        label: "Hotel Category",
                        type: "select",
                        options: ["3 Star", "4 Star", "5 Star", "Resort", "Homestay"],
                      },
                      {
                        label: "Meals",
                        type: "select",
                        options: ["Room Only", "Breakfast", "Half Board", "All Inclusive"],
                      },
                      { label: "Notes", type: "textarea" },
                    ],
                  },
                ]}
              />
            }
          >
            <DescriptionList
              cols={1}
              items={[
                { label: "Destination", value: <Pill tone="blue">{lead.dest}</Pill> },
                { label: "Travel Dates", value: "12 Dec – 17 Dec 2026" },
                { label: "Travellers", value: `${lead.pax} pax` },
                { label: "Budget", value: inr(lead.budget) },
              ]}
            />
          </Card>

          {/* Assigned to */}
          <Card
            title="Assigned To"
            actions={
              <AssignModal
                leadName={lead.name}
                current={lead.assigned}
                onAssign={handleAssign}
                trigger={
                  <button className="grid h-6 w-6 place-items-center rounded-md border text-muted-foreground hover:bg-accent">
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                }
              />
            }
          >
            {lead.assigned === "Unassigned" ? (
              <div className="flex items-center gap-2">
                <Pill tone="gray">Unassigned</Pill>
                <AssignModal
                  leadName={lead.name}
                  current={lead.assigned}
                  onAssign={handleAssign}
                  trigger={
                    <Button size="sm" variant="outline">
                      <UserPlus className="h-3.5 w-3.5" />
                      Assign
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Avatar name={lead.assigned} size={36} tone="violet" />
                <div>
                  <p className="text-sm font-semibold">{lead.assigned}</p>
                  <p className="text-xs text-muted-foreground">Sales Executive</p>
                </div>
              </div>
            )}
          </Card>

          {/* Duplicate / related leads (same phone or email) */}
          <Card title="Related Leads (same contact)">
            {duplicateGroup && duplicateGroup.records.filter((r) => r.reference !== lead.reference).length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {duplicateGroup.reasons.join(" · ")} — {duplicateGroup.records.length} leads share this contact.
                </p>
                {duplicateGroup.records
                  .filter((r) => r.reference !== lead.reference)
                  .map((r) => (
                    <div
                      key={r.reference}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-border/60 bg-muted/25 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">{r.name}</p>
                        <p className="text-muted-foreground">
                          {r.reference} · {r.status} · {r.date}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <Link
                          to="/leads/$id"
                          params={{ id: r.reference }}
                          className="inline-flex h-7 items-center rounded-md border px-2 text-[11px] hover:bg-accent"
                        >
                          View
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await api.post("/workspace/leads/merge", {
                                keep: lead.reference,
                                merge: [r.reference],
                              });
                              toast.success(`Merged ${r.reference} into ${lead.reference}`);
                              await queryClient.invalidateQueries({ queryKey: ["leads"] });
                              await duplicatesQuery.refetch();
                            } catch (e) {
                              toast.error(e instanceof Error ? e.message : "Could not merge");
                            }
                          }}
                        >
                          Merge
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No other leads share this phone or email.
              </p>
            )}
          </Card>
        </div>

        {/* ---- Centre panel (tabs) ---- */}
        <Card className="min-w-0">
          <TabBar tabs={TABS} value={tab} onChange={setTab} />

          {/* Overview */}
          {tab === "Overview" && (
            <OverviewTab
              lead={lead}
              followUps={followUps}
              meetings={meetings}
              quotes={quotes}
              invoices={invoices}
            />
          )}

          {/* Activity Feed */}
          {tab === "Activity Feed" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">{activity.length} events</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    downloadCsv(
                      `${lead.reference || "lead"}-activity.csv`,
                      [
                        { key: "title", label: "Activity" },
                        { key: "description", label: "Details" },
                        { key: "time", label: "Time" },
                      ],
                      activity,
                    );
                    toast.success(`${activity.length} activity events exported`);
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
              </div>
              <Timeline items={activity} />
            </div>
          )}

          {/* Call Logs */}
          {tab === "Call Logs" && (
            <CallLogsTab calls={calls} lead={lead} onLogged={handleCallLog} />
          )}

          {/* Follow Ups */}
          {tab === "Follow Ups" && (
            <FollowUpsTab
              followUps={followUps}
              setFollowUps={setFollowUps}
              lead={lead}
              onScheduled={handleFollowUpScheduled}
            />
          )}

          {/* Meetings */}
          {tab === "Meetings" && (
            <MeetingsTab meetings={meetings} lead={lead} onSchedule={handleMeetingScheduled} />
          )}

          {/* Quotations */}
          {tab === "Quotations" && (
            <QuotationsTab quotes={quotes} lead={lead} onCreate={startQuotation} />
          )}

          {/* Invoices */}
          {tab === "Invoices" && (
            <InvoicesTab
              invoices={invoices}
              lead={lead}
              onCreate={() => createFromBooking("invoice")}
            />
          )}
        </Card>

        {/* ---- Right panel ---- */}
        <div className="space-y-4">
          {/* Quick actions */}
          <Card title="Quick Create">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "New Quotation", icon: FileText, action: startQuotation },
                {
                  label: "New Invoice",
                  icon: Receipt,
                  action: () => {
                    if (!lead.recordId) {
                      toast.error("Wait for this lead to load from the workspace first");
                      return;
                    }
                    window.sessionStorage.setItem(
                      "crm.leadDraft",
                      JSON.stringify({
                        id: lead.recordId,
                        name: lead.name,
                        phone: lead.phone,
                        email: lead.email,
                        destination: lead.dest,
                        pax: lead.pax,
                        budget: lead.budget,
                        source: lead.source,
                      }),
                    );
                    void navigate({ to: "/invoices" });
                    toast.info(
                      "Lead details carried into an invoice draft. Review the customer, pricing and GST before saving.",
                    );
                  },
                },
                { label: "Create Booking", icon: Plane, action: startBooking },
                { label: "Send Voucher", icon: Ticket, action: () => createFromBooking("voucher") },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={item.action}
                    className="flex flex-col items-start gap-2 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left text-[12.5px] font-medium transition-colors hover:bg-accent"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Upcoming follow-ups summary */}
          <Card title={`Follow Ups (${pendingFups} pending)`}>
            <div className="space-y-2">
              {followUps
                .filter((f) => f.state !== "Completed")
                .slice(0, 3)
                .map((f) => (
                  <div
                    key={f.id}
                    className="rounded-[12px] border border-border/70 bg-muted/25 p-3"
                  >
                    <p className="text-sm font-medium">{f.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{f.due}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Pill tone={priTone(f.priority)}>{f.priority}</Pill>
                      <StatusPill v={f.state} />
                    </div>
                  </div>
                ))}
              {pendingFups === 0 && (
                <p className="text-xs text-muted-foreground">All follow-ups completed.</p>
              )}
            </div>
          </Card>

          {/* Stats card */}
          <Card title="Lead Stats">
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>Budget vs avg market</span>
                  <span className="font-semibold text-foreground">{inr(lead.budget)}</span>
                </div>
                <Progress value={lead.budget} max={300000} tone="blue" showLabel />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>Follow-up completion</span>
                  <span className="font-semibold text-foreground">
                    {followUps.filter((f) => f.state === "Completed").length}/{followUps.length}
                  </span>
                </div>
                <Progress
                  value={followUps.filter((f) => f.state === "Completed").length}
                  max={followUps.length}
                  tone="green"
                  showLabel
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>Call connect rate</span>
                  <span className="font-semibold text-foreground">
                    {calls.filter((c) => c.outcome === "Connected").length}/{calls.length}
                  </span>
                </div>
                <Progress
                  value={calls.filter((c) => c.outcome === "Connected").length}
                  max={calls.length}
                  tone="violet"
                  showLabel
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
      <ChannelChooserDialog
        open={chooserOpen}
        onOpenChange={setChooserOpen}
        name={lead.name}
        phone={lead.phone}
        email={lead.email}
        message={chooserMessage}
        subject={chooserSubject}
        recordId={lead.recordId}
      />

      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Invoice — {lead.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">Lead details pre-filled. Review before creating.</p>
            <div className="rounded-[12px] border border-border/70 bg-muted/25 p-3 space-y-1">
              <p><span className="font-medium">Lead:</span> {lead.name} ({lead.reference})</p>
              <p><span className="font-medium">Phone:</span> {lead.phone}</p>
              <p><span className="font-medium">Email:</span> {lead.email}</p>
              <p><span className="font-medium">Destination:</span> {lead.dest}</p>
              <p><span className="font-medium">Pax:</span> {lead.pax > 0 ? lead.pax : "—"} travellers</p>
              <p><span className="font-medium">Budget:</span> {inr(lead.budget)}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                await createInvoiceFromLead();
                setInvoiceDialogOpen(false);
              }}
            >
              <Receipt className="h-3.5 w-3.5" /> Create Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview tab                                                         */
/* ------------------------------------------------------------------ */
function OverviewTab({
  lead,
  followUps,
  meetings,
  quotes,
  invoices,
}: {
  lead: Lead;
  followUps: FollowUpEntry[];
  meetings: MeetingEntry[];
  quotes: QuoteEntry[];
  invoices: InvoiceEntry[];
}) {
  return (
    <div className="space-y-4">
      {/* Full lead info grid */}
      <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
        <h4 className="mb-3 text-sm font-semibold text-foreground">Lead Information</h4>
        <DescriptionList
          cols={2}
          items={[
            { label: "Lead ID", value: `#${lead.id}` },
            { label: "Full Name", value: lead.name },
            { label: "Phone", value: lead.phone },
            { label: "Email", value: lead.email },
            { label: "Source", value: <Pill tone="blue">{lead.source}</Pill> },
            { label: "Status", value: <StatusPill v={lead.status} /> },
            { label: "Stage", value: <StatusPill v={lead.stage} /> },
            { label: "Assigned To", value: lead.assigned },
            { label: "Created At", value: lead.created },
            { label: "Destination", value: lead.dest },
            { label: "Pax", value: lead.pax > 0 ? `${lead.pax} travellers` : "Not set" },
            { label: "Budget", value: inr(lead.budget) },
          ]}
        />
      </div>

      {/* Summaries */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Follow-ups */}
        <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" />
            FOLLOW-UPS ({followUps.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(["Overdue", "Due Today", "Upcoming", "Completed"] as const).map((s) => {
              const count = followUps.filter((f) => f.state === s).length;
              if (count === 0) return null;
              const tone: Tone =
                s === "Overdue"
                  ? "red"
                  : s === "Due Today"
                    ? "orange"
                    : s === "Upcoming"
                      ? "blue"
                      : "green";
              return (
                <Pill key={s} tone={tone}>
                  {count} {s}
                </Pill>
              );
            })}
          </div>
        </div>

        {/* Meetings */}
        <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <CalendarPlus className="h-3.5 w-3.5" />
            MEETINGS ({meetings.length})
          </p>
          <div className="space-y-1">
            {meetings.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-xs">
                <span className="truncate font-medium">{m.subject}</span>
                <StatusPill v={m.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Quotations */}
        <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <FileText className="h-3.5 w-3.5" />
            QUOTATIONS ({quotes.length})
          </p>
          <div className="space-y-1">
            {quotes.map((q) => (
              <div key={q.id} className="flex items-center justify-between text-xs">
                <span className="font-medium text-primary">{q.id}</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold">{inr(q.amount)}</span>
                  <StatusPill v={q.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Invoices */}
        <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Receipt className="h-3.5 w-3.5" />
            INVOICES ({invoices.length})
          </p>
          <div className="space-y-1">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between text-xs">
                <span className="font-medium text-primary">{inv.id}</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold">{inr(inv.amount)}</span>
                  <StatusPill v={inv.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Call Logs tab                                                        */
/* ------------------------------------------------------------------ */
function CallLogsTab({
  calls,
  lead,
  onLogged,
}: {
  calls: CallLog[];
  lead: Lead;
  onLogged: (o: { outcome: string; notes: string; duration: string }) => void;
}) {
  const connected = calls.filter((c) => c.outcome === "Connected").length;
  const totalTalk = calls
    .filter((c) => c.outcome === "Connected")
    .reduce((s, c) => {
      const parts = c.duration.split("m ");
      const mins = parseInt(parts[0] ?? "0");
      const secs = parseInt((parts[1] ?? "0s").replace("s", ""));
      return s + mins * 60 + secs;
    }, 0);
  const fmtTotal = `${Math.floor(totalTalk / 60)}m ${totalTalk % 60}s`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span>
            Total: <b className="text-foreground">{calls.length}</b>
          </span>
          <span>
            Connected: <b className="text-success">{connected}</b>
          </span>
          <span>
            Talk time: <b className="text-foreground">{fmtTotal}</b>
          </span>
        </div>
        <CallModal
          leadName={lead.name}
          phone={lead.phone}
          onLogged={onLogged}
          trigger={
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" />
              Log Call
            </Button>
          }
        />
      </div>

      <div className="space-y-2">
        {calls.map((c) => {
          const tone: Tone =
            c.outcome === "Connected" ? "green" : c.outcome === "Busy" ? "orange" : "red";
          return (
            <div
              key={c.id}
              className="flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
            >
              <div
                className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${tone === "green" ? "bg-success-soft text-success" : tone === "orange" ? "bg-warning-soft text-warning" : "bg-danger-soft text-destructive"}`}
              >
                {c.direction === "in" ? (
                  <PhoneIncoming className="h-4 w-4" />
                ) : c.outcome === "Connected" ? (
                  <PhoneCall className="h-4 w-4" />
                ) : (
                  <PhoneMissed className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{c.outcome}</p>
                  {c.duration !== "0s" && <Pill tone={tone}>{c.duration}</Pill>}
                  <Pill tone="gray">{c.direction === "in" ? "Incoming" : "Outgoing"}</Pill>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {c.at} · {c.agent}
                </p>
                {c.notes && <p className="mt-1 rounded bg-muted px-2 py-1 text-xs">{c.notes}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Follow Ups tab                                                       */
/* ------------------------------------------------------------------ */
function FollowUpsTab({
  followUps,
  setFollowUps,
  lead,
  onScheduled,
}: {
  followUps: FollowUpEntry[];
  setFollowUps: React.Dispatch<React.SetStateAction<FollowUpEntry[]>>;
  lead: Lead;
  onScheduled: (o: { title: string; at: string; priority: string }) => void;
}) {
  const markDone = (id: number) => {
    setFollowUps((prev) => prev.map((f) => (f.id === id ? { ...f, state: "Completed" } : f)));
    toast.success("Follow-up marked complete");
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <FollowUpModal
          leadName={lead.name}
          onScheduled={onScheduled}
          trigger={
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" />
              New Follow Up
            </Button>
          }
        />
      </div>

      {followUps.map((f) => (
        <div
          key={f.id}
          className="flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{f.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Due: {f.due} · {f.assigned}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Pill tone={priTone(f.priority)}>{f.priority}</Pill>
              <StatusPill v={f.state} />
            </div>
          </div>
          {f.state !== "Completed" && (
            <Button size="sm" variant="outline" onClick={() => markDone(f.id)}>
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              Done
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meetings tab                                                         */
/* ------------------------------------------------------------------ */
function MeetingsTab({
  meetings,
  lead,
  onSchedule,
}: {
  meetings: MeetingEntry[];
  lead: Lead;
  onSchedule?: (
    title: string,
    at: string,
    agenda: string,
    host: string,
    options: { sendMail: boolean; sendWa: boolean },
  ) => void | Promise<void>;
}) {
  const modeColor: Record<string, Tone> = {
    Office: "blue",
    Video: "violet",
    "Client Place": "green",
  };
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <MeetingModal
          leadName={lead.name}
          onScheduled={onSchedule}
          trigger={
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" />
              Schedule Meeting
            </Button>
          }
        />
      </div>

      {meetings.map((m) => (
        <div key={m.id} className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{m.subject}</p>
            <StatusPill v={m.status} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {m.at} · Host: {m.host}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Pill tone={modeColor[m.mode] ?? "gray"}>{m.mode}</Pill>
            {m.status === "Scheduled" && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.info(
                      "No video meeting link is saved for this meeting. Add a provider link in the meeting details before joining.",
                    )
                  }
                >
                  Join
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.info(
                      "This meeting is already saved in the CRM calendar. External Google Calendar sync is not configured.",
                    )
                  }
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quotations tab                                                       */
/* ------------------------------------------------------------------ */
function QuotationsTab({
  quotes,
  lead,
  onCreate,
}: {
  quotes: QuoteEntry[];
  lead: Lead;
  onCreate: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={onCreate}>
          <Plus className="h-3.5 w-3.5" />
          New Quotation
        </Button>
      </div>

      {quotes.map((q) => (
        <div
          key={q.id}
          className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
        >
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-info-soft text-primary">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-primary">{q.id}</p>
            <p className="text-xs text-muted-foreground">
              {q.subject} · {q.date}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold">{inr(q.amount)}</p>
            <StatusPill v={q.status} />
          </div>
          <div className="flex gap-1">
            <Link
              to="/quotations"
              className="inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-accent"
            >
              View
            </Link>
            <WhatsAppModal
              leadName={lead.name}
              phone={lead.phone}
              email={lead.email}
              recordId={lead.recordId}
              subject={`Quotation ${q.id}`}
              initialMessage={`Hello ${lead.name}, your travel quotation ${q.id} for ${q.subject} is ready for review. Amount: ${inr(q.amount)}.`}
              trigger={
                <Button size="sm" variant="outline" title="Send quotation">
                  <Send className="h-3.5 w-3.5" />
                </Button>
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invoices tab                                                         */
/* ------------------------------------------------------------------ */
function InvoicesTab({
  invoices,
  lead,
  onCreate,
}: {
  invoices: InvoiceEntry[];
  lead: Lead;
  onCreate: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={onCreate}>
          <Plus className="h-3.5 w-3.5" />
          New Invoice
        </Button>
      </div>

      {invoices.map((inv) => (
        <div
          key={inv.id}
          className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
        >
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-warning-soft text-warning">
            <Receipt className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-primary">{inv.id}</p>
            <p className="text-xs text-muted-foreground">
              {inv.subject} · {inv.date}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold">{inr(inv.amount)}</p>
            <StatusPill v={inv.status} />
          </div>
          <div className="flex gap-1">
            <Link
              to="/invoices"
              className="inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-accent"
            >
              View
            </Link>
            <WhatsAppModal
              leadName={lead.name}
              phone={lead.phone}
              email={lead.email}
              recordId={lead.recordId}
              subject={`Invoice ${inv.id}`}
              initialMessage={`Hello ${lead.name}, invoice ${inv.id} for ${inv.subject} is available for review. Amount: ${inr(inv.amount)}.`}
              trigger={
                <Button size="sm" variant="outline" title="Send invoice">
                  <Share2 className="h-3.5 w-3.5" />
                </Button>
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
}
