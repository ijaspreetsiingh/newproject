import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  Clock,
  Copy,
  Download,
  Filter,
  KanbanSquare,
  LayoutList,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Settings2,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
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
  DataTablePro,
  FilterBar,
  FormDrawer,
  KanbanBoard,
  NativeSelect,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SegmentedControl,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  meta,
  toneFor,
  type KanbanCol,
  type ProCol,
} from "@/components/crm/kit";
import {
  AddLeadWizard,
  ImportLeadsModal,
  UpdateStatusModal,
  type NewLeadInput,
} from "@/components/crm/lead-modals";
import { ModuleStatusSettings } from "@/components/crm/module-status-settings";
import { SOURCES, inr, type Lead } from "@/lib/crm-data";
import { isWonStatus, useLeadStatuses } from "@/lib/lead-statuses";
import { useStaffOptions } from "@/lib/staff";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useBulkRecordAction,
  useCreateRecord,
  useCreateCampaign,
  useCreateTask,
  useModuleFacets,
  useModuleRecords,
  useModuleStats,
  useSendCampaign,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { recordToLead } from "@/lib/api/adapters";
import { api } from "@/lib/api/client";
import type { RecordDto } from "@/lib/api/types";
import { downloadCsv } from "@/lib/api/export";

export const Route = createFileRoute("/leads/")({
  head: () =>
    meta(
      "Manage Leads",
      "Manage your leads — capture, assign, call and follow up with DataTablePro & Kanban views.",
    ),
  component: Leads,
});

/* Shared WhatsApp + Call row action. Kept exported from here because many
   pages already import it from this module; the implementation lives next to
   the global WhatsApp chooser. */
import { WaCall } from "@/components/crm/wa-call";
export { WaCall };

/* ------------------------------------------------------------------ */
/* Constants                                                            */
/* ------------------------------------------------------------------ */
const QUICK_FILTERS = [
  "All Leads",
  "Fresh / Untouched",
  "My Leads",
  "My Team Leads",
  "Today's Meetings",
  "Overdue Follow-ups",
  "Unread WhatsApp",
  "Unassigned",
  "Hot Leads",
];



/* Table column key → records API sort field (the API sorts on its own columns). */
const SORT_FIELDS: Record<string, string> = {
  name: "name",
  status: "status",
  budget: "amount",
  created: "createdAt",
};

/* ------------------------------------------------------------------ */
/* Stats derived from live rows                                        */
/* ------------------------------------------------------------------ */
function deriveStats(rows: Lead[]) {
  const total = rows.length;
  const hot = rows.filter((l) => l.stage === "Hot").length;
  const converted = rows.filter((l) => isWonStatus(l.status)).length;
  const unassigned = rows.filter((l) => l.assigned === "Unassigned").length;
  const convRate = total > 0 ? ((converted / total) * 100).toFixed(1) : "0.0";
  const pipelineValue = rows.reduce((s, l) => s + l.budget, 0);
  return { total, hot, converted, unassigned, convRate, pipelineValue };
}

/* ------------------------------------------------------------------ */
/* Main component                                                       */
/* ------------------------------------------------------------------ */
function Leads() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const navigate = useNavigate();
  const staffOptions = useStaffOptions();
  const { statuses } = useLeadStatuses();
  const [statusOpen, setStatusOpen] = useState(false);

  const bulk = useBulkRecordAction("leads");
  const createLead = useCreateRecord("leads");
  const createCustomer = useCreateRecord("customers");
  const createCompany = useCreateRecord("companies");
  const createTask = useCreateTask();
  const createMeeting = useCreateRecord("meetings");
  const createCampaign = useCreateCampaign();
  const sendCampaign = useSendCampaign();
  const queryClient = useQueryClient();

  const customersQuery = useModuleRecords("customers", { pageSize: 500 });
  const companiesQuery = useModuleRecords("companies", { pageSize: 500 });
  const meetingsQuery = useModuleRecords("meetings", { pageSize: 500 });

  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState("All Leads");
  const [fSource, setFSource] = useState("All sources");
  const [fStage, setFStage] = useState("All stages");
  const [fAssigned, setFAssigned] = useState("All staff");
  const [fDest, setFDest] = useState("All");
  const [fBudgetMin, setFBudgetMin] = useState("");
  const [fBudgetMax, setFBudgetMax] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0); // zero-based, as DataTablePro counts
  const [perPage, setPerPage] = useState(15);
  const [sortField, setSortField] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const deferredQ = useDeferredValue(q);

  /* Filters the records API understands, so it can page the real result set
     instead of the browser filtering one 500-row snapshot. */
  const serverFilters = useMemo<Record<string, string | undefined>>(() => {
    const quickStatus = quickFilter === "Fresh / Untouched" ? statuses[0] : undefined;
    const quickStage =
      quickFilter === "Hot Leads" ? "Hot" : fStage !== "All stages" ? fStage : undefined;
    const quickOwner = quickFilter === "My Leads" ? me : undefined;
    return {
      search: deferredQ.trim() || undefined,
      // The tab label is the stored status: one vocabulary for board and API.
      status: tab !== "All" ? tab : quickStatus,
      stage: quickStage,
      source: fSource === "All sources" ? undefined : fSource,
      owner: quickOwner ?? (fAssigned === "All staff" ? undefined : fAssigned),
      unassigned: quickFilter === "Unassigned" ? "1" : undefined,
      from: from || undefined,
      to: to || undefined,
      destination: fDest !== "All" ? fDest : undefined,
    };
  }, [deferredQ, tab, quickFilter, fStage, fSource, fAssigned, me, from, to, fDest, statuses]);

  /* Quick filters that span other modules have no single query param, and the
     kanban board needs its whole board, so those keep the wide fetch; the
     table pages on the server. */
  const wideFetch =
    view === "kanban" ||
    quickFilter === "My Team Leads" ||
    quickFilter === "Today's Meetings" ||
    quickFilter === "Overdue Follow-ups" ||
    quickFilter === "Unread WhatsApp";

  const recordsQuery = useModuleRecords(
    "leads",
    wideFetch
      ? { pageSize: 500, sort: "createdAt", order: "desc" }
      : {
          page: page + 1,
          pageSize: perPage,
          sort: sortField,
          order: sortOrder,
          ...serverFilters,
        },
  );
  const rows = useMemo<Lead[]>(
    () => (recordsQuery.data?.items ?? []).map(recordToLead),
    [recordsQuery.data],
  );
  const listTotal = recordsQuery.data?.meta.total ?? 0;

  const statusTabs = useMemo(() => ["All", ...statuses], [statuses]);

  /*
   * Board columns are the saved pipeline, in the order set in Settings.
   * A record can still carry a retired name (an old import, an admin who
   * removed an unused status); give it a real column instead of hiding it.
   */
  const kanbanColumns = useMemo<KanbanCol[]>(() => {
    const known = new Set(statuses);
    const extras = [...new Set(rows.map((row) => row.status))]
      .filter((status) => status && !known.has(status))
      .sort((a, b) => a.localeCompare(b));
    return [...statuses, ...extras].map((status) => ({
      key: status,
      title: status,
      tone: toneFor(status),
    }));
  }, [statuses, rows]);

  // A saved view may point at a status this workspace no longer has.
  useEffect(() => {
    if (tab !== "All" && !statuses.includes(tab)) setTab("All");
  }, [statuses, tab]);

  const statsQuery = useModuleStats("leads", wideFetch ? undefined : serverFilters);
  const facetsQuery = useModuleFacets("leads");

  // A new filter means a new result set: start again at the first page.
  useEffect(() => {
    setPage(0);
  }, [deferredQ, tab, quickFilter, fSource, fStage, fAssigned, fDest, fBudgetMin, fBudgetMax, from, to, perPage, wideFetch]);

  /* ---- workflow state (Lead → Contact → Company → Follow-up → Meeting) ---- */
  const [workflowLead, setWorkflowLead] = useState<Lead | null>(null);
  const [workflowStep, setWorkflowStep] = useState<
    "contact" | "company" | "followup" | "meeting" | null
  >(null);
  const [contactName, setContactName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [fuTitle, setFuTitle] = useState("");
  const [fuDate, setFuDate] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingAt, setMeetingAt] = useState("");
  const [meetingAgenda, setMeetingAgenda] = useState("");
  const [meetingHost, setMeetingHost] = useState(me);

  /* ---- filter pipeline ---- */
  const filtered = useMemo(() => {
    if (!wideFetch) return rows; // the server already filtered this page
    return rows.filter((l) => {
      if (tab !== "All" && l.status !== tab) return false;
      if (fSource !== "All sources" && l.source !== fSource) return false;
      if (fStage !== "All stages" && l.stage !== fStage) return false;
      if (fAssigned !== "All staff" && l.assigned !== fAssigned) return false;
      if (fDest !== "All" && l.dest !== fDest) return false;
      if (fBudgetMin && l.budget < Number(fBudgetMin)) return false;
      if (fBudgetMax && l.budget > Number(fBudgetMax)) return false;
      if (quickFilter === "Fresh / Untouched" && l.status !== statuses[0]) return false;
      if (quickFilter === "My Leads" && l.assigned !== me) return false;
      if (quickFilter === "Unassigned" && l.assigned !== "Unassigned") return false;
      if (quickFilter === "Hot Leads" && l.stage !== "Hot") return false;
      if (q && !(l.name + l.phone + l.email + l.dest).toLowerCase().includes(q.toLowerCase()))
        return false;
      return true;
    });
  }, [rows, tab, fSource, fStage, fAssigned, fDest, fBudgetMin, fBudgetMax, quickFilter, q, me, wideFetch, statuses]);

  /* Header numbers describe the whole filtered set, not just the page in hand. */
  const pageStats = deriveStats(filtered);
  const remoteStats = wideFetch ? undefined : statsQuery.data;
  const convertedCount =
    remoteStats?.breakdown
      .filter((entry) => isWonStatus(entry.status))
      .reduce((sum, entry) => sum + entry.count, 0) ?? 0;
  const stats = remoteStats
    ? {
        total: remoteStats.total,
        hot: remoteStats.hot,
        converted: convertedCount,
        unassigned: remoteStats.unassigned,
        convRate:
          remoteStats.total > 0 ? ((convertedCount / remoteStats.total) * 100).toFixed(1) : "0.0",
        pipelineValue: remoteStats.contractValue,
      }
    : pageStats;

  const statusCounts = facetsQuery.data?.statusCounts;
  const totalAll = statusCounts
    ? Object.values(statusCounts).reduce((sum, n) => sum + n, 0)
    : rows.length;
  const tabCounts = statusTabs.map((s) => ({
    key: s,
    count:
      s === "All"
        ? totalAll
        : (statusCounts?.[s] ?? rows.filter((l) => l.status === s).length),
  }));

  /* ---- mutations (written to the API, then re-read) ---- */
  const refsFor = (ids: (string | number)[]) => {
    const numeric = new Set(ids.map(Number));
    return rows.filter((l) => numeric.has(l.id) && l.reference).map((l) => l.reference as string);
  };

  const updateStatus = async (ids: (string | number)[], status: string) => {
    const references = refsFor(ids);
    if (references.length === 0) throw new Error("Select saved leads before changing status");
    await bulk.mutateAsync({ action: "status", value: status, references });
  };

  const reassign = (ids: (string | number)[], staff: string) => {
    const references = refsFor(ids);
    if (references.length === 0) return;
    bulk.mutate(
      { action: "assign", value: staff, references },
      {
        onSuccess: () => toast.success(`${ids.length} lead(s) reassigned to ${staff}`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const moveKanban = async (id: string | number, toStatus: string) => {
    try {
      await updateStatus([id], toStatus);
      toast.success(`Lead moved to ${toStatus}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const exportLeads = (ids?: (string | number)[]) => {
    const selected = ids ? rows.filter((row) => ids.includes(row.id)) : filtered;
    downloadCsv(
      "leads.csv",
      [
        { key: "reference", label: "Lead reference" },
        { key: "name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "dest", label: "Destination" },
        { key: "status", label: "Status" },
        { key: "stage", label: "Stage" },
        { key: "assigned", label: "Assigned to" },
        { key: "source", label: "Source" },
        { key: "budget", label: "Budget" },
        { key: "created", label: "Created" },
      ],
      selected,
    );
    toast.success(`${selected.length} lead${selected.length === 1 ? "" : "s"} exported`);
  };

  const sendWhatsAppCampaign = async (ids: (string | number)[], clear: () => void) => {
    const selected = rows.filter((row) => ids.includes(row.id) && row.recordId);
    if (!selected.length) {
      toast.error("Only saved leads can be included in a campaign");
      return;
    }
    try {
      const campaign = await createCampaign.mutateAsync({
        name: `Lead follow-up · ${new Date().toLocaleString("en-IN")}`,
        channel: "whatsapp",
        audienceModule: "leads",
        statuses: [],
        recordIds: selected.map((row) => row.recordId!),
        body: "Hello {{name}}, thanks for your travel enquiry. Our team is ready to help with your trip. Please reply with your preferred dates and number of travellers.",
      });
      const result = (await sendCampaign.mutateAsync(campaign.id)) as { queued?: number };
      toast.success(
        `WhatsApp campaign queued for ${result.queued ?? selected.length} eligible lead(s). Delivery status is available in Marketing.`,
      );
      clear();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const duplicateLeads = async (ids: (string | number)[], clear: () => void) => {
    const selected = rows.filter((row) => ids.includes(row.id));
    try {
      await Promise.all(
        selected.map((row) =>
          createLead.mutateAsync({
            name: `${row.name} (Copy)`,
            phone: row.phone,
            email: row.email,
            source: row.source,
            destination: row.dest,
            pax: row.pax,
            amount: row.budget,
            status: statuses[0] ?? "New",
            stage: row.stage,
            ...(row.assigned !== "Unassigned" ? { owner: row.assigned } : {}),
            notes: row.notes ?? "",
            detail: row.detail ?? "",
            extra: { duplicatedFrom: row.reference ?? row.recordId ?? "" },
          }),
        ),
      );
      toast.success(
        `${selected.length} lead${selected.length === 1 ? "" : "s"} duplicated as new leads`,
      );
      clear();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const addLead = async (input: NewLeadInput) => {
    const owner = input.assigned && input.assigned !== "Unassigned" ? input.assigned : undefined;
    let contact: RecordDto | undefined;
    let contactSaved = false;
    let contactCreated = false;
    try {
      const refreshedCustomers = await customersQuery.refetch();
      if (refreshedCustomers.isError) throw refreshedCustomers.error;
      const normalizedEmail = input.email.trim().toLocaleLowerCase();
      const normalizedPhone = input.phone.replace(/\D/g, "");
      contact = (refreshedCustomers.data?.items ?? []).find((candidate) =>
        (normalizedEmail && candidate.email?.trim().toLocaleLowerCase() === normalizedEmail) ||
        (normalizedPhone && candidate.phone?.replace(/\D/g, "") === normalizedPhone),
      );
      contactSaved = Boolean(contact);
      const created = await createLead.mutateAsync({
        name: input.name,
        phone: input.phone,
        email: input.email,
        source: input.source,
        destination: input.dest,
        pax: input.pax,
        amount: input.budget,
        status: statuses[0] ?? "New",
        ...(owner ? { owner } : {}),
        notes: input.notes,
        ...(input.travelDate ? { date: input.travelDate } : {}),
        detail: `${input.tripType} · ${input.pax} travellers · ${input.hotel}`,
        extra: {
          tripType: input.tripType,
          travelDate: input.travelDate,
          hotel: input.hotel,
          meals: input.meals,
          transfers: input.transfers,
          flight: input.flight,
          visa: input.visa,
        },
      });

      // Reuse an existing customer by email or phone to avoid duplicate profiles.
      // Done through the transactional conversion endpoint so the lead is patched
      // (convertedCustomerId) and the relation is created in the same transaction.
      if (!contact) {
        try {
          const conv = await api.post<{
            type: string;
            source: RecordDto;
            target: RecordDto;
            relationKinds: string[];
            alreadyProcessed: boolean;
          }>("/conversions", {
            type: "lead-to-customer",
            sourceId: created.id,
            idempotencyKey: crypto.randomUUID(),
            target: {
              name: input.name,
              phone: input.phone,
              email: input.email,
              source: input.source,
              status: "Prospect",
              amount: input.budget,
              notes: `Auto-converted from Lead ${created.reference ?? created.id}`,
              extra: {
                leadReference: created.reference ?? String(created.id),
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
          contact = conv.target;
          contactSaved = true;
          contactCreated = !conv.alreadyProcessed;
        } catch {
          contactSaved = false;
        }
      }
      let relationSaved = true;
      if (contact) {
        relationSaved = await api.post("/relations", { fromId: created.id, toId: contact.id, kind: "related" })
          .then(() => true)
          .catch(() => false);
      }

      // Link the follow-up to the saved lead so it is safe to retry from the lead record.
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      let followUpSaved = true;
      try {
        await createTask.mutateAsync({
          title: `Follow up with ${input.name}`,
          date: tomorrow.toISOString(),
          type: "followup",
          priority: "Normal",
          owner: input.assigned ?? "Unassigned",
          contactPhone: input.phone,
          relatedModule: "leads",
          relatedRecordId: created.id,
          notes: `Auto-created from Lead ${created.reference ?? created.id}`,
        });
      } catch {
        followUpSaved = false;
      }

      // Invalidate all related queries so other pages see the new data
      void queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });

      toast.success(`Lead saved${contactSaved ? contactCreated ? " · customer profile created" : " · existing customer found" : " · customer profile could not be saved"}${followUpSaved ? " · follow-up scheduled" : " · follow-up could not be saved"}`);
      if (contactSaved && !relationSaved) toast.error("The lead and customer were saved, but their related-record link could not be created. You can retry from the lead workflow.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the lead and customer information");
    }
  };

  /* ---- workflow: Lead → Contact → Company → Follow-up → Meeting ---- */

  const convertLeadToContact = async (lead: Lead) => {
    if (!lead.recordId) {
      toast.error("Save this lead before converting it to a contact");
      return;
    }
    try {
      const result = await api.post<{
        type: string;
        source: RecordDto;
        target: RecordDto;
        relationKinds: string[];
        alreadyProcessed: boolean;
      }>("/conversions", {
        type: "lead-to-customer",
        sourceId: lead.recordId,
        idempotencyKey: crypto.randomUUID(),
        target: {
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          source: lead.source,
          status: "Prospect",
          amount: lead.budget,
          notes: `Auto-converted from Lead ${lead.reference ?? lead.id}`,
          extra: {
            leadReference: lead.reference ?? String(lead.id),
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
      void queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
      setWorkflowLead(null);
      setWorkflowStep(null);
      toast.success(
        `${result.alreadyProcessed ? "Existing contact linked" : "Contact created"} for "${lead.name}" — now in Contacts page`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create contact");
    }
  };

  const createCompanyFromLead = async (lead: Lead) => {
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    try {
      await createCompany.mutateAsync({
        name: companyName,
        phone: lead.phone,
        email: lead.email,
        owner: lead.assigned ?? "Unassigned",
        status: "Prospect",
        notes: `Auto-created from Lead ${lead.reference ?? lead.id}`,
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
      void queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
      setCompanyName("");
      setWorkflowStep(null);
      toast.success(`Company "${companyName}" created and linked`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create company");
    }
  };

  const createFollowUpFromLead = async (lead: Lead) => {
    if (!fuTitle.trim()) {
      toast.error("Follow-up title is required");
      return;
    }
    try {
      await createTask.mutateAsync({
        title: fuTitle,
        date: fuDate || new Date(Date.now() + 86400000).toISOString(),
        type: "followup",
        priority: "Normal",
        owner: lead.assigned ?? "Unassigned",
        contactPhone: lead.phone,
        notes: `Auto-created from Lead ${lead.reference ?? lead.id}`,
      });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setFuTitle("");
      setFuDate("");
      setWorkflowStep(null);
      toast.success("Follow-up scheduled — now in Follow Ups page");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create follow-up");
    }
  };

  const createMeetingFromLead = async (lead: Lead) => {
    if (!meetingTitle.trim() || !meetingAt) {
      toast.error("Meeting title and date/time are required");
      return;
    }
    try {
      await createMeeting.mutateAsync({
        name: meetingTitle,
        date: meetingAt,
        reference: lead.reference ?? String(lead.id),
        owner: meetingHost,
        status: "Scheduled",
        notes: meetingAgenda,
        extra: {
          module: "meetings",
          leadReference: lead.reference ?? String(lead.id),
          clientName: lead.name,
          clientPhone: lead.phone,
          destination: lead.dest,
        },
      });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "meetings"] });
      setMeetingTitle("");
      setMeetingAt("");
      setMeetingAgenda("");
      setMeetingHost(me);
      setWorkflowStep(null);
      toast.success("Meeting scheduled — now in Meetings page");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create meeting");
    }
  };

  const clearFilters = () => {
    setQ("");
    setFSource("All sources");
    setFStage("All stages");
    setFAssigned("All staff");
    setFDest("All");
    setFBudgetMin("");
    setFBudgetMax("");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter("All Leads");
  };

  /* ---- columns ---- */
  const cols: ProCol<Lead>[] = [
    {
      key: "sr",
      label: "#",
      render: (_r: Lead, i: number) => <span className="text-muted-foreground">{i + 1}</span>,
      hideable: false,
    },
    {
      key: "name",
      label: "Lead",
      render: (l) => (
        <div className="flex items-center gap-2">
          <Avatar name={l.name} size={30} tone="blue" />
          <div className="min-w-0">
            <Link
              to="/leads/$id"
              params={{ id: l.recordId ?? String(l.id) }}
              onClick={(e) => e.stopPropagation()}
              className="truncate font-semibold text-primary hover:underline"
            >
              {l.name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {l.dest} · {l.pax} pax
            </p>
          </div>
        </div>
      ),
      sortValue: (l) => l.name,
    },
    {
      key: "contact",
      label: "Contact",
      render: (l) => (
        <div>
          <p className="text-sm">{l.phone}</p>
          <p className="text-xs text-muted-foreground">{l.email}</p>
        </div>
      ),
      sortValue: (l) => l.phone,
    },
    {
      key: "source",
      label: "Source",
      render: (l) => <Pill tone="blue">{l.source}</Pill>,
      sortValue: (l) => l.source,
    },
    {
      key: "status",
      label: "Status",
      render: (l) => (
        <span onClick={(e) => e.stopPropagation()}>
          <UpdateStatusModal
            name={l.name}
            current={l.status}
            options={statuses}
            trigger={
              <button className="cursor-pointer">
                <StatusPill v={l.status} />
              </button>
            }
            onStatus={(status) => updateStatus([l.id], status)}
          />
        </span>
      ),
      sortValue: (l) => l.status,
    },
    {
      key: "stage",
      label: "Stage",
      render: (l) => <StatusPill v={l.stage} />,
      sortValue: (l) => l.stage,
    },
    {
      key: "assigned",
      label: "Assigned To",
      render: (l) =>
        l.assigned === "Unassigned" ? (
          <Pill tone="gray">Unassigned</Pill>
        ) : (
          <Pill tone="violet">{l.assigned}</Pill>
        ),
      sortValue: (l) => l.assigned,
    },
    {
      key: "budget",
      label: "Budget",
      align: "right",
      render: (l) => <span className="font-medium">{inr(l.budget)}</span>,
      sortValue: (l) => l.budget,
    },
    {
      key: "created",
      label: "Created",
      render: (l) => <span className="text-xs text-muted-foreground">{l.created}</span>,
      sortValue: (l) => l.created,
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (l) => (
        <span onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1">
            <WaCall phone={l.phone} name={l.name} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setWorkflowLead(l);
                setWorkflowStep("contact");
              }}
            >
              <UserPlus className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setWorkflowLead(l);
                setWorkflowStep("company");
              }}
            >
              <Building2 className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setWorkflowLead(l);
                setWorkflowStep("followup");
              }}
            >
              <Clock className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setWorkflowLead(l);
                setWorkflowStep("meeting");
              }}
            >
              <Calendar className="h-3 w-3" />
            </Button>
          </div>
        </span>
      ),
    },
  ];

  /* ---- bulk actions ---- */
  const bulkActions = (ids: (string | number)[], clear: () => void) => (
    <>
      {/* Assign */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline">
            <UserPlus className="h-3.5 w-3.5" />
            Assign
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 overflow-y-auto">
          <DropdownMenuLabel>Assign to</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {staffOptions.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => {
                reassign(ids, s);
                clear();
              }}
            >
              {s}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Update status */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline">
            <UserCheck className="h-3.5 w-3.5" />
            Status
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 overflow-y-auto">
          <DropdownMenuLabel>Update status</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {statuses.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => {
                void updateStatus(ids, s)
                  .then(() => toast.success(`${ids.length} lead(s) → ${s}`))
                  .catch((error: unknown) => toast.error(errorMessage(error)));
                clear();
              }}
            >
              <StatusPill v={s} />
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* WhatsApp */}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void sendWhatsAppCampaign(ids, clear);
        }}
      >
        <MessageCircle className="h-3.5 w-3.5" />
        WhatsApp
      </Button>

      {/* Share itinerary */}
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          toast.error("Choose a saved itinerary first, then share it from the Itineraries page.")
        }
      >
        <Share2 className="h-3.5 w-3.5" />
        Share
      </Button>

      {/* Export */}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          exportLeads(ids);
          clear();
        }}
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>

      {/* Duplicate */}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void duplicateLeads(ids, clear);
        }}
      >
        <Copy className="h-3.5 w-3.5" />
        Duplicate
      </Button>

      {/* Delete */}
      <Button
        size="sm"
        variant="outline"
        className="text-destructive"
        onClick={() => {
          const references = refsFor(ids);
          if (references.length === 0) return;
          bulk.mutate(
            { action: "delete", references },
            {
              onSuccess: () => toast.success(`${ids.length} lead(s) deleted`),
              onError: (error) => toast.error(errorMessage(error)),
            },
          );
          clear();
        }}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </Button>
    </>
  );

  return (
    <div>
      <PageHeader
        title="Manage Leads"
        subtitle={`${stats.total.toLocaleString("en-IN")} leads · ${stats.hot} hot · ${stats.unassigned} unassigned · ${inr(stats.pipelineValue)} pipeline`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setStatusOpen(true)}>
              <Settings2 className="h-4 w-4" />
              Status Settings
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportLeads()}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                clearFilters();
                toast("View reset");
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Reset
            </Button>
            <ImportLeadsModal
              trigger={
                <Button variant="outline" size="sm">
                  <Users className="h-4 w-4" />
                  Import
                </Button>
              }
            />
            <AddLeadWizard
              onCreated={addLead}
              trigger={
                <Button size="sm">
                  <UserPlus className="h-4 w-4" />
                  New Lead
                </Button>
              }
            />
          </>
        }
      />

      {/* Stats */}
      <Stats cols={4}>
        <Stat
          label="Total Leads"
          value={stats.total.toLocaleString("en-IN")}
          sub="In current filter"
          icon={<Users className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Hot Leads"
          value={stats.hot}
          sub="Needs immediate action"
          icon={<UserCheck className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Converted"
          value={stats.converted}
          sub={`${stats.convRate}% conversion rate`}
          icon={<UserCheck className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Pipeline Value"
          value={inr(stats.pipelineValue)}
          sub="Total budget potential"
          icon={<UserPlus className="h-5 w-5" />}
          tone="violet"
        />
      </Stats>

      {/* Control deck + pipeline rail */}
      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2.5">
            <SegmentedControl
              options={[
                {
                  value: "table" as const,
                  label: "Table",
                  icon: <LayoutList className="h-3.5 w-3.5" />,
                },
                {
                  value: "kanban" as const,
                  label: "Kanban",
                  icon: <KanbanSquare className="h-3.5 w-3.5" />,
                },
              ]}
              value={view}
              onChange={setView}
            />
            <div className="flex flex-1 flex-wrap justify-end gap-1">
              {tabCounts.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={
                    "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " +
                    (tab === t.key
                      ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  {t.key} ({t.count})
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 p-2.5">
            <SearchBox
              placeholder="Search by name, phone, email, destination..."
              value={q}
              onChange={setQ}
            />
            <NativeSelect
              value={fSource}
              onChange={setFSource}
              options={["All sources", ...SOURCES]}
            />
            <NativeSelect
              value={fStage}
              onChange={setFStage}
              options={["All stages", "Hot", "Warm", "Cold"]}
            />
            <NativeSelect
              value={fAssigned}
              onChange={setFAssigned}
              options={["All staff", ...staffOptions]}
            />
            <select
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
              className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
            >
              {QUICK_FILTERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground"
              aria-label="From date"
            />
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground"
              aria-label="To date"
            />
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={clearFilters}>
                <RotateCcw className="h-4 w-4" />
                Clear all
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  localStorage.setItem(
                    "crm:leads:saved-view",
                    JSON.stringify({
                      tab,
                      view,
                      quickFilter,
                      fSource,
                      fStage,
                      fAssigned,
                      from,
                      to,
                      q,
                    }),
                  );
                  toast.success("Lead view saved on this device");
                }}
              >
                <Save className="h-4 w-4" />
                Save view
              </Button>
              <FormDrawer
                title="Advanced Filters"
                submit="Apply Filters"
                trigger={
                  <Button size="sm" variant="outline">
                    <Filter className="h-4 w-4" />
                    Filters
                  </Button>
                }
                onSubmit={(values) => {
                  const status = values["Status"] ?? "All";
                  if (status !== "All") setTab(status);
                  const stage = values["Lead Stage"] ?? "All";
                  setFStage(stage === "All" ? "All stages" : stage);
                  const source = values["Source"] ?? "All";
                  setFSource(source === "All" ? "All sources" : source);
                  const assigned = values["Assigned To"] ?? "All";
                  setFAssigned(assigned === "All" ? "All staff" : assigned);
                  setFDest(values["Destination"] ?? "All");
                  if (values["Min Budget (₹)"]) setFBudgetMin(values["Min Budget (₹)"]);
                  if (values["Max Budget (₹)"]) setFBudgetMax(values["Max Budget (₹)"]);
                  if (values["From Date"]) setFrom(values["From Date"]);
                  if (values["To Date"]) setTo(values["To Date"]);
                  setPage(0);
                }}
                sections={[
                  {
                    title: "Lead Filters",
                    fields: [
                      { label: "Status", type: "select", options: ["All", ...statuses], value: tab !== "All" ? tab : "All" },
                      {
                        label: "Lead Stage",
                        type: "select",
                        options: ["All", "Hot", "Warm", "Cold"],
                        value: fStage === "All stages" ? "All" : fStage,
                      },
                      { label: "Source", type: "select", options: ["All", ...SOURCES], value: fSource === "All sources" ? "All" : fSource },
                      { label: "Assigned To", type: "select", options: ["All", ...staffOptions], value: fAssigned === "All staff" ? "All" : fAssigned },
                      {
                        label: "Destination",
                        type: "select",
                        options: [
                          "All",
                          "Manali",
                          "Goa",
                          "Kashmir",
                          "Kerala",
                          "Dubai",
                          "Bali",
                          "Thailand",
                          "Ladakh",
                        ],
                        value: fDest,
                      },
                      { label: "Min Budget (₹)", type: "number", value: fBudgetMin },
                      { label: "Max Budget (₹)", type: "number", value: fBudgetMax },
                      { label: "From Date", type: "date", value: from },
                      { label: "To Date", type: "date", value: to },
                    ],
                  },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold tracking-[-0.01em]">Pipeline health</p>
              <p className="text-[11.5px] text-muted-foreground">
                {stats.converted} of {stats.total} leads converted
              </p>
            </div>
            <Pill tone="green">{stats.convRate}%</Pill>
          </div>
          <Progress className="mt-3" value={stats.converted} max={stats.total} tone="green" />
          <div className="mt-4 overflow-hidden rounded-[12px] border border-border/70 bg-border/50">
            {[
              { label: "Hot leads", value: String(stats.hot) },
              { label: "Unassigned", value: String(stats.unassigned) },
              { label: "Pipeline value", value: inr(stats.pipelineValue) },
              {
                label: "Avg budget",
                value: stats.total ? inr(Math.round(stats.pipelineValue / stats.total)) : "—",
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between border-b border-border/50 bg-card px-3 py-2 text-[12px] last:border-b-0"
              >
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-semibold text-foreground">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Table view */}
      {view === "table" && (
        <DataTablePro<Lead>
          cols={cols}
          rows={filtered}
          getRowId={(l) => l.id}
          onRowClick={(l) => {
            if (l.recordId) void navigate({ to: "/leads/$id", params: { id: l.recordId } });
          }}
          bulkActions={bulkActions}
          label="leads"
          total={wideFetch ? filtered.length : listTotal}
          server={
            wideFetch
              ? undefined
              : {
                  page,
                  perPage,
                  total: listTotal,
                  loading: recordsQuery.isFetching,
                  onPageChange: setPage,
                  onPerPageChange: (n) => {
                    setPerPage(n);
                    setPage(0);
                  },
                  onSortChange: (key, dir) => {
                    const field = SORT_FIELDS[key];
                    if (!field) return;
                    setSortField(field);
                    setSortOrder(dir);
                    setPage(0);
                  },
                }
          }
          empty="No leads match your current filters."
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <span>
                {(wideFetch ? filtered.length : listTotal).toLocaleString("en-IN")} leads match
              </span>
              <span>{inr(filtered.reduce((s, l) => s + l.budget, 0))} pipeline on this page</span>
            </div>
          }
        />
      )}

      {/* Kanban view */}
      {view === "kanban" && (
        <div>
          <div className="mb-3 text-xs text-muted-foreground">
            Drag cards across columns to change lead status. Showing {filtered.length} leads.
          </div>
          <KanbanBoard<Lead>
            columns={kanbanColumns}
            items={filtered}
            getColumn={(l) =>
              kanbanColumns.some((column) => column.key === l.status)
                ? l.status
                : (kanbanColumns[0]?.key ?? l.status)
            }
            getKey={(l) => l.id}
            onMove={moveKanban}
            renderCard={(l) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar name={l.name} size={26} tone="blue" />
                    <div className="min-w-0">
                      <Link
                        to="/leads/$id"
                        params={{ id: l.recordId ?? String(l.id) }}
                        onClick={(e) => e.stopPropagation()}
                        className="truncate text-xs font-semibold text-primary hover:underline"
                      >
                        {l.name}
                      </Link>
                    </div>
                  </div>
                  <Pill tone={toneFor(l.stage)}>{l.stage}</Pill>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {l.dest} · {l.pax} pax · {l.phone}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{inr(l.budget)}</span>
                  <Pill tone="violet">
                    {l.assigned === "Unassigned" ? "—" : l.assigned.split(" ")[0]}
                  </Pill>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">{l.source}</p>
              </div>
            )}
          />
        </div>
      )}

      {/* Summary footer */}
      <div className="mt-3 flex flex-wrap items-center gap-4 rounded-[20px] border border-border/70 bg-card px-4 py-3 text-xs text-muted-foreground">
        {[
          ["Total", stats.total.toLocaleString("en-IN"), ""],
          ["Hot", String(stats.hot), "text-destructive"],
          ["Converted", String(stats.converted), "text-success"],
          ["Unassigned", String(stats.unassigned), "text-warning"],
          ["Pipeline", inr(stats.pipelineValue), "text-primary"],
        ].map(([label, val, cls]) => (
          <span key={label} className="flex items-center gap-1.5">
            <span>{label}:</span>
            <span className={`font-semibold text-foreground ${cls}`}>{val}</span>
          </span>
        ))}
      </div>

      {/* ========================================================================= */}
      {/*  WORKFLOW DIALOGS — Lead → Contact → Company → Follow-up → Meeting       */}
      {/* ========================================================================= */}

      {/* 1. Convert Lead to Contact */}
      {workflowStep === "contact" && workflowLead && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setWorkflowStep(null);
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Convert to Contact</DialogTitle>
              <DialogDescription>
                Create a contact record for <b>{workflowLead.name}</b> in the Contacts page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Name</label>
                <p className="text-sm text-foreground">{workflowLead.name}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Phone</label>
                <p className="text-sm text-foreground">{workflowLead.phone}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Email</label>
                <p className="text-sm text-foreground">{workflowLead.email}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Destination</label>
                <p className="text-sm text-foreground">{workflowLead.dest}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setWorkflowStep(null)}>
                Cancel
              </Button>
              <Button onClick={() => void convertLeadToContact(workflowLead)}>
                Create Contact
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* 2. Create Company from Lead */}
      {workflowStep === "company" && workflowLead && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setWorkflowStep(null);
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Link / Create Company</DialogTitle>
              <DialogDescription>
                Link this lead to a company. If the company doesn't exist, it will be created.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Company Name *</label>
                <input
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Corp"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Lead Phone</label>
                <p className="text-sm text-foreground">{workflowLead.phone}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Lead Email</label>
                <p className="text-sm text-foreground">{workflowLead.email}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setWorkflowStep(null)}>
                Cancel
              </Button>
              <Button onClick={() => void createCompanyFromLead(workflowLead)}>
                Create Company
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* 3. Schedule Follow-up */}
      {workflowStep === "followup" && workflowLead && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setWorkflowStep(null);
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Schedule Follow-up</DialogTitle>
              <DialogDescription>
                Create a follow-up task for <b>{workflowLead.name}</b> in the Follow Ups page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Follow-up Title *
                </label>
                <input
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  value={fuTitle}
                  onChange={(e) => setFuTitle(e.target.value)}
                  placeholder="e.g. Share Manali itinerary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Due Date & Time</label>
                <input
                  type="datetime-local"
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  value={fuDate}
                  onChange={(e) => setFuDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Assigned To</label>
                <p className="text-sm text-foreground">{workflowLead.assigned}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setWorkflowStep(null)}>
                Cancel
              </Button>
              <Button onClick={() => void createFollowUpFromLead(workflowLead)}>
                Schedule Follow-up
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* 4. Schedule Meeting */}
      {workflowStep === "meeting" && workflowLead && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setWorkflowStep(null);
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Schedule Meeting</DialogTitle>
              <DialogDescription>
                Create a meeting for <b>{workflowLead.name}</b> in the Meetings page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Meeting Title *</label>
                <input
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="e.g. Package Discussion - {workflowLead.name}"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Scheduled At *</label>
                <input
                  type="datetime-local"
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  value={meetingAt}
                  onChange={(e) => setMeetingAt(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Host</label>
                <p className="text-sm text-foreground">{meetingHost}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Agenda</label>
                <textarea
                  className="h-24 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  value={meetingAgenda}
                  onChange={(e) => setMeetingAgenda(e.target.value)}
                  placeholder="Discussion points..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setWorkflowStep(null)}>
                Cancel
              </Button>
              <Button onClick={() => void createMeetingFromLead(workflowLead)}>
                Create Meeting
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <ModuleStatusSettings
        moduleId="leads"
        title="Lead statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
    </div>
  );
}
